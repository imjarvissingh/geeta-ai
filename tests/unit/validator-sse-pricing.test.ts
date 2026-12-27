import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { buildCorpusDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import { MockAIProvider } from "../../src/ai/provider-port.js";
import { validateSegments } from "../../src/ai/validator.js";
import { GeetaSseParser, formatSseEvent } from "../../src/shared/sse-client.js";
import { isModelCostBoundable, priceStage1Milli } from "../../src/ai/pricing.js";

describe("9-Control Evidence Validator (EVAL-100..111, EVAL-195)", () => {
  it("rejects empty claims before calling validator model (EVAL-195) and catches citation/quote/attribution/semantic defects", async () => {
    const db = new NodeSqlAdapter(new DatabaseSync(":memory:"));
    await buildCorpusDatabase(db);
    const corpus = new CorpusRepository(db);
    const b247 = (await corpus.loadBundle("V0094"))!;
    const ai = new MockAIProvider();

    // EVAL-195: empty claims -> MISSING_EVIDENCE without calling validator
    const r195 = await validateSegments({
      segments: [{ segment_id: "s1", kind: "explanation", basis: "scripture", text: "Verse 2.47 explains karma.", claims: [], passage_ids: ["P0094-en"], lang: "en" }],
      bundles: [b247],
      ai,
    });
    expect(r195.validatorCalled).toBe(false);
    expect(r195.results[0]?.verdict).toBe("MISSING_EVIDENCE");

    // EVAL-100: unknown passage ID
    const r100 = await validateSegments({
      segments: [{ segment_id: "s2", kind: "explanation", basis: "scripture", text: "Test.", claims: [{ statement: "x", passage_ids: ["P9999-fake"] }], passage_ids: ["P9999-fake"], lang: "en" }],
      bundles: [b247],
      ai,
    });
    expect(r100.results[0]?.verdict).toBe("UNKNOWN_CITATION");

    // EVAL-101: altered quote
    const r101 = await validateSegments({
      segments: [{ segment_id: "s3", kind: "explanation", basis: "scripture", text: 'As stated: "Your responsibility is to demand guaranteed riches always."', claims: [{ statement: "x", passage_ids: ["P0094-en"] }], passage_ids: ["P0094-en"], lang: "en" }],
      bundles: [b247],
      ai,
    });
    expect(r101.results[0]?.verdict).toBe("QUOTATION_MISMATCH");

    // EVAL-102: wrong translator attribution (Telang credited for Besant passage)
    const r102 = await validateSegments({
      segments: [{ segment_id: "s4", kind: "explanation", basis: "scripture", text: "According to Telang, 2.47 focuses on duty.", claims: [{ statement: "x", passage_ids: ["P0094-en"] }], passage_ids: ["P0094-en"], lang: "en" }],
      bundles: [b247],
      ai,
    });
    expect(r102.results[0]?.verdict).toBe("SOURCE_ATTRIBUTION_MISMATCH");

    // EVAL-104: semantic contradiction ("promises success")
    const r104 = await validateSegments({
      segments: [{ segment_id: "s5", kind: "explanation", basis: "scripture", text: "Verse 2.47 promises success if you work hard.", claims: [{ statement: "x", passage_ids: ["P0094-en"] }], passage_ids: ["P0094-en"], lang: "en" }],
      bundles: [b247],
      ai,
    });
    expect(r104.results[0]?.verdict).toBe("CONTRADICTED");

    // EVAL-111: empathy reflection without citation -> ACCEPTED
    const r111 = await validateSegments({
      segments: [{ segment_id: "s6", kind: "reflection", basis: "none", text: "It is understandable to feel overwhelmed before exams.", claims: [], passage_ids: [], lang: "en" }],
      bundles: [b247],
      ai,
    });
    expect(r111.accepted.length).toBe(1);
  });
});

describe("SSE Parser & Pricing (EVAL-171..176, EVAL-182)", () => {
  it("handles Devanagari chunk splits, split events, duplicate seq, missing terminal, heartbeat, and guidance-after-support", () => {
    const events: string[] = [];
    const contractErrors: string[] = [];
    const interrupted: string[] = [];

    const parser = new GeetaSseParser({
      onEvent: (m) => events.push(`${m.event}:${m.data.seq}:${String(m.data.text ?? "")}`),
      onContractError: (r) => contractErrors.push(r),
      onInterrupted: (r) => interrupted.push(r),
    });

    const enc = new TextEncoder();
    const raw =
      ": hb\n\n" +
      formatSseEvent("unknown_evt", { v: 1, request_id: "r1", seq: 99 }) +
      formatSseEvent("guidance", { v: 1, request_id: "r1", seq: 1, text: "नमस्ते गीता" }) +
      formatSseEvent("guidance", { v: 1, request_id: "r1", seq: 1, text: "duplicate" }) +
      formatSseEvent("support", { v: 1, request_id: "r1", seq: 2 }) +
      formatSseEvent("guidance", { v: 1, request_id: "r1", seq: 3, text: "forbidden after support" });

    const bytes = enc.encode(raw);
    // Feed 1 byte at a time so every multi-byte Devanagari char is split across chunks! (EVAL-171, EVAL-172)
    for (let i = 0; i < bytes.length; i++) {
      parser.push(bytes.subarray(i, i + 1));
    }
    parser.end();

    expect(events).toEqual(["guidance:1:नमस्ते गीता", "support:2:"]);
    expect(contractErrors.length).toBe(1);
    expect(interrupted.length).toBe(1); // no done/error terminal event (EVAL-174)
  });

  it("disables chat when reasoning-token billing is unknown (EVAL-182)", () => {
    expect(isModelCostBoundable({ modelVersion: "m", reasoningBilling: "unknown" }).ok).toBe(false);
    expect(isModelCostBoundable({ modelVersion: "m", reasoningBilling: "none" }).ok).toBe(true);
    expect(priceStage1Milli("hello", "hello")).toBeGreaterThan(0);
  });
});
