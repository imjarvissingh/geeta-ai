import {
  API_VERSION,
  type ChatRequest,
  ErrorBody,
  type ErrorCode,
  type EventFields,
  type HistoryItem,
  type StreamEvent,
} from "../contracts/api.ts";
import { charCount, LIMITS } from "../contracts/limits.ts";
import { type Ending, readStream, valid } from "./stream.ts";

export interface TurnView {
  id: number;
  message: string;
  stage: EventFields<"status">["stage"];
  citations?: EventFields<"citations">;
  guidance: EventFields<"guidance">[];
  warnings: EventFields<"warning">["code"][];
  support?: EventFields<"support">;
  error?: { code: ErrorCode; retry_after_s?: number; resets_at?: string };
  outcome?: EventFields<"done">["outcome"];
  /** OFFLINE is set here and never sent by the server. */
  safety?: "SCREEN_MATCHED" | "ASSESSED" | "SAFETY_UNAVAILABLE" | "OFFLINE";
  ending?: Ending;
}

const CLIENT_LIMIT_MS = 45_000; // the server stops at 40 s

/** Sends one turn. Never retries: a retry is the visitor's decision. */
export async function sendTurn(
  request: Omit<ChatRequest, "v">,
  update: (change: (t: TurnView) => TurnView) => void,
  signal: AbortSignal,
) {
  const end = (change: Partial<TurnView>) => update((t) => ({ ...t, ...change }));
  if (!navigator.onLine) return end({ safety: "OFFLINE", ending: "error" });
  // Nothing was assessed unless the server says so, whichever way the answer ends.
  const interrupted = (ending: Ending) =>
    update((t) => ({ ...t, ending, safety: t.safety ?? (t.citations ? "ASSESSED" : "SAFETY_UNAVAILABLE") }));
  let response: Response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ v: API_VERSION, ...request } satisfies ChatRequest),
      signal: AbortSignal.any([signal, AbortSignal.timeout(CLIENT_LIMIT_MS)]),
    });
  } catch {
    return navigator.onLine ? interrupted("interrupted") : end({ safety: "OFFLINE", ending: "error" });
  }
  if (!response.body || !response.headers.get("content-type")?.startsWith("text/event-stream")) {
    const body: unknown = await response.json().catch(() => null);
    const error = valid(ErrorBody, body) ? (body as ErrorBody).error : { code: "UNAVAILABLE" as const };
    return end({ error, safety: "SAFETY_UNAVAILABLE", ending: "error" });
  }
  const ending = await readStream(response.body, (e) => update((t) => apply(t, e)));
  if (ending === "interrupted" || ending === "refresh") interrupted(ending);
  else end({ ending });
}

export function apply(t: TurnView, e: StreamEvent): TurnView {
  switch (e.name) {
    case "status":
      return { ...t, stage: e.data.stage };
    case "citations":
      return { ...t, citations: e.data };
    case "guidance":
      return { ...t, guidance: [...t.guidance, e.data] };
    case "warning":
      return { ...t, warnings: [...t.warnings, e.data.code] };
    case "support":
      return { ...t, support: e.data, safety: e.data.safety };
    case "error":
      return { ...t, error: e.data, safety: e.data.safety };
    case "done":
      return { ...t, outcome: e.data.outcome, safety: e.data.safety };
  }
}

/** Newest exchanges that fit the request limits. Kept in memory only. */
export function historyOf(turns: TurnView[]): HistoryItem[] {
  const out: HistoryItem[] = [];
  let chars = 0;
  const items = turns
    .filter((t) => t.guidance.length)
    .flatMap((t): HistoryItem[] => [
      { role: "user", text: t.message },
      { role: "assistant", text: t.guidance.map((g) => g.text).join("\n") },
    ]);
  for (const item of items.reverse()) {
    chars += charCount(item.text);
    if (out.length === LIMITS.historyItems || chars > LIMITS.historyChars) break;
    out.unshift(item);
  }
  return out;
}
