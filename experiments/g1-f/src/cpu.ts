// DISPOSABLE G1-F experiment code. The CPU-only part of one guided turn, with every I/O result pre-made. Runs in workerd and in Node.
import { accept, ChatRequest, DraftOutput, SseGate } from "./contract.ts";
import * as d from "./domain.ts";

const enc = new TextEncoder();
const DEVA = "मन अशांत है और काम में क्रोध आता है कुरु ";
const fill = (n: number) => DEVA.repeat(Math.ceil(n / DEVA.length)).slice(0, n);
const passages = (v: number) =>
  ["sanskrit", "transliteration", "translation", "translation", "commentary"].map((kind, k) => ({
    id: `P-${v}-${k}`,
    kind,
    lang: "en",
    text: k < 2 ? fill(200) : "synthetic passage words ".repeat(k === 4 ? 60 : 12),
    attribution: `Synthetic Author ${k}`,
    tradition: k === 4 ? "advaita" : null,
    verse_id: `V${v}`,
  }));
const rowsJson = JSON.stringify([1, 2, 3, 4].flatMap(passages));
const labelsJson = JSON.stringify(
  [1, 2, 3, 4].flatMap((v) =>
    [0, 1, 2, 3, 4].map((e) => ({ verse_id: `V${v}`, editionId: `ed-${e}`, scheme: "ch13-34", ref: `2.${v}` })),
  ),
);
const modelJson = JSON.stringify({
  segments: [0, 1, 2].map((i) => ({
    kind: "explanation",
    text: `${fill(900)} "synthetic passage"`,
    claims: [1, 2].map((v) => ({ text: fill(80), passageIds: [`P-${v}-${i + 2}`] })),
  })),
});
const make = (chars: number, hist: number) =>
  enc.encode(
    JSON.stringify({
      v: 1,
      message: fill(chars),
      lang: "hi",
      history: Array.from({ length: 4 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: fill(hist) })),
      turnstile_token: "x".repeat(600),
    }),
  );
const bodies = { max: make(1500, 500), typical: make(200, 100) };
const list = (step: number) =>
  Array.from({ length: 20 }, (_, i) => ({ verseId: `V${((i * step) % 97) + 1}`, seq: ((i * step) % 97) + 1 }));

export async function cpuPath(max: boolean, secret: string): Promise<number> {
  // Validation
  const input = ChatRequest.parse(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(max ? bodies.max : bodies.typical)),
  );
  d.signals(input.message);
  // Session: import key, verify, hash for the counter
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("id.123"));
  await crypto.subtle.verify("HMAC", key, sig, enc.encode("id.123"));
  await crypto.subtle.sign("HMAC", key, enc.encode("session:id"));
  // Bounds, queries, fusion, expansion
  d.maxTokens(input.message);
  d.ftsQueryFixed(input.message);
  d.findRefFixed(input.message);
  const ranked = d.diverse(d.fuse([list(7), list(11), list(13).slice(0, 5)]), 4);
  // Evidence assembly from rows, prompt
  const rows = JSON.parse(rowsJson) as (d.Passage & { verse_id: string })[];
  const labels = JSON.parse(labelsJson) as (d.Bundle["labels"][number] & { verse_id: string })[];
  const evidence = ranked.map((_, i) => ({
    verseId: `V${i + 1}`,
    labels: labels.filter((l) => l.verse_id === `V${i + 1}`),
    passages: rows.filter((r) => r.verse_id === `V${i + 1}`),
  }));
  d.buildPrompt(evidence, input.history ?? [], input.message);
  // Two attempts, as when the first is rejected
  let bytes = 0;
  const gate = new SseGate("r_cpu", async (s) => {
    bytes += enc.encode(s).length;
  });
  await gate.send("status", { stage: "searching" });
  await gate.send("citations", {
    corpus_version: "c1",
    bundles: evidence.map((b) => ({ verse_id: b.verseId, ref: "2.1", scheme: "ch13-34" })),
  });
  for (let attempt = 0; attempt < 2; attempt++) {
    const out = DraftOutput.parse(JSON.parse(modelJson));
    for (const [i, s] of out.segments.entries()) {
      d.deterministicReasons(s, evidence);
      if (attempt)
        await gate.guidance(
          accept({
            segment_id: `s${i}`,
            kind: s.kind,
            text: s.text,
            passage_ids: s.claims.flatMap((c) => c.passageIds),
            lang: "hi",
            ai_generated: true,
          }),
        );
    }
  }
  await gate.send("done", { outcome: "complete" });
  return bytes;
}
