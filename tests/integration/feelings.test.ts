import { expect, it } from "vitest";
import { runHybridRetrieval } from "../../src/retrieval/hybrid.js";
import { searchVerses } from "../../src/retrieval/verse-search.js";
import { buildPublicCorpus } from "../support/public-corpus.js";

// Editorial relevance judgments pending scholar review, not translations.
const groups = [
  ["6.26 6.35", "mujhe kam me man nhi lag rha", "pdhai mein mann nai lgta", "focus nahi ho raha", "काम में मन नहीं लगता", "can't focus at work", "dhyan bhatak jata hai", "mind keeps wandering", "yaar distract ho jata hu"],
  ["6.34 6.35", "mann chanchal hai", "mind bahut restless hai", "मन अशांत है", "dimag control kaise karu"],
  ["2.62 2.63", "gussa bahut ata hai", "gusa aa rha", "anger issues", "गुस्सा आता है", "gusse me pagal", "mera temper high hai"],
  ["2.47 2.48", "result ki tension hai", "marks ka darr", "फल की चिंता", "anxious about results", "outcome ka stress", "rijalt ki chinta"],
  ["2.7", "duty ko leke confused", "kya karu samajh nahi aa raha", "कर्तव्य को लेकर उलझन", "confused about my duty"],
  ["6.16 6.17", "sleep schedule messed up", "neend ka routine bigad gaya", "zyada sota hu", "बहुत सोता हूं"],
  ["12.13", "maaf kaise karu", "forgive my friend", "माफ करना मुश्किल है", "maafi dena hard hai"],
  ["2.48", "failure se dar lagta hai", "haar ka dar", "success and failure", "असफलता का डर"],
];

it("scores top one on 40 messages without inference (TRD-08)", async () => {
  const corpus = await buildPublicCorpus();
  const misses: string[][] = [[], []];
  let count = 0;
  for (const [refs, ...messages] of groups) {
    for (const message of messages) {
      count++;
      const chat = await runHybridRetrieval({ corpus, message, skipSemantic: true });
      const browser = await searchVerses(corpus, message, 1);
      [chat.bundles[0], browser[0]].forEach((hit, i) => {
        if (!refs!.split(" ").includes(hit?.ref ?? "")) misses[i]!.push(message + " → " + hit?.ref);
      });
    }
  }
  expect(count).toBe(40);
  console.log("Chat and browser hits", misses.map(m => count - m.length));
  expect(misses).toEqual([[], []]);
});
