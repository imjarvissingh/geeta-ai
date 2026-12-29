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
  /** Off by default: rolling back the code cannot bring a deleted row back (docs/GO_LIVE.md). */
  deleteOldRows?: boolean;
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
  await job("close_ledger", () => ops.closeConfirmed(nowSec));
  await job("count_overdue", async () => {
    const rows = await ops.countOverdue(nowSec);
    if (rows > 0) log({ event: "ledger_overdue", rows });
  });
  // Always on: these are new with this feature, and people are told that a code lasts one day.
  await job("delete_address_codes", () => ops.deleteOldAddressCodes(nowSec - DAY));

  // Reconciled ledger rows after 30 days, session rows after a day, feedback after 180 days
  const old = {
    ledgerSec: nowSec - 30 * DAY,
    sessionSec: nowSec - DAY,
    feedbackDay: new Date((nowSec - 180 * DAY) * 1000).toISOString().slice(0, 10),
  };
  if (params.deleteOldRows) {
    await job("delete_ledger", () => ops.cleanupOldReconciled(old.ledgerSec));
    await job("delete_sessions", () => ops.deleteOldSessions(old.sessionSec));
    await job("delete_feedback", () => ops.deleteOldFeedback(old.feedbackDay));
    await job("delete_counts", () => health.deleteOld(nowSec));
  } else {
    await job("deletion_preview", async () => log({ event: "deletion_off", ...(await ops.countOldRows(old)) }));
  }

  await job("check_ledger", () => checkLedger({ ops, health, settings, nowSec, log }));
  try {
    await checkAnswers({ health, settings, nowSec, log });
  } catch {
    await warnCountsUnreadable(settings, log);
  }
}
