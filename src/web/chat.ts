import {
  API_VERSION,
  type ChatRequest,
  ErrorBody,
  type ErrorCode,
  type EventFields,
  type HistoryItem,
  type StreamEvent,
} from "../contracts/api.ts";
import { byteLength, charCount, LIMITS } from "../contracts/limits.ts";
import { type Ending, readStream, valid } from "./stream.ts";

export interface TurnView {
  id: number;
  message: string;
  stage: EventFields<"status">["stage"];
  citations?: EventFields<"citations">;
  guidance: EventFields<"guidance">[];
  warnings: EventFields<"warning">["code"][];
  /** The verse an unclear number could be. */
  suggested?: string;
  /** Signed by the server; sent back unchanged with a rating. */
  receipt?: string;
  support?: EventFields<"support">;
  error?: { code: ErrorCode; retry_after_s?: number; resets_at?: string };
  outcome?: EventFields<"done">["outcome"];
  /** OFFLINE is set here and never sent by the server. */
  safety?: "SCREEN_MATCHED" | "ASSESSED" | "SAFETY_UNAVAILABLE" | "OFFLINE";
  ending?: Ending;
  endedAt?: number;
}

const CLIENT_LIMIT_MS = 45_000; // the server stops at 40 s

/** Sends one turn. Never retries: a retry is the visitor's decision. */
export async function sendTurn(
  request: Omit<ChatRequest, "v">,
  update: (change: (t: TurnView) => TurnView) => void,
  signal: AbortSignal,
) {
  const end = (change: Partial<TurnView>) => update((t) => ({ ...t, ...change, endedAt: Date.now() }));
  if (!navigator.onLine) return end({ safety: "OFFLINE", ending: "error" });
  // Nothing was assessed unless the server says so, whichever way the answer ends.
  const interrupted = (ending: Ending) =>
    update((t) => ({
      ...t,
      ending: signal.aborted ? "stopped" : ending,
      endedAt: Date.now(),
      safety: t.safety ?? (t.citations ? "ASSESSED" : "SAFETY_UNAVAILABLE"),
    }));
  let response: Response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: chatBody(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(CLIENT_LIMIT_MS)]),
    });
  } catch (e) {
    // navigator.onLine only knows about the network cable. A failed request is the evidence that matters.
    if (!signal.aborted && !navigator.onLine) return end({ safety: "OFFLINE", ending: "error" });
    return interrupted((e as Error).name === "TimeoutError" ? "interrupted" : "unreachable");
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

/**
 * Characters are limited for the visitor and bytes for the server. Escaping can make a permitted history too many
 * bytes, so the oldest exchanges are left out; a permitted message always fits by itself.
 */
export function chatBody(request: Omit<ChatRequest, "v">): string {
  const history = [...(request.history ?? [])];
  while (true) {
    const { history: _, ...rest } = request;
    const body = JSON.stringify({
      v: API_VERSION,
      ...rest,
      ...(history.length ? { history } : {}),
    } satisfies ChatRequest);
    if (!history.length || byteLength(body) <= LIMITS.bodyBytes) return body;
    history.shift();
  }
}

/** Whether pressing "Try again" could help. It is always a new attempt with every check; nothing is resumed. */
export const canRetry = (t: TurnView) =>
  t.safety === "OFFLINE" ||
  (["interrupted", "stopped", "unreachable"] as (Ending | undefined)[]).includes(t.ending) ||
  (["BUSY", "RATE_LIMITED", "UNAVAILABLE", "SAFETY_UNAVAILABLE"] as (ErrorCode | undefined)[]).includes(t.error?.code);

export function apply(t: TurnView, e: StreamEvent): TurnView {
  switch (e.name) {
    case "status":
      return { ...t, stage: e.data.stage };
    case "citations":
      return { ...t, citations: e.data };
    case "guidance":
      return { ...t, guidance: [...t.guidance, e.data] };
    case "warning":
      return {
        ...t,
        warnings: [...t.warnings, e.data.code],
        ...(e.data.ref ? { suggested: e.data.ref } : {}),
      };
    case "support":
      return { ...t, support: e.data, safety: e.data.safety };
    case "error":
      return { ...t, error: e.data, safety: e.data.safety };
    case "done":
      return {
        ...t,
        outcome: e.data.outcome,
        safety: e.data.safety,
        ...(e.data.feedback_receipt ? { receipt: e.data.feedback_receipt } : {}),
      };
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
