/** Client side of docs/API_CONTRACT.md "Stream rules". */
import { API_VERSION, EVENTS, type StreamEvent } from "../contracts/api.ts";

/** The last two are decided in chat.ts: the visitor pressed Stop, or no connection could be made at all. */
export type Ending = "done" | "error" | "interrupted" | "refresh" | "stopped" | "unreachable";
const MAX_BUFFER = 262_144;

/** Accepts fields this build does not know, because additive fields keep version 1. */
export function valid(schema: { safeParse(v: unknown): { success: boolean; error?: unknown } }, data: unknown) {
  const r = schema.safeParse(data) as { success: boolean; error?: { issues: { code: string }[] } };
  return r.success || !!r.error?.issues.every((i) => i.code === "unrecognized_keys");
}

export async function readStream(body: ReadableStream<Uint8Array>, onEvent: (e: StreamEvent) => void): Promise<Ending> {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const seen = new Set<string>();
  let buffer = "";
  let last = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      if (done || buffer.length > MAX_BUFFER) return "interrupted"; // no terminal event was seen
      for (let m = /\r?\n\r?\n/.exec(buffer); m; m = /\r?\n\r?\n/.exec(buffer)) {
        const lines = buffer.slice(0, m.index).split(/\r?\n/);
        buffer = buffer.slice(m.index + m[0].length);
        const field = (k: string) =>
          lines
            .filter((l) => l.startsWith(`${k}:`))
            .map((l) => l.slice(k.length + 1).replace(/^ /, ""))
            .join("\n");
        if (lines.every((l) => !l || l.startsWith(":"))) continue; // heartbeat
        const { v, request_id: _, seq, ...data } = JSON.parse(field("data"));
        if (v !== API_VERSION) return "refresh";
        if (!Number.isInteger(seq)) return "interrupted";
        if (seq <= last) continue;
        if (seq !== last + 1) return "interrupted";
        last = seq;
        const name = field("event");
        if (!Object.hasOwn(EVENTS, name)) continue;
        const event = { name, data } as StreamEvent;
        if (!valid(EVENTS[event.name], data)) {
          if (name === "warning") continue; // a newer warning code
          return "interrupted";
        }
        if (name === "guidance" && (!seen.has("citations") || seen.has("support"))) return "interrupted";
        if (name === "citations" && seen.has("citations")) return "interrupted";
        seen.add(name);
        onEvent(event);
        if (event.name === "done" || event.name === "error") return event.name;
      }
    }
  } catch {
    return "interrupted"; // network, malformed UTF-8 or malformed JSON
  } finally {
    reader.cancel().catch(() => {});
  }
}
