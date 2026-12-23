// DISPOSABLE G1-F experiment code. API_CONTRACT version 1: request schema, event schemas and the emission gate.
import * as z from "zod";
import { charCount, LIMITS } from "./domain.ts";

z.config({ jitless: true }); // Workers forbid eval, so measure the same path everywhere.

const text = (max: number) => z.string().refine((s) => charCount(s) <= max, "too long");
export const ChatRequest = z.strictObject({
  v: z.literal(1),
  message: text(LIMITS.messageChars).refine((s) => s.trim().length > 0, "empty"),
  lang: z.enum(["auto", "en", "hi", "hinglish"]),
  history: z
    .array(z.strictObject({ role: z.enum(["user", "assistant"]), text: z.string() }))
    .max(LIMITS.historyItems)
    .refine((h) => h.reduce((n, m) => n + charCount(m.text), 0) <= LIMITS.historyChars, "too long")
    .optional(),
  turnstile_token: z.string().max(2048).optional(),
});
export type ChatRequest = z.infer<typeof ChatRequest>;

export const Feedback = z.strictObject({
  v: z.literal(1),
  rating: z.enum(["helpful", "not_helpful"]),
  reason: z.enum(["wrong_verse", "unclear", "not_relevant", "tone", "language", "other"]).optional(),
  lang: z.enum(["en", "hi", "hinglish"]),
  corpus_version: z.string().regex(/^[a-z0-9.-]{1,32}$/),
  model_version: z.string().regex(/^[a-z0-9.-]{1,32}$/),
});

export const DraftOutput = z.strictObject({
  segments: z
    .array(
      z.strictObject({
        kind: z.enum(["explanation", "reflection", "limitation"]),
        text: z.string().min(1).max(4000),
        claims: z.array(z.strictObject({ text: z.string(), passageIds: z.array(z.string()).min(1) })),
      }),
    )
    .min(1)
    .max(LIMITS.segments),
});

const payloads = {
  status: z.strictObject({ stage: z.enum(["searching", "reflecting", "checking"]) }),
  citations: z.strictObject({
    corpus_version: z.string(),
    bundles: z.array(z.strictObject({ verse_id: z.string(), ref: z.string(), scheme: z.string() })).min(1),
    ambiguity: z
      .strictObject({ requested: z.string(), shown: z.string(), alternatives: z.array(z.string()) })
      .optional(),
  }),
  guidance: z.strictObject({
    segment_id: z.string(),
    kind: z.enum(["explanation", "reflection", "limitation"]),
    text: z.string(),
    passage_ids: z.array(z.string()),
    lang: z.string(),
    ai_generated: z.literal(true),
  }),
  support: z.strictObject({ level: z.string(), resources: z.array(z.string()), text_id: z.string() }),
  warning: z.strictObject({
    code: z.enum(["LEXICAL_ONLY", "GUIDANCE_WITHHELD", "PARTIAL_GUIDANCE", "SINGLE_TRADITION", "NO_RELEVANT_VERSE"]),
  }),
  error: z.strictObject({ code: z.string(), retryable: z.boolean() }),
  done: z.strictObject({ outcome: z.enum(["complete", "partial", "support", "cards_only", "no_evidence"]) }),
};
export type EventName = keyof typeof payloads;
type Payload<E extends EventName> = z.infer<(typeof payloads)[E]>;

const ACCEPTED: unique symbol = Symbol("accepted");
export interface AcceptedSegment {
  readonly [ACCEPTED]: true;
  readonly payload: Payload<"guidance">;
}
const accepted = new WeakSet<object>();
/** Only validation code calls this. The gate refuses any object that did not come from here. */
export function accept(payload: Payload<"guidance">): AcceptedSegment {
  const s = Object.freeze({ [ACCEPTED]: true as const, payload: Object.freeze({ ...payload }) });
  accepted.add(s);
  return s;
}

/** The single place where bytes enter the response. Enforces the stream rules at run time. */
export class SseGate {
  seq = 0;
  readonly log: string[] = [];
  readonly refused: string[] = [];
  #ended = false;
  #cited = false;
  #support = false;
  #guidance = 0;
  readonly #write: (chunk: string) => Promise<void>;
  readonly #requestId: string;
  constructor(requestId: string, write: (chunk: string) => Promise<void>) {
    this.#requestId = requestId;
    this.#write = write;
  }
  get guidanceSent() {
    return this.#guidance;
  }
  get ended() {
    return this.#ended;
  }
  #refuse(why: string): never {
    this.refused.push(why);
    throw new Error(`GATE_${why}`);
  }
  async send<E extends Exclude<EventName, "guidance">>(event: E, data: Payload<E>) {
    // Added after the first run: the type system alone let a cast send guidance through here (evidence/gate-first-run.json).
    if ((event as string) === "guidance") this.#refuse("UNVALIDATED");
    if (this.#ended) this.#refuse("AFTER_TERMINAL");
    if (event === "citations" && (this.#cited || this.#guidance)) this.#refuse("CITATIONS_ORDER");
    if (event === "support" && this.#support) this.#refuse("SECOND_SUPPORT");
    await this.#emit(event, data);
    if (event === "citations") this.#cited = true;
    if (event === "support") this.#support = true;
  }
  async guidance(segment: AcceptedSegment) {
    if (typeof segment !== "object" || segment === null || !accepted.has(segment)) this.#refuse("UNVALIDATED");
    if (this.#ended) this.#refuse("AFTER_TERMINAL");
    if (!this.#cited) this.#refuse("BEFORE_CITATIONS");
    if (this.#support) this.#refuse("AFTER_SUPPORT");
    if (this.#guidance >= LIMITS.segments) this.#refuse("TOO_MANY");
    await this.#emit("guidance", segment.payload);
    this.#guidance++;
  }
  async #emit(event: EventName, data: unknown) {
    const body = payloads[event].parse(data) as object;
    if (event === "done" || event === "error") this.#ended = true;
    const seq = ++this.seq;
    this.log.push(event);
    const json = JSON.stringify({ v: 1, request_id: this.#requestId, seq, ...body });
    await this.#write(`event: ${event}\nid: ${seq}\ndata: ${json}\n\n`);
  }
  heartbeat() {
    return this.#ended ? Promise.resolve() : this.#write(": hb\n\n");
  }
}
