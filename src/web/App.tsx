import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type ChatRequest, Lang, SUPPORT_URL } from "../contracts/api.ts";
import { charCount, LIMITS } from "../contracts/limits.ts";
import { Answer } from "./Answer.tsx";
import { historyOf, sendTurn, type TurnView } from "./chat.ts";
import { Search } from "./Search.tsx";
import { htmlLang, TEXT } from "./text.ts";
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

export function App() {
  const [lang, setLang] = useState<ChatRequest["lang"]>("auto");
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<TurnView[]>([]); // memory only: gone when the page closes
  const [waitUntil, setWaitUntil] = useState(0);
  const [cleared, setCleared] = useState(false);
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

  async function send(text: string, token?: string) {
    if (running.current) return;
    const controller = new AbortController();
    running.current = controller;
    const id = nextId.current++;
    const history = historyOf(turns);
    let view: TurnView = { id, message: text, stage: "searching", guidance: [], warnings: [] };
    setCleared(false);
    // A turn that only asked for verification is replaced by its second attempt.
    setTurns((all) => [...all.filter((x) => x.error?.code !== "VERIFICATION_REQUIRED"), view]);
    await sendTurn(
      { message: text, lang, ...(history.length ? { history } : {}), ...(token ? { turnstile_token: token } : {}) },
      (change) => {
        view = change(view);
        setTurns((all) => all.map((x) => (x.id === id ? view : x)));
      },
      controller.signal,
    );
    running.current = null;
    if (view.outcome) setMessage((m) => (m === text ? "" : m)); // otherwise the words are kept
    const code = view.error?.code;
    if ((code === "BUSY" || code === "RATE_LIMITED") && view.error?.retry_after_s)
      setWaitUntil(Date.now() + view.error.retry_after_s * 1000);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (message.trim() && left >= 0) send(message);
  }
  function clear() {
    running.current?.abort();
    setTurns([]);
    setMessage("");
    setCleared(true);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
      <p className="rounded border border-line bg-notice p-3" data-testid="synthetic-notice">
        <strong>{t.notice}</strong>
      </p>
      <header className="space-y-2">
        <h1 className="text-3xl">{t.title}</h1>
        <p>{t.intro}</p>
        <p className="text-soft">{t.limits}</p>
        <p>
          <a href={SUPPORT_URL}>{t.support}</a>
        </p>
      </header>
      <main className="space-y-6">
        <form method="post" onSubmit={submit} className="space-y-3">
          <p className="flex flex-wrap items-center gap-2">
            <label htmlFor="lang">{t.language}</label>
            <select
              id="lang"
              value={lang}
              onChange={(e) => setLang(e.target.value as ChatRequest["lang"])}
              className="min-h-11 rounded border border-line bg-card px-2"
            >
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
            rows={4}
            autoComplete="off"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-describedby="hint"
            aria-invalid={left < 0}
            className="w-full rounded border border-line bg-card p-3"
          />
          <p id="hint" className="text-soft text-sm">
            {!isOnline ? t.offline : left < 200 ? `${left} ${t.left}` : ""}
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
            {turns.length > 0 && (
              <button type="button" onClick={clear}>
                {t.clear}
              </button>
            )}
          </p>
        </form>
        <p role="status" className="sr-only" data-testid="announcer">
          {busy ? t[current.stage] : cleared ? t.cleared : current ? t.finished : ""}
        </p>
        {cleared && <p>{t.cleared}</p>}
        {turns.map((turn) => (
          <Answer
            key={turn.id}
            turn={turn}
            t={t}
            onVerify={
              turn === current && turn.error?.code === "VERIFICATION_REQUIRED"
                ? () => send(turn.message, localToken())
                : null
            }
          />
        ))}
        <Search t={t} />
      </main>
    </div>
  );
}
