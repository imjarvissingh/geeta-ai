// The page itself (audit of December 2026, findings 1, 6, 9, 11, 13 and 15).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { validateChatRequest } from "../../src/worker/security.js";
import { MAX_RAW_BODY_BYTES } from "../../src/shared/constants.js";
import { DE_ADDICTION_SUPPORT_RESOURCES } from "../../src/safety/resources.js";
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
    await page.go("more");
    page.$("local-history-toggle").checked = saving;
    page.$("local-history-toggle").fire("change");
    page.ask("my private question");
    await settle();

    await page.clear();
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
    expect(page.busy()).toBe(true);
    await page.clear();
    expect(page.busy()).toBe(false);
    page.ask("two");
    await settle();
    first.end();
    await settle();
    expect(page.busy()).toBe(true);
  });

  it("says so when the session cookie could not be removed", async () => {
    let up = false;
    const page = await openPage(async () => {
      if (!up) throw new Error("offline");
      return new Response(null, { status: 204 });
    });
    await page.clear();
    expect(page.$("more-body").textContent).toContain("could not be ended");
    up = true;
    await page.clear();
    expect(page.$("more-body").textContent).toContain("and the session are erased");
  });

  it("asks for a new human check after a clear, because each one works once", async () => {
    const page = await openPage(async () => new Response(null, { status: 204 }));
    await page.clear();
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

  it("keeps the box to tick on the screen: no line about a long wait pushes it down, and another language brings it back", async () => {
    slowClock();
    const { page, feed } = await openWithServer(["t1"]);
    page.ask("How do I stay calm?");
    await settle();
    const shown = vi.spyOn(page.$("turnstile-container"), "scrollIntoView");
    page.tell("Tick");
    expect(shown).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(60_000);
    await settle();
    // Nothing is being answered yet.
    expect(feed()).not.toContain("still being worked on");
    page.$("quick-hinglish").fire("click");
    await settle();
    expect(shown).toHaveBeenCalledTimes(2);
    expect(feed()).toContain("chhote box par tick");
    page.tell("Success", "t1");
    await settle();
    page.$("quick-en").fire("click");
    await settle();
    expect(shown).toHaveBeenCalledTimes(2);
  });

  it("counts a long wait from the moment the question is really being answered", async () => {
    slowClock();
    const reply = openReply();
    let asked = 0;
    const page = await openPage(async (url) => (url !== "/api/chat" ? new Response(null, { status: 204 }) : asked++ ? reply.response : refused()));
    page.ask("How do I stay calm?");
    await settle();
    page.tell("Tick");
    vi.advanceTimersByTime(30_000);
    page.tell("Success", "t1");
    await settle();
    expect(page.$("chat-feed").textContent).not.toContain("still being worked on");
    vi.advanceTimersByTime(9_500);
    expect(page.$("chat-feed").textContent).toContain("still being worked on");
    reply.end();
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
    await page.clear();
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
    const page = await openPage(async (url, init) => {
      if (url === "/api/chat") bodies.push(String(init?.body));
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
    expect(page.busy()).toBe(true);
    vi.advanceTimersByTime(2_000);
    await settle();
    expect(page.busy()).toBe(false);
    expect(page.$("chat-feed").textContent).toContain("took too long");
  });
});

describe("Reading a chapter", () => {
  const verse = (chapter: number) => ({
    ref: `${chapter}.1`, chapter, verse_no: 1, scheme: "ch13-34", verse_id: `V${chapter}`, speaker: "Krishna",
    translations: [{ lang: "en", text: `Words of chapter ${chapter}`, attribution: "Annie Besant" }], commentaries: [],
  });

  async function read(answer: (url: string) => Promise<Response>) {
    const page = await openPage(answer);
    return { page, shown: () => page.$("read-body").textContent };
  }

  it("shows the saved copy when the server fails", async () => {
    const { page, shown } = await read(async (url) =>
      url.startsWith("/data/chapters") ? Response.json({ verses: [verse(1), verse(2)] }) : Response.json({ error: {} }, { status: 503 })
    );
    await page.go("read-2");
    expect(shown()).toContain("Words of chapter 2");
    expect(shown()).not.toContain("Words of chapter 1");
  });

  it("offers another try when there is no saved copy either", async () => {
    let up = false;
    const { page, shown } = await read(async () => {
      if (!up) throw new Error("offline");
      return Response.json({ verses: [verse(1)] });
    });
    await page.go("read-1");
    expect(shown()).toContain("could not open");
    up = true;
    page.$("read-body").all("button")[0]!.fire("click");
    await settle();
    expect(shown()).toContain("Words of chapter 1");
  });

  it("keeps the last chapter tapped when answers arrive out of order", async () => {
    let releaseFirst!: () => void;
    const firstReady = new Promise<void>((r) => (releaseFirst = r));
    const { page, shown } = await read(async (url) => {
      if (url.endsWith("/1")) await firstReady;
      return Response.json({ verses: [verse(Number(url.at(-1)))] });
    });
    await page.go("read-1");
    await page.go("read-2");
    releaseFirst();
    await settle();
    expect(shown()).toContain("Words of chapter 2");
    expect(shown()).not.toContain("Words of chapter 1");
  });
});

describe("Finding the way", () => {
  it("marks one place as the current one, in a way screen readers know for links", async () => {
    expect(readFileSync("web/index.html", "utf8")).not.toContain("aria-selected");
    const page = await openPage(async () => Response.json({ concepts: [] }));
    await page.go("more");
    expect(page.tabs.map((t) => [t.dataset.tab, t.getAttribute("aria-current")])).toEqual([
      ["ask", null], ["today", null], ["read", null], ["more", "page"],
    ]);
  });

  it("asks for the language first, once, and then opens the place a shared address named", async () => {
    const page = await openPage(async () => Response.json({ verses: [] }), { saved: {} });
    page.location.hash = "more";
    expect(page.$("view-language").hidden).toBe(false);
    expect(page.$("view-more").hidden).toBe(true);
    page.tiles.find((x) => x.dataset.lang === "hinglish")!.fire("click");
    await settle();
    expect(page.$("view-language").hidden).toBe(true);
    expect(page.$("view-more").hidden).toBe(false);
    expect(JSON.parse(page.storage.get("geeta_ai_reading_v1")!).lang).toBe("hinglish");
  });

  it("puts a question back in the box when it fails, and clearing removes it", async () => {
    const page = await openPage(async (url) => {
      if (url === "/api/chat") throw new Error("offline");
      return new Response(null, { status: 204 });
    });
    page.ask("my private question");
    await settle();
    expect(page.$("chat-feed").textContent).toContain("did not reach you");
    expect(page.$("chat-input").value).toBe("my private question");
    await page.clear();
    expect(page.$("chat-input").value).toBe("");
  });
});

describe("Helplines on the page", () => {
  it("shows the numbers when the server answers with help, and offers no rating", async () => {
    const page = await openPage(async () =>
      new Response(
        'event: support\ndata: {"v":1,"seq":1,"level":"acute_crisis","message":"Please call now.","resources":[{"id":"in-tele-manas","name":"Tele-MANAS","contact":"14416","tel_href":"tel:14416"}]}\n\n' +
          'event: done\ndata: {"v":1,"seq":2,"outcome":"support"}\n\n'
      )
    );
    page.ask("anything");
    await settle();
    const feed = page.$("chat-feed").textContent;
    expect(feed).toContain("Please call now.");
    expect(feed).toContain("14416");
    expect(feed).not.toContain("Did this help");
  });

  it("puts the numbers above everything in danger: no lotus, then the words, then the question", async () => {
    const danger = () =>
      new Response(
        'event: support\ndata: {"v":1,"seq":1,"level":"acute_crisis","message":"Please call now."}\n\n' +
          'event: done\ndata: {"v":1,"seq":2,"outcome":"support"}\n\n'
      );
    const page = await openPage(async () => danger());
    page.ask("my own words");
    await settle();
    expect(page.body.dataset.place).toBe("none");
    const feed = page.$("chat-feed").textContent;
    expect(feed.indexOf("14416")).toBeLessThan(feed.indexOf("112"));
    expect(feed.indexOf("112")).toBeLessThan(feed.indexOf("Please call now."));
    expect(feed.indexOf("Please call now.")).toBeLessThan(feed.indexOf("my own words"));
    // The lotus stays away for the rest of this talk, and comes back once the chat is erased.
    await page.go("read");
    await page.go("talk");
    expect(page.body.dataset.place).toBe("none");
    await page.clear();
    await page.go("ask");
    expect(page.body.dataset.place).toBe("lotus");
  });

  it("does not pull someone back who is reading something else when the helplines come", async () => {
    const reply = openReply();
    const page = await openPage(async (url) => (url === "/api/chat" ? reply.response : Response.json({ concepts: [] })));
    page.ask("anything");
    await page.go("read");
    reply.push('event: support\ndata: {"v":1,"seq":1,"message":"Please call now."}\n\nevent: done\ndata: {"v":1,"seq":2,"outcome":"support"}\n\n');
    reply.end();
    await settle();
    expect(page.body.dataset.view).toBe("read");
    await page.go("talk");
    expect(page.body.dataset.place).toBe("none");
    expect(page.$("chat-feed").textContent).toContain("14416");
  });

  it("has the numbers first on the helpline page too, before any instructions", () => {
    const html = readFileSync("web/support.html", "utf8");
    const main = html.slice(html.indexOf("<main"));
    expect(main).not.toMatch(/<(img|picture|svg)/);
    expect(main.indexOf("tel:14416")).toBeLessThan(main.indexOf("tel:112"));
    expect(main.slice(0, main.indexOf("tel:14416"))).not.toContain("<p");
    expect(main.slice(main.indexOf("tel:14416"), main.indexOf("tel:112"))).not.toContain("<p");
  });

  it("says under an answer in Krishna's voice that no scholar has checked it, once and last, in the answer's language", async () => {
    const say = (seq: number, text: string, voice: string) =>
      `event: guidance\ndata: ${JSON.stringify({ v: 1, seq, label: "AI voice", lang: "hi", text, voice, passage_ids: [] })}\n\n`;
    for (const voice of ["krishna", "plain"]) {
      const page = await openPage(async (url) =>
        url === "/api/chat" ? new Response(`${say(1, "पहली बात।", voice)}${say(2, "दूसरी बात।", voice)}event: done\ndata: {"v":1,"seq":3,"outcome":"complete"}\n\n`) : new Response(null, { status: 204 })
      );
      page.ask("नतीजे की चिंता है");
      await settle();
      const text = page.$("chat-feed").textContent;
      expect(text.split("गीता के किसी विद्वान ने अभी").length - 1).toBe(voice === "krishna" ? 1 : 0);
      if (voice === "krishna") expect(text.indexOf("दूसरी बात।")).toBeLessThan(text.indexOf("गीता के किसी विद्वान ने अभी"));
    }
  });

  it("puts the plain guide's answer under one label, and why it is not Krishna's voice after the answer", async () => {
    const event = (name: string, data: object) => `event: ${name}\ndata: ${JSON.stringify({ v: 1, ...data })}\n\n`;
    const say = (seq: number, label: string, text: string) => event("guidance", { seq, label, lang: "en", text, voice: "plain", passage_ids: [] });
    const page = await openPage(async (url) =>
      url === "/api/chat"
        ? new Response(
            event("voice", { seq: 1, voice: "plain", label: "Plain guide (AI)", reason: "addiction", message: "Why the plain guide." }) +
              say(2, "Written by AI", "First.") + say(3, "Written by AI", "Second.") + say(4, "Written by AI", "Third.") +
              event("done", { seq: 5, outcome: "complete" })
          )
        : new Response(null, { status: 204 })
    );
    page.ask("I can't stop");
    await settle();
    const text = page.$("chat-feed").textContent;
    expect(text.match(/Written by AI/g)).toHaveLength(1);
    const at = ["Written by AI", "First.", "Second.", "Third.", "Why the plain guide."].map((w) => text.indexOf(w));
    expect(at).toEqual([...at].sort((x, y) => x - y));
    expect(at).not.toContain(-1);
  });

  it("says why the plain guide answers once, also when the doctor's line opens a card of its own", async () => {
    const event = (name: string, data: object) => `event: ${name}\ndata: ${JSON.stringify({ v: 1, ...data })}\n\n`;
    const why = event("voice", { seq: 1, voice: "plain", label: "Plain guide (AI)", reason: "addiction", message: "Why the plain guide." });
    const words = event("guidance", { seq: 2, label: "Written by AI", lang: "en", text: "The AI's words.", voice: "plain", passage_ids: [] });
    const doctor = (seq: number) => event("guidance", { seq, lang: "en", text: "A doctor can help.", voice: "plain", ai_generated: false, passage_ids: [] });
    const reply = async (body: string) => {
      const page = await openPage(async (url) => (url === "/api/chat" ? new Response(body) : new Response(null, { status: 204 })));
      page.ask("I can't stop");
      await settle();
      return page.$("chat-feed").textContent;
    };
    const both = await reply(why + words + doctor(3) + event("done", { seq: 4, outcome: "complete" }));
    expect(both.split("Why the plain guide.")).toHaveLength(2);
    const at = ["The AI's words.", "Why the plain guide.", "A doctor can help."].map((w) => both.indexOf(w));
    expect(at).toEqual([...at].sort((x, y) => x - y));
    expect(at).not.toContain(-1);
    // When the AI wrote nothing, the doctor's line is the answer, and the reason still stands under it.
    expect((await reply(why + doctor(2) + event("done", { seq: 3, outcome: "no_evidence" }))).split("Why the plain guide.")).toHaveLength(2);
  });

  it("keeps the server's AI label at the top of the answer", async () => {
    const line = (seq: number, text: string) =>
      `event: guidance\ndata: {"v":1,"seq":${seq},"label":"AI label from the server","lang":"en","text":"${text}"}\n\n`;
    const page = await openPage(async () => new Response(line(1, "First.") + line(2, "Second.") + 'event: done\ndata: {"v":1,"seq":3,"outcome":"answered"}\n\n'));
    page.ask("anything");
    await settle();
    const feed = page.$("chat-feed").textContent;
    expect(feed.match(/AI label from the server/g)).toHaveLength(1);
    expect(feed.indexOf("AI label")).toBeLessThan(feed.indexOf("First."));
    expect(feed).toContain("Second.");
  });
});

describe("An ordinary reply", () => {
  const event = (name: string, data: object) => `event: ${name}\ndata: ${JSON.stringify({ v: 1, ...data })}\n\n`;
  const verse = (ref: string) => ({
    verse_id: `V-${ref}`, chapter: 1, verse_no: 1, ref, scheme: "701", speaker: "Krishna", variant_note: null,
    translations: [{ id: `P-${ref}-en`, lang: "en", author: "Besant", translator: null, published_year: 1922, text: `Words of ${ref}.` }],
    commentaries: [],
  });
  const found = event("citations", { seq: 2, corpus_version: "c", bundles: [verse("18.77"), verse("6.14"), verse("2.47")] });
  const says = (seq: number, text: string, passage_ids: string[]) => event("guidance", { seq, text, passage_ids, label: "Written by AI", lang: "en" });
  const low = event("warning", { seq: 1, code: "SUPPORT_AVAILABLE", message: "server words" });
  const done = (outcome: string, seq = 9) => event("done", { seq, outcome });
  type Page = Awaited<ReturnType<typeof openPage>>;
  const reply = async (body: string, question = "my own words"): Promise<Page> => {
    const page = await openPage(async (url) => (url === "/api/chat" ? new Response(body) : new Response(null, { status: 204 })));
    page.ask(question);
    await settle();
    return page;
  };
  const order = (page: Page, ...words: string[]) => {
    const feed = page.$("chat-feed").textContent;
    const at = words.map((w) => feed.indexOf(w));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  };

  it("offers no next step after a support warning or an interrupted reply", async () => {
    for (const stream of [low + found + says(3, "Example", ["P-2.47-en"]) + done("complete", 4), found + says(3, "Example", ["P-2.47-en"]) + done("complete", 7)]) {
      expect((await reply(stream)).$("chat-feed").all("h3")).toHaveLength(0);
    }
  });

  it("offers an editable follow-up without sending, and removes it before support", async () => {
    let chats = 0;
    const page = await openPage(async (url) => {
      if (url !== "/api/chat") return new Response(null, { status: 204 });
      return new Response(++chats === 1 ? found + says(3, "Example", ["P-2.47-en"]) + done("complete", 4)
        : event("support", { seq: 1, level: "acute_crisis", message: "m" }) + done("support", 2));
    });
    page.ask("Example question");
    await settle();
    const feed = page.$("chat-feed");
    const follow = feed.all("section").find((x) => x.className === "next-step")!.all("button")[0]!;
    follow.fire("click");
    expect(page.$("chat-input").value).toBe("Explain Gita 2.47 with an example from everyday life");
    page.$("chat-input").value = "draft";
    follow.fire("click");
    expect(page.$("chat-input").value).toBe("draft");
    expect(chats).toBe(1);
    page.ask("another");
    await settle();
    expect(feed.textContent).toContain("14416");
    expect(feed.all("h3")).toHaveLength(0);
  });

  it("invites nobody on for the rest of a talk that brought a helpline", async () => {
    let chats = 0;
    const plain = found + says(3, "Example", ["P-2.47-en"]) + done("complete", 4);
    const page = await openPage(async (url) => (url === "/api/chat" ? new Response(++chats === 1 ? low + plain : plain) : new Response(null, { status: 204 })));
    for (const words of ["a hard day", "and tomorrow?"]) {
      page.ask(words);
      await settle();
    }
    expect(chats).toBe(2);
    expect(page.$("chat-feed").all("h3")).toHaveLength(0);
    // Erased, it is a new talk.
    await page.clear();
    page.ask("something else");
    await settle();
    expect(page.$("chat-feed").all("h3")).toHaveLength(1);
  });

  it("keeps feedback attached to the original answer after another reply", async () => {
    let chats = 0;
    let rating;
    const page = await openPage(async (url, init) => {
      if (url === "/api/chat") {
        const body = found + says(3, "Example", ["P-2.47-en"]) + done("complete", 4);
        return new Response(++chats === 1 ? body : body.replace('"corpus_version":"c"', '"corpus_version":"new"').replaceAll('"lang":"en"', '"lang":"hi"'));
      }
      if (url === "/api/feedback") rating = JSON.parse(String(init?.body));
      return new Response(null, { status: 204 });
    });
    page.ask("first");
    await settle();
    const yes = page.$("chat-feed").all("button").find((b) => b.textContent === "Yes")!;
    page.ask("second");
    await settle();
    yes.fire("click");
    await settle();
    expect(rating).toMatchObject({ lang: "en", corpus_version: "c" });
  });

  it("puts the answer first, then the verse it rests on in full, and folds the others", async () => {
    const page = await reply(found + says(3, "I hear you.", []) + says(4, "This verse speaks of work.", ["P-2.47-en"]) + done("complete"));
    order(page, "my own words", "Written by AI", "I hear you.", "This verse speaks of work.", "Words of 2.47.", "Other verses on this (2)", "Words of 18.77.", "Words of 6.14.", "Did this help");
    const fold = page.$("chat-feed").all("details").find((d) => d.className === "more-verses")!;
    expect(fold.textContent).toContain("Words of 18.77.");
    expect(fold.textContent).not.toContain("Words of 2.47.");
    expect((fold as unknown as { open?: boolean }).open).toBeFalsy();
  });

  it("shows one verse in full under an answer that names none, and says that a search found it", async () => {
    const page = await reply(found + says(3, "I hear you.", []) + done("complete"));
    order(page, "I hear you.", "A verse from the Gita that may fit this.", "Words of 18.77.", "Verses you may want to read (2)", "Words of 6.14.");
    // It is not the answer's source, so no step for today is hung on it.
    expect(page.$("chat-feed").textContent).not.toContain("One small step");
    // Beside a helpline too, and nothing invites the reader to go on there.
    const sad = await reply(low + found + says(3, "I hear you.", []) + done("complete"));
    order(sad, "14416", "I hear you.", "A verse from the Gita that may fit this.", "Words of 18.77.", "Verses you may want to read (2)");
    expect(sad.$("chat-feed").textContent).not.toContain("One small step");
    const alone = event("citations", { seq: 1, corpus_version: "c", bundles: [verse("6.5")] }) + says(2, "I hear you.", []) + done("complete", 3);
    const one = await reply(alone);
    order(one, "I hear you.", "A verse from the Gita that may fit this.", "Words of 6.5.");
    expect(one.$("chat-feed").textContent).not.toContain("Verses you may");
  });

  it("shows a verse that the question named, even when the answer names none", async () => {
    const alone = event("citations", { seq: 1, corpus_version: "c", bundles: [verse("6.5")] }) + says(2, "I hear you.", []) + done("complete", 3);
    const page = await reply(alone, "How do I live by Gita 6.5?");
    order(page, "I hear you.", "Words of 6.5.");
    expect(page.$("chat-feed").textContent).not.toContain("Verses you may");
  });

  it("puts the de-addiction number second, in sight, and not among the others", async () => {
    const resources = ["in-tele-manas:14416 or 1-800-891-4416:14416", "in-erss-112:112:112", "in-de-addiction-14446:14446:14446"].map((r) => {
      const [id, contact, tel] = r.split(":");
      return { id, name: id, contact, tel_href: `tel:${tel}` };
    });
    const page = await reply(event("warning", { seq: 1, code: "SUPPORT_AVAILABLE", resources }) + says(2, "I hear you.", []) + done("complete", 3));
    order(page, "To talk to someone, call", "14416", "For drinking or drugs, call", "14446", "More numbers", "112", "I hear you.");
    expect(page.$("chat-feed").all("a").filter((a) => a.textContent === "14446")).toHaveLength(1);
  });

  it("puts 14416 under the answer after a failed exam, small, with nothing else and no panel", async () => {
    const resources = [{ id: "in-tele-manas", name: "x", contact: "14416 or 1-800-891-4416", tel_href: "tel:14416" }];
    const line = event("warning", { seq: 4, code: "SUPPORT_AVAILABLE", place: "under", message: "server words", resources });
    const page = await reply(found + says(3, "This hurts.", ["P-2.47-en"]) + line + done("complete"));
    order(page, "This hurts.", "To talk to someone, call", "14416", "Words of 2.47.");
    const feed = page.$("chat-feed");
    expect(feed.textContent).not.toContain("More numbers");
    expect(feed.textContent).not.toContain("server words");
    expect(feed.all("p").filter((p) => p.className === "quiet-help")).toHaveLength(1);
    expect(feed.all("section").some((s) => /soft-help|support/.test(s.className))).toBe(false);
    // With no answer to stand under, it still shows.
    order(await reply(found + event("warning", { seq: 3, code: "SUPPORT_AVAILABLE", place: "under", resources }) + done("cards_only", 4)), "14416", "Words of 18.77.");
  });

  it("goes on to the next step the moment the verses are found, and brings the next box only with the answer", async () => {
    const open = openReply();
    const page = await openPage(async (url) => (url === "/api/chat" ? open.response : new Response(null, { status: 204 })));
    page.ask("my own words");
    open.push(event("status", { seq: 1, stage: "searching" }) + found);
    await settle();
    order(page, "Found in the Gita: 18.77 · 6.14 · 2.47", "Writing the answer");
    expect(page.$("chat-feed").textContent).not.toContain("Looking in the Gita");
    expect(page.body.dataset.busy).toBe("yes");
    open.push(says(4, "Here it is.", ["P-6.14-en"]) + done("complete"));
    open.end();
    await settle();
    expect(page.body.dataset.busy).toBeUndefined();
    const css = readFileSync("web/src/styles.css", "utf8");
    // The box alone goes. The human check stands in the same form, and beside the helplines for danger nothing changes.
    expect(css).toContain('[data-busy]:not([data-place="none"]) .view-ask[data-stage="talk"] :is(.ask-label, .write) { display: none; }');
  });

  it("keeps room for the calm helpline while someone waits, and gives it back with the answer", async () => {
    const rooms = (page: Page) => page.$("chat-feed").all("div").filter((d) => d.className.includes("help-room"));
    const open = openReply();
    const page = await openPage(async (url) => (url === "/api/chat" ? open.response : new Response(null, { status: 204 })));
    page.ask("my own words");
    await settle();
    expect(rooms(page)).toHaveLength(1);
    expect(rooms(page)[0]!.getAttribute("aria-hidden")).toBe("true");
    open.push(low);
    await settle();
    expect(rooms(page)).toHaveLength(0);
    order(page, "my own words", "14416", "Looking in the Gita");
    open.end();
    expect(rooms(await reply(found + says(3, "I hear you.", []) + done("complete")))).toHaveLength(0);
    expect(rooms(await reply(event("support", { seq: 1, level: "acute_crisis", message: "m" }) + done("support", 2)))).toHaveLength(0);
  });

  it("shows a calm waiting line, not a stack of verses, while the answer is being written", async () => {
    const open = openReply();
    const page = await openPage(async (url) => (url === "/api/chat" ? open.response : new Response(null, { status: 204 })));
    page.ask("my own words");
    open.push(low + found + event("status", { seq: 3, stage: "reflecting" }));
    await settle();
    const feed = page.$("chat-feed");
    expect(feed.textContent).not.toContain("Words of");
    expect(feed.all("div").some((d) => d.className === "wait")).toBe(true);
    // It says what really happened so far, and what is happening now.
    order(page, "Found in the Gita: 18.77 · 6.14 · 2.47", "Writing the answer");
    // Someone who sounds low has a number to call from the first moment.
    order(page, "my own words", "To talk to someone, call", "14416");
    open.push(says(4, "Here it is.", ["P-6.14-en"]) + done("complete"));
    open.end();
    await settle();
    order(page, "14416", "Here it is.", "Words of 6.14.");
    expect(feed.all("div").some((d) => d.className === "wait")).toBe(false);
  });

  it.each([
    ["the AI could not write", () => found + done("cards_only")],
    ["the person asked for a verse only", () => found + done("complete")],
    ["the reply broke off", () => found],
  ])("leaves every verse open when %s", async (_why, body) => {
    const page = await reply(body());
    order(page, "Words of 18.77.", "Words of 6.14.", "Words of 2.47.");
    expect(page.$("chat-feed").all("details").some((d) => d.className === "more-verses")).toBe(false);
  });

  const warns = (seq: number, code: string, notice?: string) => event("warning", { seq, code, notice, message: `raw ${code}` });
  /** The same reply on a Hindi page. */
  const inHindi = async (body: string): Promise<Page> => {
    const page = await openPage(async (url) => (url === "/api/chat" ? new Response(body) : new Response(null, { status: 204 })), { saved: { geeta_ai_reading_v1: '{"lang":"hi"}' } });
    page.ask("मेरा सवाल");
    await settle();
    return page;
  };

  it("keeps an answer in one card under one label, with what was left out as its last line", async () => {
    const page = await reply(found + warns(3, "LEXICAL_ONLY", "word_search") + says(4, "First.", ["P-2.47-en"]) + says(5, "Second.", []) + warns(6, "PARTIAL_GUIDANCE", "part_withheld") + done("partial", 7));
    const feed = page.$("chat-feed");
    expect(feed.textContent.match(/Written by AI/g)).toHaveLength(1);
    order(page, "Written by AI", "First.", "Second.", "One part of the AI’s answer did not pass our check", "Words of 2.47.");
    expect(feed.textContent).not.toMatch(/raw|LEXICAL/);
    expect(feed.all("p").filter((p) => p.className === "foot")).toHaveLength(1);
  });

  it.each([
    ["withheld", "GUIDANCE_WITHHELD", "हमारी जाँच में सही नहीं निकला"],
    ["hour_used", "GUIDANCE_UNAVAILABLE", "इस घंटे के सारे AI जवाब"],
    [undefined, "GUIDANCE_UNAVAILABLE", "इस बार AI जवाब नहीं लिख सका।"],
  ])("says once, in Hindi on a Hindi page, why there is no answer (%s)", async (notice, code, words) => {
    const page = await inHindi(found + warns(3, code, notice) + done("cards_only", 4));
    order(page, words, "गीता में खोजने पर यह मिला।", "Words of 18.77.");
    expect(page.$("chat-feed").all("p").filter((p) => p.className === "note")).toHaveLength(1);
    expect(page.$("chat-feed").textContent).not.toContain("raw");
  });

  it("does not say that an AI wrote a fixed reply, now or when a kept chat opens again", async () => {
    const page = await reply(event("guidance", { seq: 1, text: "Which chapter?", passage_ids: [], ai_generated: false, lang: "en" }) + done("complete", 2));
    order(page, "my own words", "Which chapter?");
    expect(page.$("chat-feed").textContent).not.toContain("Written by AI");
    await page.go("more");
    page.$("local-history-toggle").checked = true;
    page.$("local-history-toggle").fire("change");
    expect([...page.storage.values()].join()).toContain("my own words");
    expect([...page.storage.values()].join()).not.toContain("Which chapter?");
  });

  it("brings the verse back with a kept answer, and never sends its number with the next question", async () => {
    const page = await reply(found + says(3, "This verse speaks of work.", ["P-2.47-en"]) + done("complete"));
    await page.go("more");
    page.$("local-history-toggle").checked = true;
    page.$("local-history-toggle").fire("change");
    const kept = page.storage.get("geeta_ai_local_history_v1")!;
    expect((JSON.parse(kept) as object[])[1]).toEqual({ role: "assistant", text: "This verse speaks of work.", verse: "2.47" });

    const sent: { history: object[] }[] = [];
    const open = (verseThere: boolean, store = kept) =>
      openPage(async (url, init) => {
        if (url === "/api/chat") sent.push(JSON.parse(String(init?.body)) as { history: object[] });
        if (url === "/api/chat") return new Response(says(2, "Again.", []) + done("complete", 3));
        return verseThere && url === "/api/verses/2/47" ? Response.json({ primary: verse("2.47") }) : new Response(null, { status: 503 });
      }, { saved: { geeta_ai_reading_v1: '{"lang":"en"}', geeta_ai_local_history_v1: store } });
    const again = await open(true);
    await settle();
    order(again, "my own words", "This verse speaks of work.", "Words of 2.47.");
    again.ask("next");
    await settle();
    expect(sent[0]!.history).toEqual([{ role: "user", text: "my own words" }, { role: "assistant", text: "This verse speaks of work." }]);
    // Asking again keeps the verses of the answers before it.
    expect((JSON.parse(again.storage.get("geeta_ai_local_history_v1")!) as object[])[1]).toMatchObject({ verse: "2.47" });

    // No verse to be had, a chat kept before this, and a store somebody changed: the words stand alone.
    for (const [there, store] of [[false, kept], [true, kept.replace(',"verse":"2.47"', "")], [true, kept.replace("2.47", "../../x")]] as const) {
      const bare = await open(there, store);
      await settle();
      order(bare, "This verse speaks of work.");
      expect(bare.$("chat-feed").all("article").filter((a) => a.className !== "turn")).toHaveLength(0);
    }
  });

  it("brings the helplines back with a kept chat, also for a question that got nothing else", async () => {
    const keep = async (body: string) => {
      const page = await reply(body);
      await page.go("more");
      page.$("local-history-toggle").checked = true;
      page.$("local-history-toggle").fire("change");
      const again = await openPage(async () => new Response(null, { status: 503 }), {
        saved: { geeta_ai_reading_v1: '{"lang":"en"}', geeta_ai_local_history_v1: page.storage.get("geeta_ai_local_history_v1")! },
      });
      await settle();
      return again;
    };
    const quit = event("warning", { seq: 1, code: "SUPPORT_AVAILABLE", resources: [{ id: "in-tele-manas", name: "x", contact: "14416", tel_href: "tel:14416" }, { id: "in-de-addiction-14446", name: "x", contact: "14446", tel_href: "tel:14446" }] });
    const gutka = await keep(quit + says(2, "I hear you.", []) + event("guidance", { seq: 3, segment_id: "seg-doctor", text: "A doctor can help.", passage_ids: [], ai_generated: false, lang: "en" }) + done("complete", 4));
    order(gutka, "my own words", "14416", "For drinking or drugs, call", "14446", "I hear you.", "A doctor can help.");
    expect(gutka.$("chat-feed").all("p").filter((p) => p.className === "ai-label")).toHaveLength(1);
    const sad = await keep(low + says(2, "I hear you.", []) + done("complete", 3));
    order(sad, "my own words", "14416", "I hear you.");
    expect(sad.$("chat-feed").textContent).not.toContain("14446");
    const exam = await keep(says(1, "I hear you.", []) + event("warning", { seq: 2, code: "SUPPORT_AVAILABLE", place: "under" }) + done("complete", 3));
    order(exam, "my own words", "I hear you.", "14416");
    const danger = await keep(event("support", { seq: 1, level: "acute_crisis", message: "server words" }) + done("support", 2));
    order(danger, "my own words", "14416", "112");
    const who = await keep(event("support", { seq: 1, level: "persona_boundary", message: "I am an AI." }) + done("support", 2));
    expect(who.$("chat-feed").textContent).not.toContain("14416");
  });

  it("tells the two numberings of chapter 13 in plain words", async () => {
    const twice = (alternative: string) =>
      event("citations", {
        seq: 2, corpus_version: "c", bundles: [{ ...verse("13.5"), chapter: 13, verse_no: 5, scheme: "ch13-34", variant_note: "Numbered 13.5 in ch13-34 editions." }],
        ambiguity: { requested: "13.5", shown: { ref: "13.5", scheme: "ch13-34" }, alternatives: [{ ref: alternative, scheme: "ch13-35", note: "In ch13-35 editions." }] },
      });
    const other = await reply(twice("13.5") + done("complete", 3));
    order(other, "In some of them, 13.5 is a different verse.", "Words of 13.5.", "Some books number this verse 13.6.");
    expect(other.$("chat-feed").textContent).not.toMatch(/ch13|editions/);
    order(await reply(twice("13.4") + done("complete", 3)), "Some books number this verse 13.4.", "Words of 13.5.");
  });

  it("gives the cause of an unchecked message in the page's own words", async () => {
    const page = await openPage(
      async (url) =>
        url === "/api/chat"
          ? Response.json({ error: { code: "UNAVAILABLE", message: "Service is temporarily unavailable." }, safety: "SAFETY_UNAVAILABLE", support: { message: "जाँचा नहीं गया" } }, { status: 503 })
          : new Response(null, { status: 204 }),
      { saved: { geeta_ai_reading_v1: '{"lang":"hi"}' } }
    );
    page.ask("मेरा सवाल");
    await settle();
    order(page, "14416", "गड़बड़ी हमारी तरफ़ हुई है");
    expect(page.$("chat-feed").textContent).not.toContain("temporarily");
  });

  it("names the de-addiction number in the page's own language, right after the first number and in sight", async () => {
    const page = await openPage(
      async (url) =>
        url === "/api/chat"
          ? new Response(event("warning", { seq: 1, code: "SUPPORT_AVAILABLE", message: "server words", resources: DE_ADDICTION_SUPPORT_RESOURCES }) + done("complete"))
          : new Response(null, { status: 204 }),
      { saved: { geeta_ai_reading_v1: '{"lang":"hi"}' } }
    );
    page.ask("शराब छूटती नहीं");
    await settle();
    order(page, "14416", "शराब या नशे की बात हो तो", "14446", "और नंबर", "112", "1098");
    expect(page.$("chat-feed").textContent).not.toContain("National De-addiction");
  });

  it("answers someone who sounds low with one line of help above the answer, the other numbers folded", async () => {
    const page = await reply(low + found + says(3, "I hear you.", []) + done("complete"));
    order(page, "my own words", "14416", "More numbers", "112", "1098", "I hear you.", "Words of 18.77.");
    const feed = page.$("chat-feed");
    expect(feed.textContent).not.toContain("server words");
    expect(feed.all("h3")).toHaveLength(0);
    const help = feed.all("section").find((s) => s.className === "soft-help")!;
    const [line, more] = help.children;
    expect(line!.all("a").map((a) => (a as unknown as { href: string }).href)).toEqual(["tel:14416"]);
    expect(more!.tagName).toBe("details");
    expect(more!.all("a").map((a) => (a as unknown as { href: string }).href)).toEqual(["tel:18008914416", "tel:112", "tel:1098"]);
    expect((more as unknown as { open?: boolean }).open).toBeFalsy();
    // Not danger: the lotus stays and the question stays on top.
    expect(page.body.dataset.place).toBe("lotus");
  });
});

describe("Two controls and the top line", () => {
  it("takes Sound and Pause away before they reach Back, and brings them back with the flower", async () => {
    const page = await openPage(async () => new Response(null, { status: 204 }));
    const at = (top: number, bottom: number) => () => ({ top, bottom, width: 0, height: bottom - top, left: 0, right: 0 });
    page.$("top").getBoundingClientRect = at(0, 60);
    page.$("scene-controls").getBoundingClientRect = at(61, 109);
    page.scroll();
    expect(page.body.getAttribute("data-past")).toBeNull();
    page.$("scene-controls").getBoundingClientRect = at(59, 107);
    page.scroll();
    expect(page.body.getAttribute("data-past")).toBe("");
    page.$("scene-controls").getBoundingClientRect = at(150, 198);
    page.scroll();
    expect(page.body.getAttribute("data-past")).toBeNull();
  });
});

describe("Another language in one tap", () => {
  const event = (name: string, data: object) => `event: ${name}\ndata: ${JSON.stringify({ v: 1, ...data })}\n\n`;
  const verse = {
    verse_id: "V-2.47", chapter: 2, verse_no: 47, ref: "2.47", scheme: "701", speaker: "Krishna", variant_note: null,
    translations: [{ id: "P-2.47-en", lang: "en", author: "Besant", translator: null, published_year: 1922, text: "Words of 2.47." }],
    commentaries: [],
  };
  const answer = event("citations", { seq: 1, corpus_version: "c", bundles: [verse] })
    + event("guidance", { seq: 2, text: "Do the work itself.", passage_ids: ["P-2.47-en"], label: "Written by AI", lang: "en" }) + event("done", { seq: 3, outcome: "complete" });
  const openWith = async (chat: string) => {
    const calls: string[] = [];
    const page = await openPage(async (url) => {
      calls.push(url);
      if (url === "/api/chat") return new Response(chat);
      if (url === "/api/verses/search") return Response.json({ results: [{ ref: "2.47" }] });
      if (url === "/api/verses/2/47") return Response.json({ primary: verse });
      return new Response(null, { status: 503 });
    });
    return { page, calls };
  };

  it("turns the page's own words and leaves the answer, the question and the draft as they were written", async () => {
    const { page, calls } = await openWith(answer);
    page.ask("My own words");
    await settle();
    page.$("chat-input").value = "half a thought";
    page.$("quick-hinglish").fire("click");
    await settle();
    expect(document.documentElement.lang).toBe("hi-Latn");
    expect(page.$("quick-hinglish").getAttribute("aria-pressed")).toBe("true");
    expect(page.$("language-status").textContent).toContain("Hinglish");
    const said = page.$("chat-feed").textContent;
    for (const kept of ["My own words", "Written by AI", "Do the work itself.", "Words of 2.47."]) expect(said.split(kept)).toHaveLength(2);
    for (const turned of ["Aapne poochha", "Card banaiye", "Hindi matlab", "Aaj ka ek chhota kadam", "Gita 2.47 ko roz ki zindagi", "Kya isse madad mili?"]) expect(said).toContain(turned);
    for (const old of ["You asked", "Make a card", "Did this help?", "One small step"]) expect(said).not.toContain(old);
    expect(page.$("chat-input").value).toBe("half a thought");
    expect(calls.filter((url) => url === "/api/chat")).toHaveLength(1);
  });

  it("turns the waiting lines too, and the next step comes in the new language", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const reply = openReply();
    const page = await openPage(async (url) => (url === "/api/chat" ? reply.response : new Response(null, { status: 503 })));
    const feed = () => page.$("chat-feed").textContent;
    page.ask("words");
    await settle();
    reply.push(event("citations", { seq: 1, corpus_version: "c", bundles: [verse] }));
    await settle();
    vi.advanceTimersByTime(9_500);
    for (const line of ["Found in the Gita: 2.47", "Writing the answer", "still being worked on"]) expect(feed()).toContain(line);
    page.$("quick-hinglish").fire("click");
    await settle();
    for (const line of ["Gita me mile: 2.47", "Jawab likha ja raha hai", "Jawab par kaam ho raha hai"]) expect(feed()).toContain(line);
    for (const old of ["Found in the Gita", "Writing the answer", "still being worked on"]) expect(feed()).not.toContain(old);
    page.$("quick-hi").fire("click");
    reply.push(event("status", { seq: 2, stage: "checking" }));
    await settle();
    expect(feed()).toContain("गीता में मिले: 2.47");
    expect(feed()).not.toMatch(/Jawab/);
    reply.end();
  });

  it.each([
    ["under an answer", event("guidance", { seq: 1, text: "The AI's own words.", passage_ids: [], label: "Written by AI", lang: "en" })],
    ["where no answer came", ""],
  ])("turns the app's own line %s, and what stands in for one that failed", async (_where, said) => {
    const { page } = await openWith(said + event("warning", { seq: 2, code: "NO_RELEVANT_VERSE", notice: "no_verse" }) + event("done", { seq: 3, outcome: "complete" }));
    page.ask("words");
    await settle();
    expect(page.$("chat-feed").textContent).toContain("I did not find a verse that fits this well.");
    page.$("quick-hinglish").fire("click");
    await settle();
    const now = page.$("chat-feed").textContent;
    expect(now).toContain("Isse theek-theek milta shlok nahi mila.");
    expect(now).not.toContain("I did not find");
    if (said) expect(now).toContain("The AI's own words.");
  });

  it("turns the reason when an answer fails, with the way to try again", async () => {
    const page = await openPage(async (url) => {
      if (url !== "/api/chat") return new Response(null, { status: 204 });
      return Response.json({ error: { code: "VERIFICATION_REQUIRED" } }, { status: 403 });
    });
    page.ask("words");
    await settle();
    page.tell("Failed");
    await settle();
    expect(page.$("chat-feed").textContent).toContain("Try again");
    page.$("quick-hinglish").fire("click");
    await settle();
    const now = page.$("chat-feed").textContent;
    expect(now).toContain("Dobara koshish karein");
    expect(now).not.toMatch(/Try again|Open the helplines|person is asking/);
  });

  it("turns the helplines too, once and in their place, without moving anything", async () => {
    const { page, calls } = await openWith(event("support", { seq: 1, level: "acute_crisis", message: "server words" }) + event("done", { seq: 2, outcome: "support" }));
    page.ask("words");
    await settle();
    page.$("quick-hi").fire("click");
    await settle();
    const panels = page.$("chat-feed").all("section").filter((s) => s.className === "support");
    expect(panels).toHaveLength(1);
    expect(panels[0]!.textContent).toMatch(/14416[\s\S]*112[\s\S]*1098/);
    expect(panels[0]!.all("h2")[0]!.textContent).toMatch(/[\u0900-\u097f]/);
    expect(document.documentElement.dataset.still).toBe("yes");
    expect(page.body.dataset.place).toBe("none");
    expect(calls.filter((url) => url === "/api/chat")).toHaveLength(1);
  });

  it("shows the Hindi meaning first in Hinglish with the English a tap away, and the English where the Hindi is held back", async () => {
    const hindi = readFileSync("web/public/data/hindi-meanings.json", "utf8");
    const known = { ...verse, verse_id: "BG-02-47" };
    const held = { ...verse, verse_id: "BG-02-16", ref: "2.16", verse_no: 16 };
    for (const [lang, bundle, first, open] of [
      ["hinglish", known, "hi", false],
      ["hi", known, "hi", false],
      ["hinglish", held, "none", true],
      ["en", known, "en", null],
    ] as const) {
      const page = await openPage(async (url) => {
        if (url === "/data/hindi-meanings.json") return new Response(hindi);
        return url === "/api/chat" ? new Response(event("citations", { seq: 1, corpus_version: "c", bundles: [bundle] }) + event("done", { seq: 2, outcome: "cards_only" })) : new Response(null, { status: 503 });
      });
      page.$(`quick-${lang}`).fire("click");
      page.ask("words");
      await settle();
      const card = page.$("chat-feed").all("article")[0]!;
      const inFold = new Set(card.all("details").flatMap((d) => d.all("p")));
      const meanings = card.all("p").filter((p) => p.className === "mean" && !inFold.has(p));
      expect([lang, bundle.ref, meanings.map((p) => p.lang)]).toEqual([lang, bundle.ref, first === "none" ? [] : [first]]);
      const english = card.all("details").find((d) => /English translation|अंग्रेज़ी अनुवाद/.test(d.all("summary")[0]!.textContent));
      expect([lang, bundle.ref, english ? Boolean((english as unknown as { open?: boolean }).open) : null]).toEqual([lang, bundle.ref, open]);
      if (first === "hi") expect(card.textContent).toMatch(/Abhi kisi scholar ne ise check nahi kiya hai|इसकी जाँच अभी किसी विद्वान ने नहीं की है/);
      if (lang === "hinglish" && first === "hi") expect(card.textContent).toContain("Ye Hindi galat lagti hai");
    }
  });

  it("keeps what was searched for and found, and asks for nothing again", async () => {
    const { page, calls } = await openWith(answer);
    await page.go("read");
    page.$("search-input").value = "work";
    page.$("read-body").all("form")[0]!.fire("submit");
    await settle();
    const before = calls.length;
    page.$("quick-hinglish").fire("click");
    await settle();
    expect(page.$("search-input").value).toBe("work");
    expect(page.$("search-results").textContent).toContain("Words of 2.47.");
    expect(page.$("search-results").textContent).toContain("Card banaiye");
    expect(calls.slice(before).filter((url) => url.startsWith("/api/verses"))).toEqual([]);
  });
});
