import { afterEach, describe, expect, it, vi } from "vitest";
import { glide } from "../../web/src/lotus.js";
import { speakerLine } from "../../web/src/verse.js";
import { reading } from "../../web/src/dom.js";
import { watchTyping } from "../../web/src/typing.js";

afterEach(() => vi.unstubAllGlobals());

describe("The places at the foot of the page", () => {
  function phone() {
    const seen = Object.assign(new EventTarget(), { width: 390, height: 760, scale: 1 });
    const doc = Object.assign(new EventTarget(), { body: { dataset: {} as Record<string, string> }, activeElement: { tagName: "BODY" } });
    vi.stubGlobal("window", { visualViewport: seen });
    vi.stubGlobal("document", doc);
    watchTyping();
    const to = (tagName: string, change: object = {}) => {
      doc.activeElement = { tagName };
      Object.assign(seen, change);
      seen.dispatchEvent(new Event("resize"));
      return doc.body.dataset.typing;
    };
    return { to };
  }
  it("stand aside while the keyboard is up, and come back when it goes, though the box still has the cursor", () => {
    const { to } = phone();
    expect(to("TEXTAREA")).toBeUndefined();
    expect(to("TEXTAREA", { height: 430 })).toBe("yes");
    // On Android the Back button closes the keyboard and leaves the cursor where it was.
    expect(to("TEXTAREA", { height: 760 })).toBeUndefined();
  });
  it("stay when only the browser's own bar moves, the page is zoomed, or the phone is turned", () => {
    const { to } = phone();
    expect(to("TEXTAREA", { height: 680 })).toBeUndefined();
    expect(to("TEXTAREA", { width: 195, height: 380, scale: 2 })).toBeUndefined();
    expect(to("TEXTAREA", { width: 760, height: 360, scale: 1 })).toBeUndefined();
  });
  it("stay for someone without this part of the browser", () => {
    vi.stubGlobal("window", {});
    expect(watchTyping).not.toThrow();
  });
});

describe("The petals", () => {
  it("start to close softly, never go past their goal, and are closed in two seconds", () => {
    let [now, speed] = [1, 0];
    const at: number[] = [];
    for (let i = 0; i < 120; i++) {
      [now, speed] = glide(now, speed, 0.2, 3.4, 1 / 60);
      at.push(now);
    }
    expect(1 - at[0]!).toBeLessThan(0.002);
    expect(at.every((v, i) => v >= 0.2 && (!i || v <= at[i - 1]!))).toBe(true);
    expect(at.at(-1)).toBeLessThan(0.21);
  });
});

describe("Who speaks, and to whom", () => {
  it.each([["en", "Spoken by Arjuna, to Krishna"], ["hi", "किसने कहा: अर्जुन, श्रीकृष्ण से"], ["hinglish", "Kisne kaha: Arjun, Shri Krishna se"]] as const)("is said in %s", (lang, words) => {
    reading.lang = lang;
    expect(speakerLine("BG-02-07", "Arjuna")).toBe(words);
  });
  it("names the two who talk outside the battle too", () => {
    reading.lang = "en";
    expect(speakerLine("BG-01-01", "Dhritarashtra")).toBe("Spoken by Dhritarashtra, to Sanjaya");
    expect(speakerLine("BG-18-78", "Sanjaya")).toBe("Spoken by Sanjaya, to Dhritarashtra");
  });
});
