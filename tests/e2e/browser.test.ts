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
    return r.violations.map((v) => `${v.impact} ${v.id}: ${v.nodes[0]?.html}`);
  });
  assert.deepEqual(found, [], state);
  // What axe does not check: no skipped heading level, 44 px targets, and no sideways scrolling.
  const layout = await page.evaluate(() => {
    const levels = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => Number(h.tagName[1]));
    const small = [...document.querySelectorAll("a,button,select,summary,input,textarea")]
      .map((e) => [e.outerHTML.slice(0, 80), e.getBoundingClientRect()] as const)
      .filter(([, r]) => r.width > 0 && (r.width < 24 || r.height < 43.5))
      .map(([html, r]) => `${Math.round(r.width)}x${Math.round(r.height)} ${html}`);
    return {
      skipped: levels.filter((l, i) => l > (levels[i - 1] ?? 0) + 1),
      small,
      wide: document.documentElement.scrollWidth > innerWidth,
    };
  });
  assert.deepEqual(layout, { skipped: [], small: [], wide: false }, state);
}
const focused = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement | null;
    return e?.id || e?.textContent || e?.tagName;
  });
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
    assert.ok(await page.locator("header [data-testid=synthetic-notice]").count(), "the notice is inside a landmark");
    await validation(page);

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
    await feedback(page, w);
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

    // An unclear number is asked about, and one press confirms it.
    await expect(
      "Does 2.5 mean anything?",
      { outcome: "no_evidence" },
      /not sure whether that number is a verse/,
      false,
    );
    assert.equal(await last(page).locator("article").count(), 0);
    assert.equal(await page.inputValue("#message"), "Does 2.5 mean anything?", "the words are kept to be changed");
    await scan(page, "unclear number");
    await page.getByRole("button", { name: "Show verse 2.5" }).press("Enter");
    await last(page).locator("article").first().waitFor();
    assert.match(await last(page).locator("h4").first().innerText(), /2\.5/);

    await stopAndClear(page, w, context);

    await searching(page);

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
    await page.emulateMedia({ colorScheme: "dark" });
    await scan(page, "Hindi search, dark");
    await page.emulateMedia({ colorScheme: "light" });
    for (const [width, height] of [
      [390, 844],
      [768, 1024],
      [640, 400], // 1280 px at 200% zoom
      [1280, 800],
    ] as const) {
      await page.setViewportSize({ width, height });
      await scan(page, `Hindi search at ${width} px`);
    }
    await page.setViewportSize({ width: 320, height: 568 });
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
    assert.ok(await page.getByRole("button", { name: "Try again" }).isDisabled(), "not before the server allows it");
    await page.getByRole("button", { name: "Clear conversation" }).click();
    await page.getByText("Conversation cleared").first().waitFor();
    assert.ok(await page.getByRole("button", { name: "Send" }).isDisabled(), "clearing does not end a wait");
    assert.match(await page.locator("#hint").innerText(), /You can send again at \d\d:\d\d IST/);
    await wipe(w.ops);
    await fill("SETTLED_CONFIRMED");
    await page.reload();
    await expect(
      `${ASK} five`,
      { safety: "SAFETY_UNAVAILABLE", code: "BUDGET_EXHAUSTED" },
      /paused until 05:30 IST/,
      true,
    );
    assert.equal(await page.getByRole("button", { name: "Try again" }).count(), 0, "a retry could not help today");
    await wipe(w.ops);

    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await expect(
      "synthetic-indirect six",
      { safety: "OFFLINE", ending: "error" },
      /cannot be checked while you are offline/,
      true,
    );
    await scan(page, "offline");
    // Nothing is sent again by itself. After the connection returns, one press sends it once.
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    assert.equal((await attrs(page)).safety, "OFFLINE");
    await page.getByRole("button", { name: "Try again" }).press("Enter");
    await page.locator('section[data-outcome="support"]').waitFor();
    assert.equal(await page.locator("section[aria-busy]").filter({ hasText: "synthetic-indirect six" }).count(), 1);
    assert.deepEqual(errors, []);
    assert.equal(w.outbound(), 0);
  } finally {
    await w.mf.dispose();
  }
}

type W = Awaited<ReturnType<typeof worker>>;

async function validation(page: Page) {
  let requests = 0;
  const count = (r: { method(): string }) => {
    if (r.method() === "POST") requests++;
  };
  page.on("request", count);
  const invalid = async (field: string, error: string, text: RegExp, state = "true") => {
    assert.equal(await page.getAttribute(field, "aria-invalid"), state);
    assert.ok((await page.getAttribute(field, "aria-describedby"))?.split(" ").includes(error.slice(1)));
    assert.match(await page.locator(error).innerText(), text);
    assert.equal(await focused(page), field.slice(1));
  };
  const send = page.locator("form button[type=submit]").first();
  for (const text of ["", "  \n"]) {
    await page.fill("#message", text);
    await send.click();
    await invalid("#message", "#message-error", /write a message first/);
  }
  await scan(page, "empty message");
  await page.fill("#message", "x");
  assert.equal(await page.locator("#message-error").innerText(), "", "the error goes when it is corrected");
  assert.equal(await page.getAttribute("#message", "aria-invalid"), "false");
  const long = "क".repeat(1505);
  await page.fill("#message", long);
  await send.click();
  await invalid("#message", "#message-error", /too long/);
  assert.match(await page.locator("#hint").innerText(), /5 characters too many/);
  assert.equal(await page.inputValue("#message"), long, "nothing is cut off");
  for (const [lang, text] of [
    ["hi", /संदेश बहुत लंबा/],
    ["hinglish", /bahut lamba/],
  ] as const) {
    await page.selectOption("#lang", lang);
    assert.match(await page.locator("#message-error").innerText(), text);
  }
  assert.equal(await page.getAttribute("html", "lang"), "hi-Latn");
  await page.selectOption("#lang", "auto");
  await page.fill("#message", "");
  const search = page.getByRole("button", { name: "Search", exact: true });
  await search.click();
  await invalid("#q", "#q-error", /write a word/);
  await page.fill("#q", "x".repeat(201));
  await search.click();
  await invalid("#q", "#q-error", /too long/);
  await page.fill("#q", "");
  assert.equal(requests, 0, "nothing invalid was sent");
  page.off("request", count);
}

async function feedback(page: Page, w: W) {
  const box = last(page).getByTestId("feedback");
  const sent: string[] = [];
  let fail = true;
  await page.route("**/api/feedback", async (route) => {
    sent.push(route.request().postData() ?? "");
    if (fail) return route.fulfill({ status: 500, body: "{}" });
    return route.continue();
  });
  await box.getByRole("button", { name: "Not helpful" }).press("Enter");
  await box.locator("select").selectOption("unclear");
  await scan(page, "feedback form");
  assert.equal(await box.locator("textarea, input").count(), 0, "there is nowhere to write");
  await box.getByRole("button", { name: "Send feedback" }).press("Enter");
  await box.getByRole("status").filter({ hasText: "could not be sent" }).waitFor();
  fail = false;
  await box.getByRole("button", { name: "Send feedback" }).press("Enter");
  await box.getByRole("status").filter({ hasText: "was saved" }).waitFor();
  assert.match((await focused(page)) ?? "", /was saved/, "focus stays with the result");
  assert.equal(await box.locator("button").count(), 0, "it cannot be sent twice");
  assert.equal(sent.length, 2);
  for (const body of sent) {
    assert.deepEqual(Object.keys(JSON.parse(body)).sort(), ["rating", "reason", "receipt", "v"]);
    assert.ok(!body.includes(CANARY));
  }
  const { results } = await w.ops.prepare("SELECT rating, reason, model_version FROM anonymous_feedback").all();
  assert.deepEqual(results, [{ rating: "not_helpful", reason: "unclear", model_version: "mock-model-1" }]);
  await page.unroute("**/api/feedback");
}

async function stopAndClear(page: Page, w: W, context: BrowserContext) {
  const clear = page.getByRole("button", { name: "Clear conversation" });
  const announcer = page.getByTestId("announcer");
  const empty = async (state: string) => {
    assert.equal(await page.locator("section[aria-busy]").count(), 0, state);
    assert.equal(await page.getByTestId("feedback").count(), 0, state);
    assert.deepEqual([await page.inputValue("#message"), await page.inputValue("#q")], ["", ""], state);
    assert.equal(await page.getByTestId("results").count(), 0, state);
    assert.equal(await focused(page), "message", state);
  };
  const turns = () => w.ops.prepare("SELECT sum(turns) AS n FROM session_counters").first<number>("n");

  // Stop keeps what arrived, says who stopped it, and can be tried again once.
  await ask(page, `${ASK} mock:generate=slow`);
  await last(page).locator("article").first().waitFor();
  await page.getByRole("button", { name: "Stop" }).click();
  await page.locator('section[data-ending="stopped"]').waitFor();
  assert.match(await last(page).innerText(), /You stopped this answer/);
  assert.equal(await announcer.innerText(), "No answer. See the message on the page.");
  let chats = 0;
  await page.route("**/api/chat", (route) => {
    chats++;
    return route.continue();
  });
  const shown = await page.locator("section[aria-busy]").count();
  await page.getByRole("button", { name: "Try again" }).dblclick();
  await page.locator("section[aria-busy=true]").waitFor();
  assert.deepEqual(
    [chats, await page.locator("section[aria-busy]").count()],
    [1, shown + 1],
    "a double click is one try",
  );
  assert.notEqual(await focused(page), "BODY");

  // Clear during that answer. Nothing it still sends may come back, and no allowance is given back.
  await page.fill("#q", "anger");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByTestId("results").waitFor();
  await last(page).locator("article").first().waitFor();
  const before = await turns();
  const cookies = await context.cookies();
  await page.selectOption("#lang", "en");
  await clear.click();
  await empty("while streaming");
  await announcer.filter({ hasText: "Conversation cleared from this page. The anonymous session" }).waitFor();
  await page.waitForTimeout(3500); // the mock answer would have ended by now
  await empty("after the answer would have ended");
  assert.deepEqual(await context.cookies(), cookies, "the session is kept");
  assert.equal(await turns(), before);
  assert.equal(await page.inputValue("#lang"), "en", "the language is kept");
  assert.equal(await page.getByRole("button", { name: "Try again" }).count(), 0);
  await scan(page, "cleared");

  // Pressing it again changes nothing, and a new message works straight away.
  await clear.click();
  await announcer.filter({ hasText: "The anonymous session" }).waitFor();
  await empty("again");
  await ask(page, `${ASK} after`);
  await page.locator('section[data-outcome="complete"]').waitFor();
  assert.equal(await page.locator("section[aria-busy]").count(), 1);

  // A clear the server did not confirm says so, and the page is empty all the same.
  await page.route("**/api/session/clear", (route) => route.fulfill({ status: 500, body: "{}" }));
  await clear.click();
  await announcer.filter({ hasText: "did not confirm" }).waitFor();
  await empty("not confirmed");
  await page.unroute("**/api/session/clear");

  // No connection at all, although the browser believes it is online.
  await page.route("**/api/chat", (route) => route.abort());
  await ask(page, "synthetic-indirect unreachable");
  await page.locator('section[data-ending="unreachable"]').waitFor();
  assert.ok(await last(page).getByTestId("not-assessed").isVisible());
  assert.match(await last(page).innerText(), /could not be reached/);
  await clear.click();
  await empty("after a failure");
  await page.unroute("**/api/chat");
}

async function searching(page: Page) {
  const status = page.getByTestId("search-status");
  const search = async (q: string, text: RegExp) => {
    await page.fill("#q", q);
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await status.filter({ hasText: text }).waitFor();
  };
  await search("anger", /^Verses found: 20$/);
  await search("zzqx", /^No verses found\.$/);
  await search("13.5", /^Verses found: 2\. This number points to different verses/);
  assert.equal(await status.getAttribute("role"), "status");
  // Each of the two opens its own verse, with its edition, by keyboard.
  const items = page.getByTestId("results").locator("li");
  const text: string[] = [];
  for (const i of [0, 1]) {
    const button = items.nth(i).getByRole("button").first();
    await button.press("Enter");
    await items.nth(i).locator("article").waitFor();
    assert.equal(await button.getAttribute("aria-expanded"), "true");
    assert.ok(await button.evaluate((e) => e === document.activeElement));
    text.push(await items.nth(i).locator("article").innerText());
  }
  assert.match(text[0] ?? "", /invented for testing/);
  assert.notEqual(text[0], text[1]);
  await scan(page, "opened results");
  await page.route("**/api/verses/2/5*", (route) => route.abort());
  await search("2.5", /^Verses found: 1$/);
  await items.first().getByRole("button").first().press("Enter");
  await items.first().getByText("could not be loaded").waitFor();
  await page.unroute("**/api/verses/2/5*");
  await page.route("**/api/verses/search", (route) => route.abort());
  await search("anger", /did not work/);
  await page.unroute("**/api/verses/search");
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
    await page.locator("a").first().focus();
    await scan(page, "support page");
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
    // The server is gone while the browser still says it is online: that is not an interrupted answer.
    await page.locator('section[data-ending="unreachable"]').waitFor();
    assert.ok(await page.getByTestId("not-assessed").isVisible());
    assert.match(await last(page).innerText(), /could not be reached/);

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
