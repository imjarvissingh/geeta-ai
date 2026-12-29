// A small stand-in for the browser, enough to run web/src/main.ts in Node. It checks behaviour, not looks:
// layout, focus and what a screen reader says still need a real phone.
import { vi } from "vitest";

export class FakeElement {
  children: FakeElement[] = [];
  parent: FakeElement | null = null;
  attributes = new Map<string, string>();
  dataset: Record<string, string> = {};
  className = "";
  hidden = false;
  disabled = false;
  checked = false;
  value = "";
  private ownText = "";
  private readonly listeners = new Map<string, ((e: unknown) => unknown)[]>();
  readonly classList = { toggle: () => {}, add: () => {}, remove: () => {} };

  constructor(readonly tagName: string) {}

  get textContent(): string {
    return this.ownText + this.children.map((c) => c.textContent).join(" ");
  }
  set textContent(v: string) {
    this.children = [];
    this.ownText = v;
  }
  appendChild(c: FakeElement): FakeElement {
    c.parent = this;
    this.children.push(c);
    return c;
  }
  remove(): void {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
  }
  setAttribute(k: string, v: string): void {
    this.attributes.set(k, v);
  }
  getAttribute(k: string): string | null {
    return this.attributes.get(k) ?? null;
  }
  removeAttribute(k: string): void {
    this.attributes.delete(k);
  }
  addEventListener(type: string, fn: (e: unknown) => unknown): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }
  fire(type: string): void {
    for (const fn of this.listeners.get(type) ?? []) void fn({ preventDefault: () => {} });
  }
  focus(): void {}
  querySelectorAll(): FakeElement[] {
    return [];
  }
  all(tag: string): FakeElement[] {
    return this.children.flatMap((c) => [...(c.tagName === tag ? [c] : []), ...c.all(tag)]);
  }
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Loads the page script fresh. `fetch` answers its requests. */
export async function openPage(fetchImpl: Fetch, opts: { widget?: boolean } = {}) {
  const byId = new Map<string, FakeElement>();
  const body = new FakeElement("body");
  const byIdOrNew = (id: string) => {
    if (!byId.has(id)) byId.set(id, new FakeElement("div"));
    return byId.get(id)!;
  };
  const tabs = ["chat", "browse", "concepts"].map((name) => {
    const t = new FakeElement("button");
    t.dataset.tab = name;
    return t;
  });
  const storage = new Map<string, string>();
  const resets = { count: 0 };
  let ready = () => {};
  const document = {
    body,
    getElementById: (id: string) => (id === "turnstile-script" ? null : byIdOrNew(id)),
    createElement: (tag: string) => new FakeElement(tag),
    createTextNode: (text: string) => Object.assign(new FakeElement("#text"), { textContent: text }),
    querySelector: () => null,
    querySelectorAll: (sel: string) => (sel === ".nav-tab" ? tabs : []),
    documentElement: new FakeElement("html"),
    addEventListener: (type: string, fn: () => void) => {
      if (type === "DOMContentLoaded") ready = fn;
    },
  };
  vi.stubGlobal("document", document);
  vi.stubGlobal("window", {
    location: { hostname: "geeta.example" },
    addEventListener: () => {},
    turnstile: opts.widget === false ? undefined : { reset: () => resets.count++ },
  });
  vi.stubGlobal("navigator", { onLine: true, language: "en" });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k),
  });
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => fetchImpl(url, init));
  vi.resetModules();
  await import("../../web/src/main.js");
  ready();

  /** What Cloudflare's widget tells the page. */
  const tell = (name: string, ...args: unknown[]) =>
    (globalThis as unknown as { window: Record<string, (...a: unknown[]) => void> }).window[`onGeetaTurnstile${name}`]!(...args);
  const ask = (text: string) => {
    byIdOrNew("chat-input").value = text;
    byIdOrNew("chat-form").fire("submit");
  };
  return { $: byIdOrNew, body, tabs, storage, resets, ask, tell };
}

/** Let everything that is ready to run, run. */
export const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
};

/** A chat reply whose end the test controls. */
export function openReply() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) });
  return { response: new Response(body, { status: 200 }), end: () => controller.close(), fail: (e: Error) => controller.error(e) };
}
