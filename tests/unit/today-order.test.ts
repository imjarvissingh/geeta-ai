import { afterEach, expect, it, vi } from "vitest";
import { openPage, settle } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

it("keeps the latest verse after two quick presses even when the earlier request finishes last", async () => {
  let release!: () => void;
  const slow = new Promise<void>(resolve => { release = resolve; });
  let count = 0;
  const page = await openPage(async url => {
    if (!url.startsWith("/api/verses/")) return Response.json({});
    const n = ++count;
    if (n === 2) await slow;
    const [chapter, verse_no] = url.split("/").slice(-2).map(Number);
    return Response.json({ primary: {
      chapter, verse_no, ref: chapter + "." + verse_no, verse_id: "V" + n,
      translations: [{ lang: "en", text: "Example number " + n }], commentaries: [],
    } });
  });
  await page.go("today");
  const home = page.$("today-verse");
  const next = home.all("button").find(b => b.textContent === "Show another verse")!;
  next.fire("click");
  next.fire("click");
  await settle();
  expect(home.textContent).toContain("Example number 3");
  release();
  await settle();
  expect(home.textContent).toContain("Example number 3");
});
