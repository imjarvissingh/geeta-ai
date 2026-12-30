// The page itself (audit of December 2026, findings 1, 6, 9, 11, 13 and 15).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { validateChatRequest } from "../../src/worker/security.js";
import { MAX_RAW_BODY_BYTES } from "../../src/shared/constants.js";
import { openPage, openReply, settle } from "../support/page.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const sentBody = (init?: RequestInit) => JSON.parse(String(init?.body)) as { message: string; history: { text: string }[] };
const answered = () => new Response('event: done\ndata: {"v":1,"seq":1,"outcome":"support"}\n\n');

describe("Clear session & history", () => {
  it.each([true, false])("keeps a question that was still being answered from coming back (saving on: %s)", async (saving) => {
    const chats: { message: string; history: { text: string }[] }[] = [];
    const first = openReply();
    const page = await openPage(async (url, init) => {
      if (url !== "/api/chat") return new Response(null, { status: 204 });
      chats.push(sentBody(init));
      return chats.length === 1 ? first.response : answered();
    });
    page.$("local-history-toggle").checked = saving;
    page.$("local-history-toggle").fire("change");
    page.ask("my private question");
    await settle();

    page.$("clear-session-btn").fire("click");
    await settle();
    first.end(); // the old answer ends only now
    await settle();
    expect([...page.storage.values()].join()).not.toContain("private");
    expect(page.$("chat-feed").textContent).toBe("");

    page.ask("next person's question");
    await settle();
    expect(chats).toHaveLength(2);
    expect(chats[1]!.history).toEqual([]);
  });

  it("lets the next question go out at once, and the old one does not unlock the button early", async () => {
    const first = openReply();
    const second = openReply();
    const replies = [first, second];
    const page = await openPage(async (url) => (url === "/api/chat" ? replies.shift()!.response : new Response(null, { status: 204 })));
    page.ask("one");
    await settle();
    expect(page.$("send-btn").disabled).toBe(true);
    page.$("clear-session-btn").fire("click");
    await settle();
    expect(page.$("send-btn").disabled).toBe(false);
    page.ask("two");
    await settle();
    first.end();
    await settle();
    expect(page.$("send-btn").disabled).toBe(true);
  });

  it("says so when the session cookie could not be removed", async () => {
    let up = false;
    const page = await openPage(async () => {
      if (!up) throw new Error("offline");
      return new Response(null, { status: 204 });
    });
    page.$("clear-session-btn").fire("click");
    await settle();
    expect(page.$("clear-confirm").textContent).toContain("could not be removed");
    up = true;
    page.$("clear-session-btn").fire("click");
    await settle();
    expect(page.$("clear-confirm").textContent).toContain("and the session cookie.");
  });

  it("asks for a new human check after a clear and after a refusal, because each one works once", async () => {
    const page = await openPage(async (url) =>
      url === "/api/chat"
        ? Response.json({ error: { code: "VERIFICATION_REQUIRED", message: "x" }, safety: "SAFETY_UNAVAILABLE" }, { status: 403 })
        : new Response(null, { status: 204 })
    );
    page.$("clear-session-btn").fire("click");
    await settle();
    expect(page.resets.count).toBe(1);
    page.ask("hello");
    await settle();
    expect(page.resets.count).toBe(2);
  });
});

describe("Long questions", () => {
  it.each([
    ["English over 1,000 characters", "a".repeat(1_001)],
    ["the longest Hindi question", "क".repeat(1_500)],
  ])("sends requests the server accepts after %s", async (_n, long) => {
    const bodies: string[] = [];
    const page = await openPage(async (_url, init) => {
      bodies.push(String(init?.body));
      return answered();
    });
    for (let i = 0; i < 8; i++) {
      page.ask(long);
      await settle();
    }
    expect(bodies).toHaveLength(8);
    for (const b of bodies) {
      expect(validateChatRequest(JSON.parse(b)).ok).toBe(true);
      expect(Buffer.byteLength(b) + 2_048).toBeLessThanOrEqual(MAX_RAW_BODY_BYTES);
    }
    expect(sentBody({ body: bodies[7]! }).message).toBe(long);
    expect(sentBody({ body: bodies[7]! }).history.length).toBeGreaterThan(0);
  });
});

describe("Waiting", () => {
  it("stops after 20 seconds of silence, so the person can try again", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const page = await openPage((_url, init) =>
      new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(new Error("aborted"))))
    );
    page.ask("hello");
    await settle();
    vi.advanceTimersByTime(19_000);
    await settle();
    expect(page.$("send-btn").disabled).toBe(true);
    vi.advanceTimersByTime(2_000);
    await settle();
    expect(page.$("send-btn").disabled).toBe(false);
    expect(page.$("chat-feed").textContent).toContain("took too long");
  });
});

describe("Verse Browser", () => {
  const verse = (chapter: number) => ({
    ref: `${chapter}.1`, chapter, verse_no: 1, scheme: "ch13-34", verse_id: `V${chapter}`, translations: [], commentaries: [],
  });
  const chapters = Response.json({ chapters: [{ chapter: 1, verse_count: 1 }, { chapter: 2, verse_count: 1 }] });

  async function browse(answer: (url: string) => Promise<Response>) {
    const page = await openPage(async (url) => (url === "/api/browse/chapters" ? chapters.clone() : answer(url)));
    page.tabs[1]!.fire("click");
    await settle();
    const tap = async (n: number) => {
      page.$("chapter-list").all("button")[n - 1]!.fire("click");
      await settle();
    };
    return { page, tap, shown: () => page.$("chapter-verses").textContent };
  }

  it("shows the saved copy when the server fails", async () => {
    const { tap, shown } = await browse(async (url) =>
      url.startsWith("/data/") ? Response.json({ verses: [verse(1), verse(2)] }) : Response.json({ error: {} }, { status: 503 })
    );
    await tap(2);
    expect(shown()).toContain("2.1");
    expect(shown()).not.toContain("1.1");
  });

  it("offers another try when there is no saved copy either", async () => {
    let up = false;
    const { page, tap, shown } = await browse(async () => {
      if (!up) throw new Error("offline");
      return Response.json({ verses: [verse(1)] });
    });
    await tap(1);
    expect(shown()).toContain("could not be loaded");
    up = true;
    page.$("chapter-verses").all("button")[0]!.fire("click");
    await settle();
    expect(shown()).toContain("1.1");
  });

  it("keeps the last chapter tapped when answers arrive out of order", async () => {
    let releaseFirst!: () => void;
    const firstReady = new Promise<void>((r) => (releaseFirst = r));
    const { tap, shown } = await browse(async (url) => {
      if (url.endsWith("/1")) await firstReady;
      return Response.json({ verses: [verse(Number(url.at(-1)))] });
    });
    await tap(1);
    await tap(2);
    releaseFirst();
    await settle();
    expect(shown()).toContain("2.1");
    expect(shown()).not.toContain("1.1");
  });
});

describe("Section buttons", () => {
  it("marks one section as the current one, in a way screen readers know for buttons", async () => {
    expect(readFileSync("web/index.html", "utf8")).not.toContain("aria-selected");
    const page = await openPage(async () => Response.json({ concepts: [] }));
    page.tabs[2]!.fire("click");
    expect(page.tabs.map((t) => t.getAttribute("aria-current"))).toEqual([null, null, "page"]);
  });
});

describe("Verse Browser", () => {
  it("clears old search results when a chapter is opened, so the chapter is not far down the page", async () => {
    const page = await openPage(async (url) => {
      if (url === "/api/verses/search") {
        return Response.json({ results: [{ verse_id: "BG-02-62", speaker: "Krishna", ref: "2.62", scheme: "ch13-34", snippet: "from desire anger", attribution: "" }] });
      }
      if (url === "/api/browse/chapters") return Response.json({ chapters: [{ chapter: 16, verse_count: 24 }] });
      return Response.json({ verses: [] });
    });
    page.tabs[1]!.fire("click");
    page.$("search-input").value = "anger";
    page.$("search-form").fire("submit");
    await settle();
    expect(page.$("search-results").textContent).toContain("from desire anger");
    page.$("chapter-list").all("button")[0]!.fire("click");
    await settle();
    expect(page.$("search-results").textContent).toBe("");
  });
});
