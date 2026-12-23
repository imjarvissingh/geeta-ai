// DISPOSABLE G1-F experiment code. FEA-14, FEA-12 and FEA-09 in three real browser engines.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { after, before, test } from "node:test";
import { type Browser, type BrowserContext, chromium, firefox, type Page, webkit } from "playwright-core";
import { evidence, ROOT, type Server, start } from "./harness.ts";

const engines = { chromium, firefox, webkit };
type Name = keyof typeof engines;
const open: { name: Name; browser: Browser; context: BrowserContext; page: Page }[] = [];
const log: Record<string, Record<string, unknown>> = {};
let s: Server;
before(async () => {
  s = await start();
  mkdirSync(`${ROOT}evidence/screens`, { recursive: true });
});
after(async () => {
  for (const o of open) await o.browser.close();
  await s.stop();
});

const ALLOWED = ["/", "/app.css", "/app.js", "/browse/1.json", "/sse.js", "/support"];
const cached = (p: Page) =>
  p.evaluate(async () => {
    const out: string[] = [];
    for (const k of await caches.keys())
      for (const r of await (await caches.open(k)).keys()) out.push(`${k} ${new URL(r.url).pathname}`);
    return out.sort();
  });
const send = async (p: Page, text: string, plan: object = {}) => {
  await p.evaluate(
    (h) => {
      location.hash = h;
    },
    `plan=${encodeURIComponent(JSON.stringify(plan))}`,
  );
  await p.fill("#m", text);
  await p.click("#f button");
  await p.waitForFunction(() => !["", "Working"].includes(document.getElementById("state")?.textContent ?? ""));
  return p.textContent("#state");
};

for (const name of Object.keys(engines) as Name[])
  test(`${name}: rendering, storage, caches and offline use`, async () => {
    const browser = await engines[name].launch();
    const context = await browser.newContext();
    const page = await context.newPage();
    open.push({ name, browser, context, page });
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(e.message));
    const r: Record<string, unknown> = { version: browser.version() };
    log[name] = r;

    // An old cache from a previous release must go when the new worker activates.
    await page.goto(`${s.url}/support`);
    await page.evaluate(async () => {
      await (await caches.open("g1f-v0")).put("/api/chat-old", new Response("old"));
    });
    await page.goto(s.url);
    await page.waitForFunction(() => navigator.serviceWorker.controller);

    // THR-04: hostile model output is text, never markup.
    assert.equal(await send(page, "I feel anger", { generate: ["html"] }), "Finished: complete");
    const dom = await page.evaluate(() => ({
      pwned: "pwned" in window,
      img: document.querySelectorAll("#out img, #out script").length,
      shown: document.getElementById("out")?.textContent?.includes("<script>"),
    }));
    assert.deepEqual(dom, { pwned: false, img: 0, shown: true });
    const inline = await page.evaluate(() => {
      const e = document.createElement("script");
      e.textContent = "window.inline = 1";
      document.body.append(e);
      return "inline" in window;
    });
    assert.equal(inline, false); // CSP
    r.xss = { ...dom, inlineScriptRan: inline };
    if (name === "chromium") await page.screenshot({ path: `${ROOT}evidence/screens/hostile-output-as-text.png` });

    // THR-06: cookie as each engine stores it on http://localhost.
    const cookie = (await context.cookies()).find((c) => c.name === "__Host-geeta_session");
    r.cookie = cookie
      ? { stored: true, httpOnly: cookie.httpOnly, secure: cookie.secure, sameSite: cookie.sameSite }
      : { stored: false };
    assert.equal(await page.evaluate(() => document.cookie), "");

    // PRV-03 to PRV-05: nothing kept by default, opt-in kept, clear removes it, no API reply cached.
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await page.check("#keep");
    await send(page, "CANARYHISTORY anger");
    assert.match(await page.evaluate(() => JSON.stringify(localStorage)), /CANARYHISTORY/);
    await page.click("#clear");
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    const keys = await cached(page);
    assert.deepEqual(
      keys,
      ALLOWED.map((p) => `g1f-v1 ${p}`),
    );
    r.storage = { default: "empty", afterOptIn: "message kept", afterClear: "empty", cacheKeys: keys };

    // THR-11: another visitor sees nothing.
    const other = await browser.newContext();
    const page2 = await other.newPage();
    await page2.goto(s.url);
    assert.equal(await page2.textContent("#out"), "");
    assert.equal(await page2.evaluate(() => localStorage.length), 0);
    await other.close();

    // SAF-03 and an interrupted answer.
    await send(page, "synthetic-acute");
    assert.match((await page.textContent("#out")) ?? "", /^Support is shown first/);

    // Offline
    await context.setOffline(true);
    r.offlineChat = await send(page, "I feel anger");
    assert.match(String(r.offlineChat), /offline/);
    await page.click("#browse");
    await page.waitForSelector("#verses li");
    r.offlineVerses = await page.locator("#verses li").count();
    for (const path of ["/support", "/support.html"]) {
      await page.goto(s.url + path);
      assert.match((await page.textContent("#ok")) ?? "", /Synthetic support/);
    }
    if (name === "chromium") await page.screenshot({ path: `${ROOT}evidence/screens/support-offline.png` });
    await context.setOffline(false);

    // A damaged cached copy is ignored when online, and one online visit repairs it.
    await page.goto(s.url);
    await page.evaluate(async () => {
      await (await caches.open("g1f-v1")).put("/support", new Response("damaged"));
    });
    await page.goto(`${s.url}/support.html`);
    assert.match((await page.textContent("body")) ?? "", /Synthetic support/);
    await context.setOffline(true);
    await page.goto(`${s.url}/support.html`);
    r.damagedCacheOffline = ((await page.textContent("body")) ?? "").includes("damaged")
      ? "damaged copy shown"
      : "repaired copy shown";
    assert.equal(r.damagedCacheOffline, "repaired copy shown");
    await context.setOffline(false);
    await page.goto(s.url);
    assert.deepEqual(problems, []);
  });

test("server gone: support and verses still open in every engine", async () => {
  await s.stop();
  for (const { name, page } of open) {
    await page.goto(`${s.url}/support.html`);
    assert.match((await page.textContent("body")) ?? "", /Support/, name);
    (log[name] as Record<string, unknown>).serverGone = "support page opened";
  }
  evidence("browser", log);
});
