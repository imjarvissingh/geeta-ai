// Geeta AI — settings and facts: language, text size, what is kept, and who to thank.
import type { LangCode, VoiceId } from "../../src/shared/types.js";
import { credit, ORDER, PAINTINGS, smallPicture, type PaintingName } from "./art.js";
import type { CopyKey } from "./copy.js";
import { add, button, el, reading, t } from "./dom.js";

export interface Settings {
  lang: LangCode;
  match: boolean;
  voice: VoiceId;
  size: "m" | "l" | "xl";
  look: "dark" | "light" | "auto";
  art: PaintingName | "auto";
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

  const voice = choices<VoiceId>("whoAnswers", "voice", [["krishna", t("voiceKrishna")], ["plain", t("voicePlain")]], s.voice, (next) => act.change({ voice: next }));
  voice.appendChild(el("p", "small", t("voiceNote")));

  const privacy = facts("privacy", "privacy1", "privacy2", "privacy3", "privacyDay", "privacy4");
  add(privacy, tick(t("keep"), "local-history-toggle", act.keepsHistory(), act.keepHistory), el("p", "small", t("keepNote")));
  const done = el("p", "small");
  done.setAttribute("role", "status");
  const clear = button("btn", t("clear"), () => void act.clear().then((ended) => (done.textContent = t(ended ? "cleared" : "clearedHere"))));
  clear.id = "clear-session-btn";
  add(privacy, clear, done);

  const art = facts("aboutArt", "artNote");
  const pickArt = choices<PaintingName | "auto">("painting", "art", [["auto", t("artTurn")], ...ORDER.map((n): [PaintingName, string] => [n, PAINTINGS[n].title[reading.lang]])], s.art, (name) => act.change({ art: name }));
  // On a phone this screen has no painting, so each choice shows its own.
  pickArt.querySelectorAll("label").forEach((label, i) => {
    const name = ORDER[i - 1];
    if (name) label.insertBefore(smallPicture(name, 1), label.lastChild);
  });
  for (const name of ORDER) {
    const one = el("div", "one-art");
    credit(one, name, true);
    art.appendChild(one);
  }

  add(
    home,
    choices("textSize", "size", [["m", t("sizeM")], ["l", t("sizeL")], ["xl", t("sizeXl")]], s.size, (size) => act.change({ size })),
    language,
    voice,
    choices("look", "look", [["dark", t("lookDark")], ["light", t("lookLight")], ["auto", t("lookAuto")]], s.look, (look) => act.change({ look })),
    pickArt,
    privacy,
    facts("about", "about1", "about2", "noFear"),
    art,
    facts("credits", "creditEnglish", "creditHindi", "creditType")
  );
}
