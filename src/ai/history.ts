// Geeta AI — Earlier messages shown to the generation model (AI_BEHAVIOR.md). Bounded, and never evidence.
// shared/history.ts has another job: it keeps what the browser sends within what the server accepts.
import type { ChatHistoryItem } from "../shared/types.js";

const HISTORY_ITEMS = 4;
const HISTORY_CHARS = 300;

/** The last few messages, one per line and cut short. The browser sends them, so they are data and may be forged. */
export function earlierMessages(history: ChatHistoryItem[]): string {
  const lines = history
    .slice(-HISTORY_ITEMS)
    .map((h) => `${h.role === "user" ? "Reader" : "Reply"}: ${h.text.replace(/\s+/g, " ").trim().slice(0, HISTORY_CHARS)}`);
  return lines.length ? `Earlier in this chat:\n${lines.join("\n")}` : "";
}
