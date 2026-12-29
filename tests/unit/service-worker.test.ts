import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

type FetchHandler = (event: { request: unknown; respondWith: (r: unknown) => void }) => void;

/** Load web/public/sw.js with a stand-in for the browser, and report whether it answers a request. */
function loadWorker(kept: Record<string, string> = {}) {
  const handlers: Record<string, FetchHandler> = {};
  const self = {
    location: { origin: "https://geeta.local" },
    addEventListener: (name: string, fn: FetchHandler) => { handlers[name] = fn; },
  };
  const caches = { open: async () => ({ put: async () => {}, match: async (key: string) => (key in kept ? new Response(kept[key]) : undefined) }) };
  const fetchStub = async () => new Response("ok");
  const src = readFileSync(resolve(process.cwd(), "web/public/sw.js"), "utf8");
  new Function("self", "caches", "fetch", src)(self, caches, fetchStub);
  const answer = (url: string, method = "GET"): unknown => {
    let answered: unknown;
    handlers.fetch!({ request: { url, method }, respondWith: (r) => { answered = r; } });
    return answered;
  };
  return Object.assign((url: string, method?: string): boolean => answer(url, method) !== undefined, {
    text: async (url: string) => ((await answer(url)) as Response).text(),
  });
}

describe("Service worker request scope", () => {
  it("never answers for another site, such as the Turnstile script", () => {
    const answers = loadWorker();
    expect(answers("https://challenges.cloudflare.com/turnstile/v0/api.js")).toBe(false);
    expect(answers("https://example.org/")).toBe(false);
  });

  it("still serves its own static pages and leaves the API alone", () => {
    const answers = loadWorker();
    expect(answers("https://geeta.local/")).toBe(true);
    expect(answers("https://geeta.local/support")).toBe(true);
    expect(answers("https://geeta.local/api/health")).toBe(false);
    expect(answers("https://geeta.local/", "POST")).toBe(false);
  });

  it("takes letters and built files from the phone, but always asks for a newer page first", async () => {
    const worker = loadWorker({ "/fonts/a.woff2": "kept", "/assets/main-1.js": "kept", "/": "kept" });
    expect(await worker.text("https://geeta.local/fonts/a.woff2")).toBe("kept");
    expect(await worker.text("https://geeta.local/assets/main-1.js")).toBe("kept");
    expect(await worker.text("https://geeta.local/")).toBe("ok");
    expect(await worker.text("https://geeta.local/fonts/new.woff2")).toBe("ok");
  });
});
