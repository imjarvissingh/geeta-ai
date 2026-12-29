// Geeta AI — the page: which screen is showing, asking, and answers as they arrive (UX_SPEC.md, SEC-01, PRV-04, PRV-05)
// Renders all corpus and AI text strictly via textContent (never innerHTML) to satisfy SEC-01.
import { readsHindi } from "../../src/shared/hindi-meanings.js";
import { fitHistory } from "../../src/shared/history.js";
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import { helpLineFor, supportPanelFor } from "../../src/shared/support-view.js";
import type { LangCode, VerseBundle } from "../../src/shared/types.js";
import { showChapter, showContents, showTopic, showToday, verseByRef, type BookActions } from "./book.js";
import { renderCardMaker } from "./card.js";
import type { CopyKey } from "./copy.js";
import { add, button, byId, el, reading, t, tag } from "./dom.js";
import { renderLeaf } from "./leaf.js";
import { showMore, type Settings } from "./more.js";
import { asksForCheck, checkToken, initHumanCheck, passCheck, resetCheck } from "./human-check.js";
import { renderSupport } from "./support.js";

const LOCAL_HISTORY_KEY = "geeta_ai_local_history_v1";
/** The server sends a sign of life every 2 s while it works, so this much silence means the connection is lost. */
const SILENCE_LIMIT_MS = 20_000;
/** Language, text size, and light or dark. Never anything the reader typed. */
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
  lastCorpusVersion: "synthetic-v1",
  lastLang: "en" as LangCode,
};

const settings: Settings = { lang: "hi", match: false, size: "m", look: "auto" };
let chosen = false;

/* ---------- Settings ---------- */

function loadSettings(): void {
  try {
    const saved = JSON.parse(localStorage.getItem(READING_KEY) ?? "{}") as Partial<Settings>;
    if (saved.lang === "en" || saved.lang === "hi" || saved.lang === "hinglish") {
      settings.lang = saved.lang;
      chosen = true;
    }
    if (saved.size === "l" || saved.size === "xl") settings.size = saved.size;
    if (saved.look === "light" || saved.look === "dark") settings.look = saved.look;
    settings.match = saved.match === true;
  } catch {
    // Storage is off or damaged: start from the defaults.
  }
}

function applySettings(): void {
  const root = document.documentElement;
  root.dataset.size = settings.size;
  if (settings.look === "auto") delete root.dataset.theme;
  else root.dataset.theme = settings.look;

  reading.lang = settings.lang;
  root.lang = tag(settings.lang);
  document.querySelectorAll<HTMLElement>("[data-t]").forEach((node) => {
    node.textContent = t(node.dataset.t as CopyKey);
  });
  byId("send-word").textContent = t(state.busy ? "sending" : "send");
  byId<HTMLTextAreaElement>("chat-input").placeholder = t("askHint");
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

function go(place: string): void {
  depth++;
  if (location.hash === `#${place}`) route();
  else location.hash = place;
}

const book: BookActions = {
  go,
  card: (ref) => go(`card-${ref.replace(".", "-")}`),
  ask: (ref) => {
    byId<HTMLTextAreaElement>("chat-input").value = t("askAboutText").replace("{ref}", ref);
    go("ask");
    byId("chat-input").focus();
  },
};

function show(view: View, stage: "start" | "talk" = "start"): void {
  const changed = document.body.dataset.view !== view || document.body.dataset.stage !== stage;
  document.body.dataset.view = view;
  document.body.dataset.stage = stage;
  for (const v of VIEWS) byId(`view-${v}`).hidden = v !== view;
  byId("view-ask").dataset.stage = stage;
  byId("tabs").hidden = view === "language";
  document.querySelectorAll<HTMLAnchorElement>("#tabs a").forEach((a) => {
    const here = a.dataset.tab === (view === "card" ? "today" : view);
    if (here) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.title = `${t(TITLES[view])} · Geeta AI`;
  if (changed) window.scrollTo(0, 0);
}

function route(): void {
  const place = location.hash.slice(1) || (chosen ? "ask" : "language");
  const [name, a, b] = place.split("-");
  const back = byId<HTMLButtonElement>("back-btn");
  back.hidden = true;
  if (!chosen && name !== "language") {
    // A shared address still opens after the language question.
    pendingPlace = place;
    return show("language");
  }
  if (name === "language") return show("language");
  if (name === "today") {
    show("today");
    return void showToday(byId("today-leaf"), book);
  }
  if (name === "read" || name === "topic") {
    show("read");
    const home = byId("read-body");
    byId("read-title").hidden = a !== undefined;
    back.hidden = a === undefined;
    if (a !== undefined) window.scrollTo(0, 0);
    if (name === "topic") return void showTopic(home, Number(a), book);
    if (a !== undefined) return void showChapter(home, Number(a), Number(b ?? 1), book);
    return showContents(home, book);
  }
  if (name === "card" && a && b) {
    show("card");
    back.hidden = false;
    const home = byId("card-body");
    home.textContent = t("drawing");
    return void verseByRef(`${Number(a)}.${Number(b)}`)
      .then((bundle) => renderCardMaker(home, bundle))
      .catch(() => (home.textContent = t("loadFailed")));
  }
  if (name === "more") {
    show("more");
    return showMore(byId("more-body"), {
      settings,
      change: (next) => {
        changeSettings(next);
        // New words for the whole page; the reader stays where they were.
        if (next.lang) {
          route();
          byId(`lang-${next.lang}`).focus();
        }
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
  back.hidden = !talking;
  byId("last-answer").hidden = !byId("chat-feed").hasChildNodes();
  byId("ask-label").textContent = t(talking ? "askMore" : "askField");
  show("ask", talking ? "talk" : "start");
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
  state.busy = false;
  updateSendButton();
  state.history = [];
  state.localHistoryEnabled = false;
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
  initHumanCheck();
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
}

function renderQuestion(text: string): HTMLElement {
  const you = el("div", "you");
  add(you, el("span", "small", t("youAsked")), el("p", "", text));
  return you;
}

function renderAi(label: string): HTMLElement {
  const card = el("section", "ai arrive");
  card.appendChild(el("p", "ai-label", label));
  return card;
}

const ERRORS: Record<string, CopyKey> = {
  BUSY: "errBusy",
  BUDGET_EXHAUSTED: "errBudget",
  RATE_LIMITED: "errRate",
  VERIFICATION_REQUIRED: "checkFailed",
};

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

/** One calm line with the helplines a tap away. */
function helpLine(key: CopyKey): HTMLElement {
  const line = el("p", "small", `${t(key)} `);
  const a = el("a", "", t("openHelp"));
  a.href = "/support";
  line.appendChild(a);
  return line;
}

let retry: HTMLElement | null = null;

async function sendChatMessage(message: string): Promise<void> {
  const feed = byId("chat-feed");
  // An old "Try again" would send a question twice.
  retry?.remove();
  retry = null;

  const turn = el("article", "turn");
  const wait = el("p", "wait", t("searching"));
  wait.setAttribute("role", "status");
  add(turn, renderQuestion(message), wait);
  feed.appendChild(turn);
  go("talk");
  turn.scrollIntoView({ block: "start" });

  state.busy = true;
  updateSendButton();
  const note = (words: string) => turn.appendChild(el("p", "note", words));
  /** The question goes back into the box, so nobody has to write it twice. */
  const failed = (code: string | undefined, fallback: CopyKey = "errOther") => {
    wait.remove();
    const input = byId<HTMLTextAreaElement>("chat-input");
    if (!input.value) input.value = message;
    note(t((code && ERRORS[code]) || fallback));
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
          history: fitHistory(state.history),
          turnstile_token: token,
        }),
      });

    // Sent at once, check or no check, so that a message about danger gets its helplines without waiting.
    const token = checkToken();
    let res = await post(token);
    let passed: string | undefined;
    if (await asksForCheck(res)) {
      clearTimeout(silence);
      initHumanCheck();
      wait.textContent = t("checkRuns");
      const help = helpLine("helpNoWait");
      turn.appendChild(help);
      const input = byId<HTMLTextAreaElement>("chat-input");
      const tickNote = byId("chat-error");
      let ticking = false;
      passed = await passCheck(token, request.signal, () => {
        // The box to tick stands beside the question field, so go there and show the question in it.
        ticking = true;
        input.value = message;
        tickNote.textContent = t("tickBox");
        tickNote.hidden = false;
        go("ask");
        byId("turnstile-container").scrollIntoView({ block: "center" });
      });
      if (ticking) tickNote.hidden = true;
      if (state.pending !== request) return;
      help.remove();
      if (ticking) go("talk");
      // Once for each finished check. If the server still says no, the person decides what happens next.
      if (passed) {
        if (ticking) input.value = "";
        wait.textContent = t("searching");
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
      const panel = supportPanelFor("error", { ...errData });
      if (panel) {
        wait.remove();
        turn.appendChild(renderSupport(panel, errData?.error?.message));
      } else {
        const code = errData?.error?.code;
        failed(code);
        if (code === "VERIFICATION_REQUIRED") {
          retry = button("btn btn-main", t("tryAgain"), () => {
            if (state.busy) return;
            const input = byId<HTMLTextAreaElement>("chat-input");
            if (input.value.trim() === message) input.value = "";
            // A check that finished late is still good. One that was refused is not.
            if (passed || !checkToken()) resetCheck();
            turn.remove();
            void sendChatMessage(message);
          });
          turn.appendChild(retry);
        }
        if (helpLineFor(code)) turn.appendChild(helpLine("notCheckedLine"));
      }
      return;
    }

    const reader = res.body?.getReader();
    if (!reader) return;

    let assistantSummary = "";
    let firstLeaf = true;
    let aiCard: HTMLElement | null = null;
    let aiLabel = "";
    const parser = new GeetaSseParser({
      onEvent(msg) {
        const panel = supportPanelFor(msg.event, msg.data);
        if (panel) {
          if (panel.takesFocus) wait.remove();
          turn.appendChild(renderSupport(panel));
        } else if (msg.event === "status") {
          const stage = String(msg.data.stage ?? "searching");
          wait.textContent = t(stage === "searching" ? "searching" : stage === "reflecting" ? "reflecting" : "checking");
        } else if (msg.event === "citations") {
          const bundles = (msg.data.bundles as VerseBundle[]) ?? [];
          state.lastCorpusVersion = String(msg.data.corpus_version ?? "synthetic-v1");
          const amb = msg.data.ambiguity as {
            requested: string;
            shown: { ref: string; scheme: string };
            alternatives: { ref: string; scheme: string; note: string }[];
          } | undefined;
          if (amb) {
            const notes = amb.alternatives.map((a) => `${a.ref} (${a.scheme}): ${a.note}`).join(" ");
            note(`${t("numbering")}: ${amb.requested}, ${amb.shown.scheme}. ${notes}`);
          }
          for (const b of bundles) {
            if (firstLeaf) turn.appendChild(el("p", "colours", t("guide")));
            firstLeaf = false;
            const leaf = renderLeaf(b, { card: () => book.card(b.ref) });
            leaf.classList.add("arrive");
            turn.appendChild(leaf);
          }
          turn.appendChild(wait);
        } else if (msg.event === "guidance") {
          // The server's AI label stays at the top. Paragraphs under the same label share one card.
          const label = String(msg.data.label ?? t("aiExplains"));
          if (!aiCard || label !== aiLabel) aiCard = renderAi(label);
          aiLabel = label;
          const card = aiCard;
          const text = String(msg.data.text ?? "");
          const lang = (msg.data.lang as LangCode) ?? "en";
          card.appendChild(el("p", "", text)).lang = tag(lang);
          add(turn, card, wait);
          assistantSummary += (assistantSummary ? " " : "") + text;
          state.lastLang = lang;
        } else if (msg.event === "warning") {
          note(String(msg.data.message ?? msg.data.code));
        } else if (msg.event === "error") {
          failed(String(msg.data.code ?? ""));
        } else if (msg.event === "done") {
          wait.remove();
          if (msg.data.outcome === "cards_only") note(t("cardsOnly"));
          if (msg.data.outcome !== "support") {
            appendFeedback(turn);
            // Checked once, the session is known. The check comes back if the server asks for it again.
            byId("turnstile-container").hidden = true;
          }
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
  window.addEventListener("hashchange", route);
  updateSendButton();

  document.querySelectorAll<HTMLButtonElement>(".lang-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      chosen = true;
      changeSettings({ lang: tile.dataset.lang as LangCode });
      history.replaceState(null, "", `#${pendingPlace || "ask"}`);
      pendingPlace = "";
      route();
      byId("main-content").focus({ preventScroll: true });
    });
  });

  byId("back-btn").addEventListener("click", () => {
    if (depth > 0) {
      depth--;
      history.back();
    } else go(document.body.dataset.view === "read" ? "read" : "ask");
  });
  byId("last-answer").addEventListener("click", () => go("talk"));
  byId("start-over").addEventListener("click", () => {
    go("ask");
    byId("chat-input").focus();
  });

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
  // On a phone the keyboard needs the room that the four places take.
  if (window.matchMedia("(pointer: coarse)").matches) {
    input.addEventListener("focus", () => document.body.classList.add("typing"));
    input.addEventListener("blur", () => document.body.classList.remove("typing"));
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.busy) return;
    const message = input.value.trim();
    if (!message) return complain("empty");
    if (message.length > 1500) return complain("tooLong");
    input.value = "";
    count.hidden = true;
    input.blur();
    void sendChatMessage(message);
  });

  document.querySelectorAll<HTMLButtonElement>("[data-pick]").forEach((pick) => {
    pick.addEventListener("click", () => {
      if (!state.busy) void sendChatMessage(t(pick.dataset.pick as CopyKey));
    });
  });

  route();
}

initApp();
