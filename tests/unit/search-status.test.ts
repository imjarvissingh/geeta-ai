import { afterEach, expect, it, vi } from "vitest";
import { openPage, settle } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

it("announces the result count separately from verse text and controls", async () => {
  const page = await openPage(async url => {
    if (url === "/api/verses/search") return Response.json({ results: [{ ref: "2.1" }, { ref: "2.2" }] });
    if (url.includes("/api/verses/")) return Response.json({ primary: {
      ref: "2." + url.at(-1), chapter: 2, verse_no: Number(url.at(-1)), verse_id: "V" + url.at(-1),
      translations: [{ lang: "en", text: "Example text" }], commentaries: [],
    } });
    return Response.json({ concepts: [] });
  });
  await page.go("read");
  const results = page.$("search-results");
  const status = results.children.find(node => node.getAttribute("role") === "status")!;
  expect(results.getAttribute("aria-live")).toBeNull();
  page.$("search-input").value = "peace";
  page.$("read-body").all("form")[0]!.fire("submit");
  expect(status.textContent).toContain("Looking");
  await settle();
  expect(status.textContent).toBe("2 verses found");
  expect(results.textContent).toContain("Example text");
  expect(status.all("button")).toHaveLength(0);
});
