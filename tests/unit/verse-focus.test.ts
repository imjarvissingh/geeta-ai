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
