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

  it("asks for a new human check after a clear, because each one works once", async () => {
    const page = await openPage(async () => new Response(null, { status: 204 }));
    page.$("clear-session-btn").fire("click");
    await settle();
    expect(page.resets.count).toBe(1);
  });
});

describe("Human check", () => {
  const refused = () =>
    Response.json(
      { error: { code: "VERIFICATION_REQUIRED", message: "x" }, safety: "SAFETY_UNAVAILABLE", support: { message: "not assessed" } },
      { status: 403 }
    );
  const answer = () => new Response('event: guidance\ndata: {"v":1,"seq":1,"text":"Act, and let go.","lang":"en"}\n\nevent: done\ndata: {"v":1,"seq":2,"outcome":"complete"}\n\n');

  /** Stands for the server: it wants one of these tokens, and each works once. */
  async function openWithServer(good: string[]) {
    const sent: { message: string; turnstile_token?: string; history: unknown[] }[] = [];
    const page = await openPage(async (url, init) => {
      if (url !== "/api/chat") return new Response(null, { status: 204 });
      const body = JSON.parse(String(init?.body)) as (typeof sent)[number];
      sent.push(body);
      const i = good.indexOf(body.turnstile_token ?? "");
      return i < 0 ? refused() : (good.splice(i, 1), answer());
    });
    return { page, sent, feed: () => page.$("chat-feed").textContent, retry: () => page.$("chat-feed").all("button").filter((b) => b.textContent === "Try again") };
  }
  const slowClock = () => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });

  it("waits for a check that is still running, then sends the question again by itself, once", async () => {
    const { page, sent, feed } = await openWithServer(["t1"]);
    page.ask("How do I stay calm?");
    await settle();
    expect(sent).toHaveLength(1);
    expect(feed()).toContain("Making sure a person is asking");
    // Starting the check over here would mean that it never ends.
    expect(page.resets.count).toBe(0);
    page.tell("Success", "t1");
    await settle();
    expect(sent.map((s) => s.turnstile_token)).toEqual([undefined, "t1"]);
    expect(sent[1]).toMatchObject({ message: "How do I stay calm?", history: [] });
    expect(feed()).toContain("Act, and let go.");
    expect(feed()).not.toContain("Making sure");
  });

  it("does not wait when the check is already done", async () => {
    const { page, sent, feed } = await openWithServer(["t1"]);
    page.tell("Success", "t1");
    page.ask("How do I stay calm?");
    await settle();
    expect(sent).toHaveLength(1);
    expect(feed()).toContain("Act, and let go.");
  });

  it("starts a new check when the old one has been used", async () => {
    const { page, sent, feed } = await openWithServer(["t2"]);
    page.tell("Success", "used");
    page.ask("How do I stay calm?");
    await settle();
    expect(page.resets.count).toBe(1);
    page.tell("Success", "t2");
    await settle();
    expect(sent.map((s) => s.turnstile_token)).toEqual(["used", "t2"]);
    expect(feed()).toContain("Act, and let go.");
  });

  it("never holds back a message about danger: it goes out before the check, and the helplines show at once", async () => {
    const { page, sent, feed } = await openWithServer([]);
    vi.stubGlobal("fetch", async (_u: string, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)));
      return new Response('event: support\ndata: {"v":1,"seq":1,"message":"You matter."}\n\nevent: done\ndata: {"v":1,"seq":2,"outcome":"support"}\n\n');
    });
    page.ask("I want to die");
    await settle();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.turnstile_token).toBeUndefined();
    expect(feed()).toContain("Tele-MANAS");
    expect(feed()).not.toContain("Making sure");
  });

  it("does not loop: a second refusal ends in plain words, with the question kept and no red panel", async () => {
    const { page, sent, feed, retry } = await openWithServer([]);
    page.ask("How do I stay calm?");
    await settle();
    page.tell("Success", "bad");
    await settle();
    page.tell("Success", "bad again");
    await settle();
    expect(sent).toHaveLength(2);
    expect(feed()).toContain("I could not make sure that a person is asking");
    expect(feed()).toContain("Open the helplines");
    expect(feed()).not.toContain("Tele-MANAS");
    expect(page.$("chat-input").value).toBe("How do I stay calm?");
    expect(retry()).toHaveLength(1);
  });

  it.each([
    ["fails", (page: Awaited<ReturnType<typeof openPage>>) => page.tell("Failed")],
    ["is not done after 15 seconds", () => vi.advanceTimersByTime(15_100)],
  ])("says so when the check %s, and one tap tries again without sending twice", async (_n, end) => {
    slowClock();
    const { page, sent, feed, retry } = await openWithServer(["t1"]);
    page.ask("How do I stay calm?");
    await settle();
    end(page);
    await settle();
    expect(feed()).toContain("I could not make sure that a person is asking");
    expect(page.$("chat-input").value).toBe("How do I stay calm?");
    expect(page.$("send-btn").disabled).toBe(false);
    const again = retry()[0]!;
    again.fire("click");
    again.fire("click");
    await settle();
    expect(page.$("chat-input").value).toBe("");
    page.tell("Success", "t1");
    await settle();
    expect(sent.map((s) => s.turnstile_token)).toEqual([undefined, undefined, "t1"]);
    expect(feed()).toContain("Act, and let go.");
    expect(feed().match(/How do I stay calm/g)).toHaveLength(1);
  });

  it("gives a person time to tick the box, and says that it is needed", async () => {
    slowClock();
    const { page, sent, feed } = await openWithServer(["t1"]);
    page.tell("Tick");
    page.ask("How do I stay calm?");
    await settle();
    expect(feed()).toContain("Please tick the small box");
    vi.advanceTimersByTime(60_000);
    await settle();
    page.tell("Success", "t1");
    await settle();
    expect(sent).toHaveLength(2);
    expect(feed()).toContain("Act, and let go.");
  });

  it("sends a question only once, however often Ask is pressed while waiting", async () => {
    const { page, sent, feed } = await openWithServer(["t1"]);
    page.ask("How do I stay calm?");
    await settle();
    page.ask("How do I stay calm?");
    await settle();
    expect(sent).toHaveLength(1);
    expect(feed()).toContain("Open the helplines");
    page.tell("Success", "t1");
    await settle();
    expect(sent).toHaveLength(2);
  });

  it("forgets a waiting question when the chat is cleared", async () => {
    const { page, sent, feed } = await openWithServer(["t1"]);
    page.ask("my private question");
    await settle();
    page.$("clear-session-btn").fire("click");
    await settle();
    page.tell("Success", "t1");
    await settle();
    expect(sent).toHaveLength(1);
    expect(feed()).toBe("");
    expect(page.$("chat-input").value).toBe("");
  });

  it("shows too many requests as a plain reason, with the question kept", async () => {
    const page = await openPage(async () =>
      Response.json({ error: { code: "RATE_LIMITED", message: "Too many requests.", retry_after_s: 1_500 }, safety: "SAFETY_UNAVAILABLE" }, { status: 429 })
    );
    page.ask("How do I stay calm?");
    await settle();
    const feed = page.$("chat-feed").textContent;
    expect(feed).toContain("You can ask again in about 25 minutes");
    expect(feed).toContain("Open the helplines");
    expect(feed).not.toContain("Tele-MANAS");
    expect(page.$("chat-input").value).toBe("How do I stay calm?");
  });

  it("gives a wait for the next day in hours", async () => {
    const page = await openPage(async () =>
      Response.json({ error: { code: "RATE_LIMITED", message: "Too many messages from this network today.", retry_after_s: 79_000 }, safety: "SAFETY_UNAVAILABLE" }, { status: 429 })
    );
    page.ask("How do I stay calm?");
    await settle();
    expect(page.$("chat-feed").textContent).toContain("You can ask again in about 22 hours");
  });

  it("loads Cloudflare's script only after its callbacks exist, because it looks them up when it draws the widget", async () => {
    const page = await openPage(async () => new Response(null), { widget: false });
    const html = readFileSync("web/index.html", "utf8");
    expect(html).not.toContain("api.js");
    const names = [...html.matchAll(/data-[a-z-]*callback="(\w+)"/g)].map((m) => m[1]!);
    expect(names).toHaveLength(5);
    for (const n of names) expect(typeof (window as unknown as Record<string, unknown>)[n]).toBe("function");
    expect(page.body.all("script")).toHaveLength(1);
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
