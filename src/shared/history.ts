// Geeta AI — Keeps the earlier turns a page sends within what the server accepts (API_CONTRACT.md, POST /api/chat).
import { MAX_HISTORY_ITEM_CHARS, MAX_HISTORY_TURNS, MAX_MESSAGE_CHARS, MAX_RAW_BODY_BYTES } from "./constants.js";
import type { ChatHistoryItem } from "./types.js";

const TURNSTILE_TOKEN_MAX = 2_048;
// What is left of the request once a full Hindi message (3 bytes a character), the token and the field names are in it.
const HISTORY_MAX_BYTES = MAX_RAW_BODY_BYTES - MAX_MESSAGE_CHARS * 3 - TURNSTILE_TOKEN_MAX - 256;

/** Shortens long items and drops the oldest until the rest fits. The newest item is always kept. */
export function fitHistory(history: ChatHistoryItem[]): ChatHistoryItem[] {
  const kept = history
    .slice(-MAX_HISTORY_TURNS)
    .map((h) => ({ role: h.role, text: h.text.slice(0, MAX_HISTORY_ITEM_CHARS) }));
  const bytes = () => new TextEncoder().encode(JSON.stringify(kept)).byteLength;
  while (kept.length > 1 && bytes() > HISTORY_MAX_BYTES) kept.shift();
  return kept;
}
