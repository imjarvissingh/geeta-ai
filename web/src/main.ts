// Geeta AI — the page: which screen is showing, asking, and answers as they arrive (UX_SPEC.md, SEC-01, PRV-04, PRV-05)
// Renders all corpus and AI text strictly via textContent (never innerHTML) to satisfy SEC-01.
import { readsHindi } from "../../src/shared/hindi-meanings.js";
import { fitHistory } from "../../src/shared/history.js";
import { noticeWords } from "../../src/shared/notices.js";
import { parseVerseReference } from "../../src/shared/references.js";
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import { helpLineFor, isQuietHelp, supportPanelFor, type SupportPanel } from "../../src/shared/support-view.js";
import type { ErrorCode, LangCode, VerseBundle } from "../../src/shared/types.js";
import { credit, fetchAhead, hang, ORDER, paintingAt, PAINTINGS, type PaintingName } from "./art.js";
import { fetchToday, showChapter, showContents, showTopic, showToday, verseByRef, type BookActions } from "./book.js";
import { renderCardMaker } from "./card.js";
import { COPY, ERRORS, type CopyKey } from "./copy.js";
import { add, button, byId, el, reading, t, tag } from "./dom.js";
import { asksForCheck, checkToken, initHumanCheck, passCheck, resetCheck } from "./human-check.js";
import { hush, listenButton } from "./listen.js";
import { showMore, type Settings } from "./more.js";
import { calm, move, openCurtain, still, wayBetween, type Way } from "./motion.js";
import { arrivals, initPlace, nameControls, relight, stand } from "./place.js";
import { quietHelp, renderSoftHelp, renderSupport } from "./support.js";
import { fold, renderVerse, verseWaits } from "./verse.js";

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
}

const state = {
  localHistoryEnabled: false,
  history: [] as LocalTurn[],
  busy: false,
  /** The question being answered. Clearing the chat drops it, and a dropped question may not touch the history. */
  pending: null as AbortController | null,
  /** The last "Try again" button, until it is used or another question is sent. */
  retry: null as HTMLElement | null,
  /** This talk has brought helplines. Until it is erased, no painting takes room above it on a phone. */
  helplines: false,
  lastCorpusVersion: "synthetic-v1",
  lastLang: "en" as LangCode,
};

const settings: Settings = { lang: "hi", match: false, voice: "krishna", size: "m", bold: false, mood: "own", art: "auto" };
let chosen = false;
/** The one that hangs now, on every screen. Its theme gives the page its colours. */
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
  root.lang = tag(settings.lang);
  byId("ai-line").dataset.t = settings.voice === "krishna" ? "aiLineVoice" : "aiLine";
  document.querySelectorAll<HTMLElement>("[data-t]").forEach((node) => {
    node.textContent = t(node.dataset.t as CopyKey);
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
}

/* ---------- Moving between screens. Each has an address, so the phone's own Back button works. ---------- */

const VIEWS = ["language", "ask", "today", "read", "card", "more"] as const;
type View = (typeof VIEWS)[number];
const TITLES: Record<View, CopyKey> = { language: "language", ask: "navAsk", today: "todayTitle", read: "readTitle", card: "cardTitle", more: "moreTitle" };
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

const book: BookActions = {
  go,
  turn: (place) => location.replace(`#${place}`),
  card: (ref) => go(`card-${ref.replace(".", "-")}`),
  ask: (ref) => {
    byId<HTMLTextAreaElement>("chat-input").value = t("askAboutText").replace("{ref}", ref);
    go("ask");
    byId("chat-input").focus();
  },
};

/** How much of a phone's screen the painting takes: all of it above the question, a band, or none. A computer always shows it. */
type Frame = "full" | "band" | "none";

/** Shows a screen. `close` is how near the painting comes: 0 shows its whole scene, and each step in goes nearer to Krishna. */
function show(view: View, stage: "start" | "talk" = "start", frame: Frame = "none", close = 0): void {
  const body = document.body.dataset;
  body.view = view;
  body.stage = stage;
  body.frame = frame;
  for (const v of VIEWS) byId(`view-${v}`).hidden = v !== view;
  byId("view-ask").dataset.stage = stage;
  byId("tabs").hidden = view === "language";
  // Help stands at the top right everywhere. Beside it is Back, or on the first screens the app's name.
  const opening = stage === "start" && (view === "ask" || view === "language");
  byId("back-btn").hidden = opening;
  byId("mark").hidden = !opening;
  document.querySelectorAll<HTMLAnchorElement>("#tabs a").forEach((a, i) => {
    // On the opening there is room for its whole name.
    if (a.dataset.tab === "today") a.textContent = t((a.dataset.t = opening ? "todayTitle" : "navToday") as CopyKey);
    const here = a.dataset.tab === (view === "card" ? "today" : view);
    if (here) {
      a.setAttribute("aria-current", "page");
      byId("tabs").dataset.at = String(i);
    } else a.removeAttribute("aria-current");
  });
  document.title = `${t(TITLES[view])} · Geeta AI`;

  // The opening, a wait and an answer are three views of one place, with the lotus. The reading rooms have a painting.
  // Beside the helplines there is neither.
  const pose = view !== "ask" && view !== "language" ? null : opening ? "home" : state.helplines ? null : state.busy ? "wait" : "answer";
  body.place = pose ? "lotus" : view === "ask" ? "none" : "painting";
  byId("scene-controls").hidden = !pose;
  stand(pose);
  painted = body.place === "painting" ? hang(painting, close) : Promise.resolve(true);
  const bar = body.place === "painting" && frame !== "none" ? PAINTINGS[painting].edge : getComputedStyle(document.body).getPropertyValue("--panel");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bar);
  byId("art-credit").textContent = "";
  if (body.place === "painting") credit(byId("art-credit"), painting, true);
}

/** Resolves when the painting can be seen. */
let painted: Promise<boolean> = Promise.resolve(false);

/** Draws the place in the address. Gives a promise when its words still have to come. */
function route(): Promise<void> | void {
  const place = placeNow();
  const [name, a, b] = place.split("-");
  if (!chosen && name !== "language") {
    // A shared address still opens after the language question.
    pendingPlace = place;
    return show("language", "start", "full");
  }
  if (name === "language") return show("language", "start", "full");
  if (name === "today") {
    show("today", "start", "band", 0.55);
    return showToday(byId("today-verse"), book);
  }
  if (name === "read" || name === "topic") {
    const inside = a !== undefined || name === "topic";
    show("read", "start", inside ? "none" : "band", inside ? 0.8 : 0.3);
    const home = byId("read-body");
    byId("read-title").hidden = a !== undefined;
    if (name === "topic") return showTopic(home, Number(a), book);
    if (a !== undefined) return showChapter(home, Number(a), Number(b ?? 1), book);
    return showContents(home, book);
  }
  if (name === "card" && a && b) {
    show("card", "start", "none", 0.8);
    const home = byId("card-body");
    home.textContent = "";
    home.appendChild(verseWaits());
    return verseByRef(`${Number(a)}.${Number(b)}`)
      .then((bundle) => renderCardMaker(home, bundle, painting))
      .catch(() => void (home.textContent = t("loadFailed")));
  }
  if (name === "more") {
    show("more", "start", "band", 0.15);
    return showMore(byId("more-body"), {
      book,
      settings,
      change: (next) => {
        // The page takes its new light, words or size as one picture. The reader stays where they were, on the choice they made.
        const take = () =>
          move("light", current, current, () => {
            changeSettings(next);
            route();
            const [key, value] = Object.entries(next)[0]!;
            document.getElementById(typeof value === "boolean" ? `${key}-toggle` : `${key}-${value}`)?.focus({ preventScroll: true });
            return painted;
          });
        const mine = ++choice;
        if (!next.art) return take();
        // The colours come with their painting, not before it. On a slow line they wait a moment at most.
        const ahead = fetchAhead(next.art === "auto" ? paintingAt(new Date()) : next.art);
        void Promise.race([ahead, new Promise((r) => setTimeout(r, 1_200))]).then(() => mine === choice && take());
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
  show("ask", talking ? "talk" : "start", !talking ? "full" : state.helplines ? "none" : "band");
}
let pendingPlace = "";
/** Counts the choices made in My Gita, so that only the newest theme is taken when two are picked quickly. */
let choice = 0;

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
    for (const k of state.history) {
      if (k.role === "user") feed.appendChild(renderQuestion(k.text));
      else {
        const card = renderAi(t("aiExplains"));
        card.appendChild(el("p", "", k.text));
        feed.appendChild(card);
      }
    }
  } catch {
    // Nothing readable is kept.
  }
}

async function clearChat(): Promise<boolean> {
  // Drop the question being answered first, so that nothing it still brings can come back.
  state.pending?.abort();
  state.pending = null;
  state.retry = null;
  state.busy = false;
  updateSendButton();
  state.history = [];
  state.localHistoryEnabled = false;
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
  if (state.busy) send.setAttribute("aria-busy", "true");
  else send.removeAttribute("aria-busy");
  byId("send-word").textContent = t(state.busy ? "sending" : "send");
  // "Asking…" is a long word. On a small phone it would leave no room for the hint, and the hint has nothing to say just then.
  byId<HTMLTextAreaElement>("chat-input").placeholder = state.busy ? "" : t("askHint");
}

function renderQuestion(text: string): HTMLElement {
  const you = el("div", "you");
  add(you, el("span", "small", t("youAsked")), el("p", "", text));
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
  const line = el("p", "note", `${t(words)} `);
  const a = el("a", "", t("openHelp"));
  a.href = "/support";
  line.appendChild(a);
  return line;
}

function appendFeedback(home: HTMLElement): void {
  const box = el("div", "asked");
  box.appendChild(el("p", "", t("helped")));
  const status = el("p", "small");
  status.setAttribute("role", "status");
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
          lang: state.lastLang,
          corpus_version: state.lastCorpusVersion,
          model_version: "mock-gemma-4-26b-a4b-it",
        }),
      });
      status.textContent = t(res.ok ? "thanks" : "feedbackFailed");
    } catch {
      status.textContent = t("feedbackFailed");
    }
  };
  const yes = button("btn btn-quiet", t("yes"), () => void send("helpful"));
  const no = button("btn btn-quiet", t("no"), () => void send("not_helpful", "not_relevant"));
  add(box, yes, no, status);
  home.appendChild(box);
}

async function sendChatMessage(message: string): Promise<void> {
  const feed = byId("chat-feed");
  // One question at a time. An old "Try again" would send it twice.
  state.retry?.remove();
  state.retry = null;

  const turn = el("article", "turn");
  // What is really happening, a line for each step: the ones that are done stay, and a dot breathes beside the one at work.
  const wait = el("div", "wait");
  wait.setAttribute("role", "status");
  const now = el("p", "now", t("searching"));
  wait.appendChild(now);
  const waitFor = (words: string) => {
    if (now.textContent !== words) now.textContent = words;
  };
  add(turn, renderQuestion(message), wait);
  feed.appendChild(turn);
  if (feed.children.length > 1) landOn = turn;
  state.busy = true;
  updateSendButton();
  go("talk");
  const long = setTimeout(() => wait.appendChild(el("p", "small", t("stillWorking"))), LONG_WAIT_MS);
  const note = (words: string) => turn.appendChild(el("p", "note", words));
  /** The question goes back into the box, so nobody has to write it twice. */
  const failed = (code: string | undefined, fallback: CopyKey = "errOther") => {
    const input = byId<HTMLTextAreaElement>("chat-input");
    if (!input.value) input.value = message;
    grow(input);
    note(t(ERRORS[code as ErrorCode] ?? fallback));
    settleReply();
  };
  let verses: VerseBundle[] = [];
  /** The passages the answer says it rests on, in its own order. */
  const restsOn: string[] = [];
  let aiCard: HTMLElement | null = null;
  /** What else there is to know. It waits for the end and goes under the answer, because the answer is what they came for. */
  const notices: string[] = [];
  /**
   * The verses wait until the answer is there, and go under it: the one it rests on in full, the others folded.
   * If no answer came, they are what there is to read, so all of them stand open.
   */
  const settleReply = () => {
    wait.remove();
    // The flower opens again, seen from above, as the answer stands there.
    if (location.hash === "#talk" && !state.helplines) stand("answer");
    turn.dataset.writing = "no";
    const found = verses;
    verses = [];
    const draw = (b: VerseBundle) => renderVerse(b, { card: () => book.card(b.ref) });
    if (!aiCard) return found.forEach((b) => turn.appendChild(draw(b)));
    const holds = (b: VerseBundle, id: string) => [b.sanskrit, b.transliteration, ...b.translations, ...b.commentaries].some((p) => p?.id === id);
    // An answer may name no verse. A search result in full under it would look like its source, so those stay folded.
    // A verse that the question itself named is what they asked to see.
    const asked = parseVerseReference(message).kind === "exact" ? found[0] : undefined;
    const main = restsOn.map((id) => found.find((b) => holds(b, id))).find(Boolean) ?? asked;
    if (main) turn.appendChild(draw(main)).className += " arrive unroll";
    const others = found.filter((b) => b !== main);
    if (others.length) turn.appendChild(fold(t(main ? "moreVerses" : "maybeVerses").replace("{n}", String(others.length)), ...others.map(draw))).className = "more-verses";
  };
  /** In danger the numbers take the top of the screen: the painting goes, and the question moves under them. */
  const showHelplines = (panel: SupportPanel, cause?: string) => {
    if (!panel.takesFocus) return void turn.insertBefore(renderSoftHelp(panel), wait);
    still(true);
    hush();
    const shown = renderSupport(panel, cause);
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
      if (input.value.trim() === message) input.value = "";
      tidy();
      void sendChatMessage(message);
    });
    state.retry = again;
    turn.appendChild(again);
  };

  const request = new AbortController();
  state.pending = request;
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
      waitFor(t("checkWait"));
      const check = byId("turnstile-container");
      const help = helpLine("helpNoWait");
      turn.appendChild(help);
      passed = await passCheck(token, request.signal, () => {
        waitFor(t("checkTick"));
        // Until now the box was out of sight, because nobody had asked anything yet.
        check.classList.add("wanted");
        check.scrollIntoView({ block: "nearest" });
      });
      check.classList.remove("wanted");
      if (state.pending !== request) return;
      help.remove();
      // Once for each finished check. If the server still says no, the person decides what happens next.
      if (passed) {
        waitFor(t("searching"));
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
        wait.remove();
        showHelplines(panel, t(ERRORS[code as ErrorCode] ?? "errOther"));
      } else {
        failed(code);
        const later = errData?.error?.retry_after_s;
        if (code === "VERIFICATION_REQUIRED") {
          offerRetry(() => {
            // A check that finished late is still good. One that was refused is not.
            if (passed || !checkToken()) resetCheck();
            turn.remove();
          });
        } else if (later) note(t("againIn").replace("{wait}", waitInWords(later)));
      }
      if (helpLineFor(code)) turn.appendChild(helpLine("helpUnread"));
      return;
    }

    const reader = res.body?.getReader();
    if (!reader) return;

    let assistantSummary = "";
    let aiLabel = "";
    /** The soft last line of the AI's card, and why the plain guide took over from Krishna's voice, if it did. */
    let foot: HTMLElement | null = null;
    let whyPlain = "";
    const parser = new GeetaSseParser({
      onEvent(msg) {
        const panel = supportPanelFor(msg.event, msg.data);
        if (panel) {
          if (panel.takesFocus) wait.remove();
          showHelplines(panel);
        } else if (msg.event === "status") {
          const stage = String(msg.data.stage ?? "searching");
          waitFor(t(stage === "searching" ? "searching" : stage === "reflecting" ? "reflecting" : "checking"));
        } else if (msg.event === "voice") {
          // The label comes with the answer, and the reason goes under it: the answer is what they came for (ADR-031).
          whyPlain = String(msg.data.message ?? "");
        } else if (msg.event === "citations") {
          const bundles = (msg.data.bundles as VerseBundle[]) ?? [];
          state.lastCorpusVersion = String(msg.data.corpus_version ?? "synthetic-v1");
          const amb = msg.data.ambiguity as {
            requested: string;
            alternatives: { ref: string }[];
          } | undefined;
          if (amb) {
            const same = amb.alternatives.find((a) => a.ref !== amb.requested);
            notices.push(same ? t("numberAlso").replace("{ref}", same.ref) : t("numberOther").replace("{ref}", amb.requested));
          }
          verses = bundles;
          if (bundles.length) wait.insertBefore(el("p", "done", t("foundVerses").replace("{refs}", bundles.map((b) => b.ref).join(" · "))), now);
          turn.appendChild(wait);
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
          const last = msg.data.voice === "krishna" ? COPY.voiceUnchecked[lang] : whyPlain;
          if (last && !foot) {
            foot = card.appendChild(el("p", "foot", last));
            foot.lang = tag(lang);
          }
          add(turn, card, wait);
          restsOn.push(...((msg.data.passage_ids as string[] | undefined) ?? []));
          // What is kept comes back under the AI's label, so a fixed reply is not kept.
          if (!fixed) assistantSummary += (assistantSummary ? " " : "") + text;
          state.lastLang = lang;
        } else if (isQuietHelp(msg.event, msg.data)) {
          // Right under the words, before any verse.
          turn.appendChild(quietHelp());
        } else if (msg.event === "warning") {
          const words = noticeWords(msg.data.notice, reading.lang);
          if (words) notices.push(words);
        } else if (msg.event === "error") {
          failed(String(msg.data.code ?? ""));
        } else if (msg.event === "done") {
          if (msg.data.outcome === "cards_only") {
            if (!notices.length) notices.push(noticeWords("not_written", reading.lang)!);
            notices.push(t("searchFound"));
          }
          for (const words of aiCard ? notices : []) aiCard?.appendChild(el("p", "foot", words)).setAttribute("lang", tag(reading.lang));
          if (!aiCard && notices.length) note(notices.join(" "));
          // Heard with its label first, as it is read. Hinglish has no voice of its own.
          if (aiCard && msg.data.outcome !== "support" && state.lastLang !== "hinglish") {
            const [lang, said] = [state.lastLang, [aiLabel, assistantSummary].filter(Boolean).join(". ")];
            if (assistantSummary) aiCard.appendChild(listenButton(lang, () => [{ lang, text: said }]));
          }
          settleReply();
          if (msg.data.outcome !== "support") appendFeedback(turn);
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

    state.history.push({ role: "user", text: message });
    if (assistantSummary) state.history.push({ role: "assistant", text: assistantSummary.slice(0, 800) });
    state.history = fitHistory(state.history);
    saveLocalHistory();
  } catch {
    if (state.pending === request) failed(undefined, tooSlow ? "errSlow" : "errNet");
  } finally {
    clearTimeout(silence);
    clearTimeout(long);
    if (state.pending === request) {
      state.pending = null;
      state.busy = false;
      updateSendButton();
    }
  }
}

/* ---------- Start ---------- */

function initApp(): void {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

  loadSettings();
  // Until someone chooses, a Hindi phone reads Hindi and any other reads English behind the language question.
  if (!chosen) settings.lang = readsHindi("auto", navigator.language) ? "hi" : "en";
  applySettings();
  initHumanCheck();
  openKeptChat();

  window.addEventListener("online", updateSendButton);
  window.addEventListener("offline", updateSendButton);
  window.addEventListener("hashchange", () => navigate());
  // The reader's place in a list is kept here (navigate), so the browser need not guess it.
  history.scrollRestoration = "manual";
  // The light changes with the day. Someone who comes back in the evening finds the evening's painting.
  document.addEventListener?.("visibilitychange", () => {
    if (document.hidden) return hush();
    if (settings.art !== "auto" || state.busy || state.helplines || paintingAt(new Date()) === painting) return;
    move("light", current, current, () => {
      applySettings();
      void route();
      return painted;
    });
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
  const complain = (key: CopyKey) => {
    error.textContent = t(key);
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
      if (!state.busy) void sendChatMessage(t(pick.dataset.pick as CopyKey));
    });
  });

  initPlace();
  navigate();
  openCurtain(painted);
  // The flower opens with what is really arriving: the letters, today's verse, and this page itself.
  arrivals([Promise.resolve(), document.fonts?.ready ?? Promise.resolve(), Promise.resolve(fetchToday())]);
}

initApp();
