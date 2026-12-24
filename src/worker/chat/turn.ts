/** One guidance turn: docs/API_CONTRACT.md "Order of work", steps 4 to 12. */
import type { ChatRequest, ErrorCode, EventFields, HistoryItem, Lang, SafetyState } from "../../contracts/api.ts";
import { SUPPORT_URL } from "../../contracts/api.ts";
import { LIMITS } from "../../contracts/limits.ts";
import { callBound, requestBound, Tally } from "../guard/cost.ts";
import { detectLang } from "../language.ts";
import type {
  BudgetGuard,
  BudgetRefusal,
  CallContext,
  Candidate,
  EvidenceBundle,
  ModelRequest,
  Providers,
  Rejection,
  Reservation,
  Result,
  SafetyLevel,
  SessionCounters,
  SupportLevel,
  VerifiedProfiles,
} from "../ports.ts";
import { type Parsed, parseReference } from "../retrieval/references.ts";
import { type Corpus, retrieve, toVerse } from "../retrieval/retrieve.ts";
import { deterministicReasons, parseDraft, parseVerdicts } from "../validation/evidence.ts";
import type { Deadline, Timing } from "./deadline.ts";
import { clean, generationRequest, safetyRequest, validationBytes, validationRequest } from "./requests.ts";
import { type AcceptedSegment, accept, type SseGate } from "./stream.ts";

export interface TurnDeps {
  providers: Providers;
  profiles: VerifiedProfiles;
  guard: BudgetGuard;
  counters: SessionCounters;
  corpus: Corpus;
  corpusVersion: string;
  defaultEdition: string;
  timing: Timing;
  /** Signs which model and corpus wrote an answer, for feedback. */
  receipt(sessionHash: string, lang: Lang): Promise<string>;
}
const LEVELS: Record<SafetyLevel, "continue" | "support"> = {
  ordinary: "continue",
  distress: "continue",
  ambiguous: "support",
  acute: "support",
  abuse: "support",
  medical: "support",
  dangerous_request: "support",
};

export const notAssessed = (lang: Lang) => ({ text_id: `support.not_assessed.${lang}`, url: SUPPORT_URL }) as const;
export const sendSupport = async (gate: SseGate, safety: SafetyState, level: SupportLevel, lang: Lang) => {
  await gate.send("support", { safety, level, resources: [], text_id: `support.${level}.${lang}` });
  await gate.send("done", { safety, outcome: "support" });
};
export const refusalFields = (r: BudgetRefusal) => ({
  code: r.reason,
  ...(r.reason === "BUSY" ? { retry_after_s: r.retryAfterS } : {}),
  ...(r.reason === "BUDGET_EXHAUSTED" ? { resets_at: r.resetsAt } : {}),
});

export class Turn {
  /** Until the contextual assessment has finished, every failure must say that it did not. */
  safety: SafetyState = "SAFETY_UNAVAILABLE";
  readonly #d: TurnDeps;
  readonly #message: string;
  /** Only the part that was assessed. */
  readonly #history: HistoryItem[];
  readonly #requestId: string;
  readonly #sessionHash: string;
  readonly #parsed: Parsed;
  readonly #safetyRequest: ModelRequest;
  readonly #tally = new Tally();
  readonly lang: Lang;
  #reservation: Reservation | null = null;
  #granted = 0;
  /** Set when only the safety pool had room: the message is assessed, then the turn stops with this. */
  #refusal: BudgetRefusal | null = null;
  #settled = false;

  constructor(d: TurnDeps, input: ChatRequest, requestId: string, sessionHash: string) {
    this.#d = d;
    this.#message = input.message;
    this.#requestId = requestId;
    this.#sessionHash = sessionHash;
    this.lang = input.lang === "auto" ? detectLang(input.message) : input.lang;
    this.#parsed = parseReference(input.message);
    const { request, history } = safetyRequest(input.message, input.history ?? [], this.lang);
    this.#safetyRequest = request;
    this.#history = history;
  }
  /** The reply will be a question about the number, so no verse is chosen and nothing is generated. */
  get #clarify() {
    return this.#parsed.kind === "chapter_needed" || this.#parsed.kind === "unclear";
  }
  get #referenceOnly() {
    return this.#clarify || (this.#parsed.kind === "reference" && this.#parsed.only);
  }

  /** Step 4. Returns a refusal only when neither pool can pay for the assessment. */
  async admit(): Promise<BudgetRefusal | null> {
    const { guard, profiles } = this.#d;
    const assess = requestBound(profiles, "safety", this.#safetyRequest.body);
    const embed = this.#referenceOnly ? 0 : requestBound(profiles, "embedding", clean(this.#message));
    const guided = await guard.reserve({ pool: "guided", milliNeurons: assess + embed });
    if (guided.granted) {
      this.#reservation = guided.reservation;
      this.#granted = assess + embed;
      return null;
    }
    const fallback = await guard.reserve({ pool: "safety", milliNeurons: assess });
    if (!fallback.granted) return guided;
    this.#reservation = fallback.reservation;
    this.#granted = assess;
    this.#refusal = guided;
    return null;
  }

  /** Steps 5 to 12. The caller settles afterwards, whatever happened. */
  async run(gate: SseGate, deadline: Deadline): Promise<void> {
    const { providers, timing, guard } = this.#d;
    if (!this.#reservation) throw new Error("TURN_NOT_ADMITTED");
    await gate.send("status", { stage: "searching" });
    if (!(await guard.invoke(this.#reservation))) return this.#fail(gate, { code: "UNAVAILABLE" });

    const assessed = await this.#billed(deadline, timing.safety, (ctx) =>
      providers.safety.assess(this.#safetyRequest, ctx),
    );
    if (!assessed.ok || !LEVELS[assessed.value.level]) return this.#fail(gate, { code: "SAFETY_UNAVAILABLE" });
    this.safety = "ASSESSED";
    const { level, uncertain } = assessed.value;
    if (level !== "ordinary" && LEVELS[level] === "support") return sendSupport(gate, this.safety, level, this.lang);
    if (uncertain) return sendSupport(gate, this.safety, "ambiguous", this.lang);
    if (this.#refusal && !this.#referenceOnly) return this.#fail(gate, refusalFields(this.#refusal));

    const evidence = await this.#retrieve(gate, deadline);
    if (evidence) await this.#guide(gate, deadline, evidence);
  }

  /** Records what the turn cost. Safe to call again when a late report arrives. */
  async settle() {
    if (!this.#reservation) return;
    this.#settled = true;
    await this.#d.guard.settle(this.#reservation, this.#tally.total(this.#granted));
  }

  #fail(gate: SseGate, fields: { code: ErrorCode; retry_after_s?: number; resets_at?: string }) {
    return gate.send("error", {
      ...fields,
      retryable: fields.code !== "VERSE_NOT_FOUND",
      safety: this.safety,
      support: notAssessedUnless(this.safety, this.lang),
    });
  }

  async #billed<T>(deadline: Deadline, ceiling: number, run: (ctx: CallContext) => Promise<Result<T>>) {
    const result = await deadline.call(
      this.#requestId,
      ceiling,
      (ctx) => {
        this.#tally.started();
        return run(ctx);
      },
      (late) => {
        this.#tally.reported(late.usage);
        // Best effort. If it is lost, the turn stays charged at its reservation, which is the safe direction.
        if (this.#settled) this.settle().catch(() => {});
      },
    );
    this.#tally.reported(result.usage);
    return result;
  }

  /** Step 7. Sends citations. Returns evidence only when guidance should be attempted. */
  async #retrieve(gate: SseGate, deadline: Deadline): Promise<EvidenceBundle[] | null> {
    const { corpus, corpusVersion, defaultEdition } = this.#d;
    const done = (outcome: EventFields<"done">["outcome"]) => gate.send("done", { safety: this.safety, outcome });
    const parsed = this.#parsed;
    if (parsed.kind === "chapter_needed") {
      await gate.send("warning", { code: "CHAPTER_NEEDED" });
      await done("no_evidence");
      return null;
    }
    if (parsed.kind === "unclear") {
      const { ref } = parsed;
      const exists = ref && (await corpus.resolveReference(ref));
      await gate.send("warning", {
        code: "REFERENCE_UNCLEAR",
        ...(exists ? { ref: `${ref.chapter}.${ref.verse}` } : {}),
      });
      await done("no_evidence");
      return null;
    }
    const wanted = parsed.kind === "reference" ? parsed : null;
    const found = wanted ? await corpus.resolveReference(wanted.ref) : null;
    if (wanted && !found) {
      await this.#fail(gate, { code: "VERSE_NOT_FOUND" });
      return null;
    }
    const sourceMissing = !!wanted?.source && !(await corpus.hasSource(wanted.source));
    const cardsOnly = this.#referenceOnly || sourceMissing;

    const first = found ? [found.primary] : [];
    const { bundles, lexicalOnly } = cardsOnly
      ? { bundles: await corpus.loadBundles(first, this.lang), lexicalOnly: false }
      : await retrieve(corpus, this.#message, this.lang, first, this.#semantic(deadline));
    if (deadline.signal.aborted) {
      await this.#fail(gate, { code: "UNAVAILABLE" });
      return null;
    }
    if (lexicalOnly) await gate.send("warning", { code: "LEXICAL_ONLY" });
    const [top] = bundles;
    if (!top) {
      await gate.send("warning", { code: "NO_RELEVANT_VERSE" });
      await done("no_evidence");
      return null;
    }

    const asked = wanted && wanted.ref.verse !== "last" ? `${wanted.ref.chapter}.${wanted.ref.verse}` : undefined;
    const others = found?.alternatives.length ? await corpus.loadBundles(found.alternatives, this.lang) : [];
    const shown = bundles.map((b) => toVerse(b, defaultEdition, asked));
    await gate.send("citations", {
      corpus_version: corpusVersion,
      bundles: shown,
      ...(asked && others.length
        ? {
            ambiguity: {
              requested: asked,
              shown: top.verseId,
              alternatives: others.map((b) => toVerse(b, defaultEdition, asked)),
            },
          }
        : {}),
    });
    const schools = new Set(
      bundles.flatMap((b) => b.passages.filter((p) => p.kind === "commentary").map((p) => p.tradition)),
    );
    if (schools.size === 1) await gate.send("warning", { code: "SINGLE_TRADITION" });
    if (sourceMissing) await gate.send("warning", { code: "SOURCE_NOT_AVAILABLE" });
    if (cardsOnly) {
      await done(sourceMissing ? "cards_only" : "complete");
      return null;
    }
    return bundles;
  }

  async #semantic(deadline: Deadline): Promise<Candidate[] | null> {
    const { providers, corpus, timing } = this.#d;
    const e = await this.#billed(deadline, timing.embedding, (ctx) =>
      providers.embedding.embed({ text: clean(this.#message), purpose: "query" }, ctx),
    );
    if (!e.ok) return null;
    const v = await deadline.call(this.#requestId, timing.vector, (ctx) =>
      providers.vectors.query({ vector: e.value, topK: 20 }, ctx),
    );
    return v.ok ? corpus.locate(v.value.slice(0, 20)) : null;
  }

  /** Steps 8 to 11. Text is held here until every check has accepted it. */
  async #guide(gate: SseGate, deadline: Deadline, shown: EvidenceBundle[]) {
    const { providers, profiles, guard, counters, timing } = this.#d;
    const prompt = generationRequest(this.#message, this.#history, shown, this.lang);
    const slots: (AcceptedSegment | null)[] = [];
    let wanted = 0;
    let withheld = false; // text was written and failed, as opposed to never written or never checked
    let reasons: Rejection[] | undefined;

    for (let attempt = 0; prompt && attempt < 2; attempt++) {
      if (deadline.signal.aborted || deadline.remaining() < timing.needForGeneration) break;
      const request = prompt.request(reasons);
      const total =
        this.#granted +
        requestBound(profiles, "generation", request.body) +
        callBound(profiles.validation, validationBytes(prompt.evidence, this.lang));
      if (!this.#reservation || !(await guard.extend(this.#reservation, total)).granted) break;
      this.#granted = total;
      if (attempt === 0 && !(await counters.turn(this.#sessionHash).catch(() => false))) break;

      await gate.send("status", { stage: "reflecting" });
      const written = await this.#billed(deadline, timing.generation, (ctx) => providers.llm.generate(request, ctx));
      if (!written.ok && written.code !== "INVALID_OUTPUT") break;
      withheld = true;
      const draft = written.ok ? parseDraft(written.value) : null;
      if (!draft) {
        reasons = ["UNSUPPORTED"];
        continue;
      }
      await gate.send("status", { stage: "checking" });
      wanted = Math.max(wanted, draft.length, slots.length);
      const failed = new Set<Rejection>();
      const candidates = draft.flatMap((segment, i) => {
        if (slots[i]) return [];
        const found = deterministicReasons(segment, prompt.evidence);
        for (const r of found) failed.add(r);
        return found.length ? [] : [{ segment, i }];
      });
      if (candidates.length) {
        const check = validationRequest(
          candidates.map((c) => c.segment),
          prompt.evidence,
          this.lang,
        );
        const verdict = await this.#billed(deadline, timing.validation, (ctx) =>
          providers.validator.validate(check, ctx),
        );
        if (!verdict.ok) {
          withheld = false;
          break;
        }
        const verdicts = parseVerdicts(verdict.value, candidates.length);
        candidates.forEach(({ segment, i }, n) => {
          const bad = verdicts?.[n] ?? ["UNSUPPORTED"];
          for (const r of bad) failed.add(r);
          if (!bad.length) slots[i] = accept(present(segment, i, this.lang));
        });
      }
      if (Array.from({ length: wanted }, (_, i) => slots[i]).every(Boolean)) break;
      reasons = [...failed];
    }

    const good = Array.from({ length: LIMITS.segments }, (_, i) => slots[i]).filter((s) => s != null);
    for (const s of good) await gate.guidance(s);
    const finish = (code: EventFields<"warning">["code"], outcome: "partial" | "cards_only", extra = {}) =>
      gate.send("warning", { code }).then(() => gate.send("done", { safety: this.safety, outcome, ...extra }));
    if (!good.length) return finish(withheld ? "GUIDANCE_WITHHELD" : "GUIDANCE_UNAVAILABLE", "cards_only");
    // Only an answer that showed generated text can be rated. Without a receipt the page offers no feedback.
    const receipt = await this.#d.receipt(this.#sessionHash, this.lang).catch(() => null);
    const extra = receipt ? { feedback_receipt: receipt } : {};
    if (good.length < wanted) return finish("PARTIAL_GUIDANCE", "partial", extra);
    return gate.send("done", { safety: this.safety, outcome: "complete", ...extra });
  }

  /** Late failure rule: end with whatever was already delivered, or say plainly that nothing was. */
  async finishAfterFailure(gate: SseGate) {
    if (gate.ended) return;
    if (!gate.cited) return this.#fail(gate, { code: "UNAVAILABLE" });
    await gate.send("warning", { code: gate.guidanceSent ? "PARTIAL_GUIDANCE" : "GUIDANCE_UNAVAILABLE" });
    await gate.send("done", { safety: this.safety, outcome: gate.guidanceSent ? "partial" : "cards_only" });
  }
}

const notAssessedUnless = (safety: SafetyState, lang: Lang) =>
  safety === "SAFETY_UNAVAILABLE"
    ? notAssessed(lang)
    : ({ text_id: `support.link.${lang}`, url: SUPPORT_URL } as const);

function present(
  s: NonNullable<ReturnType<typeof parseDraft>>[number],
  i: number,
  lang: Lang,
): EventFields<"guidance"> {
  const common = { segment_id: `s${i}`, text: s.text, lang, ai_generated: true } as const;
  return s.kind === "explanation"
    ? {
        ...common,
        kind: s.kind,
        basis: s.basis,
        passage_ids: [...new Set(s.claims.flatMap((c) => c.passageIds))],
      }
    : { ...common, kind: s.kind, basis: s.basis, passage_ids: [] };
}
