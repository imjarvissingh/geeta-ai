import { words } from "../language.ts";
import type { Candidate } from "../ports.ts";

const MAX_TOKENS = 12;
/** Reviewed list from docs/DATA_MODEL.md. There is no stop-word list. */
const NEGATIONS = new Set(
  "not no never nor cannot without नहीं मत न ना बिना nahi nahin mat bina".split(" ").map((w) => w.normalize("NFC")),
);

/** Each token is quoted and the result is bound as one parameter, so input cannot become an operator. */
export function ftsQuery(text: string): string {
  const tokens = [...new Set(words(text))];
  let kept = tokens;
  if (tokens.length > MAX_TOKENS) {
    const negations = tokens.filter((t) => NEGATIONS.has(t)).slice(0, MAX_TOKENS);
    const rest = tokens.filter((t) => !NEGATIONS.has(t)).slice(0, MAX_TOKENS - negations.length);
    const chosen = new Set([...negations, ...rest]);
    kept = tokens.filter((t) => chosen.has(t));
  }
  return kept.map((t) => `"${t}"`).join(" OR ");
}

export interface Fused {
  verseId: string;
  seq: number;
  score: number;
  signals: number;
}
/** Reciprocal rank fusion: best rank per verse in each list. Ties by number of signals, then reading order. */
export function fuse(lists: Candidate[][]): Fused[] {
  const out = new Map<string, Fused>();
  for (const list of lists) {
    const seen = new Set<string>();
    for (const c of list) {
      if (seen.has(c.verseId)) continue;
      seen.add(c.verseId);
      const e = out.get(c.verseId) ?? { verseId: c.verseId, seq: c.seq, score: 0, signals: 0 };
      e.score += 1 / (60 + seen.size);
      e.signals++;
      out.set(c.verseId, e);
    }
  }
  return [...out.values()].sort(byRank);
}
export const byRank = (a: Fused, b: Fused) => b.score - a.score || b.signals - a.signals || a.seq - b.seq;

/** At most two adjacent verses, so one passage cannot fill the answer. */
export function diverse(ranked: Fused[], limit: number): Fused[] {
  const picked: Fused[] = [];
  const has = (seq: number) => picked.some((p) => p.seq === seq);
  for (const c of ranked) {
    if (picked.length === limit) break;
    const s = c.seq;
    if (!((has(s - 1) && has(s - 2)) || (has(s + 1) && has(s + 2)) || (has(s - 1) && has(s + 1)))) picked.push(c);
  }
  return picked;
}
