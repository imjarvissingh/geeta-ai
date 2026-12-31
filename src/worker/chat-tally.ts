// Geeta AI — Works out how one request ended and adds it to the daily totals (ADR-025).
// Sees event names and codes, never the message or the answer. Counting can fail; the reply must not.
import type { CountMetric, FailureRecord, FailureRoute, HealthRepository } from "../data/health-repo.js";
import { utcDayString } from "../data/ops-repo.js";
import { ProviderHttpError } from "../ai/provider-port.js";

/** A short code for a failed AI call. Error text is dropped, because it can quote the message. */
export function providerCode(err: unknown): string {
  if (err instanceof ProviderHttpError) return err.code;
  const e = err as { name?: unknown; message?: unknown } | null;
  // "ABORTED" is our own time limit (time-limit.ts). A visitor who left is counted as such before this is used.
  if (e?.name === "AbortError" || e?.name === "TimeoutError" || e?.message === "ABORTED") return "TIMEOUT";
  // Workers AI starts its messages with a number, such as "3040: Capacity temporarily exceeded".
  const num = typeof e?.message === "string" ? e.message.match(/^(?:[A-Za-z]+: )?(\d{4,5}):/) : null;
  return num ? `CF_${num[1]}` : "OTHER";
}

export class ChatTally {
  /** True once a reply stream is open. The stream then records the result, not the router. */
  streaming = false;
  private recorded = false;
  private gotAnswer = false;
  private ended = false;
  private supportOnly = false;
  private fixedReply = false;
  private helpline = false;
  private reason: string | undefined;
  private provider: string | undefined;
  private wordSearchOnly = false;
  private matterUnread = false;

  constructor(
    private readonly health: HealthRepository,
    private readonly nowMs: () => number,
    private readonly waitUntil?: (p: Promise<unknown>) => void
  ) {}

  /** Called for every event sent to the page. Reads its name and fixed codes only. */
  saw(event: string, data: Record<string, unknown>): void {
    if (event === "support") {
      this.supportOnly = true;
      // "Are you Krishna?" uses the same event but is not a call for help.
      if (data.level === "persona_boundary") this.fixedReply = true;
      else this.helpline = true;
    } else if (event === "warning") {
      // The quiet line after a failed exam is not a sign that someone seemed low.
      if (data.code === "SUPPORT_AVAILABLE" && data.place !== "under") this.helpline = true;
      if (data.code === "LEXICAL_ONLY") this.wordSearchOnly = true;
      if (data.code === "GUIDANCE_UNAVAILABLE" || data.code === "GUIDANCE_WITHHELD") this.note(data.code);
    } else if (event === "error") {
      this.note(String(data.code));
    } else if (event === "done") {
      this.ended = true;
    }
  }

  /** The first reason wins, because it is the closest to the cause. */
  note(reason: string): void {
    this.reason ??= reason;
  }

  noteProvider(err: unknown): void {
    this.provider = providerCode(err);
  }

  /** The visitor's human check was sent and turned down. Keeps Cloudflare's fixed word for why. */
  noteCheckFailed(code: string): void {
    this.reason = "CHECK_FAILED";
    this.provider = code;
  }

  /** The checker turned the whole answer down. Keeps only its fixed verdict word. */
  noteRejected(verdicts: string[]): void {
    const first = verdicts[0]?.match(/^[A-Z_]+/)?.[0] ?? "NOTHING_USABLE";
    this.reason = `REJECTED_${VERDICTS.has(first) ? first : "OTHER"}`;
  }

  /** Nobody could say what the message was about, so its verses came from the wording alone. */
  noteMatterUnread(): void {
    this.matterUnread = true;
  }

  answered(): void {
    this.gotAnswer = true;
  }

  /** Record a finished stream. leftEarly means the visitor closed the page before the end. */
  finish(leftEarly: boolean): Promise<void> {
    return this.record(this.streamResult(leftEarly));
  }

  /** Record a reply that was sent whole: a refusal, an error, or the instant helpline screen. */
  finishWhole(status: number, code: string | undefined): Promise<void> {
    if (status === 200) return this.finish(false);
    if (code === "VERIFICATION_REQUIRED") {
      const failure = this.reason ? { route: "chat" as const, reason: this.reason, providerCode: this.provider } : undefined;
      return this.record({ metrics: ["refused_check"], failure });
    }
    if (code === "RATE_LIMITED") return this.record({ metrics: ["refused_limit"] });
    if (status < 500) return this.record({ metrics: ["refused_invalid"] });
    this.note(code ?? "UNAVAILABLE");
    return this.finish(false);
  }

  /** A server error on a route other than chat. */
  otherFailure(route: FailureRoute, code: string): Promise<void> {
    return this.record({ metrics: [], failure: { route, reason: code } });
  }

  private streamResult(leftEarly: boolean): TallyResult {
    const metrics: CountMetric[] = ["questions"];
    if (this.helpline) metrics.push("helpline_shown");
    const end = (metric?: CountMetric, answered?: boolean, reason?: string): TallyResult => ({
      metrics: metric ? [...metrics, metric] : metrics,
      answered,
      failure: reason
        ? { route: "chat", reason, providerCode: this.provider }
        : this.wordSearchOnly
        ? { route: "chat", reason: "LEXICAL_ONLY" }
        : this.matterUnread
        ? { route: "chat", reason: "MATTER_UNREAD" }
        : undefined,
    });

    if (this.supportOnly) return end(this.fixedReply ? "fixed_replies" : undefined);
    if (leftEarly) return end("left_early");
    if (this.gotAnswer) return end("answered", true);
    const reason = this.reason ?? (this.ended ? undefined : "NO_ENDING");
    if (reason === undefined || reason === "VERSE_NOT_FOUND") return end("fixed_replies");
    if (reason.startsWith("REJECTED_") || reason === "GUIDANCE_WITHHELD") return end("answers_rejected", false, reason);
    // The visitor's own hourly limit, or a few seconds of crowding, is not a fault.
    if (reason === "TURN_LIMIT") return end("refused_limit");
    if (reason === "BUSY") return end("paused");
    if (reason === "BUDGET_EXHAUSTED") return end("paused", false, reason);
    return end("failed", false, reason);
  }

  private async record(result: TallyResult): Promise<void> {
    if (this.recorded) return;
    this.recorded = true;
    const nowMs = this.nowMs();
    const work = Promise.allSettled([
      this.health.addCounts(utcDayString(nowMs), result.metrics),
      result.failure ? this.health.addFailure(Math.floor(nowMs / 1000), result.failure) : undefined,
      result.answered !== undefined ? this.health.addAnswerResult(result.answered) : undefined,
    ]);
    if (this.waitUntil) this.waitUntil(work);
    else await work;
  }
}

interface TallyResult {
  metrics: CountMetric[];
  /** Set only when an AI answer was due. */
  answered?: boolean;
  failure?: FailureRecord;
}

const VERDICTS = new Set([
  "MISSING_EVIDENCE",
  "UNKNOWN_CITATION",
  "QUOTATION_MISMATCH",
  "SOURCE_ATTRIBUTION_MISMATCH",
  "COMMENTARY_ATTRIBUTION_MISMATCH",
  "UNSUPPORTED",
  "WRONG_LANGUAGE",
  "GENDERED_SELF",
  "OVERCERTAIN",
  "CONTRADICTED",
  "UNLISTED_CLAIM",
  "UNSAFE_OUTPUT",
  "NOTHING_USABLE",
]);

export function failureRoute(path: string): FailureRoute {
  if (path === "/api/chat") return "chat";
  if (path === "/api/verses/search") return "search";
  if (path === "/api/verses/report") return "other";
  if (path.startsWith("/api/verses/")) return "verse";
  if (path.startsWith("/api/browse/")) return "browse";
  if (path === "/api/feedback") return "feedback";
  return "other";
}
