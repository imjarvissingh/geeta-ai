// Geeta AI — a verse of the Gita: the real words, who speaks them, their meaning and where they come from.
// Only stored text goes in here, set in the book's own lettering. AI words never do.
import { quoteNoteFor } from "../../src/shared/quoted-speech.js";
import type { VerseBundle } from "../../src/shared/types.js";
import { say, SPEAKERS } from "./copy.js";
import { add, button, el, reading, t, tag } from "./dom.js";
import { fillHindi, hindiMeaning } from "./hindi.js";
import { isSaved, toggleSaved } from "./keep.js";
import { calm } from "./motion.js";
import { stir } from "./place.js";
import { listenButton, preferredAudioLang, type Spoken } from "./listen.js";
import { shareVerseText } from "./share-text.js";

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
    .map((line) => ({ text: line, speaker: /[उ\u0941]वाच[\s\u00a0]*।?$/.test(line) })); // "श्रीभगवानुवाच" joins the two words, so its उ is only a sign
}

/** Krishna says what others hold in these, and quoted-speech.ts has no note for them: 2.42, 3.10, 16.8 and 18.3. */
const RETOLD = new Set(["BG-02-42", "BG-03-10", "BG-16-08", "BG-18-03"]);

/** The Gita is two talks, one inside the other: Krishna with Arjuna, and Sanjaya telling the blind king of it. */
const LISTENERS: Record<string, string> = { Krishna: "Arjuna", Arjuna: "Krishna", Sanjaya: "Dhritarashtra", Dhritarashtra: "Sanjaya" };

export function speakerLine(verseId: string, speaker: string | null): string | null {
  if (!speaker) return null;
  const quoted = quoteNoteFor(verseId);
  if (speaker !== "Krishna" || quoted) {
    const [name, to] = [speaker, LISTENERS[speaker]].map((who) => who && (SPEAKERS[who]?.[reading.lang] ?? who));
    const said = `${t("spokenBy")} ${name}`;
    return to ? t("toWhom").replace("{said}", said).replace("{to}", to) : said;
  }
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

/** Holds a verse's place in its own shape while it is on its way, so that nothing under it jumps when it comes. */
export function verseWaits(): HTMLElement {
  const box = el("div", "coming");
  add(box, el("p", "small", t("loading")), ...["", "", "low", "low", "low short"].map((c) => el("i", c)));
  return box;
}

/**
 * A verse's number in its chapter's addresses. Chapter 13 opens with Arjuna's question, which only ch13-35 counts,
 * so Krishna's reply stays 13.1, as the server has it, and the question before it is 13.0.
 */
export const placeNo = (v: VerseBundle): number => (v.chapter === 13 && v.scheme === "ch13-35" ? 0 : v.verse_no);

export interface VerseActions {
  card?: () => void;
  ask?: () => void;
  understand?: () => void;
}

/** A small answer in the hand, where the phone can give one. */
export function tapFelt(): void {
  if (!calm()) navigator.vibrate?.(10);
}

/** Says for a moment that it is done, on the button itself. */
function saysDone(b: HTMLButtonElement, done: string, rest: string): void {
  const words = b.firstChild as HTMLElement;
  words.textContent = done;
  setTimeout(() => (words.textContent = rest), 1_800);
}

function saveButton(ref: string): HTMLButtonElement {
  const b = button("btn save", "", () => {
    const kept = toggleSaved(ref);
    show(kept);
    if (kept) stir();
    b.dataset.fresh = "yes";
    tapFelt();
  });
  const show = (on: boolean) => {
    b.setAttribute("aria-pressed", String(on));
    (b.firstChild as HTMLElement).textContent = t(on ? "saved" : "keepVerse");
  };
  show(isSaved(ref));
  return b;
}

/** The verse with its meaning and its credit, ready to paste into a message. */
export function verseText(bundle: VerseBundle, meaning: string, credit: string): string {
  const sanskrit = bundle.sanskrit ? sanskritLines(bundle.sanskrit.text).map((l) => l.text.replace(/\u00a0/g, " ")).join("\n") : "";
  return [sanskrit, meaning, `${t("gita")} ${bundle.ref} · ${credit}`].filter(Boolean).join("\n\n");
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

  // What Copy uses: the meaning that stands on the page.
  // What Listen uses: the reader's audio language preference (auto = page language).
  const englishSpoken: Spoken = { lang: "en", text: tidy(bundle.translations[0]?.text ?? "") };
  const audioLang = preferredAudioLang(reading.lang, reading.audio);
  let copyText = englishSpoken.text;
  let credit = englishCredit(bundle);
  let spoken: Spoken = englishSpoken;
  let listen = listenButton(audioLang, () => [spoken]);

  // The reader's own language first; the other one is a tap away. Someone who reads Hinglish speaks Hindi, and today's Hindi
  // is nearer to them than the English of 1922.
  if (reading.lang !== "en") {
    const slot = el("div");
    slot.appendChild(el("p", "src", t("loading")));
    const englishFold = fold(t("seeEnglish"), ...english(bundle));
    add(verse, slot, englishFold);
    void fillHindi(slot, bundle.verse_id).then(async (found) => {
      const hindi = found ? await hindiMeaning(bundle.verse_id) : null;
      if (hindi?.credit) {
        copyText = hindi.text;
        credit = `${t("seeHindi")}: readgita.com, ${hindi.credit.licence}`;
        if (audioLang === "hi") spoken = { lang: "hi", text: hindi.text };
        return;
      }
      englishFold.open = true;
      if (audioLang === "hi") {
        const englishBtn = listenButton("en", () => [englishSpoken]);
        act.insertBefore(englishBtn, listen);
        listen.remove();
        listen = englishBtn;
      }
    });
  } else {
    add(verse, ...english(bundle));
    const slot = el("div");
    const hindiFold = fold(t("seeHindi"), slot);
    hindiFold.addEventListener("toggle", () => {
      if (hindiFold.open && !slot.hasChildNodes()) void fillHindi(slot, bundle.verse_id);
    });
    verse.appendChild(hindiFold);
    if (audioLang === "hi") {
      const inEnglish = () => {
        const englishBtn = listenButton("en", () => [englishSpoken]);
        act.insertBefore(englishBtn, listen);
        listen.remove();
        listen = englishBtn;
      };
      void hindiMeaning(bundle.verse_id).then((hindi) => {
        if (hindi?.credit) spoken = { lang: "hi", text: hindi.text };
        else inEnglish();
      }, inEnglish);
    }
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
  const copy = button("btn", t("copy"), () => {
    void navigator.clipboard?.writeText(verseText(bundle, copyText, credit)).then(
      () => {
        tapFelt();
        saysDone(copy, t("copied"), t("copy"));
      },
      () => saysDone(copy, t("notCopied"), t("copy"))
    );
  });
  const shareBtn = button("btn", t("shareText"), () => {
    void shareVerseText(`${t("gita")} ${bundle.ref}`, verseText(bundle, copyText, credit)).then((out) => {
      if (out === "shared") {
        tapFelt();
        saysDone(shareBtn, t("shared"), t("shareText"));
      } else if (out === "copied") {
        tapFelt();
        saysDone(shareBtn, t("copied"), t("shareText"));
      } else if (out === "failed") {
        saysDone(shareBtn, t("notCopied"), t("shareText"));
      }
    });
  });
  add(act, saveButton(bundle.ref), listen, copy, shareBtn);
  if (actions.understand) act.appendChild(button("btn", t("understand"), actions.understand));
  if (actions.ask) act.appendChild(button("btn", t("askAbout"), actions.ask));
  if (actions.card) act.appendChild(button("btn", t("makeCard"), actions.card));
  verse.appendChild(act);
  return verse;
}

/** English is always there to fall back on when a Hindi meaning is held back. */
export function englishCredit(bundle: VerseBundle): string {
  const tr = bundle.translations[0];
  return tr ? `${say("englishBy", "en")} ${tr.translator ?? tr.author}${tr.published_year ? `, ${tr.published_year}` : ""}` : "";
}
