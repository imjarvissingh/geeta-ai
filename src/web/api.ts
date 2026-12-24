/** Small same-origin requests. Bodies only: nothing a visitor writes goes into a URL (PRV-01). */
import { API_VERSION } from "../contracts/api.ts";
import { charCount } from "../contracts/limits.ts";

const LIMIT_MS = 10_000;
export const post = (path: string, fields: object, signal?: AbortSignal) =>
  fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ v: API_VERSION, ...fields }),
    signal: AbortSignal.any([AbortSignal.timeout(LIMIT_MS), ...(signal ? [signal] : [])]),
  });

export type Problem = "empty" | "tooLong" | "invalid";
/** The same rule the server applies. The server still decides. */
export const check = (text: string, max: number): Problem | null =>
  !text.trim() ? "empty" : charCount(text) > max ? "tooLong" : null;
