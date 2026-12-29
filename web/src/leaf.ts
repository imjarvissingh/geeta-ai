// Geeta AI — a leaf of the Gita: the real verse, who speaks it, its meaning and where the words come from.
// Only stored text goes on a leaf. AI words never do.
import { quoteNoteFor } from "../../src/shared/quoted-speech.js";
import type { VerseBundle } from "../../src/shared/types.js";
import { verseSetAside } from "../../src/voice/verses.js";
import { say, SPEAKERS } from "./copy.js";
import { add, button, el, reading, t } from "./dom.js";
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

export function speakerLine(verseId: string, speaker: string | null): string | null {
  if (!speaker) return null;
  const [, chapter, verse] = verseId.split("-").map(Number);
  const quoted = quoteNoteFor(verseId);
  if (speaker !== "Krishna" || quoted) return `${t("spokenBy")} ${SPEAKERS[speaker]?.[reading.lang] ?? speaker}`;
  const repeating = verseSetAside({ chapter: chapter ?? 0, verse_no: verse ?? 0 }) === "quoting_others";
  return repeating ? t("krishnaQuotes") : t("krishnaSays");
}

function fold(title: string, ...inside: HTMLElement[]): HTMLDetailsElement {
  const d = el("details");
  d.appendChild(el("summary", "", title));
  add(d, ...inside);
  return d;
}

function english(bundle: VerseBundle): HTMLElement[] {
  return bundle.translations.flatMap((tr) => {
    const p = el("p", "leaf-mean", tidy(tr.text));
    p.lang = tr.lang;
    const year = tr.published_year ? `, ${tr.published_year}` : "";
    return [p, el("p", "leaf-src", `${t("englishBy")} ${tr.translator ?? tr.author}${year}`)];
  });
}

export interface LeafActions {
  card?: () => void;
  ask?: () => void;
}

export function renderLeaf(bundle: VerseBundle, actions: LeafActions = {}): HTMLElement {
  const leaf = el("article", "leaf");
  leaf.setAttribute("aria-label", `${t("gita")} ${bundle.ref}`);

  const who = speakerLine(bundle.verse_id, bundle.speaker);
  if (who) leaf.appendChild(el("p", "leaf-who", who));
  const quote = quoteNoteFor(bundle.verse_id);
  if (quote) {
    const note = el("p", "leaf-quote", reading.lang === "hi" ? quote.hi : quote.en);
    note.lang = reading.lang === "hi" ? "hi" : "en";
    leaf.appendChild(note);
  }

  if (bundle.sanskrit) {
    const p = el("p", "leaf-sa");
    p.lang = "sa";
    for (const line of sanskritLines(bundle.sanskrit.text)) p.appendChild(el("span", line.speaker ? "uvacha" : "", line.text));
    leaf.appendChild(p);
  }
  if (bundle.transliteration) leaf.appendChild(el("p", "leaf-src", tidy(bundle.transliteration.text)));

  const hole = el("span", "leaf-hole");
  hole.setAttribute("aria-hidden", "true");
  leaf.appendChild(hole);

  // The reader's own language first; the other one is a tap away.
  const ref = el("p", "leaf-src", `${t("gita")} ${bundle.ref}`);
  if (reading.lang === "hi") {
    const slot = el("div");
    slot.appendChild(el("p", "leaf-src", t("loading")));
    const englishFold = fold(t("seeEnglish"), ...english(bundle));
    add(leaf, slot, ref, englishFold);
    void fillHindi(slot, bundle.verse_id).then((found) => {
      if (!found) englishFold.open = true;
    });
  } else {
    add(leaf, ...english(bundle), ref);
    const slot = el("div");
    const hindiFold = fold(t("seeHindi"), slot);
    hindiFold.addEventListener("toggle", () => {
      if (hindiFold.open && !slot.hasChildNodes()) void fillHindi(slot, bundle.verse_id);
    });
    leaf.appendChild(hindiFold);
  }

  if (bundle.variant_note) leaf.appendChild(fold(t("numbering"), el("p", "", bundle.variant_note)));
  if (bundle.commentaries.length > 0) {
    leaf.appendChild(
      fold(
        `${t("commentary")} (${bundle.commentaries.length})`,
        ...bundle.commentaries.flatMap((c) => [
          el("p", "leaf-who", [c.tradition, c.author, c.translator && `tr. ${c.translator}`].filter(Boolean).join(" · ")),
          el("p", "", tidy(c.text)),
        ])
      )
    );
  }

  const act = el("div", "leaf-act");
  if (actions.ask) act.appendChild(button("btn", t("askAbout"), actions.ask));
  if (actions.card) act.appendChild(button("btn", t("makeCard"), actions.card));
  if (act.hasChildNodes()) leaf.appendChild(act);
  return leaf;
}

/** English is always there to fall back on when a Hindi meaning is held back. */
export function englishCredit(bundle: VerseBundle): string {
  const tr = bundle.translations[0];
  return tr ? `${say("englishBy", "en")} ${tr.translator ?? tr.author}${tr.published_year ? `, ${tr.published_year}` : ""}` : "";
}
