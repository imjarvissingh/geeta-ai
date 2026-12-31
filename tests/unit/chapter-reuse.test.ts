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
