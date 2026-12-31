import { afterEach, expect, it, vi } from "vitest";
import { openPage, settle } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

it.each(["२.४७", "२:47", "2.47", "अध्याय २ - ४७"])("opens %s from the offline book", async (ref) => {
  const calls: string[] = [];
  const page = await openPage(async url => {
    calls.push(url);
    if (url !== "/data/chapters.json") throw new Error("offline");
    return Response.json({ verses: [{
      ref: "2.47", chapter: 2, verse_no: 47, verse_id: "V47",
      translations: [{ lang: "en", text: "Example verse" }], commentaries: [],
    }] });
  });
  await page.go("read");
  page.$("search-input").value = ref;
  page.$("read-body").all("form")[0]!.fire("submit");
  await settle();
  expect(page.$("read-body").textContent).toContain("Example verse");
  expect(calls).not.toContain("/api/verses/search");
  expect(calls).not.toContain("/api/chat");
});
