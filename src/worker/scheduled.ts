// Geeta AI — Scheduled jobs. Each one runs alone, so one failure does not stop the rest.
import type { HealthRepository } from "../data/health-repo.js";
import type { OperationsRepository } from "../data/ops-repo.js";
import { checkAnswers, checkLedger, warnCountsUnreadable, type AlertSettings, type OpsLog } from "./answer-alerts.js";

const DAY = 86_400;

export async function runScheduledJobs(params: {
  ops: OperationsRepository;
  health: HealthRepository;
  settings: AlertSettings;
  nowSec: number;
  log: OpsLog;
}): Promise<void> {
  const { ops, health, settings, nowSec, log } = params;
  const job = async (name: string, run: () => Promise<unknown>): Promise<void> => {
    try {
      await run();
    } catch {
      log({ event: "job_failed", job: name });
    }
  };

  // Settle abandoned reservations older than 5 minutes at full reserved amount
  await job("settle_abandoned", () => ops.settleAbandoned(nowSec - 300, nowSec));
  // Delete reconciled ledger rows older than 30 days
  await job("delete_ledger", () => ops.cleanupOldReconciled(nowSec - 30 * DAY));
  // On its own, so that the promise to keep these for a day does not hang on any other deletion.
  await job("delete_address_codes", () => ops.deleteOldAddressCodes(nowSec - DAY));
  await job("delete_sessions", () => ops.deleteOldSessions(nowSec - DAY));
  await job("delete_feedback", () =>
    ops.deleteOldFeedback(new Date((nowSec - 180 * DAY) * 1000).toISOString().slice(0, 10))
  );
  await job("delete_counts", () => health.deleteOld(nowSec));

  await job("check_ledger", () => checkLedger({ ops, health, settings, nowSec, log }));
  try {
    await checkAnswers({ health, settings, nowSec, log });
  } catch {
    await warnCountsUnreadable(settings, log);
  }
}
