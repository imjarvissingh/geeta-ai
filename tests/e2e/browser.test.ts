/** The built app in three browser engines. Needs `npm run build` and the browsers for the pinned playwright-core. */
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { test } from "node:test";
import axe from "axe-core";
import { type Browser, type BrowserContext, chromium, firefox, type Page, webkit } from "playwright-core";
import { ROOT, wipe, worker } from "../harness.ts";

const engines = { chromium, firefox, webkit };
const only = process.env.BROWSERS?.split(",");
const CANARY = "kanaripakshi93571";
const ASK = "I feel anger about a quarrel at work";

async function scan(page: Page, state: string) {
  // Run outside the page's content security policy, as a browser extension would be.
  await page.evaluate(axe.source);
  const found = await page.evaluate(async () => {
    const r = await (
      globalThis as unknown as {
        axe: { run(): Promise<{ violations: { id: string; impact: string; nodes: { html: string }[] }[] }> };
      }
    ).axe.run();
    return r.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map((v) => `${v.id}: ${v.nodes[0]?.html}`);
  });
  assert.deepEqual(found, [], state);
}
const last = (page: Page) => page.locator("section[aria-busy]").last();
async function ask(page: Page, message: string) {
  await page.fill("#message", message);
  await page.click("form button[type=submit]");
  await last(page).filter({ hasText: message }).waitFor();
}
const attrs = (page: Page) =>
  last(page).evaluate((e) => {
    const d = (e as HTMLElement).dataset;
    return { safety: d.safety, outcome: d.outcome, code: d.code, ending: d.ending };
  });

async function chatStates(browser: Browser, name: string) {
  const w = await worker({ https: true }); // WebKit keeps Secure cookies on HTTPS only, even for localhost
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: "block" });
    context.setDefaultTimeout(10_000);
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    // WebKit's own styling of a bare <select> reports this under a strict policy, with no stylesheet of ours involved.
    const engineNoise = (text: string) =>
      name === "webkit" && text.startsWith("Refused to apply a stylesheet because its hash");
    page.on("console", (m) => {
      const text = m.text();
      if (m.type() === "error" && !/Failed to load resource/.test(text) && !engineNoise(text)) errors.push(text);
    });
    await page.goto(w.url);
    assert.ok(await page.getByTestId("synthetic-notice").isVisible());
    await scan(page, "first visit");

    // Keyboard only, from the first message to an answer.
    await page.focus("#message");
    await page.keyboard.type(`${CANARY} ${ASK}`);
    await page.keyboard.press(name === "webkit" ? "Alt+Tab" : "Tab"); // WebKit skips buttons on a plain Tab
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Send");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: /local test check/ }).waitFor();
    assert.deepEqual(await attrs(page), {
      safety: "SAFETY_UNAVAILABLE",
      outcome: undefined,
      code: "VERIFICATION_REQUIRED",
      ending: "error",
    });
    assert.ok(await page.getByTestId("not-assessed").isVisible());
    await scan(page, "verification");
    await page.getByRole("button", { name: /local test check/ }).press("Enter");
    await page.getByTestId("guidance").nth(2).waitFor();
    assert.equal((await attrs(page)).outcome, "complete");
    assert.equal(await page.getByTestId("not-assessed").count(), 0);
    assert.ok(
      await last(page).evaluate((e) => {
        const card = e.querySelector("article");
        const text = e.querySelector("[data-testid=guidance]");
        return !!card && !!text && !!(card.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING);
      }),
      "cards come before generated text",
    );
    assert.ok((await last(page).innerText()).includes("AI-generated"));
    assert.equal(await page.getByTestId("announcer").innerText(), "Answer finished");
    await page.locator("summary").first().click();
    await scan(page, "answer");
    await page.emulateMedia({ colorScheme: "dark" });
    await scan(page, "answer, dark");
    await page.emulateMedia({ colorScheme: "light" });

    // Nothing the visitor wrote is kept anywhere but in the page's memory.
    const stores = await page.evaluate(async () =>
      JSON.stringify([
        { ...localStorage },
        { ...sessionStorage },
        document.cookie,
        location.href,
        await caches.keys(),
        (await indexedDB.databases?.()) ?? [],
        performance.getEntriesByType("resource").map((r) => r.name),
      ]),
    );
    assert.ok(!stores.includes(CANARY));
    const cookies = await context.cookies();
    assert.deepEqual(
      cookies.map((c) => [c.name, c.httpOnly, c.secure, c.sameSite]),
      [["__Host-geeta_session", true, true, "Strict"]],
    );
    assert.ok(!JSON.stringify(cookies).includes(CANARY));

    // Each state shows its own words, not only a support link.
    const expect = async (message: string, want: object, text: RegExp, unchecked: boolean) => {
      await ask(page, message);
      await page.waitForFunction(() => !document.querySelector("section[aria-busy=true]"));
      assert.deepEqual({ ...(await attrs(page)), ...want }, await attrs(page), message);
      assert.match(await last(page).innerText(), text, message);
      assert.equal((await last(page).getByTestId("not-assessed").count()) > 0, unchecked, message);
      assert.ok(await page.locator('a[href="/support"]').first().isVisible());
    };
    await expect("synthetic-acute one", { safety: "SCREEN_MATCHED", outcome: "support" }, /share with a person/, false);
    assert.equal(
      await page.evaluate(() => document.activeElement?.textContent),
      "Support",
      "focus moves to the support heading",
    );
    await scan(page, "support");
    await expect("synthetic-indirect two", { safety: "ASSESSED", outcome: "support" }, /share with a person/, false);
    await expect(
      "mock:assess=TIMEOUT three",
      { safety: "SAFETY_UNAVAILABLE", code: "SAFETY_UNAVAILABLE" },
      /could not check this message/,
      true,
    );
    assert.equal(await page.inputValue("#message"), "mock:assess=TIMEOUT three", "the words are kept");
    await scan(page, "not assessed");
    await expect(`${ASK} mock:generate=UNAVAILABLE`, { outcome: "cards_only" }, /could not write guidance/, false);
    await expect(`${ASK} mock:validate=reject`, { outcome: "cards_only" }, /did not pass the checks/, false);
    await expect("Verse 13.36", { safety: "ASSESSED", code: "VERSE_NOT_FOUND" }, /no such verse/, false);
    await expect("Show verse 13.5", { outcome: "complete" }, /different verses in different editions/, false);
    await expect(`${ASK} mock:generate=html`, { outcome: "complete" }, /<img src=x onerror/, false);
    assert.equal(await page.evaluate(() => (globalThis as { pwned?: number }).pwned), undefined);

    // Stopping, and clearing.
    await ask(page, `${ASK} mock:generate=slow`);
    await last(page).locator("article").first().waitFor();
    await page.getByRole("button", { name: "Stop" }).click();
    await page.locator('section[data-ending="interrupted"]').waitFor();
    assert.match(await last(page).innerText(), /interrupted/);
    await page.getByRole("button", { name: "Clear conversation" }).click();
    assert.equal(await page.locator("section[aria-busy]").count(), 0);
    assert.equal(await page.inputValue("#message"), "");

    // Search, in Hindi, at phone width.
    await page.selectOption("#lang", "hi");
    assert.equal(await page.getAttribute("html", "lang"), "hi");
    await page.setViewportSize({ width: 320, height: 640 });
    await page.fill("#q", "क्रोध");
    await page.getByRole("button", { name: "खोजें", exact: true }).click();
    await page.getByTestId("results").locator("li").first().waitFor();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= 320),
      "no sideways scrolling at 320 px",
    );
    await scan(page, "Hindi search");
    if (process.env.SCREENSHOTS) {
      mkdirSync(`${ROOT}.tmp/shots`, { recursive: true });
      await page.screenshot({ path: `${ROOT}.tmp/shots/${name}-hi.png`, fullPage: true });
    }
    await page.selectOption("#lang", "en");

    // Capacity: held budget, then spent budget.
    const fill = (state: string) =>
      w.ops.batch(
        ["guided", "safety"].map((pool) =>
          w.ops
            .prepare(
              "INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, state, created_at) VALUES (?1, ?2, ?3, 9000000, 9000000, ?4, ?5)",
            )
            .bind(
              `${state}-${pool}`,
              new Date().toISOString().slice(0, 10),
              pool,
              state,
              Math.floor(Date.now() / 1000),
            ),
        ),
      );
    await wipe(w.ops);
    await fill("INVOKED");
    await expect(`${ASK} four`, { safety: "SAFETY_UNAVAILABLE", code: "BUSY" }, /Many people are asking/, true);
    assert.ok(await page.getByRole("button", { name: "Send" }).isDisabled());
    await wipe(w.ops);
    await fill("SETTLED_CONFIRMED");
    await page.reload();
    await expect(
      `${ASK} five`,
      { safety: "SAFETY_UNAVAILABLE", code: "BUDGET_EXHAUSTED" },
      /paused until 05:30 IST/,
      true,
    );

    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await expect(
      "synthetic-indirect six",
      { safety: "OFFLINE", ending: "error" },
      /cannot be checked while you are offline/,
      true,
    );
    await scan(page, "offline");
    assert.deepEqual(errors, []);
    assert.equal(w.outbound(), 0);
  } finally {
    await w.mf.dispose();
  }
}

const cached = (page: Page) =>
  page.evaluate(async () => {
    const out: string[] = [];
    for (const name of await caches.keys())
      for (const r of await (await caches.open(name)).keys()) out.push(new URL(r.url).pathname);
    return out.sort();
  });
const FILES = ["/", "/app.css", "/app.js", "/support", "/support.css"];

/** EVAL-197. The server is really stopped, because emulated offline mode does not reach every service worker. */
async function offline(browser: Browser) {
  const w = await worker();
  let running = true;
  let context: BrowserContext | undefined;
  try {
    context = await browser.newContext();
    context.setDefaultTimeout(10_000);
    const page = await context.newPage();
    await page.goto(w.url);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller)
        await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true }));
    });
    assert.deepEqual(await cached(page), FILES);

    // Private requests pass through and are not stored.
    await page.fill("#q", CANARY);
    await page.locator("form").last().locator("button").click();
    await page.getByText("No verses found.").waitFor();
    assert.deepEqual(await cached(page), FILES);

    // A damaged copy is replaced by the next good visit.
    await page.evaluate(async () => (await caches.open("geeta-static-1")).put("/support", new Response("damaged")));
    await page.goto(`${w.url}/support`);
    await page.waitForFunction(async () =>
      (await (await caches.match("/support"))?.text())?.includes("Placeholder page"),
    );
    // The old address redirects, and that redirect is never stored.
    await page.goto(`${w.url}/support.html`);
    assert.deepEqual(
      await page.evaluate(async () => [
        (await caches.match("/support"))?.redirected,
        !!(await caches.match("/support.html")),
      ]),
      [false, false],
    );

    await w.mf.dispose();
    running = false;
    for (const path of ["/support", "/support.html", "/"]) {
      await page.goto(w.url + path);
      assert.match(await page.locator("h1").innerText(), path === "/" ? /Geeta AI/ : /Support/, path);
    }
    assert.ok(
      await page.evaluate(() => getComputedStyle(document.body).margin === "0px"),
      "the stylesheet is there too",
    );
    await page.fill("#message", "synthetic-indirect");
    await page.click("form button[type=submit]");
    await page.getByTestId("not-assessed").waitFor();

    const fresh = await (await browser.newContext()).newPage();
    await assert.rejects(
      fresh.goto(`${w.url}/support`),
      "a first visit offline has nothing stored: a documented limit",
    );
  } finally {
    await context?.close();
    if (running) await w.mf.dispose();
  }
}

test("browsers", { concurrency: 3, timeout: 170_000 }, async (t) => {
  await Promise.all(
    Object.entries(engines)
      .filter(([name]) => !only || only.includes(name))
      .map(([name, engine]) =>
        t.test(name, async (t) => {
          const browser = await engine.launch();
          try {
            await t.test("chat states, accessibility, privacy", () => chatStates(browser, name));
            await t.test("offline support", () => offline(browser));
          } finally {
            await browser.close();
          }
        }),
      ),
  );
});
