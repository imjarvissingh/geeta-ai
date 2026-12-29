// Finding verses (audit of December 2026, findings 10 and 11; TRD-08, TRD-09).
import { afterEach, describe, expect, it, vi } from "vitest";
import { runHybridRetrieval } from "../../src/retrieval/hybrid.js";
import { makeApp } from "../support/app.js";
import { openPage, settle } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

describe("A named verse in chat", () => {
  it.each([
    "Gita 2.47 on smartphone distractions",
    "Compare Gita 2.47 with the Bible",
    "chapter 2 verse 47 of the Gita and the Bible",
    "गीता के अध्याय २ श्लोक ४७ और रामचरितमानस",
    "Does the Bible agree with Bhagavad Gita 2.47?",
  ])("is shown for: %s", async (message) => {
    const { corpus } = await makeApp();
    const r = await runHybridRetrieval({ message, corpus });
    expect(r.bundles.map((b) => b.ref)).toEqual(["2.47"]);
  });

  it.each(["Bible verse 3.16", "What does the Bible say in 3.16?", "Which verse mentions smartphones?", "Bible 2.47 or the Gita"])(
    "is not made up for: %s",
    async (message) => {
      const { corpus } = await makeApp();
      const r = await runHybridRetrieval({ message, corpus });
      expect(r.outOfScope).toBe(true);
      expect(r.bundles).toEqual([]);
    }
  );
});

describe("Verse Browser search", () => {
  async function search(q: string) {
    const { post } = await makeApp();
    const res = await post("/api/verses/search", { v: 1, q });
    return ((await res.json()) as { results: { ref: string; snippet: string; attribution: string }[] }).results;
  }

  it.each(["2.47", "Gita 2.47", "गीता २.४७", "chapter 2 verse 47"])("gives the verse itself for %s", async (q) => {
    expect((await search(q)).map((r) => r.ref)).toEqual(["2.47"]);
  });

  it("gives both verses when editions number it differently", async () => {
    expect((await search("13.5")).length).toBe(2);
  });

  it("finds the anger verses under their Hinglish name, with text and source", async () => {
    const hits = await search("krodh");
    expect(hits.map((r) => r.ref).sort()).toEqual(["2.62", "2.63"]);
    expect(hits.every((r) => r.snippet && r.attribution)).toBe(true);
  });

  it("still returns nothing for a word that is not there", async () => {
    expect(await search("zzqq")).toEqual([]);
  });
});

describe("Search results on the page", () => {
  const resultFor = async (reply: Response) => {
    const page = await openPage(async () => reply.clone());
    await page.go("read");
    page.$("search-input").value = "anger";
    page.$("read-body").all("form")[0]!.fire("submit");
    await settle();
    return page.$("search-results").textContent;
  };

  it("does not call an outage an empty result", async () => {
    expect(await resultFor(Response.json({ error: { code: "UNAVAILABLE" } }, { status: 503 }))).toContain("could not open");
  });

  it("does not talk about test data", async () => {
    const text = await resultFor(Response.json({ results: [] }));
    expect(text).toContain("No verse has that word");
    expect(text).not.toContain("synthetic");
  });
});
