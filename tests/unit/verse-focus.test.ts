import { afterEach, expect, it, vi } from "vitest";
import { openPage, settle } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

it.each(["", "my unfinished thought"])("focuses the visible question without overwriting '%s'", async (draft) => {
  const primary = {
    verse_id: "V-2.47", chapter: 2, verse_no: 47, ref: "2.47",
    translations: [{ id: "t", lang: "en", text: "Example", author: "Example" }],
    commentaries: [],
  };
  const page = await openPage(async () => Response.json({ primary }));
  const input = page.$("chat-input");
  input.value = draft;
  await page.go("today");
  const focus = vi.spyOn(input, "focus").mockImplementation(() => {
    expect(page.$("view-ask").hidden).toBe(false);
  });
  page.$("today-verse").all("button").find(b => b.textContent === "Ask about this verse")!.fire("click");
  await settle();
  expect(focus).toHaveBeenCalledOnce();
  expect(input.value).toEqual(draft || expect.stringContaining("daily life"));
});

it("replaces its own verse question with the newer verse, but never the reader's words", async () => {
  const bundle = (verse_no: number) => ({
    verse_id: "V-6." + verse_no, chapter: 6, verse_no, ref: "6." + verse_no,
    translations: [{ id: "t" + verse_no, lang: "en", text: "Example", author: "Example" }],
    commentaries: [],
  });
  const page = await openPage(async () => Response.json({ primary: bundle(5), verses: [bundle(5), bundle(6)] }));
  const input = page.$("chat-input");
  const askAt = async (place: string) => {
    await page.go(place);
    await settle();
    page.$("read-body").all("button").find(b => b.textContent === "Ask about this verse")!.fire("click");
    await settle();
  };
  await askAt("read-6-5");
  expect(input.value).toContain("6.5");
  await askAt("read-6-6");
  expect(input.value).toContain("6.6");
  input.value = "my own words";
  await askAt("read-6-5");
  expect(input.value).toBe("my own words");
});

it("moves keyboard focus to the new turn when the question field disappears", async () => {
  const page = await openPage(async () => new Response(null, { status: 503 }));
  const focus = vi.spyOn(Object.getPrototypeOf(page.$("chat-input")), "focus");
  try {
    page.ask("synthetic question");
    await settle();
    const turn = page.$("chat-feed").children[0]!;
    expect(turn.getAttribute("tabindex")).toBe("-1");
    expect(focus.mock.contexts).toContain(turn);
  } finally {
    focus.mockRestore();
  }
});
