import { afterEach, expect, it, vi } from "vitest";
import { openPage, openReply, settle } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

it("keeps an offline keyboard submission in the box", async () => {
  const page = await openPage(async () => new Response(null));
  vi.stubGlobal("navigator", { onLine: false });
  page.ask("my question");
  expect(page.$("chat-input").value).toBe("my question");
  expect(page.$("offline-banner").hidden).toBe(false);
  expect(page.busy()).toBe(false);
});

it("restores the question after an empty response", async () => {
  const page = await openPage(async () => new Response(null, { status: 204 }));
  page.ask("try this");
  await settle();
  expect(page.$("chat-input").value).toBe("try this");
});

it("leaves only a flag during a request and explains a reload once", async () => {
  const flags = new Map<string, string>();
  vi.stubGlobal("sessionStorage", { getItem: flags.get.bind(flags), setItem: flags.set.bind(flags), removeItem: flags.delete.bind(flags) });
  const reply = openReply();
  const page = await openPage(async (url) => url === "/api/chat" ? reply.response : new Response(null));
  page.ask("private words");
  await settle();
  expect([...flags.values()]).toEqual(["1"]);
  const fresh = await openPage(async () => new Response(null));
  expect(fresh.$("chat-error").textContent).toContain("reloaded");
  expect(flags.size).toBe(0);
  reply.end();
});

it("uses an explicit language choice for the next question even after automatic matching", async () => {
  let lang = "";
  const page = await openPage(async (url, init) => {
    if (url === "/api/chat") lang = JSON.parse(String(init?.body)).lang;
    return new Response(null);
  });
  await page.go("more");
  page.$("match-toggle").checked = true;
  page.$("match-toggle").fire("change");
  page.$("quick-hi").fire("click");
  await settle();
  page.ask("example");
  await settle();
  expect(lang).toBe("hi");
});

it("offers help after a dropped connection and clears the reload flag", async () => {
  const removeItem = vi.fn();
  vi.stubGlobal("sessionStorage", { getItem: () => null, setItem: vi.fn(), removeItem });
  const page = await openPage(async () => { throw new Error("offline"); });
  page.ask("example");
  await settle();
  expect(page.$("chat-feed").textContent).toContain("Open the helplines");
  expect(removeItem).toHaveBeenCalledWith("geeta_ai_waiting");
});
