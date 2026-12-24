import { useEffect, useRef } from "react";
import { SUPPORT_URL, type VerseBundle } from "../contracts/api.ts";
import { canRetry, type TurnView } from "./chat.ts";
import { Feedback } from "./Feedback.tsx";
import { clock, htmlLang, type Text } from "./text.ts";

type Passage = VerseBundle["passages"][number];
function PassageText({ p, t }: { p: Passage; t: Text }) {
  return (
    <div className="mt-3">
      <p className="text-soft text-sm">
        {t[p.kind]} · {p.attribution}
        {p.tradition ? ` · ${p.tradition}` : ""}
      </p>
      <p lang={htmlLang(p.lang)}>{p.text}</p>
    </div>
  );
}

export function VerseCard({
  verse,
  t,
  heading: Heading = "h4",
}: {
  verse: VerseBundle;
  t: Text;
  heading?: "h3" | "h4";
}) {
  const main = verse.passages.filter((p) => p.kind !== "commentary");
  const notes = verse.passages.filter((p) => p.kind === "commentary");
  return (
    <article className="rounded border border-line bg-card p-4" data-verse={verse.verse_id}>
      <Heading className="font-semibold">
        {t.verse} {verse.ref}{" "}
        <span className="font-normal text-soft text-sm">
          ({t.scheme} {verse.scheme}
          {verse.also.map((a) => `; ${t.also} ${a.ref} (${a.scheme})`)})
        </span>
      </Heading>
      {main.map((p) => (
        <PassageText key={p.id} p={p} t={t} />
      ))}
      {notes.length > 0 && (
        <details className="mt-3">
          <summary className="min-h-11 cursor-pointer py-2 text-accent underline">{t.commentary}</summary>
          {notes.map((p) => (
            <PassageText key={p.id} p={p} t={t} />
          ))}
        </details>
      )}
    </article>
  );
}

function cause(turn: TurnView, t: Text): string | null {
  const e = turn.error;
  if (turn.safety === "OFFLINE") return t.offline;
  if (turn.ending === "refresh") return t.refresh;
  if (turn.ending === "stopped") return t.stopped;
  if (turn.ending === "unreachable") return t.unreachable;
  if (turn.ending === "interrupted") return t.interrupted;
  switch (e?.code) {
    case undefined:
    case "SAFETY_UNAVAILABLE":
      return null; // the "not assessed" text already says it
    case "VERIFICATION_REQUIRED":
      return t.verify;
    case "BUSY":
      return t.busy;
    case "BUDGET_EXHAUSTED":
      return e?.resets_at ? `${t.budget} ${clock(Date.parse(e.resets_at), t)}` : t.down;
    case "RATE_LIMITED":
      return `${t.limited} ${clock((turn.endedAt ?? 0) + (e?.retry_after_s ?? 60) * 1000, t)}`;
    case "VERSE_NOT_FOUND":
      return t.missing;
    case "INVALID_INPUT":
    case "PAYLOAD_TOO_LARGE":
      return t.invalid;
    default:
      return t.down;
  }
}
const WARNINGS = {
  LEXICAL_ONLY: "lexical",
  GUIDANCE_WITHHELD: "withheld",
  GUIDANCE_UNAVAILABLE: "unavailable",
  PARTIAL_GUIDANCE: "partial",
  SINGLE_TRADITION: "single",
  NO_RELEVANT_VERSE: "none",
  CHAPTER_NEEDED: "chapter",
  SOURCE_NOT_AVAILABLE: "source",
  REFERENCE_UNCLEAR: "unclear",
} as const satisfies Record<TurnView["warnings"][number], keyof Text>;

export interface Actions {
  verify(): void;
  retry(): void;
  show(ref: string): void;
  /** Until this passes, trying again would only be refused. */
  waiting: boolean;
}
/** `actions` is given for the newest turn only, once it has ended. */
export function Answer({ turn, t, actions }: { turn: TurnView; t: Text; actions: Actions | null }) {
  const top = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const supported = !!turn.support;
  useEffect(() => {
    if (supported) heading.current?.focus();
  }, [supported]);
  // Once per turn, when the visitor sends it. Later changes never move the page under someone who is reading.
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
    // The button that started this attempt left with the old one. Focus must not fall back to the top of the page.
    if (document.activeElement === document.body) top.current?.focus({ preventScroll: true });
  }, []);
  const why = cause(turn, t);
  const unchecked = turn.safety === "SAFETY_UNAVAILABLE" || turn.safety === "OFFLINE";
  return (
    <section
      ref={top}
      tabIndex={-1}
      className="space-y-4 border-line border-t pt-4"
      aria-busy={!turn.ending}
      data-safety={turn.safety}
      data-ending={turn.ending}
      data-outcome={turn.outcome}
      data-code={turn.error?.code}
    >
      <h2 className="text-soft text-sm">{t.you}</h2>
      <p className="whitespace-pre-wrap break-words">{turn.message}</p>
      {!turn.ending && <p className="text-soft">{t[turn.stage]}…</p>}

      {turn.support && (
        <div className="rounded border-2 border-accent bg-card p-4">
          <h3 ref={heading} tabIndex={-1}>
            {t.supportTitle}
          </h3>
          <p>{t.supportBody}</p>
          <a href={SUPPORT_URL}>{t.support}</a>
        </div>
      )}
      {(unchecked || why) && (
        <div className="rounded border-2 border-accent bg-card p-4" data-testid="problem">
          {unchecked && <p data-testid="not-assessed">{t.notAssessed}</p>}
          {why && <p>{why}</p>}
          <a href={SUPPORT_URL}>{t.support}</a>
          {actions && turn.error?.code === "VERIFICATION_REQUIRED" && (
            <p className="mt-3">
              <button type="button" onClick={actions.verify}>
                {t.verifyButton}
              </button>
            </p>
          )}
          {actions && canRetry(turn) && (
            <p className="mt-3">
              <button type="button" disabled={actions.waiting} onClick={actions.retry}>
                {t.retry}
              </button>
            </p>
          )}
        </div>
      )}

      {turn.citations && (
        <div className="space-y-3">
          <h3>{t.verses}</h3>
          {turn.citations.bundles.map((b) => (
            <VerseCard key={b.verse_id} verse={b} t={t} />
          ))}
          {turn.citations.ambiguity && (
            <div data-testid="ambiguity" className="space-y-3">
              <p>{t.ambiguous}</p>
              {turn.citations.ambiguity.alternatives.map((b) => (
                <VerseCard key={b.verse_id} verse={b} t={t} />
              ))}
            </div>
          )}
        </div>
      )}
      {turn.guidance.map((g) => (
        <div key={g.segment_id} data-testid="guidance">
          <p className="text-soft text-sm">
            {t.ai} · {t[g.kind]}
          </p>
          <p lang={htmlLang(g.lang)} className="whitespace-pre-wrap">
            {g.text}
          </p>
        </div>
      ))}
      {turn.warnings.map((w) => (
        <p key={w} data-warning={w}>
          {t[WARNINGS[w]]}
        </p>
      ))}
      {actions && turn.suggested && (
        <p>
          <button type="button" onClick={() => turn.suggested && actions.show(turn.suggested)}>
            {t.open} {turn.suggested}
          </button>
        </p>
      )}
      {turn.receipt && <Feedback id={`feedback-${turn.id}`} receipt={turn.receipt} t={t} />}
    </section>
  );
}
