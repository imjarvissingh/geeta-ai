import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { VerseBundle } from "../../src/shared/types.js";
import { reading } from "../../web/src/dom.js";
import { buildUnderstandModel, tokenizeSanskritWords } from "../../web/src/understand/model.js";
import { renderUnderstand } from "../../web/src/understand/view.js";
import { FakeElement, settle } from "../support/page.js";

const SAMPLE = {
  verse_id: "BG-02-47",
  ref: "2.47",
  chapter: 2,
  verse_no: 47,
  speaker: "Krishna",
  scheme: "ch13-35",
  variant_note: null,
  sanskrit: {
    id: "BG-02-47:sa",
    lang: "sa",
    text: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।\nमा कर्मफलहेतुर्भूः मा ते सङ्गोऽस्त्वकर्मणि ॥ ४७ ॥",
    author: "Vyasa",
    source_id: "test",
  },
  transliteration: {
    id: "BG-02-47:tr",
    lang: "en",
    text: "karmaṇy evādhikāras te mā phaleṣu kadācana",
    author: "Besant",
    published_year: 1922,
    source_id: "test",
  },
  translations: [
    {
      id: "BG-02-47:en",
      lang: "en",
      text: "Thy business is with the action only, never with its fruits.",
      author: "Annie Besant",
      translator: "Annie Besant",
      published_year: 1922,
      source_id: "test",
    },
  ],
  commentaries: [],
  canonical_url: "/verse/2/47",
} as unknown as VerseBundle;

afterEach(() => vi.unstubAllGlobals());

describe("Understand this verse (model & view)", () => {
  it("builds a structured model with Sanskrit lines, stored words, speaker, and chapter theme", () => {
    reading.lang = "en";
    const model = buildUnderstandModel(SAMPLE, "en");
    expect(model.chapterAbout).toBe("What does not die");
    expect(model.speaker).toContain("Krishna");
    expect(model.lines.length).toBeGreaterThanOrEqual(2);
    expect(model.words.length).toBeGreaterThanOrEqual(6);
    expect(model.words.map((w) => w.word)).toContain("कर्मण्येवाधिकारस्ते");
  });

  it("skips speaker uvacha lines when tokenizing Sanskrit words", () => {
    const tokens = tokenizeSanskritWords([
      { text: "श्रीभगवानुवाच ।", speaker: true },
      { text: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ॥ ४७ ॥", speaker: false },
    ]);
    expect(tokens.map((t) => t.word)).not.toContain("श्रीभगवानुवाच");
    expect(tokens.map((t) => t.word)).toEqual(["कर्मण्येवाधिकारस्ते", "मा", "फलेषु", "कदाचन"]);
  });

  it("notes chapter 13 numbering variants when present", () => {
    const ch13 = { ...SAMPLE, verse_id: "BG-13-01", ref: "13.1", chapter: 13, verse_no: 1, variant_note: "ch13" } as VerseBundle;
    const model = buildUnderstandModel(ch13, "en");
    expect(model.numberNote).toContain("34");
  });

  it("renders 5 accessible steps, supports line focus, word chips, compare toggle, and actions", async () => {
    vi.stubGlobal("document", {
      createElement: (tag: string) => new FakeElement(tag),
      createTextNode: (text: string) => Object.assign(new FakeElement("#text"), { textContent: text }),
      documentElement: { dataset: {} },
    });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 200 }));

    reading.lang = "en";
    const host = new FakeElement("div");
    const ask = vi.fn();
    const card = vi.fn();
    const readInChapter = vi.fn();
    const openVerse = vi.fn();

    renderUnderstand(host as unknown as HTMLElement, SAMPLE, { ask, card, readInChapter, openVerse });

    const tabs = host.all("button").filter((b) => b.getAttribute("role") === "tab");
    expect(tabs).toHaveLength(5);
    expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");

    // Tap Step 2 (Sanskrit) and focus first line
    tabs[1]!.fire("click");
    expect(tabs[1]!.getAttribute("aria-selected")).toBe("true");
    const lineBtns = host.all("button").filter((b) => b.className.includes("u-line"));
    expect(lineBtns.length).toBeGreaterThanOrEqual(2);
    lineBtns[0]!.fire("click");
    expect(lineBtns[0]!.getAttribute("aria-pressed")).toBe("true");

    // Tap Step 3 (Words) and tap a word chip; honest scholar-unchecked note is shown
    tabs[2]!.fire("click");
    const chips = host.all("button").filter((b) => b.className.includes("u-chip"));
    expect(chips.length).toBeGreaterThan(0);
    chips[0]!.fire("click");
    expect(chips[0]!.getAttribute("aria-pressed")).toBe("true");
    expect(host.textContent).toContain("not yet checked by a Gita scholar");

    // Tap Step 4 (Meaning) and toggle compare
    tabs[3]!.fire("click");
    const compare = host.all("button").find((b) => b.textContent.includes("Compare Hindi & English"));
    expect(compare).toBeTruthy();
    compare!.fire("click");
    expect(compare!.textContent).toContain("Show one language");

    // Tap Step 5 (Next) and trigger Ask
    tabs[4]!.fire("click");
    const askBtn = host.all("button").find((b) => b.textContent.includes("Ask about this verse"));
    expect(askBtn).toBeTruthy();
    askBtn!.fire("click");
    expect(ask).toHaveBeenCalledWith("2.47");
    await settle();
  });

  it("never uses innerHTML in the understand module (SEC-01)", () => {
    const viewSrc = readFileSync("web/src/understand/view.ts", "utf8");
    const modelSrc = readFileSync("web/src/understand/model.ts", "utf8");
    expect(viewSrc).not.toContain("innerHTML");
    expect(modelSrc).not.toContain("innerHTML");
  });
});
