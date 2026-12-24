import { type FormEvent, useRef, useState } from "react";
import { SearchResponse, VerseResponse } from "../contracts/api.ts";
import { LIMITS } from "../contracts/limits.ts";
import { VerseCard } from "./Answer.tsx";
import { check, type Problem, post } from "./api.ts";
import { valid } from "./stream.ts";
import type { Text } from "./text.ts";

type Result = SearchResponse["results"][number];
const langOf = (r: Result) => (/\p{Script=Devanagari}/u.test(r.snippet) ? "hi" : "en");

/** One result. Opening it loads the full verse, with its editions, from the public verse route. */
function ResultItem({ r, t }: { r: Result; t: Text }) {
  const [open, setOpen] = useState(false);
  const [verse, setVerse] = useState<VerseResponse["primary"] | "loading" | "failed" | null>(null);
  async function toggle() {
    setOpen(!open);
    if (open || verse === "loading" || (verse && verse !== "failed")) return;
    setVerse("loading");
    try {
      const response = await fetch(`/api/verses/${r.ref.replace(".", "/")}?lang=${langOf(r)}`, {
        signal: AbortSignal.timeout(10_000),
      });
      const body: unknown = await response.json();
      const found = response.ok && valid(VerseResponse, body) ? (body as VerseResponse) : null;
      // Two schemes can print the same number, so the verse is matched by identity.
      setVerse([found?.primary, ...(found?.alternatives ?? [])].find((v) => v?.verse_id === r.verse_id) ?? "failed");
    } catch {
      setVerse("failed");
    }
  }
  const card = verse && typeof verse === "object";
  return (
    <li className="space-y-2 rounded border border-line bg-card p-3">
      <button type="button" aria-expanded={open} onClick={toggle} className="text-left">
        {t.open} {r.ref} <span className="text-soft text-sm">({r.scheme})</span>
      </button>
      {!(open && card) && (
        <>
          <p className="text-soft text-sm">{r.attribution}</p>
          <p lang={langOf(r)}>{r.snippet}</p>
        </>
      )}
      {open && (
        <>
          <p role="status">{verse === "loading" ? t.opening : verse === "failed" ? t.openFailed : ""}</p>
          {card && <VerseCard verse={verse} t={t} heading="h3" />}
        </>
      )}
    </li>
  );
}

/** The query travels in the request body only (PRV-01). method="post" keeps it out of the URL even if scripts fail. */
export function Search({ t }: { t: Text }) {
  const [q, setQ] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [state, setState] = useState<Result[] | "searching" | "failed" | null>(null);
  const latest = useRef<AbortController | null>(null);
  const field = useRef<HTMLInputElement>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const wrong = check(q, LIMITS.searchChars);
    setProblem(wrong);
    if (wrong) return field.current?.focus();
    latest.current?.abort(); // a slow older search must not replace a newer one
    const mine = new AbortController();
    latest.current = mine;
    setState("searching");
    let next: Result[] | "failed" = "failed";
    try {
      const r = await post("/api/verses/search", { q }, mine.signal);
      const body: unknown = await r.json();
      if (r.ok && valid(SearchResponse, body)) next = (body as SearchResponse).results;
    } catch {
      // reported below, unless a newer search took over
    }
    if (latest.current === mine) setState(next);
  }

  const results = Array.isArray(state) ? state : [];
  const [a, b] = results;
  const status =
    state === null
      ? ""
      : state === "searching"
        ? t.searchingVerses
        : state === "failed"
          ? t.searchFailed
          : results.length === 0
            ? t.noResults
            : `${t.found} ${results.length}${a && a.ref === b?.ref ? `. ${t.sameNumber}` : ""}`;
  return (
    <section className="space-y-3 border-line border-t pt-6">
      <h2>{t.search}</h2>
      <form method="post" onSubmit={submit} noValidate className="flex flex-wrap gap-2">
        <label htmlFor="q" className="sr-only">
          {t.search}
        </label>
        <input
          id="q"
          ref={field}
          type="search"
          autoComplete="off"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setProblem((p) => p && check(e.target.value, LIMITS.searchChars));
          }}
          aria-invalid={!!problem}
          aria-describedby="q-error"
          className="min-h-11 min-w-0 flex-1 rounded border border-line bg-card px-3"
        />
        <button type="submit">{t.searchButton}</button>
      </form>
      <p id="q-error" role="alert" className="font-semibold text-accent">
        {problem === "empty" ? t.searchEmpty : problem ? t.searchTooLong : ""}
      </p>
      <p role="status" data-testid="search-status">
        {status}
      </p>
      {results.length > 0 && (
        <ul className="space-y-3" data-testid="results" aria-label={t.search}>
          {results.map((r) => (
            <ResultItem key={r.verse_id} r={r} t={t} />
          ))}
        </ul>
      )}
    </section>
  );
}
