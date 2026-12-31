// Geeta AI — the page: which screen is showing, asking, and answers as they arrive (UX_SPEC.md, SEC-01, PRV-04, PRV-05)
// Renders all corpus and AI text strictly via textContent (never innerHTML) to satisfy SEC-01.
import { readsHindi } from "../../src/shared/hindi-meanings.js";
import { DE_ADDICTION_SUPPORT_RESOURCES, VERIFIED_SUPPORT_RESOURCES } from "../../src/safety/resources.js";
import { fitHistory } from "../../src/shared/history.js";
import { noticeWords } from "../../src/shared/notices.js";
import { parseVerseReference } from "../../src/shared/references.js";
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import { helpLineFor, isQuietHelp, supportPanelFor, type SupportPanel } from "../../src/shared/support-view.js";
import type { ErrorCode, LangCode, VerseBundle } from "../../src/shared/types.js";
import { ORDER, paintingAt, showPainting, type PaintingName } from "./art.js";
import { chapterVerses, fetchToday, showChapter, showContents, showTopic, showToday, verseByRef, type BookActions } from "./book.js";
import { renderUnderstand } from "./understand/view.js";
import { reportAnswer } from "./report.js";
import { renderCardMaker } from "./card.js";
import { COPY, ERRORS, type CopyKey } from "./copy.js";
import { add, button, byId, el, reading, t, tag } from "./dom.js";
import { asksForCheck, checkToken, initHumanCheck, passCheck, resetCheck } from "./human-check.js";
import { watchTyping } from "./typing.js";
import { keepPlace } from "./keep-place.js";
import { bindLanguage, markLanguage } from "./language.js";
import { hush, listenButton } from "./listen.js";
import { savedRefs } from "./keep.js";
import { showMore, type Settings } from "./more.js";
import { calm, move, still, watchMotion, wayBetween, type Way } from "./motion.js";
import { arrivals, initPlace, nameControls, relight, stand, type Pose, type Spot } from "./place.js";
import { nextStep } from "./reflection.js";
import { helpRoom, quietHelp, renderSoftHelp, renderSupport } from "./support.js";
import { fold, renderVerse, verseWaits, placeNo } from "./verse.js";

const LOCAL_HISTORY_KEY = "geeta_ai_local_history_v1";
/** The server sends a sign of life every 2 s while it works, so this much silence means the connection is lost. */
const SILENCE_LIMIT_MS = 20_000;
/** After this long the page says that it takes longer than usual. */
const LONG_WAIT_MS = 9_000;
/** Language, who answers, text size, theme, and dark or light. Never anything the reader typed. */
const READING_KEY = "geeta_ai_reading_v1";

interface LocalTurn {
  role: "user" | "assistant";
  text: string;
  /** The verse that stood under the answer, so that it comes back with it. Kept on this phone and never sent. */
  verse?: string;
  /** On a question: the helplines that stood beside it, so that they come back too. Never sent. */
  help?: Help;
  /** On a question: the app's own line about a doctor under the answer. Never sent. */
  doctor?: string;
}
/** One calm line above the answer, the same with the de-addiction number, or the small one under it. */
type Help = "talk" | "quit" | "under";

/** Shortened as the server wants it, and each turn keeps its verse or its helplines. */
function fitTurns(turns: LocalTurn[]): LocalTurn[] {
  const fitted = fitHistory(turns);
  const from = turns.length - fitted.length;
  return fitted.map((h, i) => ({ ...turns[from + i]!, ...h }));
}

/** An answer kept on this phone gets its verse back. If it can't be read now, the words stand alone. */
function verseBack(ref: string): HTMLElement {
  const place = verseWaits();
  void verseByRef(ref).then(
    (b) => place.replaceWith(pageWords(() => renderVerse(b, { card: () => book.card(b.ref) }))),
    () => place.remove()
  );
  return place;
}

/** The numbers that stood beside a kept question. */
function helpBack(help: Help): HTMLElement {
  if (help === "under") return pageWords(quietHelp);
  const resources = help === "quit" ? DE_ADDICTION_SUPPORT_RESOURCES : VERIFIED_SUPPORT_RESOURCES;
  return pageWords(() => renderSoftHelp({ heading: "", message: "", resources, takesFocus: false, numbersFirst: false }));
}

const state = {
  localHistoryEnabled: false,
  history: [] as LocalTurn[],
  busy: false,
  /** The question being answered. Clearing the chat drops it, and a dropped question may not touch the history. */
  pending: null as AbortController | null,
  /** The last "Try again" button, until it is used or another question is sent. */
  retry: null as HTMLElement | null,
  /** The reader has a box to tick before the question can go. */
  tick: false,
  /** This talk has brought helplines. Until it is erased, nothing takes room above it, and nothing moves. */
  helplines: false,
  /** A helpline stands in this talk, for danger or beside an answer. Until it is erased, nothing invites anyone to go on. */
  heavy: false,
  /** The step and the question under the newest answer. They go when the next question is asked. */
  step: null as HTMLElement | null,
};

const settings: Settings = { lang: "hi", match: false, audio: "auto", voice: "krishna", size: "m", bold: false, mood: "own", art: "auto" };
let chosen = false;
/** The one that hangs under today's verse now, and that a new card starts with. */
let painting: PaintingName = "ocean";

/* ---------- Settings ---------- */

function loadSettings(): void {
  try {
    const saved = JSON.parse(localStorage.getItem(READING_KEY) ?? "{}") as Partial<Settings> & { look?: string };
    if (saved.lang === "en" || saved.lang === "hi" || saved.lang === "hinglish") {
      settings.lang = saved.lang;
      chosen = true;
    }
    if (saved.size === "l" || saved.size === "xl") settings.size = saved.size;
    if (saved.mood === "light" || saved.mood === "dark") settings.mood = saved.mood;
    // Before the themes, "light" was a choice of its own. "dark" was how everyone began, so it says nothing.
    else if (saved.look === "light") settings.mood = "light";
    if (ORDER.includes(saved.art as PaintingName)) settings.art = saved.art!;
    settings.match = saved.match === true;
    if (saved.audio === "hi" || saved.audio === "en") settings.audio = saved.audio;
    if (saved.voice === "plain") settings.voice = "plain";
    settings.bold = saved.bold === true;
  } catch {
    // Storage is off or damaged: start from the defaults.
  }
}

function applySettings(): void {
  const root = document.documentElement;
  root.dataset.size = settings.size;
  if (settings.bold) root.dataset.bold = "yes";
  else delete root.dataset.bold;
  painting = settings.art === "auto" ? paintingAt(new Date()) : settings.art;
  root.dataset.hung = painting;
  if (settings.mood === "light") root.dataset.theme = "light";
  else delete root.dataset.theme;

  reading.lang = settings.lang;
  reading.audio = settings.audio;
  root.lang = tag(settings.lang);
  byId("ai-line").dataset.t = settings.voice === "krishna" ? "aiLineVoice" : "aiLine";
  markLanguage();
  document.querySelectorAll<HTMLElement>("[data-t]").forEach((node) => {
    node.textContent = t(node.dataset.t as CopyKey).replace("{ref}", node.dataset.ref ?? "");
  });
  byId("send-word").textContent = t(state.busy ? "sending" : "send");
  byId<HTMLTextAreaElement>("chat-input").placeholder = state.busy ? "" : t("askHint");
  nameControls();
  relight();
  // A ready question, for someone who would rather tap than write. Tomorrow another one.
  const pick = `pick${(new Date().getDate() % 4) + 1}` as CopyKey;
  byId("example").dataset.pick = pick;
  byId("example-words").textContent = t(pick);
}

function changeSettings(next: Partial<Settings>): void {
  Object.assign(settings, next);
  try {
    localStorage.setItem(READING_KEY, JSON.stringify(settings));
  } catch {
    // The choice still holds until the page closes.
  }
  applySettings();
  if (!next.lang) return;
  markLanguage(true);
  // The talk is read out as it grows. The same words in another language are not news.
  const feed = byId("chat-feed");
  feed.setAttribute("aria-live", "off");
  written.forEach((again) => again());
  setTimeout(() => feed.setAttribute("aria-live", "polite"), 200);
}

/**
 * What the page itself put into the talk, such as a verse with its buttons. In another language it is drawn again.
 * The AI's words and the reader's own stay as they were written.
 */
let written: (() => void)[] = [];
function pageWords<T extends HTMLElement>(draw: () => T): T {
  let node = draw();
  written.push(() => {
    const next = draw();
    node.replaceWith(next);
    node = next;
  });
  return node;
}
/** The same for one line, which says itself again. */
function pageLine<T extends HTMLElement>(node: T, words: () => string): T {
  const say = () => void (node.textContent = words());
  say();
  written.push(say);
  return node;
}

/** Another language, from the top of any screen. The reader stays where they are, with what they opened, found and wrote. */
function changeLanguage(lang: LangCode): void {
  const [place, y] = [current, window.scrollY];
  const folds = () => [...byId("main-content").querySelectorAll<HTMLDetailsElement>(".view:not([hidden]) details")];
  const open = folds().map((d) => d.open);
  // At the top of a page there is nothing to hold on to.
  const moved = y > 0 ? keepPlace(byId("main-content")) : () => 0;
  hush();
  changeSettings({ lang });
  redrawing = true;
  const ready = route();
  redrawing = false;
  void Promise.resolve(ready).then(() => {
    if (place !== current || reading.lang !== lang) return;
    const now = folds();
    if (now.length === open.length) now.forEach((d, i) => open[i] && (d.open = true));
    window.scrollTo(0, y);
    window.scrollTo(0, y + moved());
    // A box that waits for the reader's tick stays on the screen, however long the words above it are now.
    if (state.tick) showTick();
    // Only the words change. The place behind them goes on as it was.
    if (!calm()) byId("main-content").animate?.([{ opacity: 0.4 }, { opacity: 1 }], 220);
  });
}
/** The same place is being drawn again, so what the reader had there stays. */
let redrawing = false;

/* ---------- Moving between screens. Each has an address, so the phone's own Back button works. ---------- */

const VIEWS = ["language", "ask", "today", "read", "card", "understand", "more"] as const;
type View = (typeof VIEWS)[number];
const TITLES: Record<View, CopyKey> = { language: "language", ask: "navAsk", today: "todayTitle", read: "readTitle", card: "cardTitle", understand: "understandTitle", more: "moreTitle" };
let depth = 0;
/** Where the reader is, and how far down each place was when they left it. */
let current = "";
const tops = new Map<string, number>();
/** Something on the next screen that should stand at its top, such as the newest question. */
let landOn: HTMLElement | null = null;

const placeNow = () => location.hash.slice(1) || (chosen ? "ask" : "language");

/** Goes to the place in the address, in the way that leads there from here. */
function navigate(way?: Way): void {
  const from = current;
  const to = placeNow();
  // Danger cuts straight to the numbers.
  const how = state.helplines && to === "talk" ? "none" : way ?? wayBetween(from, to);
  if (from && from !== to) {
    tops.set(from, window.scrollY ?? 0);
    document.body.dataset.moved = "yes";
    hush();
  }
  current = to;
  move(from ? how : "none", from, to, () => {
    const ready = route();
    // A list is where you left it. A new place starts at its top.
    if (from !== to) window.scrollTo(0, how === "in" ? 0 : tops.get(to) ?? 0);
    landOn?.scrollIntoView({ block: "start" });
    landOn = null;
    return ready;
  });
}

function go(place: string): void {
  depth++;
  if (location.hash === `#${place}`) navigate();
  else location.hash = place;
}

let focusQuestion = false;
let focusTurn: HTMLElement | null = null;
/** The verse question last written into the box for the reader. Until they change it, another verse may replace it. */
let lastVerseAsk = "";
const book: BookActions = {
  go,
  turn: (place) => location.replace(`#${place}`),
  card: (ref) => go(`card-${ref.replace(".", "-")}`),
  understand: (place) => go(`understand-${place}`),
  ask: (ref) => {
    // An unfinished question belongs to the reader. Never replace their own words.
    const input = byId<HTMLTextAreaElement>("chat-input");
    if (!input.value.trim() || input.value === lastVerseAsk) input.value = lastVerseAsk = t("askAboutText").replace("{ref}", ref);
    focusQuestion = true;
    go("ask");
  },
};

/** The opening, the talk, or a room for reading. */
type Stage = "start" | "talk" | "room";

/**
 * Shows a screen. Every one is a view of the same place (place.ts), except beside the helplines for danger, where it is not
 * there at all. `low` gives a phone's height to the words: the flower stands behind them from the start.
 */
function show(view: View, stage: Stage, pose: Pose | null, { low = false, ...spot }: Spot & { low?: boolean } = {}): void {
  const body = document.body.dataset;
  body.view = view;
  body.stage = stage;
  body.place = pose ? "lotus" : "none";
  body.band = low ? "low" : "high";
  for (const v of VIEWS) byId(`view-${v}`).hidden = v !== view;
  if (stage !== "room") byId("view-ask").dataset.stage = stage;
  byId("tabs").hidden = view === "language";
  // Help stands at the top right everywhere. Beside it is Back, or on the first screens the app's name.
  const opening = stage === "start";
  byId("back-btn").hidden = opening;
  byId("mark").hidden = !opening;
  document.querySelectorAll<HTMLAnchorElement>("#tabs a").forEach((a, i) => {
    // On the opening there is room for its whole name.
    if (a.dataset.tab === "today") a.textContent = t((a.dataset.t = opening ? "todayTitle" : "navToday") as CopyKey);
    const here = a.dataset.tab === (view === "card" ? "today" : view === "understand" ? "read" : view);
    if (here) {
      a.setAttribute("aria-current", "page");
      byId("tabs").dataset.at = String(i);
    } else a.removeAttribute("aria-current");
  });
  document.title = `${t(TITLES[view])} · Man Ki Geeta`;

  byId("scene-controls").hidden = !pose;
  stand(pose, spot);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(document.body).getPropertyValue("--panel"));
}

/** A ring with more lights than this is only a line. */
const MOST_LAMPS = 40;

/** Draws the place in the address. Gives a promise when its words still have to come. */
function route(): Promise<void> | void {
  const place = placeNow();
  const shouldFocus = focusQuestion && place === "ask";
  const turn = place === "talk" ? focusTurn : null;
  focusTurn = null;
  focusQuestion = false;
  const [name, a, b] = place.split("-");
  if (!chosen && name !== "language") {
    // A shared address still opens after the language question.
    pendingPlace = place;
    return show("language", "start", "home");
  }
  if (name === "language") return show("language", "start", "home");
  if (name === "today") {
    show("today", "room", "today");
    showPainting(byId("today-art"), painting);
    return showToday(byId("today-verse"), book);
  }
  if (name === "read" || name === "topic") {
    const inside = a !== undefined || name === "topic";
    const [chapter, verse] = [Number(a), Number(b ?? 1)];
    // A light for each chapter. The chapter someone opens turns to the top, and each verse turns the flower a little further.
    if (!inside) show("read", "room", "read", { lamps: 18 });
    else if (name === "topic") show("read", "room", "chapter", { low: true, turn: chapter * 20 });
    else show("read", "room", "chapter", { low: true, turn: chapter * 20 + verse * 7, lamps: 18, lit: chapter - 1 });
    const home = byId("read-body");
    byId("read-title").hidden = a !== undefined;
    if (name === "topic") return showTopic(home, chapter, book);
    // With no number, a chapter opens at its first page, which in chapter 13 is not number 1.
    if (a !== undefined) return showChapter(home, chapter, b === undefined ? -1 : verse, book);
    return showContents(home, book, redrawing);
  }
  if (name === "understand" && a && b) {
    const [chapter, verse] = [Number(a), Number(b)];
    show("understand", "room", "chapter", { low: true, turn: chapter * 20 + verse * 7 });
    const home = byId("understand-body");
    home.textContent = "";
    home.appendChild(verseWaits());
    return chapterVerses(chapter)
      .then((list) => {
        // The reader has moved on while the chapter was on its way.
        if (location.hash !== `#understand-${a}-${b}`) return;
        const at = list.findIndex((v) => placeNo(v) === verse);
        const bundle = list[at];
        if (!bundle) throw new Error("No verse");
        renderUnderstand(
          home,
          bundle,
          {
            ask: (ref) => book.ask(ref),
            card: (ref) => book.card(ref),
            readInChapter: (ch, v) => go(`read-${ch}-${v}`),
            openVerse: (place) => go(`understand-${place}`),
          },
          list[at - 1] ?? null,
          list[at + 1] ?? null
        );
      })
      .catch(() => void (home.textContent = t("loadFailed")));
  }
    if (name === "card" && a && b) {
    show("card", "room", "card", { low: true });
    const home = byId("card-body");
    const picked = redrawing ? ORDER[[...home.querySelectorAll(".art-choice")].findIndex((c) => c.getAttribute("aria-pressed") === "true")] : undefined;
    home.textContent = "";
    home.appendChild(verseWaits());
    return verseByRef(`${Number(a)}.${Number(b)}`)
      .then((bundle) => renderCardMaker(home, bundle, picked ?? painting))
      .catch(() => void (home.textContent = t("loadFailed")));
  }
  if (name === "more") {
    // Every verse they saved is a light round the lotus.
    show("more", "room", "mine", { lamps: Math.min(MOST_LAMPS, savedRefs().length) });
    return showMore(byId("more-body"), {
      book,
      settings,
      change: (next) => {
        // The page takes its new light, words or size as one picture. The reader stays where they were, on the choice they made.
        move("light", current, current, () => {
          changeSettings(next);
          route();
          const [key, value] = Object.entries(next)[0]!;
          document.getElementById(typeof value === "boolean" ? `${key}-toggle` : `${key}-${value}`)?.focus({ preventScroll: true });
        });
      },
      keepsHistory: () => state.localHistoryEnabled,
      keepHistory: (on) => {
        state.localHistoryEnabled = on;
        if (on) saveLocalHistory();
        else localStorage.removeItem(LOCAL_HISTORY_KEY);
      },
      clear: clearChat,
    });
  }
  const talking = name === "talk" && byId("chat-feed").hasChildNodes();
  byId("last-answer").hidden = !byId("chat-feed").hasChildNodes();
  byId("ask-label").textContent = t(talking ? "askMore" : "askField");
  show("ask", talking ? "talk" : "start", !talking ? "home" : state.helplines ? null : state.busy ? "wait" : "answer");
  if (talking) turn?.focus({ preventScroll: true });
  // The hash change and view transition can both defer revealing the field.
  if (shouldFocus) {
    const input = byId<HTMLTextAreaElement>("chat-input");
    grow(input);
    input.focus();
  }
}
let pendingPlace = "";

/* ---------- What is kept ---------- */

function saveLocalHistory(): void {
  if (!state.localHistoryEnabled) return;
  try {
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(state.history.slice(-12)));
  } catch {
    // ignore storage quota errors
  }
}

/** Someone who chose to keep the chat on this phone finds it again. */
function openKeptChat(): void {
  try {
    const kept = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) ?? "null") as LocalTurn[] | null;
    if (!Array.isArray(kept)) return;
    state.localHistoryEnabled = true;
    state.history = kept.filter((k) => (k?.role === "user" || k?.role === "assistant") && typeof k.text === "string");
    const feed = byId("chat-feed");
    // Each question with its answer, laid out as when it was new.
    let turn: HTMLElement | null = null;
    /** What stands below the answer's words: the doctor's line or the small number. */
    let below: HTMLElement | null = null;
    for (const k of state.history) {
      if (k.role === "user" || !turn) {
        turn = feed.appendChild(el("article", "turn"));
        turn.dataset.writing = "no";
        below = null;
      }
      if (k.role === "user") {
        turn.appendChild(renderQuestion(k.text));
        if (k.help === "talk" || k.help === "quit" || k.help === "under") {
          state.heavy = true;
          const help = turn.appendChild(helpBack(k.help));
          if (k.help === "under") below = help;
        }
        if (typeof k.doctor === "string") {
          const line = renderAi("");
          line.appendChild(el("p", "", k.doctor));
          below = turn.insertBefore(line, below);
        }
      } else {
        const card = renderAi(t("aiExplains"));
        card.appendChild(el("p", "", k.text));
        turn.insertBefore(card, below);
        if (typeof k.verse === "string" && parseVerseReference(k.verse).kind === "exact") turn.appendChild(verseBack(k.verse));
      }
    }
  } catch {
    // Nothing readable is kept.
  }
}

// PRV-02. Only a flag in this tab, never the question or an automatic resend.
const pendingKey = "geeta_ai_waiting";
function markWaiting(waiting: boolean): void {
  try {
    if (waiting) sessionStorage.setItem(pendingKey, "1");
    else sessionStorage.removeItem(pendingKey);
  } catch {
    // Private browsing can disable storage.
  }
}

async function clearChat(): Promise<boolean> {
  // Drop the question being answered first, so that nothing it still brings can come back.
  markWaiting(false);
  state.pending?.abort();
  state.pending = null;
  state.retry = null;
  state.busy = false;
  updateSendButton();
  state.history = [];
  state.localHistoryEnabled = false;
  state.step = null;
  state.heavy = false;
  written = [];
  state.helplines = false;
  still(false);
  hush();
  try {
    localStorage.removeItem(LOCAL_HISTORY_KEY);
  } catch {
    // Storage is off, so nothing was kept.
  }
  byId("chat-feed").textContent = "";
  // A question that failed waits in the box. It goes too.
  byId<HTMLTextAreaElement>("chat-input").value = "";
  const toggle = document.getElementById("local-history-toggle") as HTMLInputElement | null;
  if (toggle) toggle.checked = false;
  const res = await fetch("/api/session/clear", { method: "POST" }).catch(() => null);
  // The next session needs a human check that has not been used.
  resetCheck();
  return res?.ok === true;
}

/* ---------- Asking ---------- */

function updateSendButton(): void {
  const send = byId<HTMLButtonElement>("send-btn");
  byId("offline-banner").hidden = navigator.onLine;
  send.disabled = !navigator.onLine;
  // The box for the next question comes once this one has its answer (styles.css).
  if (state.busy) document.body.dataset.busy = "yes";
  else delete document.body.dataset.busy;
  if (state.busy) send.setAttribute("aria-busy", "true");
  else send.removeAttribute("aria-busy");
  byId("send-word").textContent = t(state.busy ? "sending" : "send");
  // "Asking…" is a long word. On a small phone it would leave no room for the hint, and the hint has nothing to say just then.
  byId<HTMLTextAreaElement>("chat-input").placeholder = state.busy ? "" : t("askHint");
}

function renderQuestion(text: string): HTMLElement {
  const you = el("div", "you");
  const label = el("span", "small", t("youAsked"));
  label.dataset.t = "youAsked";
  add(you, label, el("p", "", text));
  return you;
}

function renderAi(label: string): HTMLElement {
  const card = el("section", "ai arrive");
  if (label) card.appendChild(el("p", "ai-label", label));
  return card;
}

/** The line grows with the words on it. */
function grow(input: HTMLTextAreaElement): void {
  input.style.height = "auto";
  input.style.height = `${input.scrollHeight}px`;
}

/** A limit can last a minute, the rest of the hour or the rest of the day. */
function waitInWords(seconds: number): string {
  if (seconds <= 60) return t("aMinute");
  return seconds <= 5_400 ? t("minutes").replace("{n}", String(Math.ceil(seconds / 60))) : t("hours").replace("{n}", String(Math.ceil(seconds / 3_600)));
}

/** One calm line with the helplines a tap away. */
function helpLine(words: CopyKey): HTMLElement {
  const line = el("p", "note");
  const a = pageLine(el("a"), () => t("openHelp"));
  a.href = "/support";
  add(line, pageLine(el("span"), () => t(words)), " ", a);
  return line;
}

const showTick = () => byId("turnstile-container").scrollIntoView({ block: "nearest" });

function appendFeedback(home: HTMLElement, lang: LangCode, corpusVersion: string): void {
  const box = el("div", "asked");
  box.appendChild(el("p", "", t("helped"))).dataset.t = "helped";
  const status = el("p", "small");
  status.setAttribute("role", "status");
  const tell = (key: CopyKey) => {
    status.dataset.t = key;
    status.textContent = t(key);
  };
  const send = async (rating: "helpful" | "not_helpful", reason?: string) => {
    yes.disabled = no.disabled = true;
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          v: 1,
          rating,
          ...(reason ? { reason } : {}),
          lang,
          corpus_version: corpusVersion,
          model_version: "mock-gemma-4-26b-a4b-it",
        }),
      });
      tell(res.ok ? "thanks" : "feedbackFailed");
    } catch {
      tell("feedbackFailed");
    }
  };
  const yes = button("btn btn-quiet", t("yes"), () => void send("helpful"));
  const no = button("btn btn-quiet", t("no"), () => void send("not_helpful", "not_relevant"));
  (yes.firstChild as HTMLElement).dataset.t = "yes";
  (no.firstChild as HTMLElement).dataset.t = "no";
  add(box, yes, no, status);
  home.appendChild(box);
  home.appendChild(reportAnswer());
}

async function sendChatMessage(message: string): Promise<void> {
  state.step?.remove();
  state.step = null;
  // Each answer has its own, for "Did this help" and Listen, whatever is asked after it.
  let answerLang: LangCode = settings.lang;
  let corpusVersion = "synthetic-v1";
  let interrupted = false;
  let main: VerseBundle | undefined;
  const feed = byId("chat-feed");
  // One question at a time. An old "Try again" would send it twice.
  state.retry?.remove();
  state.retry = null;

  const turn = el("article", "turn");
  // What is really happening, a line for each step: the ones that are done stay, and a dot breathes beside the one at work.
  const wait = el("div", "wait");
  wait.setAttribute("role", "status");
  let doing: CopyKey = "searching";
  const now = pageLine(el("p", "now"), () => t(doing));
  wait.appendChild(now);
  // The calm line with 14416 may come while the reader waits. Its room is there from the start, so nothing moves when it does.
  const room = helpRoom();
  written.push(() => room.replaceChildren(...helpRoom().childNodes));
  const stopWaiting = () => {
    wait.remove();
    room.remove();
  };
  const waitFor = (step: CopyKey) => {
    if (doing !== step) now.textContent = t((doing = step));
  };
  add(turn, renderQuestion(message), room, wait);
  feed.appendChild(turn);
  turn.setAttribute("tabindex", "-1");
  focusTurn = turn;
  if (feed.children.length > 1) landOn = turn;
  state.busy = true;
  updateSendButton();
  go("talk");
  let long: ReturnType<typeof setTimeout> | undefined;
  const slow = pageLine(el("p", "small"), () => t("stillWorking"));
  const countWait = () => (long = setTimeout(() => wait.appendChild(slow), LONG_WAIT_MS));
  countWait();
  const note = (words: () => string) => turn.appendChild(pageLine(el("p", "note"), words));
  /** The question goes back into the box, so nobody has to write it twice. */
  const failed = (code: string | undefined, fallback: CopyKey = "errOther") => {
    interrupted = true;
    const input = byId<HTMLTextAreaElement>("chat-input");
    if (!input.value) input.value = message;
    note(() => t(ERRORS[code as ErrorCode] ?? fallback));
    if (fallback === "errNet" || fallback === "errSlow") turn.appendChild(helpLine("helpNoWait"));
    settleReply();
  };
  let verses: VerseBundle[] = [];
  /** The verse that stands under the answer. */
  let under: string | undefined;
  /** The helplines that stand in this turn. */
  let help: Help | undefined;
  let doctor: string | undefined;
  /** The passages the answer says it rests on, in its own order. */
  const restsOn: string[] = [];
  let aiCard: HTMLElement | null = null;
  /** What else there is to know. It waits for the end and goes under the answer, because the answer is what they came for. */
  const notices: (() => string)[] = [];
  /**
   * The verses wait until the answer is there, and go under it: the one it rests on in full, the others folded.
   * If no answer came, they are what there is to read, so all of them stand open.
   */
  const settleReply = () => {
    stopWaiting();
    // The flower opens again, seen from above, as the answer stands there.
    if (location.hash === "#talk" && !state.helplines) stand("answer");
    turn.dataset.writing = "no";
    const found = verses;
    verses = [];
    const draw = (b: VerseBundle) => renderVerse(b, { card: () => book.card(b.ref) });
    if (!aiCard) return found.forEach((b) => turn.appendChild(pageWords(() => draw(b))));
    const holds = (b: VerseBundle, id: string) => [b.sanskrit, b.transliteration, ...b.translations, ...b.commentaries].some((p) => p?.id === id);
    // An answer may name no verse. The first one the search found then stands open under it, and a line says that a search
    // found it, so it does not read as the answer's source.
    // A verse that the question itself named is what they asked to see.
    const asked = parseVerseReference(message).kind === "exact" ? found[0] : undefined;
    main = restsOn.map((id) => found.find((b) => holds(b, id))).find(Boolean) ?? asked;
    const best = main;
    if (best) turn.appendChild(pageWords(() => draw(best))).className += " arrive unroll";
    const first = best ?? found[0];
    under ??= first?.ref;
    if (first && !best) {
      turn.appendChild(el("p", "small by-search", t("mayFit"))).dataset.t = "mayFit";
      turn.appendChild(pageWords(() => draw(first))).className += " arrive unroll";
    }
    const others = found.filter((b) => b !== first);
    if (!others.length) return;
    turn.appendChild(
      pageWords(() => {
        const more = fold(t(best ? "moreVerses" : "maybeVerses").replace("{n}", String(others.length)), ...others.map(draw));
        more.className = "more-verses";
        return more;
      })
    );
  };
  /** In danger the numbers take the top of the screen: the painting goes, and the question moves under them. */
  const showHelplines = (panel: SupportPanel, cause?: CopyKey) => {
    state.heavy = true;
    // "Are you Krishna?" brings the numbers only in case. All the others come back with a kept chat.
    if (panel.heading !== "Who is answering you") help = panel.resources.some((r) => r.id === "in-de-addiction-14446") ? "quit" : "talk";
    room.remove();
    if (!panel.takesFocus) return void turn.insertBefore(pageWords(() => renderSoftHelp(panel)), wait);
    still(true);
    hush();
    // Only the first time does it ask for the reader's eye.
    let first = true;
    const shown = pageWords(() => {
      const drawn = renderSupport({ ...panel, takesFocus: first }, cause && t(cause));
      first = false;
      return drawn;
    });
    if (panel.numbersFirst) turn.insertBefore(shown, turn.firstChild);
    else turn.appendChild(shown);
    state.helplines = true;
    // Someone who went on to read something else meanwhile finds it when they come back.
    if (location.hash !== "#talk") return;
    void route();
    (panel.numbersFirst ? turn : shown).scrollIntoView({ block: "start" });
  };
  const offerRetry = (tidy: () => void) => {
    const again = button("btn", t("tryAgain"), () => {
      const input = byId<HTMLTextAreaElement>("chat-input");
      if (state.busy) return;
      if (!navigator.onLine) return updateSendButton();
      if (input.value.trim() === message) input.value = "";
      tidy();
      void sendChatMessage(message);
    });
    (again.firstChild as HTMLElement).dataset.t = "tryAgain";
    state.retry = again;
    turn.appendChild(again);
  };

  const request = new AbortController();
  state.pending = request;
  markWaiting(true);
  let silence: ReturnType<typeof setTimeout> | undefined;
  let tooSlow = false;
  const heardFromServer = () => {
    clearTimeout(silence);
    const due = Date.now() + SILENCE_LIMIT_MS;
    silence = setTimeout(() => {
      // A phone puts a page to sleep behind other apps. Waking up late is not silence, so wait once more.
      if (Date.now() - due > 2_000) return heardFromServer();
      tooSlow = true;
      request.abort();
    }, SILENCE_LIMIT_MS);
  };
  heardFromServer();

  try {
    const post = (token: string | undefined) =>
      fetch("/api/chat", {
        method: "POST",
        signal: request.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          v: 1,
          message,
          lang: settings.match ? "auto" : settings.lang,
          voice: settings.voice,
          history: fitHistory(state.history),
          turnstile_token: token,
        }),
      });

    // Sent at once, check or no check, so that a message about danger gets its helplines without waiting (ADR-028).
    const token = checkToken();
    let res = await post(token);
    let passed: string | undefined;
    if (await asksForCheck(res)) {
      clearTimeout(silence);
      // Nothing is being answered until the check is done, so the line that says it takes longer waits too.
      clearTimeout(long);
      slow.remove();
      waitFor("checkWait");
      const check = byId("turnstile-container");
      const help = helpLine("helpNoWait");
      turn.appendChild(help);
      passed = await passCheck(token, request.signal, () => {
        waitFor("checkTick");
        // Until now the box was out of sight, because nobody had asked anything yet.
        check.classList.add("wanted");
        state.tick = true;
        showTick();
      });
      check.classList.remove("wanted");
      state.tick = false;
      if (state.pending !== request) return;
      help.remove();
      // Once for each finished check. If the server still says no, the person decides what happens next.
      if (passed) {
        waitFor("searching");
        countWait();
        heardFromServer();
        res = await post(passed);
      }
    }

    if (state.pending !== request) return;
    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as {
        error?: { code?: string; message?: string; retry_after_s?: number };
        safety?: string;
        support?: { message?: string };
      } | null;
      const code = errData?.error?.code;
      const panel = supportPanelFor("error", { ...errData });
      if (panel) {
        stopWaiting();
        showHelplines(panel, ERRORS[code as ErrorCode] ?? "errOther");
      } else {
        failed(code);
        const later = errData?.error?.retry_after_s;
        if (code === "VERIFICATION_REQUIRED") {
          offerRetry(() => {
            // A check that finished late is still good. One that was refused is not.
            if (passed || !checkToken()) resetCheck();
            turn.remove();
          });
        } else if (later) note(() => t("againIn").replace("{wait}", waitInWords(later)));
      }
      if (helpLineFor(code)) turn.appendChild(helpLine("helpUnread"));
      return;
    }

    const reader = res.body?.getReader();
    if (!reader) return failed(undefined, "errNet");

    let assistantSummary = "";
    let aiLabel = "";
    /** The soft last line of the AI's card, and why the plain guide took over from Krishna's voice, if it did. */
    let foot: HTMLElement | null = null;
    let whyPlain = "";
    let inVoice = false;
    const parser = new GeetaSseParser({
      onEvent(msg) {
        const panel = supportPanelFor(msg.event, msg.data);
        if (panel) {
          if (panel.takesFocus) stopWaiting();
          showHelplines(panel);
        } else if (msg.event === "status") {
          const stage = String(msg.data.stage ?? "searching");
          waitFor(stage === "searching" ? "searching" : stage === "reflecting" ? "reflecting" : "checking");
        } else if (msg.event === "voice") {
          // The label comes with the answer, and the reason goes under it: the answer is what they came for (ADR-031).
          whyPlain = String(msg.data.message ?? "");
        } else if (msg.event === "citations") {
          const bundles = (msg.data.bundles as VerseBundle[]) ?? [];
          corpusVersion = String(msg.data.corpus_version ?? "synthetic-v1");
          const amb = msg.data.ambiguity as {
            requested: string;
            alternatives: { ref: string }[];
          } | undefined;
          if (amb) {
            const same = amb.alternatives.find((a) => a.ref !== amb.requested);
            notices.push(() => (same ? t("numberAlso").replace("{ref}", same.ref) : t("numberOther").replace("{ref}", amb.requested)));
          }
          verses = bundles;
          const refs = bundles.map((b) => b.ref).join(" · ");
          if (refs) wait.insertBefore(pageLine(el("p", "done"), () => t("foundVerses").replace("{refs}", refs)), now);
          turn.appendChild(wait);
          // The search is over: the next step begins now, not when the server says so.
          waitFor("reflecting");
        } else if (msg.event === "guidance") {
          // The server's AI label stays at the top. It is the same for every paragraph, so an answer is one card.
          // A fixed reply has none, because code wrote it.
          const fixed = msg.data.ai_generated === false;
          const label = fixed ? "" : String(msg.data.label ?? t("aiExplains"));
          if (!aiCard || label !== aiLabel) {
            aiCard = renderAi(label);
            foot = null;
          }
          aiLabel = label;
          const card = aiCard;
          const text = String(msg.data.text ?? "");
          const lang = (msg.data.lang as LangCode) ?? "en";
          const words = el("p", "", text);
          words.lang = tag(lang);
          card.insertBefore(words, foot);
          // Under Krishna's voice: who wrote it, and that no scholar has read it. Under the plain guide: why it is not the voice.
          inVoice = msg.data.voice === "krishna";
          const last = inVoice ? COPY.voiceUnchecked[lang] : whyPlain;
          if (last && !foot) {
            foot = card.appendChild(el("p", "foot", last));
            foot.lang = tag(lang);
            // Said once. The doctor's line opens a card of its own, and would bring the reason a second time.
            whyPlain = "";
          }
          room.remove();
          add(turn, card, wait);
          restsOn.push(...((msg.data.passage_ids as string[] | undefined) ?? []));
          // What is kept comes back under the AI's label, so a fixed reply is not kept. The doctor's line is, by itself.
          if (msg.data.segment_id === "seg-doctor") doctor = text;
          if (!fixed) assistantSummary += (assistantSummary ? " " : "") + text;
          answerLang = lang;
        } else if (isQuietHelp(msg.event, msg.data)) {
          // Right under the words, before any verse.
          state.heavy = true;
          help ??= "under";
          turn.appendChild(quietHelp());
        } else if (msg.event === "warning") {
          const words = () => noticeWords(msg.data.notice, reading.lang) ?? "";
          if (words()) notices.push(words);
        } else if (msg.event === "error") {
          failed(String(msg.data.code ?? ""));
        } else if (msg.event === "done") {
          if (msg.data.outcome === "cards_only") {
            if (!notices.length) notices.push(() => noticeWords("not_written", reading.lang)!);
            notices.push(() => t("searchFound"));
          }
          for (const words of aiCard ? notices : []) aiCard?.appendChild(pageLine(el("p", "foot"), words));
          if (!aiCard && notices.length) note(() => notices.map((words) => words()).join(" "));
          // Heard with its label first, as it is read. Hinglish has no voice of its own.
          if (aiCard && msg.data.outcome !== "support" && answerLang !== "hinglish") {
            const [lang, said] = [answerLang, [aiLabel, assistantSummary].filter(Boolean).join(". ")];
            if (assistantSummary) aiCard.appendChild(listenButton(lang, () => [{ lang, text: said }]));
          }
          settleReply();
          // Only after a whole answer that rests on a verse, and never where a helpline stands.
          if (msg.data.outcome === "complete" && main && assistantSummary && !interrupted && !state.heavy) {
            state.step = turn.appendChild(nextStep(main.ref, feed.children.length, inVoice));
          }
          if (msg.data.outcome !== "support") appendFeedback(turn, answerLang, corpusVersion);
        }
      },
      onInterrupted() {
        failed(undefined, "errNet");
      },
      onContractError() {
        failed(undefined);
      },
    });

    while (true) {
      const { done, value } = await reader.read();
      if (done || state.pending !== request) break;
      heardFromServer();
      if (value) parser.push(value);
    }
    if (state.pending !== request) return;
    parser.end();

    state.history.push({ role: "user", text: message, ...(help && { help }), ...(doctor && { doctor }) });
    if (assistantSummary) state.history.push({ role: "assistant", text: assistantSummary.slice(0, 800), ...(under && { verse: under }) });
    state.history = fitTurns(state.history);
    saveLocalHistory();
  } catch {
    if (state.pending === request) failed(undefined, tooSlow ? "errSlow" : "errNet");
  } finally {
    clearTimeout(silence);
    clearTimeout(long);
    if (state.pending === request) {
      markWaiting(false);
      state.pending = null;
      state.busy = false;
      updateSendButton();
      // A question that came back into the box has more lines than one, and only a box that is there can be measured.
      const input = byId<HTMLTextAreaElement>("chat-input");
      if (input.value) grow(input);
    }
  }
}

/* ---------- Start ---------- */

function initApp(): void {
  watchMotion();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

  loadSettings();
  // Until someone chooses, a Hindi phone reads Hindi and any other reads English behind the language question.
  if (!chosen) settings.lang = readsHindi("auto", navigator.language) ? "hi" : "en";
  applySettings();
  bindLanguage(changeLanguage);
  initHumanCheck();
  watchTyping();
  openKeptChat();

  window.addEventListener("online", updateSendButton);
  window.addEventListener("offline", updateSendButton);
  window.addEventListener("hashchange", () => navigate());
  // The reader's place in a list is kept here (navigate), so the browser need not guess it.
  history.scrollRestoration = "manual";
  // Someone who comes back in the evening finds the evening's painting.
  document.addEventListener?.("visibilitychange", () => {
    if (document.hidden) return hush();
    if (settings.art !== "auto" || state.busy || state.helplines || paintingAt(new Date()) === painting) return;
    applySettings();
    if (current === "today") showPainting(byId("today-art"), painting);
  });
  updateSendButton();

  document.querySelectorAll<HTMLButtonElement>(".lang-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      chosen = true;
      changeSettings({ lang: tile.dataset.lang as LangCode });
      history.replaceState(null, "", `#${pendingPlace || "ask"}`);
      pendingPlace = "";
      navigate("in");
      byId("main-content").focus({ preventScroll: true });
    });
  });

  byId("back-btn").addEventListener("click", () => {
    if (depth > 0) {
      depth--;
      history.back();
    } else go(/^#(read-|topic)/.test(location.hash) ? "read" : "ask");
  });
  // The tab you are on takes you back to its top.
  document.querySelectorAll<HTMLAnchorElement>("#tabs a").forEach((a) =>
    a.addEventListener("click", () => {
      if (a.getAttribute("href") === `#${current}`) window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
      else depth++;
    })
  );
  byId("last-answer").addEventListener("click", () => go("talk"));
  const form = byId<HTMLFormElement>("chat-form");
  const input = byId<HTMLTextAreaElement>("chat-input");
  const count = byId("char-count");
  const error = byId("chat-error");
  try {
    if (sessionStorage.getItem(pendingKey)) {
      markWaiting(false);
      error.dataset.t = "refreshed";
      error.textContent = t("refreshed");
      error.hidden = false;
    }
  } catch {
    // Storage is optional.
  }
  const complain = (key: CopyKey) => {
    error.textContent = t(key);
    error.dataset.t = key;
    error.hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.focus();
  };

  input.addEventListener("input", () => {
    error.hidden = true;
    input.removeAttribute("aria-invalid");
    // The count appears only when it starts to matter.
    const left = 1500 - input.value.length;
    count.hidden = left > 200;
    count.textContent = `${left} ${t("lettersLeft")}`;
  });
  input.addEventListener("input", () => grow(input));
  // Enter sends, and Shift with Enter starts a new line.
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    form.requestSubmit();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.busy) return;
    if (!navigator.onLine) return updateSendButton();
    const message = input.value.trim();
    if (!message) return complain("empty");
    if (message.length > 1500) return complain("tooLong");
    input.value = "";
    input.style.height = "";
    count.hidden = true;
    input.blur();
    void sendChatMessage(message);
  });

  document.querySelectorAll<HTMLButtonElement>("[data-pick]").forEach((pick) => {
    pick.addEventListener("click", () => {
      if (!navigator.onLine) return updateSendButton();
      if (!state.busy) void sendChatMessage(t(pick.dataset.pick as CopyKey));
    });
  });

  initPlace();
  navigate();
  // The flower opens with what is really arriving: the letters, today's verse, and this page itself.
  arrivals([Promise.resolve(), document.fonts?.ready ?? Promise.resolve(), Promise.resolve(fetchToday())]);
}

initApp();
