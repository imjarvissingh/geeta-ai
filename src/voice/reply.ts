// Geeta AI — Puts a reply in Krishna's voice together (docs/KRISHNA_VOICE.md)
// Every word was written ahead: the verse line in lines.ts, the first line and the step in situations.ts. No model writes here.
import type { ChatHistoryItem, DraftSegment, LangCode, VerseBundle } from "../shared/types.js";
import { MATTERS } from "./counsel.js";
import { refOf, VERSE_LINES } from "./lines.js";
import { QUESTION_STEPS, type Situation } from "./situations.js";
import { isVoiceVerse } from "./verses.js";

/**
 * Nothing is shown twice in one chat while something else is left. The browser keeps the last turns and sends them, and that
 * is all this looks at. With no situation, or one used up, the verse line stands with a general step and no first line.
 */
export function writtenReply(params: {
  lang: LangCode;
  /** The lines that fit, on the verse that is on screen. */
  lines: string[];
  bundles: VerseBundle[];
  matter?: string;
  situation?: Situation;
  message: string;
  history: ChatHistoryItem[];
}): DraftSegment[] {
  const { lang, matter = "", situation } = params;
  const said = params.history.filter((h) => h.role === "assistant").map((h) => h.text.replace(/\s+/g, " ")).join("\n");
  const isNew = (text: string) => !said.includes(text);
  // The message decides between those left.
  let sum = 0;
  for (const ch of params.message) sum = (sum + ch.codePointAt(0)!) % 9973;
  const oneOf = <T>(left: readonly T[]): T | undefined => left[sum % (left.length || 1)];

  const lineId = params.lines.find((id) => isNew(VERSE_LINES[id]![lang])) ?? params.lines[0]!;
  const passageIds = params.bundles.find((b) => b.ref === refOf(lineId) && isVoiceVerse(b))?.translations.map((t) => t.id) ?? [];
  if (!passageIds.length) return [];

  let [opening, step] = oneOf((situation?.says[lang] ?? []).filter((pair) => pair.every((text) => !text || isNew(text)))) ?? [];
  if (!opening) {
    const general = Object.hasOwn(QUESTION_STEPS, matter) ? QUESTION_STEPS[matter]![lang] : Object.hasOwn(MATTERS, matter) ? [MATTERS[matter]!.step[lang]] : [];
    step = oneOf(general.filter(isNew));
  }

  const own = (segment_id: string, text: string): DraftSegment => ({ segment_id, kind: "reflection", basis: "none", text, claims: [], passage_ids: [], lang });
  const line = VERSE_LINES[lineId]![lang];
  return [
    ...(opening ? [own("opening", opening)] : []),
    { segment_id: "verse", kind: "explanation", basis: "scripture", text: line, claims: [{ statement: line, passage_ids: passageIds }], passage_ids: passageIds, lang },
    ...(step ? [own("step", step)] : []),
  ];
}
