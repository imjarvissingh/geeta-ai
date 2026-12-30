// Moving between screens, what a reader keeps, and reading aloud (ADR-034).
import { growth } from "../../web/src/lotus.js";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forgetKept, isSaved, keepPlace, keptPlace, savedRefs, toggleSaved } from "../../web/src/keep.js";
import { pieces } from "../../web/src/listen.js";
import { calm, move, wayBetween } from "../../web/src/motion.js";
import { FakeElement, openPage, settle } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

function store(first: Record<string, string> = {}, works = true) {
  const kept = new Map(Object.entries(first));
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (!works) throw new Error("off");
      kept.set(k, v);
    },
    removeItem: (k: string) => void kept.delete(k),
  });
  return kept;
}

describe("The way between two screens", () => {
  it.each([
    ["ask", "talk"],
    ["read", "read-2"],
    ["read", "topic-3"],
    ["today", "card-2-47"],
    ["read-2-47", "card-2-47"],
    ["more", "read-2-14"],
  ])("goes in from %s to %s, and comes back out the same way", (a, b) => {
    expect(wayBetween(a, b)).toBe("in");
    expect(wayBetween(b, a)).toBe("out");
  });

  it.each([
    ["ask", "today"],
    ["today", "more"],
    ["read-2", "read-2-2"],
    ["read-2-9", "read-2-10"],
    ["read-1-47", "read-2"],
  ])("turns from %s on to %s, and back", (a, b) => {
    expect(wayBetween(a, b)).toBe("next");
    expect(wayBetween(b, a)).toBe("prev");
  });

  it("does not move for the place you are in, and changes the screen at once where the browser has no transitions", () => {
    expect(wayBetween("ask", "ask")).toBe("none");
    vi.stubGlobal("document", { hidden: false, documentElement: { dataset: {} } });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    const change = vi.fn();
    move("in", "ask", "talk", change);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("gives a still page to someone who asked for less motion, in the script and in the style sheet", () => {
    const start = vi.fn();
    vi.stubGlobal("document", { hidden: false, startViewTransition: start, documentElement: { dataset: {} } });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    const change = vi.fn();
    move("in", "ask", "talk", change);
    expect(change).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
    const css = readFileSync("web/src/styles.css", "utf8");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{ animation: none !important; transition: none !important/);
  });
});

describe("What stays on the phone", () => {
  it("saves a verse once, the newest first, and takes it out again", () => {
    store();
    expect(toggleSaved("2.47")).toBe(true);
    expect(toggleSaved("6.5")).toBe(true);
    expect(savedRefs()).toEqual(["6.5", "2.47"]);
    expect(isSaved("2.47")).toBe(true);
    expect(toggleSaved("6.5")).toBe(false);
    expect(savedRefs()).toEqual(["2.47"]);
  });

  it("takes only verse numbers out of a damaged store", () => {
    store({ geeta_ai_saved_v1: '["2.47","<b>","19.1",7,"2.47","18.78"]', geeta_ai_place_v1: '"javascript:1"' });
    expect(savedRefs()).toEqual(["2.47", "18.78"]);
    expect(keptPlace()).toBeNull();
    store({ geeta_ai_saved_v1: "{nonsense" });
    expect(savedRefs()).toEqual([]);
  });

  it("does not claim to have saved when the phone keeps nothing", () => {
    store({}, false);
    expect(toggleSaved("2.47")).toBe(false);
  });

  it("erases both at once", () => {
    const kept = store();
    toggleSaved("2.47");
    keepPlace("3.8");
    expect(keptPlace()).toBe("3.8");
    forgetKept();
    expect(kept.size).toBe(0);
  });
});

describe("Reading aloud", () => {
  it("reads in short pieces, and leaves out marks that have no sound", () => {
    expect(pieces("पहला वाक्य। दूसरा वाक्य है! ॥ ।")).toEqual(["पहला वाक्य।", "दूसरा वाक्य है!"]);
    expect(pieces("One. Two, still two? Three")).toEqual(["One.", "Two, still two?", "Three"]);
  });
});

const verse = (ref: string) => ({
  verse_id: `BG-${ref}`, chapter: Number(ref.split(".")[0]), verse_no: Number(ref.split(".")[1]), ref, scheme: "s", speaker: "Krishna", variant_note: null,
  sanskrit: { id: `S-${ref}`, text: `क${ref} ।`, lang: "sa-Deva" }, transliteration: null,
  translations: [{ id: `T-${ref}`, text: `Words of ${ref}.`, lang: "en", author: "A", translator: "B", published_year: 1922 }], commentaries: [],
});
const book = async (url: string) => {
  const one = /\/api\/verses\/(\d+)\/(\d+)/.exec(url);
  if (one) return Response.json({ primary: verse(`${one[1]}.${one[2]}`) });
  if (url.startsWith("/api/browse/chapters/")) return Response.json({ verses: [1, 2, 3].map((n) => verse(`${url.split("/").pop()}.${n}`)) });
  return Response.json({ concepts: [] });
};
const named = (page: Awaited<ReturnType<typeof openPage>>, id: string, words: string) => page.$(id).all("button").find((b) => b.textContent.includes(words))!;

describe("My Gita", () => {
  it("shows how to begin when nothing is saved, then the saved verse and the place where they stopped", async () => {
    const page = await openPage(book);
    await page.go("more");
    expect(page.$("more-body").textContent).toContain("Nothing saved yet");
    await page.go("read-2-2");
    named(page, "read-body", "Save").fire("click");
    await page.go("more");
    expect(page.$("more-body").textContent).toContain("Gita 2.2");
    expect(page.$("more-body").textContent).toContain("Carry on reading");
    expect(page.$("more-body").textContent).toContain("Chapter 2, Verse 2");
    await page.go("read");
    expect(page.$("read-body").textContent).toContain("Carry on reading");
  });

  it("asks once more before it erases them", async () => {
    const page = await openPage(book, { saved: { geeta_ai_reading_v1: '{"lang":"en"}', geeta_ai_saved_v1: '["2.47"]' } });
    await page.go("more");
    const erase = named(page, "more-body", "Erase saved verses");
    erase.fire("click");
    expect(page.storage.has("geeta_ai_saved_v1")).toBe(true);
    expect(erase.textContent).toContain("Tap once more");
    erase.fire("click");
    expect(page.storage.has("geeta_ai_saved_v1")).toBe(false);
    expect(page.$("more-body").textContent).toContain("Nothing saved yet");
  });
});

describe("Themes", () => {
  const root = () => (globalThis as unknown as { document: { documentElement: { dataset: Record<string, string | undefined> } } }).document.documentElement.dataset;
  it.each([
    ['{"lang":"en","art":"flute"}', "flute", undefined],
    ['{"lang":"en","art":"ocean"}', "ocean", undefined],
    ['{"lang":"en","art":"flute","mood":"dark"}', "flute", undefined],
    ['{"lang":"en","art":"ocean","mood":"light"}', "ocean", "light"],
    // Kept before there were themes.
    ['{"lang":"en","art":"ocean","look":"light"}', "ocean", "light"],
    ['{"lang":"en","art":"mountain","look":"dark"}', "mountain", undefined],
  ])("%s gives the painting, its colours and its panel together", async (kept, hung, theme) => {
    await openPage(book, { saved: { geeta_ai_reading_v1: kept } });
    expect(root().hung).toBe(hung);
    expect(root().theme).toBe(theme);
    // The early script comes to the same answer before the page is drawn.
    const early: { dataset: Record<string, string> } = { dataset: {} };
    runInNewContext(readFileSync("web/public/settle.js", "utf8"), {
      document: { documentElement: early }, localStorage: { getItem: () => kept }, sessionStorage: { getItem: () => "1" },
      matchMedia: () => ({ matches: false }), location: { origin: "", pathname: "/" }, addEventListener: () => {}, setTimeout,
    });
    expect([early.dataset.hung, early.dataset.theme]).toEqual([hung, theme]);
  });
});

describe("The choice of theme", () => {
  it.each([
    ["own", ["dark", "dark", "dark", "dark"]],
    ["light", ["light", "light", "light", "light"]],
    ["dark", ["dark", "dark", "dark", "dark"]],
  ])("shows every painting over the panel the reader would get (%s)", async (mood, panels) => {
    const page = await openPage(book, { saved: { geeta_ai_reading_v1: JSON.stringify({ lang: "en", mood }) } });
    await page.go("more");
    const looks = page.$("more-body").all("span").filter((s) => s.className === "theme-look");
    expect(looks.map((l) => l.dataset.hung)).toEqual(["mountain", "flute", "storm", "ocean"]);
    expect(looks.map((l) => l.dataset.theme)).toEqual(panels);
  });
});

describe("For older eyes and any device", () => {
  const root = () => (globalThis as unknown as { document: { documentElement: { dataset: Record<string, string | undefined> } } }).document.documentElement.dataset;
  const css = readFileSync("web/src/styles.css", "utf8");

  it("makes every letter bolder at once when asked, and again before the next visit is drawn", async () => {
    const page = await openPage(book, { saved: { geeta_ai_reading_v1: '{"lang":"en"}' } });
    await page.go("more");
    expect(root().bold).toBeUndefined();
    const tick = page.$("bold-toggle");
    tick.checked = true;
    tick.fire("change");
    await settle();
    expect(root().bold).toBe("yes");
    const kept = localStorage.getItem("geeta_ai_reading_v1")!;
    const early: { dataset: Record<string, string> } = { dataset: {} };
    runInNewContext(readFileSync("web/public/settle.js", "utf8"), {
      document: { documentElement: early }, localStorage: { getItem: () => kept }, sessionStorage: { getItem: () => "1" },
      matchMedia: () => ({ matches: false }), location: { origin: "", pathname: "/" }, addEventListener: () => {}, setTimeout,
    });
    expect(early.dataset.bold).toBe("yes");
  });

  it("offers one ready question on the opening screen", async () => {
    await openPage(book, { saved: { geeta_ai_reading_v1: '{"lang":"en"}' } });
    expect(document.querySelectorAll("[data-pick]")).toHaveLength(1);
    expect((document.getElementById("example-words") as unknown as FakeElement).textContent.length).toBeGreaterThan(10);
  });

  it("moves nothing on the helplines page when its letters come late", () => {
    const own = [...css.matchAll(/@font-face \{ font-family: Kept;[^}]*\}/g)].map((m) => m[0]);
    expect(own).toHaveLength(4);
    for (const face of own) expect(face).toContain("font-display: optional");
    expect(css).toMatch(/\.support-page \{ font-family: Kept,/);
    expect(readFileSync("web/support.html", "utf8")).not.toMatch(/<img|<script(?! src="\/settle\.js")/);
  });
});

describe("The place with the lotus", () => {
  const page = () => (globalThis as unknown as { document: { body: { dataset: Record<string, string> }; documentElement: { dataset: Record<string, string> } } }).document;
  const helplines = 'event: support\ndata: {"v":1,"seq":1,"level":"acute_crisis","message":"m"}\n\nevent: done\ndata: {"v":1,"seq":2,"outcome":"support"}\n\n';

  it("holds the opening and the answer, and the reading rooms have a painting", async () => {
    const p = await openPage(book, { saved: { geeta_ai_reading_v1: '{"lang":"en"}' } });
    expect(page().body.dataset.place).toBe("lotus");
    expect(p.$("hang").all("img")).toHaveLength(0);
    await p.go("today");
    expect(page().body.dataset.place).toBe("painting");
    expect(p.$("scene-controls").hidden).toBe(true);
    await p.go("ask");
    expect(page().body.dataset.place).toBe("lotus");
  });

  it("is only a picture where the device cannot draw it, and the page works the same", async () => {
    const p = await openPage(book, { saved: { geeta_ai_reading_v1: '{"lang":"en"}' } });
    await settle();
    expect(page().documentElement.dataset.flower).toBe("picture");
    expect(p.$("motion").hidden).toBe(true);
    for (const light of ["night", "day"]) expect(readFileSync(`web/public/art/lotus-${light}.webp`).length).toBeLessThan(90_000);
  });

  it("is not there beside the helplines, and its picture is not either", async () => {
    const p = await openPage(async (url) => (url === "/api/chat" ? new Response(helplines) : new Response(null, { status: 204 })));
    p.ask("words");
    await settle();
    expect(page().body.dataset.place).toBe("none");
    expect(readFileSync("web/src/styles.css", "utf8")).toContain('body:not([data-place="lotus"]) .lotus { opacity: 0; visibility: hidden;');
  });

  it("is fetched after the words, never with them, and makes no sound by itself", () => {
    const main = readFileSync("web/src/main.ts", "utf8");
    expect(main).not.toContain("lotus.js");
    const place = readFileSync("web/src/place.ts", "utf8");
    expect(place).toContain('import("./lotus.js")');
    expect(place).not.toMatch(/import \{[^}]*\} from "\.\/lotus/);
    expect(place.match(/startSound\(\)/g)).toHaveLength(2);
  });

  it("is Astra's flower, the same every time: seven petals inside, eight around them and ten outside", () => {
    const all = growth();
    expect(all).toEqual(growth());
    const rings = Array.from({ length: all.length / 8 }, (_, i) => all[i * 8 + 4]);
    expect([0, 1, 2].map((ring) => rings.filter((r) => r === ring).length)).toEqual([7, 8, 10]);
  });
});

describe("Danger", () => {
  it("lets nothing move while the helplines stand, though the person never asked for less motion", () => {
    const start = vi.fn();
    vi.stubGlobal("document", { hidden: false, startViewTransition: start, documentElement: { dataset: { still: "yes" } } });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    // The painting asks the same question before it comes closer (art.ts, hang).
    expect(calm()).toBe(true);
    const change = vi.fn();
    move("in", "ask", "talk", change);
    expect(change).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });

  it("stops all movement before the numbers stand there, and the page stays still until the talk is erased", async () => {
    const page = await openPage(async (url) => (url === "/api/chat" ? new Response('event: support\ndata: {"v":1,"seq":1,"level":"acute_crisis","message":"m"}\n\nevent: done\ndata: {"v":1,"seq":2,"outcome":"support"}\n\n') : new Response(null, { status: 204 })));
    const root = (globalThis as unknown as { document: { documentElement: { dataset: Record<string, string | undefined> } } }).document.documentElement.dataset;
    page.ask("words");
    await settle();
    expect(root.still).toBe("yes");
    expect(page.$("chat-feed").textContent).toContain("14416");
    expect(readFileSync("web/src/styles.css", "utf8")).toContain("[data-still] *, [data-still] *::before, [data-still] *::after { animation: none !important; transition: none !important; }");
    await page.clear();
    expect(root.still).toBeUndefined();
  });
});

describe("The painting", () => {
  it("never leaves the wall bare: a sharper file is made ready first, and one that does not come changes nothing", async () => {
    const waiting: { yes: () => void; no: () => void }[] = [];
    const proto = FakeElement.prototype as unknown as { decode?: () => Promise<void>; getAnimations?: () => never[]; animate?: () => unknown };
    proto.getAnimations = () => [];
    proto.animate = () => ({ finished: Promise.resolve(), cancel: () => {} });
    proto.decode = () => new Promise((yes, no) => waiting.push({ yes, no: () => no(new Error("offline")) }));
    try {
      const page = await openPage(async () => Response.json({ concepts: [] }));
      const frame = page.$("art");
      const room = (wide: number, high: number) => ([frame.clientWidth, frame.clientHeight] = [wide, high]);
      room(300, 350);
      await page.go("today");
      const img = page.$("hang").all("img").at(-1)! as unknown as { sizes: string };
      const first = img.sizes;
      expect(first).toMatch(/px$/);
      // It needs more dots of picture now: a wider frame does here what coming closer does on a phone.
      room(900, 800);
      await page.go("read-2");
      expect(waiting).toHaveLength(1);
      expect(img.sizes).toBe(first);
      waiting[0]!.no();
      await settle();
      expect(img.sizes).toBe(first);
      // The next screen asks once more.
      await page.go("today");
      expect(waiting).toHaveLength(2);
      waiting[1]!.yes();
      await settle();
      expect(parseInt(img.sizes)).toBeGreaterThan(parseInt(first));
    } finally {
      delete proto.decode;
      delete proto.getAnimations;
      delete proto.animate;
    }
  });

  it("takes a new painting when it can be drawn, and only the last one picked", async () => {
    const waiting: (() => void)[] = [];
    const proto = FakeElement.prototype as unknown as { decode?: () => Promise<void> };
    const page = await openPage(book, { saved: { geeta_ai_reading_v1: '{"lang":"en","art":"ocean"}' } });
    const root = (globalThis as unknown as { document: { documentElement: { dataset: Record<string, string> } } }).document.documentElement.dataset;
    const frame = page.$("art");
    [frame.clientWidth, frame.clientHeight] = [390, 343];
    await page.go("more");
    proto.decode = () => new Promise((yes) => waiting.push(yes));
    try {
      page.$("art-flute").fire("change");
      page.$("art-storm").fire("change");
      await settle();
      expect(root.hung).toBe("ocean");
      waiting.forEach((yes) => yes());
      await settle();
      // Two picked quickly: the last one counts.
      expect(root.hung).toBe("storm");
    } finally {
      delete proto.decode;
    }
  });
});

describe("Finding a verse", () => {
  it("moves the page to where the verses will be, since on a phone they are below the first screen", async () => {
    const page = await openPage(async (url) => new Response(JSON.stringify(url.endsWith("/search") ? { results: [] } : { concepts: [] })));
    await page.go("read");
    const form = page.$("search-input").parent!.parent!;
    const moved = vi.spyOn(page.$("search-results"), "scrollIntoView");
    form.fire("submit");
    expect(moved).not.toHaveBeenCalled();
    page.$("search-input").value = "anger";
    form.fire("submit");
    expect(moved).toHaveBeenCalledTimes(1);
    await settle();
    expect(page.$("search-results").textContent).not.toBe("");
  });
});
