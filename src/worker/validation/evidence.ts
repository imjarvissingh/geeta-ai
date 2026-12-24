/** docs/AI_BEHAVIOR.md "Evidence controls": the deterministic ones, and the schemas for untrusted model output. */
import * as z from "zod";
import { byteLength, LIMITS, REQUEST_BYTES } from "../../contracts/limits.ts";
import { type EvidenceBundle, REJECTIONS, type Rejection } from "../ports.ts";
import { mentionsVerse } from "../retrieval/references.ts";

const claim = z.strictObject({ text: z.string().min(1), passageIds: z.array(z.string()) });
/** Claims may be empty here so that a missing one is reported as MISSING_EVIDENCE, not as malformed output. */
const segment = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("explanation"),
    basis: z.enum(["scripture", "commentary", "synthesis"]),
    text: z.string().trim().min(1),
    claims: z.array(claim),
  }),
  z.strictObject({
    kind: z.enum(["reflection", "limitation"]),
    basis: z.literal("none"),
    text: z.string().trim().min(1),
    claims: z.array(claim).max(0),
  }),
]);
const Draft = z.strictObject({ segments: z.array(segment).min(1).max(LIMITS.segments) });
export type DraftSegment = z.infer<typeof segment>;

export function parseDraft(output: unknown): DraftSegment[] | null {
  const parsed = Draft.safeParse(output);
  if (!parsed.success || byteLength(JSON.stringify(parsed.data.segments)) > REQUEST_BYTES.draft) return null;
  return parsed.data.segments;
}

const Verdicts = z.strictObject({
  verdicts: z.array(
    z.strictObject({ index: z.int().min(0), accepted: z.boolean(), reasons: z.array(z.enum(REJECTIONS)) }),
  ),
});
/** One verdict per segment, in any order. Anything missing, repeated or contradictory counts as a rejection. */
export function parseVerdicts(output: unknown, count: number): Rejection[][] | null {
  const parsed = Verdicts.safeParse(output);
  if (!parsed.success) return null;
  return Array.from({ length: count }, (_, i) => {
    const own = parsed.data.verdicts.filter((v) => v.index === i);
    const v = own[0];
    if (own.length === 1 && v?.accepted && v.reasons.length === 0) return [];
    return v?.reasons.length ? v.reasons : ["UNSUPPORTED"];
  });
}

const squash = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();

/** Every style of quotation mark; a straight or curly apostrophe inside a word is not one. */
const QUOTED =
  /["“”„‟«»‹›]([^"“”„‟«»‹›]*)["“”„‟«»‹›]|[‘‚‛]([^‘‚‛]*?)[’‘](?![\p{L}\p{N}])|(?<![\p{L}\p{M}\p{N}])['’]([^'’]*(?:['’][\p{L}\p{N}][^'’]*)*)['’](?![\p{L}\p{N}])/gu;
/** Quoted passages. null stands for empty quotes or a mark with no partner, which cannot be checked. */
function quotations(text: string): (string | null)[] {
  const found = [...text.matchAll(QUOTED)].map((m) => (m[1] ?? m[2] ?? m[3] ?? "").trim() || null);
  return /["“”„‟«»‹›‘‚‛「」『』]|(?<![\p{L}\p{M}\p{N}])['’](?=\p{L})/u.test(text.replace(QUOTED, " "))
    ? [...found, null]
    : found;
}

export function deterministicReasons(seg: DraftSegment, evidence: EvidenceBundle[]): Rejection[] {
  const passages = new Map(evidence.flatMap((b) => b.passages.map((p) => [p.id, p] as const)));
  const cited = seg.claims.flatMap((c) => c.passageIds);
  const own = cited.flatMap((id) => passages.get(id) ?? []);
  const reasons = new Set<Rejection>();

  if (seg.kind === "explanation" && (!seg.claims.length || seg.claims.some((c) => !c.passageIds.length)))
    reasons.add("MISSING_EVIDENCE");
  if (own.length !== cited.length) reasons.add("UNKNOWN_CITATION");
  for (const quote of quotations(seg.text))
    if (quote === null || !own.some((p) => squash(p.text).includes(squash(quote)))) reasons.add("QUOTE_MISMATCH");
  // Naming a source is only allowed when a passage of that source is cited.
  for (const p of passages.values())
    if (seg.text.includes(p.attribution) && !own.some((o) => o.attribution === p.attribution))
      reasons.add("MISATTRIBUTED");
  if (seg.basis === "commentary" && !own.some((p) => p.kind === "commentary")) reasons.add("MISATTRIBUTED");
  // A reflection may not say what a verse says, so it may not name one.
  if (seg.kind !== "explanation" && mentionsVerse(seg.text)) reasons.add("UNSUPPORTED");
  return [...reasons];
}
