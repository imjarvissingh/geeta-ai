import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type ChatRequest, Lang, SUPPORT_URL } from "../contracts/api.ts";
import { charCount, LIMITS } from "../contracts/limits.ts";
import { Answer } from "./Answer.tsx";
import { check, type Problem, post } from "./api.ts";
import { historyOf, sendTurn, type TurnView } from "./chat.ts";
import { Search } from "./Search.tsx";
import { clock, htmlLang, TEXT } from "./text.ts";
import { localToken } from "./verification.ts";

const NAMES: Record<Lang, string> = { en: "English", hi: "हिन्दी", hinglish: "Hinglish" };
const online = (notify: () => void) => {
  addEventListener("online", notify);
  addEventListener("offline", notify);
  return () => {
    removeEventListener("online", notify);
    removeEventListener("offline", notify);
  };
};

/** Only an answer that finished is announced as one. */
const endingText = (turn: TurnView) => (turn.outcome ? "finished" : "notFinished");

export function App() {
  const [lang, setLang] = useState<ChatRequest["lang"]>("auto");
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<TurnView[]>([]); // memory only: gone when the page closes
  const [waitUntil, setWaitUntil] = useState(0);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [cleared, setCleared] = useState<"confirmed" | "unconfirmed" | null>(null);
  const [clears, setClears] = useState(0); // a new key gives an empty search box, results and all
  const lastClear = useRef<object | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const running = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const isOnline = useSyncExternalStore(online, () => navigator.onLine);

  const t = TEXT[lang === "auto" ? "en" : lang];
  const current = turns.at(-1);
  const busy = !!current && !current.ending;
  const left = LIMITS.messageChars - charCount(message);

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang === "auto" ? "en" : lang);
  }, [lang]);
  useEffect(() => {
    if (!waitUntil) return;
    const timer = setTimeout(() => setWaitUntil(0), Math.max(0, waitUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [waitUntil]);

  /** `replaces` is a failed turn that this attempt takes the place of. One that only asked for verification always goes. */
  async function send(text: string, { token, replaces }: { token?: string; replaces?: number } = {}) {
    if (running.current) return;
    const controller = new AbortController();
    running.current = controller;
    const id = nextId.current++;
    const history = historyOf(turns);
    let view: TurnView = { id, message: text, stage: "searching", guidance: [], warnings: [] };
    lastClear.current = null;
    setCleared(null);
    setProblem(null);
    setTurns((all) => [...all.filter((x) => x.id !== replaces && x.error?.code !== "VERIFICATION_REQUIRED"), view]);
    await sendTurn(
      { message: text, lang, ...(history.length ? { history } : {}), ...(token ? { turnstile_token: token } : {}) },
      (change) => {
        view = change(view);
        setTurns((all) => all.map((x) => (x.id === id ? view : x)));
      },
      controller.signal,
    );
    if (running.current !== controller) return; // cleared meanwhile: this turn may not touch the page any more
    running.current = null;
    // The words are kept when there was no answer, or when the visitor is asked to change them.
    if (view.outcome && !view.warnings.includes("REFERENCE_UNCLEAR")) setMessage((m) => (m === text ? "" : m));
    const code = view.error?.code;
    if ((code === "BUSY" || code === "RATE_LIMITED") && view.error?.retry_after_s)
      setWaitUntil(Date.now() + view.error.retry_after_s * 1000);
    if (code === "INVALID_INPUT" || code === "PAYLOAD_TOO_LARGE") setProblem("invalid");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const wrong = check(message, LIMITS.messageChars);
    setProblem(wrong);
    if (wrong) return composer.current?.focus();
    // Enter in a form can submit even while its button is disabled for a moment.
    if (!busy && !waitUntil) send(message);
  }
  /**
   * The page is cleared first and without waiting. The server holds no conversation, so its reply only confirms the
   * session. `waitUntil` stays: the server's limits do not change, and a cleared page should not pretend they did.
   */
  async function clear() {
    running.current?.abort();
    running.current = null;
    setTurns([]);
    setMessage("");
    setProblem(null);
    setCleared(null);
    setClears((n) => n + 1);
    composer.current?.focus();
    const mine = {};
    lastClear.current = mine;
    const ok = await post("/api/session/clear", {}).then(
      (r) => r.ok,
      () => false,
    );
    if (lastClear.current === mine) setCleared(ok ? "confirmed" : "unconfirmed");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
      <header className="space-y-2">
        <p className="rounded border border-line bg-notice p-3" data-testid="synthetic-notice">
          <strong>{t.notice}</strong>
        </p>
        <h1 className="text-3xl">{t.title}</h1>
        <p>{t.intro}</p>
        <p className="text-soft">{t.limits}</p>
        <p>
          <a href={SUPPORT_URL}>{t.support}</a>
        </p>
      </header>
      <main className="space-y-6">
        <form method="post" onSubmit={submit} noValidate className="space-y-3">
          <p className="flex flex-wrap items-center gap-2">
            <label htmlFor="lang">{t.language}</label>
            <select id="lang" value={lang} onChange={(e) => setLang(e.target.value as ChatRequest["lang"])}>
              <option value="auto">{t.auto}</option>
              {Lang.options.map((l) => (
                <option key={l} value={l} lang={htmlLang(l)}>
                  {NAMES[l]}
                </option>
              ))}
            </select>
          </p>
          <label htmlFor="message" className="block">
            {t.message}
          </label>
          <textarea
            id="message"
            ref={composer}
            rows={4}
            autoComplete="off"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setProblem((p) => p && check(e.target.value, LIMITS.messageChars));
            }}
            aria-describedby="message-error hint"
            aria-invalid={!!problem || left < 0}
            className="w-full rounded border border-line bg-card p-3"
          />
          <p id="message-error" role="alert" className="font-semibold text-accent">
            {problem ? t[problem] : ""}
          </p>
          <p id="hint" className="text-soft text-sm">
            {!isOnline
              ? t.offline
              : waitUntil
                ? `${t.waiting} ${clock(waitUntil, t)}`
                : left < 0
                  ? `${-left} ${t.over}`
                  : left < 200
                    ? `${left} ${t.left}`
                    : ""}
          </p>
          <p className="flex flex-wrap gap-2">
            {/* Stays enabled offline: pressing it explains why the message cannot be checked. */}
            <button type="submit" disabled={busy || waitUntil > 0}>
              {t.send}
            </button>
            {busy && (
              <button type="button" onClick={() => running.current?.abort()}>
                {t.stop}
              </button>
            )}
            <button type="button" onClick={clear}>
              {t.clear}
            </button>
          </p>
        </form>
        <p role="status" className="sr-only" data-testid="announcer">
          {busy ? t[current.stage] : cleared ? t[cleared] : current ? t[endingText(current)] : ""}
        </p>
        {cleared && <p>{t[cleared]}</p>}
        {turns.map((turn) => (
          <Answer
            key={turn.id}
            turn={turn}
            t={t}
            actions={
              turn === current && !busy
                ? {
                    waiting: waitUntil > 0,
                    verify: () => send(turn.message, { token: localToken() }),
                    // A new attempt. Verses that did arrive stay; an empty failure makes room for it.
                    retry: () => send(turn.message, turn.citations ? {} : { replaces: turn.id }),
                    show: (ref) => send(`${t.work} ${ref}`),
                  }
                : null
            }
          />
        ))}
        <Search key={clears} t={t} />
      </main>
    </div>
  );
}
