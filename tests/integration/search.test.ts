// Finding verses (audit of December 2026, findings 10 and 11; TRD-08, TRD-09).
import { afterEach, describe, expect, it, vi } from "vitest";
import { runHybridRetrieval } from "../../src/retrieval/hybrid.js";
import { buildSafeFtsQuery } from "../../src/shared/language.js";
import { routeRequest } from "../../src/worker/router.js";
import { makeApp, ORIGIN } from "../support/app.js";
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

describe("Hinglish words that look English", () => {
  it('searches "man" as the mind, and not as a man', () => {
    // Questions like this found 3.26 and "Man, musing on the objects of sense".
    expect(buildSafeFtsQuery("mera padhai me man nhi lagta").tokens).toEqual(["mera", "padhai", "mind", "nhi", "lagta"]);
    expect(buildSafeFtsQuery("mera mann nahi lagta").tokens).toContain("mind");
  });

  it("drops the other look-alikes, and leaves English alone", () => {
    expect(buildSafeFtsQuery("mere dost mujhe the best kehte the").tokens).not.toContain("mere");
    expect(buildSafeFtsQuery("What makes a man truly wise?").tokens).toContain("man");
    expect(buildSafeFtsQuery("the sun and the self").tokens).toEqual(["sun", "self"]);
  });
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

  it.each(["Gita 2.999", "19.1", "chapter 2 verse 999"])("finds nothing for %s, which does not exist", async (q) => {
    expect(await search(q)).toEqual([]);
  });

  it("lists each verse once, however many of its texts match", async () => {
    const refs = (await search("the self and action")).map((r) => r.ref);
    expect(refs.length).toBeGreaterThan(1);
    expect(new Set(refs).size).toBe(refs.length);
  });

  it("still returns nothing for a word that is not there", async () => {
    expect(await search("zzqq")).toEqual([]);
  });
});

describe("A verse in a named edition", () => {
  const get = async (query: string) => {
    const { deps } = await makeApp();
    return routeRequest(new Request(`${ORIGIN}/api/verses/2/47${query}`), deps);
  };

  it("refuses an edition that does not exist, and keeps it out of the cache tag", async () => {
    for (const edition of ["missing", '"', "%0A", ""]) {
      const res = await get(`?edition=${edition}`);
      expect(res.status, edition).toBe(400);
      expect(res.headers.get("ETag")).toBeNull();
    }
  });

  it("still gives the verse with a real edition or none", async () => {
    expect((await get("?edition=synthetic-besant")).status).toBe(200);
    expect((await get("")).status).toBe(200);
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
