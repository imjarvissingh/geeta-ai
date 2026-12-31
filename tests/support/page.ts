// A small stand-in for the browser, enough to run web/src/main.ts in Node. It checks behaviour, not looks:
// layout, focus and what a screen reader says still need a real phone.
import { readFileSync } from "node:fs";
import { vi } from "vitest";

export class FakeElement {
  children: FakeElement[] = [];
  parent: FakeElement | null = null;
  attributes = new Map<string, string>();
  dataset: Record<string, string> = {};
  id = "";
  className = "";
  lang = "";
  hidden = false;
  disabled = false;
  checked = false;
  value = "";
  /** Set, never read back: the stand-in has no layout. */
  style: Record<string, unknown> = {};
  clientWidth = 0;
  clientHeight = 0;
  scrollHeight = 0;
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
  get parentElement(): FakeElement | null {
    return this.parent;
  }
  hasChildNodes(): boolean {
    return this.children.length > 0 || this.ownText !== "";
  }
  appendChild(c: FakeElement): FakeElement {
    c.remove();
    c.parent = this;
    this.children.push(c);
    return c;
  }
  get firstChild(): FakeElement | null {
    return this.children[0] ?? null;
  }
  insertBefore(c: FakeElement, next: FakeElement | null): FakeElement {
    this.appendChild(c);
    if (next) this.children.splice(this.children.indexOf(next), 0, this.children.pop()!);
    return c;
  }
  remove(): void {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = null;
  }
  replaceWith(next: FakeElement): void {
    if (!this.parent) return;
    const home = this.parent;
    home.children[home.children.indexOf(this)] = next;
    next.parent = home;
    this.parent = null;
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
  getBoundingClientRect() {
    return { width: 0, height: 0, top: 0, bottom: 0, left: 0, right: 0 };
  }
  toggleAttribute(k: string, on: boolean): void {
    if (on) this.attributes.set(k, "");
    else this.attributes.delete(k);
  }
  replaceChildren(...next: FakeElement[]): void {
    this.children = [];
    next.forEach((c) => this.appendChild(c));
  }
  get childNodes(): FakeElement[] {
    return [...this.children];
  }
  focus(): void {}
  blur(): void {}
  scrollIntoView(): void {}
  querySelector(): null {
    return null;
  }
  querySelectorAll(): FakeElement[] {
    return [];
  }
  all(tag: string): FakeElement[] {
    return this.children.flatMap((c) => [...(c.tagName === tag ? [c] : []), ...c.all(tag)]);
  }
  find(id: string): FakeElement | undefined {
    for (const c of this.children) {
      const hit = c.id === id ? c : c.find(id);
      if (hit) return hit;
    }
    return undefined;
  }
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const HTML = readFileSync("web/index.html", "utf8");

/**
 * Loads the page script fresh, for someone who already chose English unless `saved` says otherwise.
 * `fetch` answers its requests. Without `widget`, Cloudflare's script has not loaded. The IDs come from web/index.html, so a missing one fails here too.
 */
export async function openPage(
  fetchImpl: Fetch,
  { saved = { geeta_ai_reading_v1: '{"lang":"en"}' }, widget = true }: { saved?: Record<string, string>; widget?: boolean } = {}
) {
  const fixed = new Map([...HTML.matchAll(/\sid="([^"]+)"/g)].map((m) => [m[1]!, new FakeElement("div")] as const));
  const lookUp = (id: string): FakeElement | null => {
    if (fixed.has(id)) return fixed.get(id)!;
    for (const root of fixed.values()) {
      const hit = root.find(id);
      if (hit) return hit;
    }
    return null;
  };
  const marked = (attr: string) =>
    [...HTML.matchAll(new RegExp(`\\sdata-${attr}="([^"]+)"`, "g"))].map((m) => {
      const node = new FakeElement("button");
      node.dataset[attr] = m[1]!;
      return node;
    });
  function translated(node: FakeElement): FakeElement[] {
    return [...(node.dataset.t ? [node] : []), ...node.children.flatMap(translated)];
  }
  const tabs = marked("tab");
  const groups: Record<string, FakeElement[]> = { "#tabs a": tabs, ".lang-tile": marked("lang"), "[data-pick]": marked("pick") };

  const storage = new Map(Object.entries(saved));
  const resets = { count: 0 };
  const onWindow = new Map<string, () => void>();
  const body = new FakeElement("body");
  const location = {
    hostname: "geeta.example",
    place: "",
    get hash() {
      return this.place;
    },
    set hash(v: string) {
      this.place = v.startsWith("#") ? v : `#${v}`;
      onWindow.get("hashchange")?.();
    },
    replace(v: string) {
      this.hash = v;
    },
  };
  vi.stubGlobal("document", {
    title: "",
    body,
    documentElement: new FakeElement("html"),
    getElementById: lookUp,
    createElement: (tag: string) => new FakeElement(tag),
    createTextNode: (text: string) => Object.assign(new FakeElement("#text"), { textContent: text }),
    querySelector: () => null,
    querySelectorAll: (sel: string) => sel === "[data-t]" ? [...fixed.values()].flatMap(translated) : groups[sel] ?? [],
  });
  vi.stubGlobal("location", location);
  vi.stubGlobal("history", { replaceState: (_s: unknown, _t: string, url: string) => (location.place = url), back: () => {} });
  vi.stubGlobal("window", {
    location,
    addEventListener: (type: string, fn: () => void) => onWindow.set(type, fn),
    matchMedia: () => ({ matches: false }),
    scrollY: 0,
    scrollTo: () => {},
    turnstile: widget ? { reset: () => resets.count++ } : undefined,
  });
  vi.stubGlobal("navigator", { onLine: true, language: "en" });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "" }));
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k),
  });
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => fetchImpl(url, init));
  vi.resetModules();
  await import("../../web/src/main.js");

  const $ = (id: string): FakeElement => {
    const node = lookUp(id);
    if (!node) throw new Error(`The page has no #${id} now`);
    return node;
  };
  const ask = (text: string) => {
    $("chat-input").value = text;
    $("chat-form").fire("submit");
  };
  /** Follows a link inside the page, as a tap on a tab or a row does. */
  const go = async (place: string) => {
    location.hash = place;
    await settle();
  };
  const clear = async () => {
    await go("more");
    $("clear-session-btn").fire("click");
    await settle();
  };
  /** What Cloudflare's widget tells the page. */
  const tell = (name: string, ...args: unknown[]) =>
    (globalThis as unknown as { window: Record<string, (...a: unknown[]) => void> }).window[`onGeetaTurnstile${name}`]!(...args);
  const busy = () => $("send-btn").getAttribute("aria-busy") === "true";
  const scroll = () => onWindow.get("scroll")!();
  return { $, body, tell, scroll, tabs, tiles: groups[".lang-tile"]!, storage, resets, location, ask, go, clear, busy };
}

/** Let everything that is ready to run, run. */
export const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
};

/** A chat reply whose end the test controls. */
export function openReply() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) });
  return { response: new Response(body, { status: 200 }), push: (text: string) => controller.enqueue(new TextEncoder().encode(text)), end: () => controller.close(), fail: (e: Error) => controller.error(e) };
}
