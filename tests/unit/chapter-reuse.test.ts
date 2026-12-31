import { afterEach, expect, it, vi } from "vitest";
import { openPage } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

it.each([true, false])("reuses a chapter for later verse lookups (online %s)", async (online) => {
  const calls: string[] = [];
  const verses = [1, 2].map(verse_no => ({
    chapter: 3, verse_no, ref: "3." + verse_no, verse_id: "V" + verse_no, translations: [], commentaries: [],
  }));
  const page = await openPage(async (url) => {
    calls.push(url);
    if (url === (online ? "/api/browse/chapters/3" : "/data/chapters.json")) return Response.json({ verses });
    throw new Error("offline");
  });
  await page.go("read-3");
  const { verseByRef } = await import("../../web/src/book.js");
  calls.length = 0;
  expect(await Promise.all(verses.map(v => verseByRef(v.ref)))).toEqual(verses);
  expect(calls).toEqual([]);
});

it.each([true, false])("gives Krishna's verse for 13.1, not the question before it (online %s)", async (online) => {
  const at = (verse_id: string, scheme: string) => ({ chapter: 13, verse_no: 1, ref: "13.1", scheme, verse_id, translations: [], commentaries: [] });
  const verses = [at("BG-13-01", "ch13-35"), at("BG-13-02", "ch13-34")];
  const page = await openPage(async (url) => {
    if (url === (online ? "/api/browse/chapters/13" : "/data/chapters.json")) return Response.json({ verses });
    throw new Error("offline");
  });
  await page.go("read-13");
  const { verseByRef } = await import("../../web/src/book.js");
  expect((await verseByRef("13.1")).verse_id).toBe("BG-13-02");
});
