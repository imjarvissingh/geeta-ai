import { describe, expect, it } from "vitest";
import { preferredAudioLang } from "../../web/src/listen.js";
import { reading } from "../../web/src/dom.js";
import { showMore, type Settings } from "../../web/src/more.js";
import { FakeElement } from "../support/page.js";

describe("separate audio language preference", () => {
  it("resolves auto, hi, and en across all three reading languages", () => {
    expect(preferredAudioLang("hi", "auto")).toBe("hi");
    expect(preferredAudioLang("hinglish", "auto")).toBe("hi");
    expect(preferredAudioLang("en", "auto")).toBe("en");

    expect(preferredAudioLang("en", "hi")).toBe("hi");
    expect(preferredAudioLang("hi", "en")).toBe("en");
    expect(preferredAudioLang("hinglish", "en")).toBe("en");
  });

  it("renders Read aloud in controls in My Gita and notifies on change", () => {
    const prevDoc = globalThis.document;
    const prevStorage = globalThis.localStorage;
    const store = new Map<string, string>();
    (globalThis as unknown as Record<string, unknown>).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    (globalThis as unknown as Record<string, unknown>).document = {
      createElement: (tag: string) => new FakeElement(tag),
      createTextNode: (text: string) => Object.assign(new FakeElement("#text"), { textContent: text }),
      getElementById: () => null,
    };

    try {
      reading.lang = "hi";
      reading.audio = "auto";
      const home = new FakeElement("div");
      const changes: Partial<Settings>[] = [];
      showMore(home as unknown as HTMLElement, {
        book: { go: () => {}, turn: () => {}, card: () => {}, ask: () => {} },
        settings: { lang: "hi", match: false, audio: "auto", voice: "krishna", size: "m", bold: false, mood: "own", art: "auto" },
        change: (next) => changes.push(next),
        keepsHistory: () => false,
        keepHistory: () => {},
        clear: async () => true,
      });

      const radios = home.all("input").filter((n) => n.id.startsWith("audio-"));
      expect(radios.map((r) => r.id)).toEqual(["audio-auto", "audio-hi", "audio-en"]);
      expect(radios[0]!.checked).toBe(true);

      radios[2]!.fire("change");
      expect(changes).toEqual([{ audio: "en" }]);
    } finally {
      reading.lang = "hi";
      reading.audio = "auto";
      (globalThis as unknown as Record<string, unknown>).document = prevDoc;
      (globalThis as unknown as Record<string, unknown>).localStorage = prevStorage;
    }
  });
});
