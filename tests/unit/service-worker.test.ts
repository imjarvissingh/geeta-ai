import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

type FetchHandler = (event: { request: unknown; respondWith: (r: unknown) => void; waitUntil: (p: Promise<unknown>) => void }) => void;

/** Load web/public/sw.js with a stand-in for the browser, and report whether it answers a request. */
function loadWorker(kept: Record<string, string> = {}, online: Record<string, string> = {}, status = 200) {
  const handlers: Record<string, FetchHandler> = {};
  const self = {
    location: { origin: "https://geeta.local" },
    addEventListener: (name: string, fn: FetchHandler) => { handlers[name] = fn; },
    skipWaiting: async () => {},
  };
  const later: Promise<unknown>[] = [];
  const cache = {
    put: async (key: string, res: Response) => void (kept[key] = await res.text()),
    match: async (key: string) => (key in kept ? new Response(kept[key]) : undefined),
    add: async (key: string) => {
      if (!(key in online)) throw new TypeError("404");
      kept[key] = online[key]!;
    },
  };
  const caches = { open: async () => cache };
  const fetchStub = async (key: string) => new Response(online[key] ?? "ok", { status });
  const src = readFileSync(resolve(process.cwd(), "web/public/sw.js"), "utf8");
  new Function("self", "caches", "fetch", src)(self, caches, fetchStub);
  const answer = (url: string, method = "GET"): unknown => {
    let answered: unknown;
    handlers.fetch!({ request: { url, method }, respondWith: (r) => { answered = r; }, waitUntil: (p) => void later.push(p) });
    return answered;
  };
  return Object.assign((url: string, method?: string): boolean => answer(url, method) !== undefined, {
    text: async (url: string) => ((await answer(url)) as Response).text(),
    settled: () => Promise.all(later),
    install: async () => {
      handlers.install!({ waitUntil: (p: Promise<unknown>) => void later.push(p) } as never);
      await Promise.all(later);
    },
  });
}

describe("Temporary server outages", () => {
  it.each(["/", "/support", "/data/chapters.json", "/data/hindi-meanings.json"])("reads %s from the phone on 503", async (path) => {
    const url = "https://geeta.local" + path;
    const kept = { [path]: "saved" };
    expect(await loadWorker(kept, {}, 503).text(url)).toBe("saved");
    expect(await loadWorker(kept, { [path]: "missing" }, 404).text(url)).toBe("missing");
    expect(await loadWorker({}, { [path]: "down" }, 502).text(url)).toBe("down");
  });
});

describe("Just after a release", () => {
  const page = (n: number) => `<style>@font-face{src:url(/fonts/big.woff2)}</style><script src="/assets/main-${n}.js"></script>`;

  it("keeps a newer page only with its script, so a page kept for reading offline always works", async () => {
    const kept: Record<string, string> = { "/": page(1), "/assets/main-1.js": "one" };
    const online: Record<string, string> = { "/": page(2) };
    const worker = loadWorker(kept, online);
    // The page is the new one already, and its script is not everywhere yet.
    expect(await worker.text("https://geeta.local/")).toBe(page(2));
    await worker.settled();
    expect(kept["/"]).toBe(page(1));
    online["/assets/main-2.js"] = "two";
    await worker.text("https://geeta.local/");
    await worker.settled();
    expect([kept["/"], kept["/assets/main-2.js"]]).toEqual([page(2), "two"]);
    // Letters named in the style sheet are kept once they are used, not all at once.
    expect(kept).not.toHaveProperty("/fonts/big.woff2");
  });
});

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

describe("First visit", () => {
  const core = { "/": "<p></p>", "/support": "<p></p>", "/data/chapters.json": "book" };

  it("keeps the Hindi meanings for reading offline", async () => {
    const kept: Record<string, string> = {};
    await loadWorker(kept, { ...core, "/data/hindi-meanings.json": "arth" }).install();
    expect(kept["/data/hindi-meanings.json"]).toBe("arth");
  });

  it("still installs when the Hindi meanings cannot be fetched", async () => {
    const kept: Record<string, string> = {};
    await loadWorker(kept, core).install();
    expect(kept).toHaveProperty("/support");
    expect(kept).not.toHaveProperty("/data/hindi-meanings.json");
  });
});

it("returns fresh data even when the phone cannot save another copy", async () => {
  const path = "/data/chapters.json";
  const kept = Object.freeze({ [path]: "older" });
  const worker = loadWorker(kept, { [path]: "fresh" });
  expect(await worker.text("https://geeta.local" + path)).toBe("fresh");
  await worker.settled();
  expect(kept[path]).toBe("older");
});
