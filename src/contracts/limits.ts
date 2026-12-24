/** Request limits from docs/TRD.md. Provisional, and held only here. */
export const LIMITS = {
  bodyBytes: 16_384,
  messageChars: 1500,
  historyItems: 4,
  historyChars: 2000,
  searchChars: 200,
  searchResults: 20,
  segments: 3,
  bundles: 4,
  turnsPerHour: 10,
  attemptsPerHour: 30,
} as const;

/** Provider requests are limited in bytes, because the Worker has no tokenizer. */
export const REQUEST_BYTES = { safety: 8000, generation: 12_000, draft: 6000, validation: 18_000 } as const;
export const OUTPUT_TOKENS = { safety: 80, generation: 900, validation: 200 } as const;

/** Unicode characters, not UTF-16 units. */
export const charCount = (s: string) => [...s].length;
export const byteLength = (s: string) => new TextEncoder().encode(s).length;
