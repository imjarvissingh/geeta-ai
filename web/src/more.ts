// Geeta AI — "My Gita": what the reader keeps, how the page looks, and the facts about it.
import type { LangCode, VoiceId } from "../../src/shared/types.js";
import { credit, ORDER, smallPicture, type PaintingName } from "./art.js";
import { carryOn, savedList, type BookActions } from "./book.js";
import { THEMES, type CopyKey } from "./copy.js";
import { add, button, el, reading, t, type AudioLang } from "./dom.js";
import { forgetKept, savedRefs } from "./keep.js";
import { fold } from "./verse.js";

export interface Settings {
  lang: LangCode;
  match: boolean;
  audio: AudioLang;
  voice: VoiceId;
  size: "m" | "l" | "xl";
  /** Every letter a little thicker, for eyes that find thin ones hard. */
  bold: boolean;
  /** Night or its light twin. Night is how it opens. */
  mood: "own" | "light" | "dark";
  /** One painting, or the one for the hour. */
  art: PaintingName | "auto";
}

export interface MoreActions {
  book: BookActions;
  settings: Settings;
  change: (next: Partial<Settings>) => void;
  keepsHistory: () => boolean;
  keepHistory: (on: boolean) => void;
  /** Resolves to whether the server ended the session too. */
  clear: () => Promise<boolean>;
}

function choices<T extends string>(title: CopyKey, name: string, options: [T, string, string?][], now: T, pick: (value: T) => void): HTMLFieldSetElement {
  const set = el("fieldset", "set in-line");
  set.appendChild(el("legend", "", t(title)));
  for (const [value, words, lang] of options) {
    const label = el("label", "choice");
    const input = el("input");
    input.type = "radio";
    input.name = name;
    input.id = `${name}-${value}`;
    input.checked = value === now;
    input.addEventListener("change", () => pick(value));
    const span = el("span", "", words);
    if (lang) span.lang = lang;
    add(label, input, span);
    set.appendChild(label);
  }
  return set;
}

function tick(words: string, id: string, on: boolean, change: (on: boolean) => void): HTMLLabelElement {
  const label = el("label", "choice");
  const input = el("input");
  input.type = "checkbox";
  input.id = id;
  input.checked = on;
  input.addEventListener("change", () => change(input.checked));
  add(label, input, el("span", "", words));
  return label;
}

function part(title: CopyKey, ...inside: HTMLElement[]): HTMLElement {
  const set = el("section", "set");
  add(set, el("h2", "", t(title)), ...inside);
  return set;
}

const facts = (title: CopyKey, ...keys: CopyKey[]): HTMLDetailsElement => fold(t(title), ...keys.map((k) => el("p", "", t(k))));

/** The painting under today's verse, which a new card starts with too. */
function themes(now: Settings["art"], mood: Settings["mood"], pick: (name: Settings["art"]) => void): HTMLFieldSetElement {
  const set = el("fieldset", "set themes");
  const one = (value: Settings["art"], ...words: HTMLElement[]) => {
    const label = el("label", value === "auto" ? "choice" : "theme");
    const input = el("input");
    input.type = "radio";
    input.name = "art";
    input.id = `art-${value}`;
    input.checked = value === now;
    input.addEventListener("change", () => pick(value));
    add(label, input, ...words);
    return label;
  };
  const four = el("div", "theme-row");
  for (const name of ORDER) {
    const [title, time] = THEMES[name];
    const words = el("span", "theme-name");
    add(words, el("b", "", title[reading.lang]), el("span", "", time[reading.lang]));
    const look = el("span", "theme-look");
    look.dataset.hung = name;
    look.dataset.theme = mood === "light" ? "light" : "dark";
    add(look, smallPicture(name, 1), words);
    four.appendChild(one(name, look));
  }
  add(set, el("legend", "", t("theme")), one("auto", el("span", "", t("themeAuto"))), el("p", "small", t("themeAutoNote")), four);
  return set;
}

/** How many saved verses stand open. The rest are one tap away. */
const SHOWN = 4;

export function showMore(home: HTMLElement, act: MoreActions): void {
  const s = act.settings;
  home.textContent = "";

  const on = carryOn(act.book);
  const refs = savedRefs();
  const saved = refs.length ? part("savedTitle", savedList(refs.slice(0, SHOWN), act.book)) : part("savedTitle", el("p", "", t("savedNone")), button("btn", t("todayTitle"), () => act.book.go("today")));
  if (refs.length > SHOWN) {
    const all = fold(t("savedAll").replace("{n}", String(refs.length)));
    all.addEventListener("toggle", () => all.open && all.children.length < 2 && all.appendChild(savedList(refs.slice(SHOWN), act.book)));
    saved.appendChild(all);
  }

  const language = choices<LangCode>("language", "lang", [["hi", "हिन्दी", "hi"], ["hinglish", "Hinglish", "hi-Latn"], ["en", "English", "en"]], reading.lang, (lang) => act.change({ lang }));
  const audio = choices<AudioLang>("audioLang", "audio", [["auto", t("audioAuto")], ["hi", "हिन्दी", "hi"], ["en", "English", "en"]], s.audio, (next) => act.change({ audio: next }));
  audio.appendChild(el("p", "small", t("audioNote")));

  const voice = choices<VoiceId>("whoAnswers", "voice", [["krishna", t("voiceKrishna")], ["plain", t("voicePlain")]], s.voice, (next) => act.change({ voice: next }));
  voice.appendChild(el("p", "small", t("voiceNote")));

  const chat = el("p", "small");
  chat.setAttribute("role", "status");
  const clear = button("btn", t("clear"), () => void act.clear().then((ended) => (chat.textContent = t(ended ? "cleared" : "clearedHere"))));
  clear.id = "clear-session-btn";
  const gone = el("p", "small");
  gone.setAttribute("role", "status");
  // It cannot be brought back, so it takes two taps.
  let sure = false;
  const forget = button("btn", t("forget"), () => {
    if (!sure) {
      sure = true;
      (forget.firstChild as HTMLElement).textContent = t("forgetSure");
      return;
    }
    forgetKept();
    showMore(home, act);
    const said = document.getElementById("forgotten");
    if (said) said.textContent = t("forgotten");
  });
  gone.id = "forgotten";
  const onPhone = part("onPhone", el("p", "", t("onPhoneNote")));
  if (on || refs.length) onPhone.appendChild(forget);
  add(onPhone, gone, tick(t("keep"), "local-history-toggle", act.keepsHistory(), act.keepHistory), el("p", "small", t("keepNote")), clear, chat);

  const art = facts("aboutArt", "artNote");
  for (const name of ORDER) {
    const one = el("div", "one-art");
    credit(one, name, true);
    art.appendChild(one);
  }
  const about = el("section", "set facts");
  const privacy = facts("privacy", "privacy1", "privacy2", "privacy3", "privacyDay", "privacy4");
  const whole = el("a", "btn", t("privacyPage"));
  whole.href = "/privacy";
  privacy.appendChild(whole);
  add(about, facts("about", "about1", "about2", "noFear"), privacy, art, facts("credits", "creditEnglish", "creditHindi", "creditType"));

  if (on) home.appendChild(on);
  add(
    home,
    saved,
    themes(s.art, s.mood, (name) => act.change({ art: name })),
    choices("look", "mood", [["dark", t("lookDark")], ["light", t("lookLight")]], s.mood === "light" ? "light" : "dark", (mood) => act.change({ mood })),
    choices("textSize", "size", [["m", t("sizeM")], ["l", t("sizeL")], ["xl", t("sizeXl")]], s.size, (size) => act.change({ size })),
    tick(t("bolder"), "bold-toggle", s.bold, (bold) => act.change({ bold })),
    language,
    tick(t("matchMe"), "match-toggle", s.match, (match) => act.change({ match })),
    audio,
    voice,
    onPhone,
    about
  );
}
