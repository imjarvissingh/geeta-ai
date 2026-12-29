// The button on a Hindi card that says "this Hindi looks wrong": what it sends and what it tells the reader.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FakeElement, settle } from "../support/page.js";

const meanings = readFileSync(resolve(process.cwd(), "web/public/data/hindi-meanings.json"), "utf8");

async function card(verseId: string, reply: () => Promise<Response>) {
  const sent: { url: string; body: unknown }[] = [];
  vi.stubGlobal("document", {
    createElement: (tag: string) => new FakeElement(tag),
    createTextNode: (text: string) => Object.assign(new FakeElement("#text"), { textContent: text }),
    querySelectorAll: () => [],
  });
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url === "/data/hindi-meanings.json") return new Response(meanings);
    sent.push({ url, body: JSON.parse(String(init?.body)) });
    return reply();
  });
  vi.resetModules();
  const { hindiSlot, setHindiReader } = await import("../../web/src/hindi.js");
  setHindiReader(true);
  const slot = hindiSlot(verseId) as unknown as FakeElement;
  await settle();
  const button = slot.all("button")[0];
  return { slot, sent, button, tap: async () => (button!.fire("click"), await settle()) };
}

afterEach(() => vi.unstubAllGlobals());

describe("The report button on a Hindi card", () => {
  it("sends only the verse and the language, then says thank you", async () => {
    const { slot, sent, button, tap } = await card("BG-02-47", async () => new Response(null, { status: 204 }));
    expect(button!.textContent).toBe("यह हिन्दी गलत लगती है");
    await tap();
    expect(sent).toEqual([{ url: "/api/verses/report", body: { v: 1, verse_id: "BG-02-47", lang: "hi" } }]);
    expect(button!.hidden).toBe(true);
    expect(slot.textContent).toContain("धन्यवाद");
  });

  it("says so when the report could not be saved, and can be tapped again", async () => {
    for (const reply of [async () => new Response("{}", { status: 503 }), () => Promise.reject(new Error("offline"))]) {
      const { slot, button, tap } = await card("BG-02-47", reply);
      await tap();
      expect(slot.textContent).toContain("दर्ज नहीं हो सकी");
      expect(slot.textContent).not.toContain("धन्यवाद");
      expect(button!.disabled).toBe(false);
      expect(button!.hidden).toBe(false);
    }
  });

  it("is not on cards without Hindi", async () => {
    expect((await card("BG-02-16", async () => new Response(null))).button).toBeUndefined();
    expect((await card("BG-13-01", async () => new Response(null))).button).toBeUndefined();
  });
});
