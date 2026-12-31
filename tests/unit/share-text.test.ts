import { afterEach, describe, expect, it, vi } from "vitest";
import { shareVerseText } from "../../web/src/share-text.js";

afterEach(() => vi.unstubAllGlobals());

describe("Plain-text verse share (WhatsApp / SMS)", () => {
  it("uses Web Share API when available and returns shared", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share });
    const out = await shareVerseText("Gita 2.47", "Verse text");
    expect(out).toBe("shared");
    expect(share).toHaveBeenCalledWith({ title: "Gita 2.47", text: "Verse text" });
  });

  it("treats user cancellation (AbortError) quietly without failing", async () => {
    const err = Object.assign(new Error("cancelled"), { name: "AbortError" });
    vi.stubGlobal("navigator", { share: vi.fn().mockRejectedValue(err) });
    expect(await shareVerseText("Gita 2.47", "Verse text")).toBe("cancelled");
  });

  it("falls back to clipboard when Web Share is unavailable", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await shareVerseText("Gita 2.47", "Verse text")).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("Verse text");
  });

  it("returns failed when neither Web Share nor clipboard is available", async () => {
    vi.stubGlobal("navigator", {});
    expect(await shareVerseText("Gita 2.47", "Verse text")).toBe("failed");
  });
});
