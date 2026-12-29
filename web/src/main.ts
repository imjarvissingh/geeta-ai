// Geeta AI — Accessible Editorial Web UI / PWA (UX_SPEC.md, SEC-01, PRV-04, PRV-05)
// Renders all corpus and AI text strictly via textContent (never innerHTML) to satisfy SEC-01.
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import type {
  ConceptNode,
  LangCode,
  RequestLang,
  SupportResource,
  VerseBundle,
  VoiceId,
} from "../../src/shared/types.js";
import { readsHindi } from "../../src/shared/hindi-meanings.js";
import { quoteNoteFor } from "../../src/shared/quoted-speech.js";
import { hindiSlot, setHindiReader } from "./hindi.js";
import { fitHistory } from "../../src/shared/history.js";

const LOCAL_HISTORY_KEY = "geeta_ai_local_history_v1";
/** The server sends a sign of life every 2 s while it works, so this much silence means the connection is lost. */
const SILENCE_LIMIT_MS = 20_000;

interface LocalTurn {
  role: "user" | "assistant";
  text: string;
}

const state = {
  lang: "auto" as RequestLang,
  voice: "krishna" as VoiceId,
  localHistoryEnabled: false,
  history: [] as LocalTurn[],
  busy: false,
  /** The question being answered. Clearing the chat drops it, and a dropped question may not touch the history. */
  pending: null as AbortController | null,
  lastCorpusVersion: "synthetic-v1",
  lastLang: "en" as LangCode,
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function updateOnlineState(): void {
  const offlineBanner = document.getElementById("offline-banner");
  const sendBtn = document.getElementById("send-btn") as HTMLButtonElement | null;
  const isOffline = !navigator.onLine;
  if (offlineBanner) offlineBanner.hidden = !isOffline;
  if (sendBtn) sendBtn.disabled = isOffline || state.busy;
}

function saveLocalHistory(): void {
  if (!state.localHistoryEnabled) return;
  try {
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(state.history.slice(-12)));
  } catch {
    // ignore storage quota errors
  }
}

/** Who speaks the verse, and whose words they are when the speaker is quoting someone. */
function appendSpeaker(card: HTMLElement, verseId: string, speaker: string | null): void {
  const quote = quoteNoteFor(verseId);
  if (speaker) {
    const own = speaker === "Krishna" && !quote;
    card.appendChild(el("div", "verse-speaker", own ? "Krishna's own words to Arjuna, from the Gita" : `Speaker: ${speaker}`));
  }
  if (quote) card.appendChild(el("p", "quote-note", quote.en));
}

function renderVerseCard(bundle: VerseBundle): HTMLElement {
  const card = el("article", "verse-card");
  card.appendChild(el("span", "badge-label", `Scripture · ${bundle.ref} (${bundle.scheme})`));

  appendSpeaker(card, bundle.verse_id, bundle.speaker);
  if (bundle.sanskrit) {
    const p = el("p", "verse-sanskrit devanagari", bundle.sanskrit.text);
    p.lang = "sa";
    card.appendChild(p);
  }
  if (bundle.transliteration) {
    card.appendChild(el("p", "verse-translit", bundle.transliteration.text));
  }
  card.appendChild(hindiSlot(bundle.verse_id));
  for (const tr of bundle.translations) {
    const wrap = el("div", "verse-translation");
    wrap.appendChild(el("span", "badge-label", `Translation · ${tr.translator ?? tr.author} (${tr.edition_title})`));
    const p = el("p", tr.lang === "hi" ? "devanagari" : "", tr.text);
    p.lang = tr.lang;
    wrap.appendChild(p);
    card.appendChild(wrap);
  }
  if (bundle.variant_note) {
    card.appendChild(el("p", "verse-meta", `Numbering note: ${bundle.variant_note}`));
  }
  if (bundle.commentaries.length > 0) {
    const details = el("details", "commentary-box");
    const summary = el("summary", "", `Traditional commentary (${bundle.commentaries.length})`);
    details.appendChild(summary);
    for (const c of bundle.commentaries) {
      const item = el("div", "commentary-item");
      item.appendChild(
        el(
          "span",
          "badge-label",
          `Commentary · ${c.tradition ?? "Traditional"} · ${c.author} (tr. ${c.translator ?? "Unknown"})`
        )
      );
      item.appendChild(el("p", "", c.text));
      details.appendChild(item);
    }
    card.appendChild(details);
  }
  return card;
}

function renderSupportPanel(
  headingText: string,
  message: string,
  resources: SupportResource[],
  causeNote?: string
): HTMLElement {
  const panel = el("section", "support-panel");
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", "Support resources");
  const h3 = el("h3", "", headingText);
  h3.tabIndex = -1;
  panel.appendChild(h3);
  panel.appendChild(el("p", "", message));

  const list = el("ul");
  for (const r of resources) {
    const li = el("li");
    const strong = el("strong", "", `${r.name}: `);
    li.appendChild(strong);
    if (r.tel_href) {
      const a = el("a", "tel-link", r.contact);
      a.href = r.tel_href;
      li.appendChild(a);
    } else {
      li.appendChild(el("span", "", r.contact));
    }
    list.appendChild(li);
  }
  panel.appendChild(list);

  if (causeNote) {
    panel.appendChild(el("p", "verse-meta", causeNote));
  }

  queueMicrotask(() => h3.focus());
  return panel;
}

function appendFeedbackControls(container: HTMLElement, lang: LangCode, corpusVersion: string): void {
  const row = el("div", "feedback-row");
  row.appendChild(el("span", "", "Was this helpful?"));
  const yesBtn = el("button", "btn-ghost", "Helpful");
  yesBtn.type = "button";
  const noBtn = el("button", "btn-ghost", "Not helpful");
  noBtn.type = "button";
  const status = el("span", "status-note");

  const sendFeedback = async (rating: "helpful" | "not_helpful", reason?: string) => {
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
      status.textContent = res.ok ? "Thank you — anonymous feedback recorded." : "Feedback needs an active session.";
      yesBtn.disabled = true;
      noBtn.disabled = true;
    } catch {
      status.textContent = "Could not send feedback.";
    }
  };

  yesBtn.addEventListener("click", () => void sendFeedback("helpful"));
  noBtn.addEventListener("click", () => void sendFeedback("not_helpful", "not_relevant"));
  row.appendChild(yesBtn); row.appendChild(noBtn); row.appendChild(status);
  container.appendChild(row);
}


let currentTurnstileToken: string | undefined;
const isLocalDevHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

(window as unknown as Record<string, unknown>).onGeetaTurnstileSuccess = (token: string) => {
  currentTurnstileToken = token;
};
(window as unknown as Record<string, unknown>).onGeetaTurnstileExpired = () => {
  currentTurnstileToken = undefined;
};

function initTurnstileMode(): void {
  const widgetWrap = document.getElementById("turnstile-container");
  const localWrap = document.getElementById("turnstile-local-wrap");
  if (isLocalDevHost) {
    if (widgetWrap) widgetWrap.hidden = true;
    if (localWrap) localWrap.hidden = false;
  } else {
    if (widgetWrap) widgetWrap.hidden = false;
    if (localWrap) localWrap.hidden = true;
  }
}

function getTurnstileToken(): string | undefined {
  if (isLocalDevHost) {
    const turnstileBox = document.getElementById("turnstile-mock") as HTMLInputElement | null;
    return turnstileBox?.checked ? "local-dev-turnstile-ok" : undefined;
  }
  if (currentTurnstileToken) return currentTurnstileToken;
  const hiddenInput = document.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]');
  return hiddenInput?.value || undefined;
}

function resetTurnstileWidget(): void {
  currentTurnstileToken = undefined;
  const ts = (window as unknown as { turnstile?: { reset?: () => void } }).turnstile;
  if (!isLocalDevHost && ts?.reset) {
    try { ts.reset(); } catch { /* ignore */ }
  }
}

async function sendChatMessage(message: string): Promise<void> {
  const feed = document.getElementById("chat-feed")!;
  const sendBtn = document.getElementById("send-btn") as HTMLButtonElement;
  const turnstileToken = getTurnstileToken();
  if (readsHindi(state.lang, navigator.language, message)) setHindiReader(true);

  const userBubble = el("div", "turn-user", message);
  feed.appendChild(userBubble);

  const assistantWrap = el("div", "turn-assistant");
  const statusLine = el("div", "verse-meta", "Looking for relevant verses...");
  statusLine.setAttribute("role", "status");
  assistantWrap.appendChild(statusLine);
  feed.appendChild(assistantWrap);

  state.busy = true;
  sendBtn.disabled = true;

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
    const res = await fetch("/api/chat", {
      method: "POST",
      signal: request.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        v: 1,
        message,
        lang: state.lang,
        voice: state.voice,
        history: state.history.slice(-6),
        turnstile_token: turnstileToken,
      }),
    });

    if (!res.ok) {
      // A human check works once. After a refusal the next try needs a new one.
      if (res.status === 403) resetTurnstileWidget();
      statusLine.remove();
      const errData = (await res.json().catch(() => null)) as {
        error?: { code?: string; message?: string; retry_after_s?: number };
        safety?: string;
        support?: { message?: string };
      } | null;
      const errMsg = errData?.error?.message ?? "Request could not be completed.";
      if (errData?.safety === "SAFETY_UNAVAILABLE") {
        assistantWrap.appendChild(
          renderSupportPanel(
            "Message not assessed",
            errData.support?.message ?? "I could not check this message, so I have not answered it.",
            [
              { id: "tm", name: "Tele-MANAS (In India)", contact: "14416", tel_href: "tel:14416", region: "IN", description: "", official_source: "", checked_date: "", checked_by: "" },
              { id: "er", name: "Emergency (In India)", contact: "112", tel_href: "tel:112", region: "IN", description: "", official_source: "", checked_date: "", checked_by: "" },
              { id: "ch", name: "Child Helpline (In India)", contact: "1098", tel_href: "tel:1098", region: "IN", description: "", official_source: "", checked_date: "", checked_by: "" },
              { id: "gl", name: "Outside India", contact: "Contact your local emergency service", region: "GLOBAL", description: "", official_source: "", checked_date: "", checked_by: "" },
            ],
            `Cause: ${errMsg}`
          )
        );
      } else {
        assistantWrap.appendChild(el("div", "warning-box", errMsg));
      }
      return;
    }

    const reader = res.body?.getReader();
    if (!reader) return;

    let assistantSummary = "";
    let voiceCard: HTMLElement | null = null;
    let voiceSupport = "";
    const parser = new GeetaSseParser({
      onEvent(msg) {
        if (msg.event === "status") {
          const st = String(msg.data.stage ?? "searching");
          statusLine.textContent =
            st === "searching"
              ? "Looking for relevant verses..."
              : st === "reflecting"
              ? "Preparing grounded guidance..."
              : "Checking citations and safety...";
        } else if (msg.event === "voice") {
          voiceSupport = (msg.data.support as { message?: string } | undefined)?.message ?? "";
          if (msg.data.message) assistantWrap.appendChild(el("div", "warning-box", String(msg.data.message)));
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
            assistantWrap.appendChild(
              el("div", "warning-box", `Numbering note for ${amb.requested}: showing ${amb.shown.scheme}. ${notes}`)
            );
          }
          for (const b of bundles) {
            assistantWrap.appendChild(renderVerseCard(b));
          }
        } else if (msg.event === "guidance") {
          // One reply in the Krishna voice is one card, and its AI label stays at the top of it.
          const inVoice = msg.data.voice === "krishna";
          const gCard = inVoice && voiceCard ? voiceCard : el("div", inVoice ? "guidance-card voice-card" : "guidance-card");
          if (gCard !== voiceCard) {
            gCard.appendChild(el("span", inVoice ? "voice-label" : "badge-label", String(msg.data.label ?? "AI-assisted explanation")));
          }
          if (inVoice) voiceCard = gCard;
          const text = String(msg.data.text ?? "");
          const p = el("p", msg.data.lang === "hi" ? "devanagari" : "", text);
          p.lang = String(msg.data.lang ?? "en");
          gCard.appendChild(p);
          assistantWrap.appendChild(gCard);
          assistantSummary += (assistantSummary ? " " : "") + text;
          state.lastLang = (msg.data.lang as LangCode) ?? "en";
        } else if (msg.event === "support") {
          statusLine.remove();
          assistantWrap.appendChild(
            renderSupportPanel(
              msg.data.level === "persona_boundary" ? "Who is answering you" : "Support & Verified Helplines",
              String(msg.data.message ?? ""),
              (msg.data.resources as SupportResource[]) ?? []
            )
          );
        } else if (msg.event === "warning") {
          assistantWrap.appendChild(el("div", "warning-box", String(msg.data.message ?? msg.data.code)));
        } else if (msg.event === "error") {
          statusLine.remove();
          assistantWrap.appendChild(el("div", "warning-box", String(msg.data.message ?? msg.data.code)));
        } else if (msg.event === "done") {
          statusLine.remove();
          if (voiceSupport && msg.data.outcome !== "support") {
            assistantWrap.appendChild(el("p", "verse-meta", voiceSupport));
          }
          if (msg.data.outcome === "cards_only") {
            assistantWrap.appendChild(el("div", "warning-box", "I could not write guidance this time. Verified verse cards are shown above."));
          }
          if (msg.data.outcome !== "support") {
            appendFeedbackControls(assistantWrap, state.lastLang, state.lastCorpusVersion);
          }
        }
      },
      onInterrupted(reason) {
        statusLine.remove();
        assistantWrap.appendChild(el("div", "warning-box", reason));
      },
      onContractError(reason) {
        assistantWrap.appendChild(el("div", "warning-box", reason));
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
    statusLine.remove();
    const why = tooSlow ? "This took too long, so I stopped waiting. Please try again" : "Could not reach Geeta AI. Check your connection";
    assistantWrap.appendChild(el("div", "warning-box", `${why} or open /support.`));
  } finally {
    clearTimeout(silence);
    if (state.pending === request) {
      state.pending = null;
      state.busy = false;
      updateOnlineState();
    }
  }
}

let chapterRequest = 0;

async function savedChapter(chapter: number): Promise<VerseBundle[]> {
  try {
    const res = await fetch("/data/chapters.json");
    if (!res.ok) return [];
    return ((await res.json()) as { verses: VerseBundle[] }).verses.filter((v) => v.chapter === chapter);
  } catch {
    return [];
  }
}

/** Shows one chapter, from the copy saved for offline reading if the server does not answer. The last chapter tapped wins. */
async function showChapter(chapter: number, versesEl: HTMLElement): Promise<void> {
  const mine = ++chapterRequest;
  versesEl.textContent = `Loading chapter ${chapter}...`;
  let verses: VerseBundle[];
  try {
    const res = await fetch(`/api/browse/chapters/${chapter}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    verses = ((await res.json()) as { verses: VerseBundle[] }).verses;
  } catch {
    verses = await savedChapter(chapter);
  }
  if (mine !== chapterRequest) return;
  versesEl.textContent = "";
  if (verses.length === 0) {
    versesEl.appendChild(el("p", "", `Chapter ${chapter} could not be loaded.`));
    const retry = el("button", "btn-secondary", "Try again");
    retry.type = "button";
    retry.addEventListener("click", () => void showChapter(chapter, versesEl));
    versesEl.appendChild(retry);
    return;
  }
  for (const b of verses) versesEl.appendChild(renderVerseCard(b));
}

async function loadChapters(): Promise<void> {
  const listEl = document.getElementById("chapter-list")!;
  const versesEl = document.getElementById("chapter-verses")!;
  listEl.textContent = "Loading chapters...";

  try {
    const res = await fetch("/api/browse/chapters");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { chapters: { chapter: number; verse_count: number }[] };
    listEl.textContent = "";
    for (const ch of data.chapters) {
      const btn = el("button", "chip", `Chapter ${ch.chapter} (${ch.verse_count})`);
      btn.type = "button";
      btn.addEventListener("click", () => void showChapter(ch.chapter, versesEl));
      listEl.appendChild(btn);
    }
  } catch {
    // Offline fallback: load cached static /data/chapters.json
    try {
      const res = await fetch("/data/chapters.json");
      const data = (await res.json()) as { verses: VerseBundle[] };
      listEl.textContent = "Offline cached verses:";
      versesEl.textContent = "";
      for (const b of data.verses) versesEl.appendChild(renderVerseCard(b));
    } catch {
      listEl.textContent = "Chapters unavailable offline until visited online once.";
    }
  }
}

async function loadConcepts(): Promise<void> {
  const grid = document.getElementById("concepts-grid")!;
  grid.textContent = "Loading concepts...";
  try {
    const res = await fetch("/api/browse/concepts");
    const data = (await res.json()) as { concepts: ConceptNode[] };
    grid.textContent = "";
    for (const c of data.concepts) {
      const card = el("article", "concept-card");
      card.appendChild(el("span", "badge-label", c.kind === "life_situation" ? "Life situation" : "Concept"));
      card.appendChild(el("h3", "", c.label_en));
      if (c.label_hi) {
        const hi = el("p", "devanagari muted", c.label_hi);
        hi.lang = "hi";
        card.appendChild(hi);
      }
      if (c.verses.length > 0) {
        const refs = el("p", "verse-meta", `Linked verses: ${c.verses.map((v) => v.ref).join(", ")}`);
        card.appendChild(refs);
      }
      grid.appendChild(card);
    }
  } catch {
    grid.textContent = "Topics could not be loaded right now.";
  }
}

function initApp(): void {
  // Register Service Worker (PRV-05, UX_SPEC.md)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }

  window.addEventListener("online", updateOnlineState);
  window.addEventListener("offline", updateOnlineState);
  updateOnlineState();

  // Tabs
  const tabs = document.querySelectorAll<HTMLButtonElement>(".nav-tab");
  const panels: Record<string, HTMLElement | null> = {
    chat: document.getElementById("panel-chat"),
    browse: document.getElementById("panel-browse"),
    concepts: document.getElementById("panel-concepts"),
  };
  let chaptersLoaded = false;
  let conceptsLoaded = false;

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab ?? "chat";
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        if (active) t.setAttribute("aria-current", "page");
        else t.removeAttribute("aria-current");
      });
      for (const [key, panel] of Object.entries(panels)) {
        if (panel) panel.hidden = key !== target;
      }
      if (target === "browse" && !chaptersLoaded) {
        chaptersLoaded = true;
        void loadChapters();
      }
      if (target === "concepts" && !conceptsLoaded) {
        conceptsLoaded = true;
        void loadConcepts();
      }
    });
  });

  // Language override
  const langSelect = document.getElementById("lang-select") as unknown as HTMLSelectElement;
  langSelect.addEventListener("change", () => {
    state.lang = langSelect.value as RequestLang;
    setHindiReader(readsHindi(state.lang, navigator.language));
  });
  setHindiReader(readsHindi(state.lang, navigator.language));

  // Who answers: the Krishna voice or the plain guide. Kept in memory only, like the language choice.
  document.querySelectorAll<HTMLInputElement>('input[name="voice"]').forEach((radio) => {
    if (radio.checked) state.voice = radio.value as VoiceId;
    radio.addEventListener("change", () => {
      if (radio.checked) state.voice = radio.value as VoiceId;
    });
  });

  // Theme toggle
  const themeBtn = document.getElementById("theme-toggle") as HTMLButtonElement;
  themeBtn.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "light" : "dark");
    themeBtn.textContent = isDark ? "Dark mode" : "Light mode";
    themeBtn.setAttribute("aria-pressed", String(!isDark));
  });

  // Local history toggle (off by default: PRV-04)
  const histToggle = document.getElementById("local-history-toggle") as unknown as HTMLInputElement;
  histToggle.addEventListener("change", () => {
    state.localHistoryEnabled = histToggle.checked;
    if (state.localHistoryEnabled) {
      saveLocalHistory();
    } else {
      localStorage.removeItem(LOCAL_HISTORY_KEY);
    }
  });

  // Clear session & history in one action (UX_SPEC.md)
  const clearBtn = document.getElementById("clear-session-btn")!;
  const clearConfirm = document.getElementById("clear-confirm")!;
  clearBtn.addEventListener("click", async () => {
    // Drop the question being answered first, so that nothing it still brings can come back.
    state.pending?.abort();
    state.pending = null;
    state.busy = false;
    updateOnlineState();
    state.history = [];
    localStorage.removeItem(LOCAL_HISTORY_KEY);
    const feed = document.getElementById("chat-feed")!;
    feed.textContent = "";
    clearConfirm.textContent = "Chat and local history cleared. Ending the session...";
    const res = await fetch("/api/session/clear", { method: "POST" }).catch(() => null);
    clearConfirm.textContent = res?.ok
      ? "Cleared this chat, any history saved in this browser, and the session cookie."
      : "Cleared this chat and any history saved in this browser. The session cookie could not be removed. It holds no messages and ends within an hour.";
    // The next session needs a human check that has not been used.
    resetTurnstileWidget();
  });

  // Starter prompt chips
  const chatInput = document.getElementById("chat-input") as unknown as HTMLTextAreaElement;
  const charCount = document.getElementById("char-count")!;
  const chatError = document.getElementById("chat-error")!;

  const updateCharCount = () => {
    charCount.textContent = `${chatInput.value.length} / 1500`;
  };
  chatInput.addEventListener("input", updateCharCount);

  document.querySelectorAll<HTMLButtonElement>(".starter-prompts .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      chatInput.value = chip.dataset.prompt ?? "";
      updateCharCount();
      chatInput.focus();
    });
  });

  // Chat submit
  const chatForm = document.getElementById("chat-form") as unknown as HTMLFormElement;
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const msg = chatInput.value.trim();
    if (!msg) {
      chatError.textContent = "Please enter a question or verse reference.";
      chatError.hidden = false;
      chatInput.focus();
      return;
    }
    if (msg.length > 1500) {
      chatError.textContent = "Messages must be 1,500 characters or fewer.";
      chatError.hidden = false;
      return;
    }
    chatError.hidden = true;
    chatInput.value = "";
    updateCharCount();
    void sendChatMessage(msg);
  });

  // Private POST search form (PRV-01: never GET)
  const searchForm = document.getElementById("search-form") as unknown as HTMLFormElement;
  const searchInput = document.getElementById("search-input") as unknown as HTMLInputElement;
  const searchError = document.getElementById("search-error")!;
  const searchResults = document.getElementById("search-results")!;

  searchForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = searchInput.value.trim();
    if (!q) {
      searchError.textContent = "Enter a keyword to search.";
      searchError.hidden = false;
      return;
    }
    searchError.hidden = true;
    searchResults.textContent = "Searching...";
    try {
      const res = await fetch("/api/verses/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ v: 1, q, limit: 10 }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        results?: { verse_id: string; speaker: string | null; ref: string; scheme: string; snippet: string; attribution: string }[];
      };
      searchResults.textContent = "";
      const hits = data.results ?? [];
      if (hits.length === 0) {
        searchResults.textContent = "No matching verses found. Try another word, or a verse number such as 2.47.";
        return;
      }
      for (const h of hits) {
        const card = el("article", "verse-card");
        card.appendChild(el("span", "badge-label", `${h.ref} (${h.scheme})`));
        appendSpeaker(card, h.verse_id, h.speaker);
        card.appendChild(hindiSlot(h.verse_id));
        card.appendChild(el("p", "", h.snippet));
        card.appendChild(el("p", "verse-meta", h.attribution));
        searchResults.appendChild(card);
      }
    } catch {
      searchResults.textContent = "Search is unavailable right now.";
    }
  });
}

document.addEventListener("DOMContentLoaded", initApp);
