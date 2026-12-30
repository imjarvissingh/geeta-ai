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
