// Geeta AI — settings and facts: language, text size, who answers, what is kept, and who to thank.
import type { LangCode, VoiceId } from "../../src/shared/types.js";
import type { CopyKey } from "./copy.js";
import { add, button, el, reading, t } from "./dom.js";

export interface Settings {
  lang: LangCode;
  match: boolean;
  size: "m" | "l" | "xl";
  look: "auto" | "light" | "dark";
  voice: VoiceId;
}

export interface MoreActions {
  settings: Settings;
  change: (next: Partial<Settings>) => void;
  keepsHistory: () => boolean;
  keepHistory: (on: boolean) => void;
  /** Resolves to whether the server ended the session too. */
  clear: () => Promise<boolean>;
}

function choices<T extends string>(title: CopyKey, name: string, options: [T, string, string?][], now: T, pick: (value: T) => void): HTMLFieldSetElement {
  const set = el("fieldset", "set");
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

function facts(title: CopyKey, ...keys: CopyKey[]): HTMLElement {
  const set = el("section", "set");
  set.appendChild(el("h2", "", t(title)));
  for (const k of keys) set.appendChild(el("p", "", t(k)));
  return set;
}

export function showMore(home: HTMLElement, act: MoreActions): void {
  const s = act.settings;
  home.textContent = "";

  const language = choices<LangCode>("language", "lang", [["hi", "हिन्दी", "hi"], ["hinglish", "Hinglish", "hi-Latn"], ["en", "English", "en"]], reading.lang, (lang) => act.change({ lang }));
  language.appendChild(tick(t("matchMe"), "match-toggle", s.match, (match) => act.change({ match })));

  const who = choices<VoiceId>("who", "voice", [["krishna", t("whoKrishna")], ["plain", t("whoPlain")]], s.voice, (voice) => act.change({ voice }));
  who.appendChild(el("p", "small", t("whoNote")));

  const privacy = facts("privacy", "privacy1", "privacy2", "privacy3", "privacy4");
  add(privacy, tick(t("keep"), "local-history-toggle", act.keepsHistory(), act.keepHistory), el("p", "small", t("keepNote")));
  const done = el("p", "small");
  done.setAttribute("role", "status");
  const clear = button("btn", t("clear"), () => void act.clear().then((ended) => (done.textContent = t(ended ? "cleared" : "clearedHere"))));
  clear.id = "clear-session-btn";
  add(privacy, clear, done);

  add(
    home,
    choices("textSize", "size", [["m", t("sizeM")], ["l", t("sizeL")], ["xl", t("sizeXl")]], s.size, (size) => act.change({ size })),
    language,
    choices("look", "look", [["auto", t("lookAuto")], ["light", t("lookLight")], ["dark", t("lookDark")]], s.look, (look) => act.change({ look })),
    who,
    privacy,
    facts("about", "about1", "about2"),
    facts("credits", "creditEnglish", "creditHindi", "creditType")
  );
}
