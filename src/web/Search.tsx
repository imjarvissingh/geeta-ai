import { type FormEvent, useState } from "react";
import { API_VERSION, SearchResponse } from "../contracts/api.ts";
import { LIMITS } from "../contracts/limits.ts";
import { valid } from "./stream.ts";
import type { Text } from "./text.ts";

/** The query travels in the request body only (PRV-01). method="post" keeps it out of the URL even if scripts fail. */
export function Search({ t }: { t: Text }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState<SearchResponse["results"] | "failed" | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    try {
      const r = await fetch("/api/verses/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ v: API_VERSION, q }),
      });
      const body: unknown = await r.json();
      setState(r.ok && valid(SearchResponse, body) ? (body as SearchResponse).results : "failed");
    } catch {
      setState("failed");
    }
  }
  return (
    <section className="space-y-3 border-line border-t pt-6">
      <h2>{t.search}</h2>
      <form method="post" onSubmit={submit} className="flex flex-wrap gap-2">
        <label htmlFor="q" className="sr-only">
          {t.search}
        </label>
        <input
          id="q"
          type="search"
          autoComplete="off"
          maxLength={LIMITS.searchChars}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded border border-line bg-card px-3"
        />
        <button type="submit">{t.searchButton}</button>
      </form>
      <div role="status" data-testid="results">
        {state === "failed" && <p>{t.down}</p>}
        {Array.isArray(state) &&
          (state.length === 0 ? (
            <p>{t.noResults}</p>
          ) : (
            <ul className="space-y-3">
              {state.map((r) => (
                <li key={r.verse_id} className="rounded border border-line bg-card p-3">
                  <p>
                    {t.verse} {r.ref}{" "}
                    <span className="text-soft text-sm">
                      ({r.scheme}) · {r.attribution}
                    </span>
                  </p>
                  <p lang={/\p{Script=Devanagari}/u.test(r.snippet) ? "hi" : "en"}>{r.snippet}</p>
                </li>
              ))}
            </ul>
          ))}
      </div>
    </section>
  );
}
