// Geeta AI — Daily totals, failure reasons and answer health (DATA_MODEL.md, ADR-025).
// Holds counts and fixed codes only. Nothing a person typed, and nothing that points to a person.
import type { SqlDatabase } from "./sqlite-adapter.js";

export type CountMetric =
  | "questions"
  | "answered"
  | "answers_rejected"
  | "failed"
  | "paused"
  | "fixed_replies"
  | "left_early"
  | "helpline_shown"
  | "refused_check"
  | "refused_limit"
  | "refused_invalid";

export type FailureRoute = "chat" | "search" | "verse" | "browse" | "feedback" | "other";

export interface FailureRecord {
  route: FailureRoute;
  reason: string;
  providerCode?: string;
}

export type AlertReason = "STOPPED" | "MOSTLY_MISSED";

export interface AnswerHealthRow {
  recent: string;
  missed_since_email: number;
  alert_reason: AlertReason | null;
  last_email_at: number | null;
  daily_notice_day: string | null;
}

/**
 * Some requests are counted before the human check, so bots could use up the day's free database writes.
 * Past this many a day a total stops rising and costs no more writes.
 */
export const DAILY_COUNT_CAP = 5_000;
/** The same guard for one failure code in one hour, and for misses since the last email. */
export const MISS_WRITE_CAP = 1_000;

const HOUR = 3600;
const DAY = 86_400;

/** Fixed codes only. Anything else, including text from a model or an error, becomes OTHER. */
export function asCode(value: string, maxLength: number): string {
  return value.length <= maxLength && /^[A-Z0-9_]+$/.test(value) ? value : "OTHER";
}

export class HealthRepository {
  constructor(private readonly db: SqlDatabase) {}

  async addCounts(dayUtc: string, metrics: CountMetric[]): Promise<void> {
    const unique = [...new Set(metrics)];
    if (unique.length === 0) return;
    await this.db.run(
      `INSERT INTO daily_counts (day_utc, metric, n) VALUES ${unique.map(() => "(?, ?, 1)").join(", ")}
       ON CONFLICT (day_utc, metric) DO UPDATE SET n = daily_counts.n + 1 WHERE daily_counts.n < ${DAILY_COUNT_CAP}`,
      unique.flatMap((m) => [dayUtc, m])
    );
  }

  async addFailure(nowSec: number, f: FailureRecord): Promise<void> {
    await this.db.run(
      `INSERT INTO failure_counts (hour_start, route, reason, provider_code, n) VALUES (?, ?, ?, ?, 1)
       ON CONFLICT (hour_start, route, reason, provider_code) DO UPDATE SET n = failure_counts.n + 1
       WHERE failure_counts.n < ${MISS_WRITE_CAP}`,
      [
        Math.floor(nowSec / HOUR) * HOUR,
        f.route,
        asCode(f.reason, 48),
        f.providerCode ? asCode(f.providerCode, 40) : "",
      ]
    );
  }

  /** Remember whether a question that needed an AI answer got one. */
  async addAnswerResult(answered: boolean): Promise<void> {
    await this.db.run(
      `UPDATE answer_health
       SET recent = substr(recent || ?, -20), missed_since_email = missed_since_email + ?
       WHERE id = 1 AND (? OR missed_since_email < ${MISS_WRITE_CAP})`,
      [answered ? "A" : "N", answered ? 0 : 1, answered ? 1 : 0]
    );
  }

  /** Throws if a counting table is missing or lacks a column. Writing a count never fails loudly, so this looks instead. */
  async checkReadable(): Promise<void> {
    await this.db.first("SELECT day_utc, metric, n FROM daily_counts LIMIT 1");
    await this.db.first("SELECT hour_start, route, reason, provider_code, n FROM failure_counts LIMIT 1");
  }

  async getAnswerHealth(): Promise<AnswerHealthRow> {
    const row = await this.db.first<AnswerHealthRow>(
      "SELECT recent, missed_since_email, alert_reason, last_email_at, daily_notice_day FROM answer_health WHERE id = 1"
    );
    if (!row) throw new Error("NO_HEALTH_ROW");
    return row;
  }

  async markAlertSent(reason: AlertReason | null, nowSec: number): Promise<void> {
    await this.db.run(
      "UPDATE answer_health SET alert_reason = ?, last_email_at = ?, missed_since_email = 0 WHERE id = 1",
      [reason, nowSec]
    );
  }

  async markDailyNotice(dayUtc: string): Promise<void> {
    await this.db.run("UPDATE answer_health SET daily_notice_day = ? WHERE id = 1", [dayUtc]);
  }

  async getDay(dayUtc: string): Promise<Partial<Record<CountMetric, number>>> {
    const rows = await this.db.all<{ metric: CountMetric; n: number }>(
      "SELECT metric, n FROM daily_counts WHERE day_utc = ?",
      [dayUtc]
    );
    return Object.fromEntries(rows.map((r) => [r.metric, r.n]));
  }

  async topChatFailures(sinceSec: number, limit = 5): Promise<{ reason: string; provider_code: string; n: number }[]> {
    return this.db.all(
      `SELECT reason, provider_code, SUM(n) AS n FROM failure_counts
       WHERE route = 'chat' AND hour_start >= ?
       GROUP BY reason, provider_code ORDER BY n DESC, reason LIMIT ?`,
      [sinceSec, limit]
    );
  }

  /** The latest hour since `sinceSec` in which this code was noted for the app itself, not for a visitor's request. */
  async lastNoted(reason: string, sinceSec: number): Promise<number | null> {
    const row = await this.db.first<{ at: number | null }>(
      "SELECT MAX(hour_start) AS at FROM failure_counts WHERE hour_start >= ? AND route = 'other' AND reason = ?",
      [sinceSec, reason]
    );
    return row?.at ?? null;
  }

  /** Failure reasons go after 30 days, daily totals after a year. */
  async deleteOld(nowSec: number): Promise<void> {
    await this.db.run("DELETE FROM failure_counts WHERE hour_start < ?", [nowSec - 30 * DAY]);
    await this.db.run("DELETE FROM daily_counts WHERE day_utc < ?", [
      new Date((nowSec - 365 * DAY) * 1000).toISOString().slice(0, 10),
    ]);
  }
}
