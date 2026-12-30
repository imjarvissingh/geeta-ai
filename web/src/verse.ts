// Geeta AI — a verse of the Gita: the real words, who speaks them, their meaning and where they come from.
// Only stored text goes in here, set in the book's own lettering. AI words never do.
import { quoteNoteFor } from "../../src/shared/quoted-speech.js";
import type { VerseBundle } from "../../src/shared/types.js";
import { say, SPEAKERS } from "./copy.js";
import { add, button, el, reading, t, tag } from "./dom.js";
import { fillHindi } from "./hindi.js";

/** Stored passages carry zero-width marks and stray spaces before commas. Every letter stays as it is. */
export function tidy(text: string): string {
  return text.replace(/[\u200b\ufeff]/g, "").replace(/\s+/g, " ").replace(/ ([,;:.!?])/g, "$1").trim();
}

/** The Sanskrit as it is chanted: one line to each half verse, the speaker's line apart. */
export function sanskritLines(text: string): { text: string; speaker: boolean }[] {
  return (tidy(text).match(/[^।॥]+[।॥]?(?:\s*[०-९\d]+\s*॥)?/g) ?? [tidy(text)])
    // The closing stroke and the verse number stay with the last word.
    .map((line) => line.trim().replace(/ (?=[।॥०-९])/g, "\u00a0"))
    .filter(Boolean)
    .map((line) => ({ text: line, speaker: /उवाच[\s\u00a0]*।?$/.test(line) }));
}

/** Krishna says what others hold in these, and quoted-speech.ts has no note for them: 2.42, 3.10, 16.8 and 18.3. */
const RETOLD = new Set(["BG-02-42", "BG-03-10", "BG-16-08", "BG-18-03"]);

export function speakerLine(verseId: string, speaker: string | null): string | null {
  if (!speaker) return null;
  const quoted = quoteNoteFor(verseId);
  if (speaker !== "Krishna" || quoted) return `${t("spokenBy")} ${SPEAKERS[speaker]?.[reading.lang] ?? speaker}`;
  return RETOLD.has(verseId) ? t("krishnaQuotes") : t("krishnaSays");
}

export function fold(title: string, ...inside: HTMLElement[]): HTMLDetailsElement {
  const d = el("details");
  d.appendChild(el("summary", "", title));
  add(d, ...inside);
  return d;
}

function english(bundle: VerseBundle): HTMLElement[] {
  return bundle.translations.flatMap((tr) => {
    const p = el("p", "mean", tidy(tr.text));
    p.lang = tr.lang;
    const year = tr.published_year ? `, ${tr.published_year}` : "";
    return [p, el("p", "src", `${t("englishBy")} ${tr.translator ?? tr.author}${year}`)];
  });
}

/**
 * Printed books number chapter 13 in two ways: some count Arjuna's opening question as 13.1, and others leave it out.
 * The record's own note says so in the words of editors, so readers get this instead.
 */
function numberNote(bundle: VerseBundle): string | null {
  if (!bundle.variant_note || bundle.chapter !== 13) return null;
  if (bundle.scheme === "ch13-34") return t("numberAlso").replace("{ref}", `13.${bundle.verse_no + 1}`);
  return bundle.verse_no === 1 ? t("numberLeftOut") : t("numberAlso").replace("{ref}", `13.${bundle.verse_no - 1}`);
}

export interface VerseActions {
  card?: () => void;
  ask?: () => void;
}

export function renderVerse(bundle: VerseBundle, actions: VerseActions = {}): HTMLElement {
  const verse = el("article", "verse");
  verse.setAttribute("aria-label", `${t("gita")} ${bundle.ref}`);

  const who = speakerLine(bundle.verse_id, bundle.speaker);
  verse.appendChild(el("p", "who", [`${t("gita")} ${bundle.ref}`, who].filter(Boolean).join(" · ")));
  const quote = quoteNoteFor(bundle.verse_id);
  if (quote) {
    const note = el("p", "quote", quote[reading.lang]);
    note.lang = tag(reading.lang);
    verse.appendChild(note);
  }

  if (bundle.sanskrit) {
    const p = el("p", "sa");
    p.lang = "sa";
    for (const line of sanskritLines(bundle.sanskrit.text)) p.appendChild(el("span", line.speaker ? "uvacha" : "", line.text));
    verse.appendChild(p);
  }
  if (bundle.transliteration) verse.appendChild(el("p", "src", tidy(bundle.transliteration.text)));

  // The reader's own language first; the other one is a tap away.
  if (reading.lang === "hi") {
    const slot = el("div");
    slot.appendChild(el("p", "src", t("loading")));
    const englishFold = fold(t("seeEnglish"), ...english(bundle));
    add(verse, slot, englishFold);
    void fillHindi(slot, bundle.verse_id).then((found) => {
      if (!found) englishFold.open = true;
    });
  } else {
    add(verse, ...english(bundle));
    const slot = el("div");
    const hindiFold = fold(t("seeHindi"), slot);
    hindiFold.addEventListener("toggle", () => {
      if (hindiFold.open && !slot.hasChildNodes()) void fillHindi(slot, bundle.verse_id);
    });
    verse.appendChild(hindiFold);
  }

  const number = numberNote(bundle);
  if (number) verse.appendChild(fold(t("numbering"), el("p", "", number)));
  if (bundle.commentaries.length > 0) {
    verse.appendChild(
      fold(
        `${t("commentary")} (${bundle.commentaries.length})`,
        ...bundle.commentaries.flatMap((c) => [
          el("p", "who", [c.tradition, c.author, c.translator && `tr. ${c.translator}`].filter(Boolean).join(" · ")),
          el("p", "", tidy(c.text)),
        ])
      )
    );
  }

  const act = el("div", "links");
  if (actions.ask) act.appendChild(button("btn", t("askAbout"), actions.ask));
  if (actions.card) act.appendChild(button("btn", t("makeCard"), actions.card));
  if (act.hasChildNodes()) verse.appendChild(act);
  return verse;
}

/** English is always there to fall back on when a Hindi meaning is held back. */
export function englishCredit(bundle: VerseBundle): string {
  const tr = bundle.translations[0];
  return tr ? `${say("englishBy", "en")} ${tr.translator ?? tr.author}${tr.published_year ? `, ${tr.published_year}` : ""}` : "";
}
