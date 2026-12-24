/** Corpus this build expects. There is no approved corpus, so the only one is synthetic. */
export const CORPUS = { corpusVersion: "synthetic-1", defaultEdition: "syn-alpha" };

export interface Env {
  CORPUS: D1Database;
  OPS: D1Database;
  ADDRESS_LIMIT: RateLimit;
  SESSION_KEY?: string;
}
