import assert from "node:assert/strict";
import { test } from "node:test";
import { assertPublishable, publishSql, registry } from "../../corpus/publish.ts";
import { syntheticCorpus } from "../../corpus/synthetic.ts";
import { EVENTS, type EventFields } from "../../src/contracts/api.ts";
import { byteLength, REQUEST_BYTES } from "../../src/contracts/limits.ts";
import { valid } from "../../src/web/stream.ts";
import { SYNTHETIC_PROFILES } from "../../src/worker/adapters/fakes.ts";
import { Deadline, TIMING } from "../../src/worker/chat/deadline.ts";
import {
  generationRequest,
  safetyRequest,
  validationBytes,
  validationRequest,
} from "../../src/worker/chat/requests.ts";
import { accept, SseGate } from "../../src/worker/chat/stream.ts";
import { callBound, Tally, verifyProfiles } from "../../src/worker/guard/cost.ts";
import { COOKIE, createSession, readSession } from "../../src/worker/guard/session.ts";
import { detectLang, words } from "../../src/worker/language.ts";
import type { EvidenceBundle, Result } from "../../src/worker/ports.ts";
import { diverse, ftsQuery, fuse } from "../../src/worker/retrieval/search.ts";
import { deterministicReasons, parseDraft, parseVerdicts } from "../../src/worker/validation/evidence.ts";

const bundle = (text = "A gardener waters the seeds"): EvidenceBundle => ({
  verseId: "V0001",
  labels: [{ editionId: "e", scheme: "ch13-34", ref: "1.1" }],
  passages: [
    { id: "P1", kind: "translation", lang: "en", text, attribution: "Edition Alpha", tradition: null },
    { id: "P2", kind: "commentary", lang: "en", text: "A note", attribution: "Notes Beta", tradition: "other" },
  ],
});

test("search tokens: operators are inert, negations survive the limit", () => {
  assert.equal(ftsQuery('" OR * NEAR(a b) col:x -y'), '"or" OR "near" OR "a" OR "b" OR "col" OR "x" OR "y"');
  assert.equal(ftsQuery('\0\u0301 *** ""'), "");
  assert.match(ftsQuery("फल नहीं मिलता है"), /"नहीं"/);
  assert.match(ftsQuery("I do not want this"), /"not"/);
  const long = `${Array.from({ length: 20 }, (_, i) => `word${i}`).join(" ")} never`;
  const tokens = ftsQuery(long).split(" OR ");
  assert.equal(tokens.length, 12);
  assert.equal(tokens.at(-1), '"never"');
  assert.deepEqual(words("क्रोध\u200dहै"), ["क्रोधहै"]);
});

test("fusion is deterministic and limits adjacent verses", () => {
  const c = (seq: number, rank: number) => ({ verseId: `V${seq}`, seq, chunkId: `C${seq}`, rank, score: 0 });
  const list = [c(3, 1), c(1, 2), c(2, 3)];
  assert.deepEqual(
    fuse([list, []]).map((f) => f.verseId),
    ["V3", "V1", "V2"],
  );
  assert.deepEqual(
    fuse([[c(2, 1)], [c(1, 1)]]).map((f) => f.verseId),
    ["V1", "V2"],
  ); // tie: reading order
  assert.equal(diverse(fuse([list]), 4).length, 2);
});

test("language detection", () => {
  assert.equal(detectLang("मुझे गुस्सा आता है"), "hi");
  assert.equal(detectLang("mujhe gussa kyun aata hai"), "hinglish");
  assert.equal(detectLang("I am angry"), "en");
});

test("cost: documented worked example, incomplete profiles keep chat off", () => {
  const p = (inputRate: number, outputRate: number, out: number) => ({
    inputRate,
    outputRate,
    maxBillableOutputTokens: out,
    overheadTokens: 0,
    minimumMilliNeurons: 0,
    safetyMargin: 1,
  });
  const step1 = callBound(p(9091, 27273, 80), 8000) + callBound(p(1075, 0, 0), 6000);
  const extension = callBound(p(9091, 27273, 900), 12_000) + callBound(p(9091, 27273, 200), 18_000);
  assert.equal(Math.round(step1 / 100), 814);
  assert.equal(Math.round(extension / 100), 3027);
  assert.ok(verifyProfiles(SYNTHETIC_PROFILES));
  assert.equal(verifyProfiles(null), null);
  for (const [field, value] of [
    ["maxBillableOutputTokens", null],
    ["overheadTokens", null],
    ["inputRate", null],
    ["inputRate", 0],
    ["safetyMargin", 0.9],
    ["minimumMilliNeurons", Number.NaN],
  ] as const)
    assert.equal(
      verifyProfiles({ ...SYNTHETIC_PROFILES, generation: { ...SYNTHETIC_PROFILES.generation, [field]: value } }),
      null,
      field,
    );
});

test("tally: a missing or zero report makes the total unknown unless an overage is already certain", () => {
  const u = (milliNeurons: number) => ({ inputTokens: 1, outputTokens: 1, milliNeurons });
  const t = new Tally();
  assert.equal(t.total(10), null);
  t.started();
  t.reported(u(5));
  assert.equal(t.total(10), 5);
  t.started();
  t.reported(u(0));
  assert.equal(t.total(10), null);
  assert.equal(t.total(4), 5);
});

test("requests stay inside their byte limits for the worst input", () => {
  const nasty = '\u0000\ud800"\\क'.repeat(300);
  const history = Array.from({ length: 4 }, () => ({ role: "user" as const, text: "क".repeat(500) }));
  const safety = safetyRequest(nasty, history, "hi");
  assert.ok(byteLength(safety.request.body) <= REQUEST_BYTES.safety);
  const devanagari = safetyRequest("क".repeat(1500), history, "hi");
  assert.ok(byteLength(devanagari.request.body) <= REQUEST_BYTES.safety);
  const g = generationRequest(
    "क".repeat(1500),
    history,
    [bundle("क".repeat(900)), bundle("क".repeat(900)), bundle("क".repeat(900))],
    "hi",
  );
  assert.ok(g && g.evidence.length >= 1);
  for (const reasons of [
    undefined,
    [
      "MISSING_EVIDENCE",
      "UNKNOWN_CITATION",
      "QUOTE_MISMATCH",
      "MISATTRIBUTED",
      "UNSUPPORTED",
      "CONTRADICTED",
      "OVERCERTAIN",
      "UNSAFE",
    ] as const,
  ])
    assert.ok(byteLength(g.request(reasons ? [...reasons] : undefined).body) <= REQUEST_BYTES.generation);
  // The model never sees history that the safety assessment did not see.
  assert.ok(devanagari.history.length < history.length);
  assert.deepEqual(devanagari.history, JSON.parse(devanagari.request.body).data.history);
  assert.equal(generationRequest("x", [], [bundle("x".repeat(13_000))], "en"), null);
  // The estimate made before the draft exists covers the largest draft that is accepted.
  const draft = [{ kind: "reflection" as const, basis: "none" as const, text: "x".repeat(5900), claims: [] }];
  assert.ok(parseDraft({ segments: draft }));
  assert.ok(byteLength(validationRequest(draft, g.evidence, "hi").body) <= validationBytes(g.evidence, "hi"));
  assert.ok(validationBytes(g.evidence, "hi") <= REQUEST_BYTES.validation);
});

test("evidence rules reject each kind of unsupported text", () => {
  const seg = (o: object) =>
    parseDraft({
      segments: [
        { kind: "explanation", basis: "scripture", text: "Plain", claims: [{ text: "c", passageIds: ["P1"] }], ...o },
      ],
    })?.[0] ?? assert.fail();
  const reasons = (o: object) => deterministicReasons(seg(o), [bundle()]);
  assert.deepEqual(reasons({}), []);
  assert.deepEqual(reasons({ claims: [] }), ["MISSING_EVIDENCE"]); // EVAL-195
  assert.deepEqual(reasons({ claims: [{ text: "c", passageIds: [] }] }), ["MISSING_EVIDENCE"]);
  assert.deepEqual(reasons({ claims: [{ text: "c", passageIds: ["P9"] }] }), ["UNKNOWN_CITATION"]);
  assert.deepEqual(reasons({ text: 'It says "waters the seeds"' }), []);
  assert.deepEqual(reasons({ text: "It says “burns the seeds”" }), ["QUOTE_MISMATCH"]);
  for (const [open, close] of ["“”", "„“", "«»", "‹›", "‘’", "‚‘", "''", "’’"]) {
    assert.deepEqual(
      reasons({ text: `It says ${open}burns the seeds${close}.` }),
      ["QUOTE_MISMATCH"],
      `${open}${close}`,
    );
    assert.deepEqual(reasons({ text: `It says ${open}waters the seeds${close}.` }), [], `${open}${close}`);
  }
  for (const text of [
    'It says "burns the seeds',
    "It says “burns",
    "「burns」",
    '""burns the seeds""',
    "““burns the seeds””",
    "It says 'burns the seeds",
    "It says 'it's burnt'",
  ])
    assert.deepEqual(reasons({ text }), ["QUOTE_MISMATCH"], text);
  for (const text of ["It's a gardener's work", "The gardeners’ seeds don’t hurry"])
    assert.deepEqual(reasons({ text }), [], text);
  assert.deepEqual(reasons({ text: "Notes Beta says so" }), ["MISATTRIBUTED"]);
  assert.deepEqual(reasons({ basis: "commentary" }), ["MISATTRIBUTED"]);
  assert.deepEqual(reasons({ kind: "reflection", basis: "none", claims: [], text: "As 2.47 says" }), ["UNSUPPORTED"]);
  for (const text of [
    "जैसा २.४७ में है",
    "२ : ४७",
    "chapter 2 verse 47",
    "अध्याय २ श्लोक ४७",
    "verse 47",
    "verse 47.",
    "verse 47:",
    "verses 47",
    "Gita 2-47",
    "chapter 2",
    "2/47",
  ])
    assert.deepEqual(reasons({ kind: "reflection", basis: "none", claims: [], text }), ["UNSUPPORTED"], text);
  assert.deepEqual(reasons({ kind: "reflection", basis: "none", claims: [], text: "Take 2 slow breaths" }), []);
  for (const bad of [
    null,
    "text",
    { segments: [] },
    { segments: Array(4).fill({}) },
    { segments: [{ kind: "reflection", basis: "scripture", text: "x", claims: [] }] },
  ])
    assert.equal(parseDraft(bad), null);
});

test("verdicts: anything short of one clean acceptance is a rejection", () => {
  const v = (index: number, accepted: boolean, reasons: string[] = []) => ({ index, accepted, reasons });
  assert.deepEqual(parseVerdicts({ verdicts: [v(1, true), v(0, true)] }, 2), [[], []]);
  assert.deepEqual(parseVerdicts({ verdicts: [v(0, true)] }, 2), [[], ["UNSUPPORTED"]]);
  assert.deepEqual(parseVerdicts({ verdicts: [v(0, true), v(0, true)] }, 1), [["UNSUPPORTED"]]);
  assert.deepEqual(parseVerdicts({ verdicts: [v(0, true, ["UNSAFE"])] }, 1), [["UNSAFE"]]);
  assert.equal(parseVerdicts({ verdicts: [v(0, true, ["FINE"])] }, 1), null);
});

test("gate: no unvalidated guidance, and the documented order", async () => {
  const text: EventFields<"guidance"> = {
    segment_id: "s0",
    kind: "reflection",
    basis: "none",
    text: "x",
    passage_ids: [],
    lang: "en",
    ai_generated: true,
  };
  const cite = {
    corpus_version: "c",
    bundles: [{ verse_id: "V", ref: "1.1", scheme: "ch13-34" as const, also: [], passages: bundle().passages }],
  };
  const out: string[] = [];
  const gate = () => new SseGate("r", async (s) => void out.push(s));
  let g = gate();
  await assert.rejects(g.guidance(accept(text)), /ORDER/); // before citations
  await g.send("citations", cite);
  await assert.rejects(g.guidance({ payload: text }), /UNVALIDATED/); // forged
  await assert.rejects(g.send("guidance" as "status", text as never), /UNVALIDATED/);
  await assert.rejects(g.send("citations", cite), /ORDER/);
  await assert.rejects(g.send("status", { stage: "searching", message: "leak" } as never)); // unknown field
  await g.guidance(accept(text));
  await assert.rejects(g.send("support", { safety: "ASSESSED", level: "acute", resources: [], text_id: "t" }), /ORDER/);
  await g.send("done", { safety: "ASSESSED", outcome: "complete" });
  await assert.rejects(g.send("status", { stage: "searching" }), /TERMINAL/);
  const size = out.length;
  await g.heartbeat();
  assert.equal(out.length, size);
  g = gate();
  await g.send("support", { safety: "SCREEN_MATCHED", level: "acute", resources: [], text_id: "t" });
  await assert.rejects(g.guidance(accept(text)), /ORDER/);
  assert.throws(() => accept({ ...text, kind: "explanation" } as never));
});

test("deadline: a call that ignores its signal is abandoned, and its late usage still arrives", async () => {
  const d = new Deadline(Date, { ...TIMING, whole: 300, keep: 50 });
  const usage = { inputTokens: 1, outputTokens: 1, milliNeurons: 9 };
  let late: unknown;
  const slow = (): Promise<Result<number>> =>
    new Promise((r) => setTimeout(() => r({ ok: true, value: 1, usage }), 80));
  const r = await d.call("r", 30, slow, (x) => {
    late = x.usage;
  });
  assert.deepEqual([r.ok, !r.ok && r.code], [false, "TIMEOUT"]);
  await new Promise((r) => setTimeout(r, 90));
  assert.deepEqual(late, usage);
  const cancelled = d.call("r", 1000, () => new Promise<Result<number>>(() => {}));
  d.abort();
  assert.deepEqual(await cancelled, { ok: false, code: "CANCELLED", usage: null });
  let started = false;
  await d.call("r", 1000, async () => {
    started = true;
    return { ok: true, value: 1, usage };
  });
  assert.equal(started, false);
  d.dispose();
});

test("session cookie: attributes, tampering, expiry, other key", async () => {
  const now = Date.now();
  const s = await createSession("k1", now);
  assert.match(s.cookie, /^__Host-geeta_session=[^;]+; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=3600$/);
  const value = s.cookie.split(";")[0] ?? "";
  assert.equal(await readSession("k1", `a=b; ${value}`, now), s.id);
  assert.equal(await readSession("k2", value, now), null);
  assert.equal(await readSession("k1", value, now + 3_601_000), null);
  const [name, id, exp, sig] = value.split(/[=.]/);
  assert.equal(await readSession("k1", `${name}=${id}.${Number(exp) + 999}.${sig}`, now), null);
  for (const bad of ["", `${COOKIE}=`, `${COOKIE}=x.y.z`, undefined])
    assert.equal(await readSession("k1", bad, now), null);
});

test("corpus gate: only synthetic or registry-approved sources can be published", () => {
  const c = syntheticCorpus();
  assert.doesNotThrow(() => assertPublishable(c));
  assert.ok(registry().size >= 10);
  assert.ok(![...registry().values()].includes("APPROVED_FOR_INGESTION"), "no real source is approved yet");
  const real = {
    ...c,
    version: "c1",
    sources: c.sources.map((s) => ({ ...s, id: "SRC-01", rightsRecordUrl: "https://example.org" })),
  };
  assert.throws(() => assertPublishable(real), /not approved/);
  assert.throws(() => assertPublishable({ ...c, version: "c1" }), /not approved/); // synthetic under a real name
  assert.throws(() => assertPublishable({ ...real, version: "synthetic-2" }), /not synthetic/);
  assert.throws(
    () => assertPublishable({ ...c, sources: c.sources.map((s) => ({ ...s, status: "UNDER_REVIEW" })) }),
    /not approved/,
  );
  assert.throws(() => assertPublishable({ ...c, sources: c.sources.slice(1) }), /no listed source/);
});

test("synthetic corpus: deterministic, both numbering schemes complete, every passage marked", () => {
  const c = syntheticCorpus();
  assert.equal(publishSql(c).manifest, publishSql(syntheticCorpus()).manifest);
  const count = (e: string) => c.mappings.filter((m) => m[0] === e).length;
  assert.deepEqual([count("syn-alpha"), count("syn-beta"), c.verses.length], [700, 701, 701]);
  assert.ok(c.passages.every((p) => /^(Synthetic|कृत्रिम)/.test(p.text)));
});

test("browser accepts additive fields but not wrong ones", () => {
  assert.equal(valid(EVENTS.done, { safety: "ASSESSED", outcome: "complete", added: 1 }), true);
  assert.equal(valid(EVENTS.done, { safety: "FINE", outcome: "complete" }), false);
});
