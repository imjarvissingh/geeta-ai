// web/public/settle.js, run as the browser runs it: before the page is drawn, and again when a file of the page does not come.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const CODE = readFileSync("web/public/settle.js", "utf8");
const ORIGIN = "https://geeta.example";

function open(storageWorks = true) {
  const kept = new Map<string, string>();
  const reload = vi.fn();
  let onError: ((e: unknown) => void) | undefined;
  const sessionStorage = {
    getItem: (k: string) => {
      if (!storageWorks) throw new Error("off");
      return kept.get(k) ?? null;
    },
    setItem: (k: string, v: string) => void kept.set(k, v),
  };
  runInNewContext(CODE, {
    document: { documentElement: { dataset: {} } },
    localStorage: { getItem: () => null },
    sessionStorage,
    matchMedia: () => ({ matches: false }),
    location: { origin: ORIGIN, reload },
    setTimeout,
    addEventListener: (type: string, fn: (e: unknown) => void, capture: boolean) => {
      if (type === "error" && capture) onError = fn;
    },
  });
  return { reload, fail: (target: object) => onError!({ target }) };
}

describe("A page whose style sheet did not come", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("loads again once, and never goes round and round", () => {
    const page = open();
    page.fail({ href: `${ORIGIN}/assets/main-abc.css` });
    page.fail({ src: `${ORIGIN}/assets/main-abc.js` });
    expect(page.reload).not.toHaveBeenCalled();
    vi.runAllTimers();
    page.fail({ href: `${ORIGIN}/assets/main-abc.css` });
    vi.runAllTimers();
    expect(page.reload).toHaveBeenCalledTimes(1);
  });

  it("leaves the page alone for a missing picture, another site's file, a script error, or when it could not remember", () => {
    const page = open();
    page.fail({ src: `${ORIGIN}/art/ocean-696.webp` });
    page.fail({ src: "https://challenges.cloudflare.com/turnstile/v0/api.js" });
    page.fail({});
    const forgetful = open(false);
    forgetful.fail({ href: `${ORIGIN}/assets/main-abc.css` });
    vi.runAllTimers();
    expect(page.reload).not.toHaveBeenCalled();
    expect(forgetful.reload).not.toHaveBeenCalled();
  });
});

describe("The language of the helplines page", () => {
  const words = (lang: string) => ({ lang, hidden: lang === "hi-Latn" });
  function openHelp(saved: string | null) {
    const all = ["hi", "en", "hi-Latn"].map(words);
    const buttons = ["hi", "hi-Latn", "en"].map((lang) => ({ lang, tagName: "BUTTON", textContent: lang, pressed: "", setAttribute(_: string, v: string) { this.pressed = v; } }));
    let tap: ((e: unknown) => void) | undefined;
    let ready: (() => void) | undefined;
    const kept: string[] = [];
    const bar = { hidden: true, querySelectorAll: () => buttons, addEventListener: (_: string, fn: (e: unknown) => void) => (tap = fn) };
    const status = { textContent: "" };
    const root = { dataset: {}, lang: "hi" };
    runInNewContext(
      // An older phone, without Object.hasOwn.
      `delete Object.hasOwn;${CODE}`,
      {
        document: { documentElement: root, getElementById: (id: string) => (id === "support-language" ? bar : status), querySelectorAll: () => all },
        localStorage: { getItem: () => saved, setItem: (_: string, v: string) => kept.push(v) },
        sessionStorage: {},
        location: { origin: ORIGIN, pathname: "/support" },
        addEventListener: (type: string, fn: () => void) => type === "DOMContentLoaded" && (ready = fn),
      }
    );
    ready!();
    return { bar, root, kept, shown: () => all.filter((w) => !w.hidden).map((w) => w.lang), tap: (i: number) => tap!({ target: buttons[i] }) };
  }

  it("shows Hindi and English together to someone who never chose, and one of them after a tap", () => {
    const page = openHelp(null);
    expect(page.bar.hidden).toBe(false);
    expect(page.shown()).toEqual(["hi", "en"]);
    page.tap(1);
    expect(page.shown()).toEqual(["hi-Latn"]);
    expect(page.root.lang).toBe("hi-Latn");
  });

  it("opens in the language of the app, and changes nothing else that is kept", () => {
    const page = openHelp('{"lang":"hinglish","size":"xl"}');
    expect(page.shown()).toEqual(["hi-Latn"]);
    page.tap(2);
    expect(JSON.parse(page.kept[0]!)).toEqual({ lang: "en", size: "xl" });
  });
});
