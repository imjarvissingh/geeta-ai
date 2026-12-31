// Geeta AI — Hourly check that people are getting answers, with an email to the owner when they are not (ADR-025).
// The email holds totals and codes only. Helpline totals are left out of it.
import { DAILY_COUNT_CAP, type AlertReason, type CountMetric, type HealthRepository } from "../data/health-repo.js";
import { utcDayString, type OperationsRepository } from "../data/ops-repo.js";

/** This many questions in a row without an answer means answers have stopped. */
export const STOPPED_AFTER = 3;
/** With at least this many recent results, more than half missed is worth a warning. */
export const MOSTLY_MISSED_MIN = 10;
/** Refusals at the human check in a day with nobody getting through. */
export const ALL_REFUSED_MIN = 3;
const REMIND_AFTER_SEC = 86_400;

/** The part of Cloudflare's send_email binding used here. */
export interface AlertEmailBinding {
  send(message: { from: string; to: string; subject: string; text: string }): Promise<unknown>;
}

export interface AlertSettings {
  binding?: AlertEmailBinding;
  from?: string;
  to?: string;
}

export type OpsLog = (entry: Record<string, string | number | null>) => void;

export function judgeRecent(recent: string): AlertReason | null {
  if (recent.length >= STOPPED_AFTER && recent.endsWith("N".repeat(STOPPED_AFTER))) return "STOPPED";
  const missed = [...recent].filter((c) => c === "N").length;
  if (recent.length >= MOSTLY_MISSED_MIN && missed * 2 > recent.length) return "MOSTLY_MISSED";
  return null;
}

async function sendAlert(settings: AlertSettings, subject: string, lines: string[], log: OpsLog): Promise<boolean> {
  if (!settings.binding || !settings.from || !settings.to) {
    log({ event: "alert_not_sent", code: "ALERT_NOT_CONFIGURED" });
    return false;
  }
  try {
    await settings.binding.send({
      from: settings.from,
      to: settings.to,
      subject: `Man Ki Geeta: ${subject}`,
      text: [...lines, "", "What to do next is in docs/RUNBOOK.md, under Answer warnings."].join("\n"),
    });
    return true;
  } catch (err) {
    const code = (err as { code?: unknown } | null)?.code;
    log({ event: "alert_not_sent", code: typeof code === "string" && /^E_[A-Z_]{1,40}$/.test(code) ? code : "SEND_FAILED" });
    return false;
  }
}

async function describe(health: HealthRepository, dayUtc: string, sinceSec: number): Promise<string[]> {
  // Counting stops at a cap, so a total that has reached it is only the least it can be.
  const d = Object.fromEntries(
    Object.entries(await health.getDay(dayUtc)).map(([k, n]) => [k, n >= DAILY_COUNT_CAP ? `at least ${n}` : n])
  ) as Partial<Record<CountMetric, number | string>>;
  const reasons = await health.topChatFailures(sinceSec);
  return [
    `${dayUtc} (UTC): ${d.questions ?? 0} questions, ${d.answered ?? 0} answered, ` +
      `${d.answers_rejected ?? 0} rejected by the checker, ${d.failed ?? 0} failed, ${d.paused ?? 0} paused by the daily limit, ` +
      `${d.refused_check ?? 0} held at the human check.`,
    reasons.length > 0
      ? `Main reasons: ${reasons.map((r) => `${r.reason}${r.provider_code ? ` (${r.provider_code})` : ""} x${r.n}`).join(", ")}.`
      : "No failure reasons are recorded.",
  ];
}

export async function checkAnswers(params: {
  health: HealthRepository;
  settings: AlertSettings;
  nowSec: number;
  log: OpsLog;
}): Promise<void> {
  const { health, settings, nowSec, log } = params;
  await health.checkReadable();
  const row = await health.getAnswerHealth();
  const today = utcDayString(nowSec * 1000);
  const verdict = judgeRecent(row.recent);
  log({
    event: "answer_health",
    verdict: verdict ?? "OK",
    recent_answered: [...row.recent].filter((c) => c === "A").length,
    recent_missed: [...row.recent].filter((c) => c === "N").length,
  });

  if (verdict) {
    const remind = row.missed_since_email > 0 && nowSec - (row.last_email_at ?? 0) >= REMIND_AFTER_SEC;
    if (row.alert_reason === null || remind) {
      const subject = verdict === "STOPPED" ? "answers have stopped" : "most answers are failing";
      const first =
        verdict === "STOPPED"
          ? `The last ${row.recent.match(/N+$/)![0].length} questions that needed an answer did not get one.`
          : `${[...row.recent].filter((c) => c === "N").length} of the last ${row.recent.length} questions that needed an answer did not get one.`;
      if (await sendAlert(settings, subject, [first, ...(await describe(health, today, nowSec - 86_400))], log)) {
        await health.markAlertSent(verdict, nowSec);
      }
    }
    return;
  }

  if (row.alert_reason !== null) {
    // Wait for a real answer before saying it is over.
    if (row.recent.endsWith("A")) {
      if (await sendAlert(settings, "answers are back", ["The latest question got an answer."], log)) {
        await health.markAlertSent(null, nowSec);
        // Already told about this outage, so yesterday needs no notice of its own.
        await health.markDailyNotice(utcDayString((nowSec - 86_400) * 1000));
      }
    }
    return;
  }

  // Quiet days never reach three in a row, so look once at yesterday as a whole.
  const yesterday = utcDayString((nowSec - 86_400) * 1000);
  if (row.daily_notice_day === yesterday) return;
  const d = await health.getDay(yesterday);
  const missed = (d.answers_rejected ?? 0) + (d.failed ?? 0) + (d.paused ?? 0);
  const noAnswers = missed > 0 && !d.answered;
  const allRefused = (d.refused_check ?? 0) >= ALL_REFUSED_MIN && !d.questions;
  if (noAnswers || allRefused) {
    const first = noAnswers
      ? "Nobody who needed an answer yesterday got one."
      : "Yesterday every visitor who tried to ask was refused at the human check. It may be broken, or it may only be bots.";
    const lines = [first, ...(await describe(health, yesterday, nowSec - 2 * 86_400))];
    if (!(await sendAlert(settings, noAnswers ? "no answers yesterday" : "nobody got past the human check", lines, log))) return;
  }
  await health.markDailyNotice(yesterday);
}

const DISPUTE_EMAIL_SENT = "DISPUTE_EMAIL_SENT";

/**
 * A call that cost more than was reserved stops AI answers for everyone until a person has looked (ADR-016). Tells the
 * owner in the next hourly run, then once a day. That the email went out is kept as a code in failure_counts.
 */
export async function checkLedger(params: {
  ops: OperationsRepository;
  health: HealthRepository;
  settings: AlertSettings;
  nowSec: number;
  log: OpsLog;
}): Promise<void> {
  const { ops, health, settings, nowSec, log } = params;
  const { count, newestAt } = await ops.openDisputes();
  if (count === 0) return;
  log({ event: "ledger_disputed", rows: count });
  const told = await health.lastNoted(DISPUTE_EMAIL_SENT, nowSec - REMIND_AFTER_SEC);
  if (told !== null && told >= newestAt) return;
  const lines = [
    `${count === 1 ? "One AI call" : `${count} AI calls`} cost more than was set aside, so AI answers are stopped for everyone.`,
    "They stay stopped, also tomorrow, until you have compared the cost with Cloudflare's own figures and closed it.",
    "Helplines, verses and search still work.",
  ];
  if (await sendAlert(settings, "answers are paused by a cost dispute", lines, log)) {
    await health.addFailure(nowSec, { route: "other", reason: DISPUTE_EMAIL_SENT });
  }
}

/** The counts themselves cannot be read, so nothing can be remembered between runs. This repeats each hour. */
export async function warnCountsUnreadable(settings: AlertSettings, log: OpsLog): Promise<void> {
  log({ event: "answer_health", verdict: "COUNTS_UNREADABLE" });
  await sendAlert(
    settings,
    "the counts cannot be read",
    ["The hourly check could not read the operations database. If the database is down, chat is down too."],
    log
  );
}
