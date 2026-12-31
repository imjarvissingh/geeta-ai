// Geeta AI — reading aloud with the phone's own voice (ADR-034).
// Only a voice that is on the phone itself is used, so that no words leave it.
// Without an English voice there is no button. Without a Hindi one the button stays, and a press says why nothing is read.
import type { LangCode } from "../../src/shared/types.js";
import { button, el, t, type AudioLang } from "./dom.js";

export interface Spoken {
  text: string;
  lang: "hi" | "en";
}

/** Which language Listen speaks: the reader's explicit choice, or the page's own language. */
export function preferredAudioLang(readingLang: LangCode, pref: AudioLang): Spoken["lang"] {
  if (pref === "hi" || pref === "en") return pref;
  return readingLang === "en" ? "en" : "hi";
}

const speech = (): SpeechSynthesis | undefined => ("speechSynthesis" in window ? window.speechSynthesis : undefined);

function voiceFor(lang: Spoken["lang"]): SpeechSynthesisVoice | undefined {
  const own = speech()?.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith(lang)) ?? [];
  return own.find((v) => /[-_]in$/i.test(v.lang)) ?? own[0];
}

let stopNow: (() => void) | null = null;

/** Another screen, another verse, or the app put away: the voice stops. */
export function hush(): void {
  stopNow?.();
}

/** Short pieces, because some phones drop a long one halfway. */
export function pieces(text: string): string[] {
  return (text.match(/[^।॥.!?;]+[।॥.!?;]*["”’)]*/g) ?? [text]).map((p) => p.trim()).filter((p) => /[\p{L}\p{N}]/u.test(p));
}

/** A button that reads these words aloud and stops when it is pressed again. */
export function listenButton(lang: Spoken["lang"], words: () => Spoken[]): HTMLButtonElement {
  const b = button("btn listen", t("listen"), () => {
    if (b.getAttribute("aria-pressed") === "true") hush();
    else start();
  });
  b.setAttribute("aria-pressed", "false");
  // A Hindi reader who finds no button learns nothing, so theirs shows on any phone that can speak at all.
  const offered = () => (lang === "hi" ? !!speech() : !!voiceFor(lang));
  b.hidden = !offered();
  // The list of voices often comes a moment after the page.
  if (b.hidden) speech()?.addEventListener?.("voiceschanged", () => (b.hidden = !offered()), { once: true });
  const label = b.firstChild as HTMLElement;
  let missing: HTMLElement | null = null;

  /** Said under the button, once. */
  function sayNoVoice(): void {
    if (missing) return;
    missing = el("p", "small");
    missing.setAttribute("role", "status");
    missing.dataset.t = "noHindiVoice";
    // A line of its own in a row of buttons.
    missing.style.flexBasis = "100%";
    b.parentElement?.appendChild(missing);
    // The words go in after the line is on the page, so that a screen reader says them.
    missing.textContent = t("noHindiVoice");
  }

  function start(): void {
    const talk = speech();
    hush();
    if (!talk) return;
    talk.cancel();
    if (lang === "hi" && !voiceFor(lang)) return sayNoVoice();
    // They may have added a voice since.
    missing?.remove();
    missing = null;
    const said = words().flatMap((w) => pieces(w.text).map((text) => ({ text, voice: voiceFor(w.lang) }))).filter((s) => s.voice);
    if (!said.length) return;
    const stop = () => {
      if (stopNow !== stop) return;
      stopNow = null;
      talk.cancel();
      b.setAttribute("aria-pressed", "false");
      label.textContent = t("listen");
    };
    stopNow = stop;
    b.setAttribute("aria-pressed", "true");
    label.textContent = t("stopListening");
    said.forEach(({ text, voice }, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice!;
      u.lang = voice!.lang;
      u.rate = 0.92;
      if (i === said.length - 1) u.onend = stop;
      u.onerror = stop;
      talk.speak(u);
    });
  }
  return b;
}
