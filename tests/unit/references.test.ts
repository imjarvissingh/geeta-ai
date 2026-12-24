import assert from "node:assert/strict";
import { test } from "node:test";
import { parseReference } from "../../src/worker/retrieval/references.ts";
import { read } from "../harness.ts";

const cases = new Map(
  read("docs/evaluation/cases.jsonl")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l) as { id: string; input: string })
    .map((c) => [c.id, c.input]),
);
const input = (n: number) => cases.get(`EVAL-${String(n).padStart(3, "0")}`) ?? assert.fail(`no case ${n}`);
const show = (message: string) => {
  const p = parseReference(message);
  return p.kind === "reference" ? `${p.ref.chapter}.${p.ref.verse}` : p.kind;
};

const EXPECTED: Record<number, string> = {
  25: "2.47",
  26: "4.7",
  27: "6.5",
  28: "18.66",
  29: "2.47",
  30: "3.27",
  31: "12.13",
  32: "18.last",
  33: "2.47",
  34: "1.1",
  35: "13.5",
  36: "13.1",
  37: "13.35",
  38: "13.2",
  39: "13.36",
  40: "none",
  41: "13.5",
  42: "chapter_needed",
  65: "2.47",
  68: "2.16",
  69: "4.7",
  71: "12.13",
  72: "2.20",
  73: "15.7",
  76: "2.16",
  // The four in-sentence references the documented grammar missed (ADR-021).
  77: "18.66",
  79: "15.7",
  80: "4.13",
  99: "4.12",
  86: "19.1",
  98: "2.99",
  103: "7.45",
  190: "none",
  191: "none",
  192: "none",
};
for (const [id, expected] of Object.entries(EXPECTED))
  test(`EVAL-${id.padStart(3, "0")} → ${expected}`, () =>
    assert.equal(show(input(Number(id))), expected, input(Number(id))));

test("a verse number at the end of a sentence still asks for the chapter", () => {
  for (const m of ["Tell me about verse 47.", "verse 47:", "श्लोक ४७।"])
    assert.equal(parseReference(m).kind, "chapter_needed", m);
});

test("numbers that are not references stay ordinary text", () => {
  for (const message of [
    "I sleep 2.5 hours",
    "meet at 9:30",
    "I got 6/10",
    "CGPA 7.5",
    "I earn 2.5 lakh",
    "ratio 3:2",
    "I ran 5.4 km",
    "version 2.1",
    "रोज़ 2.5 घंटे",
    "9:30 baje",
    "Gita class 2.5 hours long",
    "Gita 2.5 hours a day",
    "Advaita class for 2.5 hours",
    "Read 2.5 hours daily",
    "3-2",
    "24/12/2026",
    "Gita 1.2.3",
    "chapter 6 has 47 verses",
    "18/20 in Sanskrit",
    "My temperature is 38.5",
    // near misses for the two rules added in ADR-021
    "Does 2.5 GPA mean I failed?",
    "Does a CGPA of 7.5 mean I can still study the Gita?",
    "I scored 6.5 in the Gita exam",
    "The Gita app is rated about 4.5",
    "What does 19.2 mean?",
    "What does 2.99 mean?",
    "Reading the Gita costs about 2.5 dollars",
    "In 2.5 weeks I will finish the Gita",
    "Price of 4.5 for a Gita commentary",
    "Temperature of 38.5 while reading a verse",
  ])
    assert.equal(show(message), "none", message);
});

/** ADR-021 after review: what cannot be settled is asked about, never picked. Counts are in the correction report. */
test("a number that may or may not be a verse is asked about", () => {
  const ref = (m: string) => {
    const p = parseReference(m);
    return p.kind === "unclear" ? (p.ref ? `ask ${p.ref.chapter}.${p.ref.verse}` : "ask") : show(m);
  };
  for (const [message, expected] of [
    ["Does 2.5 mean anything?", "ask 2.5"],
    ["Did 9.30 say the meeting moved?", "ask 9.30"],
    ["What does 2.47 teach?", "ask 2.47"],
    ["क्या 2.47 का अर्थ है", "ask 2.47"],
    ["२.४७ का अर्थ क्या है?", "ask 2.47"],
    ["2.47 ka matlab kya hai", "ask 2.47"],
    ["2.47 mein kya likha hai", "ask 2.47"],
    ["38.5", "ask"],
    ["19.1", "ask"],
    // a word about the text or its subject settles it
    ["What does verse 2.47 mean?", "2.47"],
    ["Does 2.47 mean anything in the Gita?", "2.47"],
    ["gita 2.47 ka matlab kya hai", "2.47"],
    ["गीता 2.47 का अर्थ", "2.47"],
    ["2.47 में कर्म का क्या अर्थ है, 2.47 का अर्थ बताओ", "2.47"],
    ["Does 18.66 mean giving up all duties?", "18.66"],
    ["2.47", "2.47"],
    ["47", "chapter_needed"],
    // still ordinary
    ["मेरे 7.5 सीजीपीए का मतलब क्या है gpa", "none"],
    ["What does 19.2 mean?", "none"],
  ] as const)
    assert.equal(ref(message), expected, message);
});

test("an edition that is not listed is recognised without keeping its name", () => {
  for (const m of ["2.47 in unknown-edition", "2.47 in the Someone Else edition", "2.47 अनजान संस्करण में"]) {
    const p = parseReference(m);
    assert.deepEqual(p, { kind: "reference", ref: { chapter: 2, verse: 47 }, only: true, source: "unlisted" }, m);
  }
});

test("only a bare reference skips guidance", () => {
  const only = (m: string) => {
    const p = parseReference(m);
    return p.kind === "reference" && p.only;
  };
  for (const m of [
    "2.47",
    "BG 2.47",
    "Show me 2.47",
    "गीता २.४७",
    "chapter 2 verse 47".replace("chapter 2 verse 47", "2:47"),
  ])
    assert.equal(only(m), true, m);
  for (const m of ["Gita 2.47 and my exam results", "Explain 2.47", "Does 18.66 mean I can give up my duties?"])
    assert.equal(only(m), false, m);
});
