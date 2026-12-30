// The "This Hindi looks wrong" button: what is stored, what is refused, and what happens without its table.
import { describe, expect, it } from "vitest";
import { makeApp, ORIGIN } from "../support/app.js";
import { routeRequest } from "../../src/worker/router.js";
import { HealthRepository } from "../../src/data/health-repo.js";
import { withinAddressLimit } from "../../src/worker/live-config.js";

const REPORT = { v: 1, verse_id: "V0094", lang: "hi" };
const DAY = new Date().toISOString().slice(0, 10);

describe("POST /api/verses/report", () => {
  it("works without a chat session and keeps only the day, verse, language and a count", async () => {
    const { post, opsRaw } = await makeApp();
    for (let i = 0; i < 2; i++) {
      const res = await post("/api/verses/report", REPORT);
      expect(res.status).toBe(204);
      expect(res.headers.get("Set-Cookie")).toBeNull();
      expect(res.headers.get("Cache-Control")).toBe("no-store");
    }
    expect(opsRaw.prepare("SELECT * FROM hindi_reports").all().map((r) => ({ ...r }))).toEqual([
      { day_utc: DAY, verse_id: "V0094", lang: "hi", n: 2 },
    ]);
    expect(opsRaw.prepare("SELECT count(*) AS n FROM session_counters").get()!.n).toBe(0);
  });

  it("refuses free text, other languages and verses that do not exist", async () => {
    const { post, opsRaw } = await makeApp();
    for (const body of [
      { ...REPORT, note: "my name is" },
      { ...REPORT, lang: "en" },
      { ...REPORT, verse_id: "V9999" },
      { ...REPORT, verse_id: "call me on 98" },
      { ...REPORT, verse_id: 94 },
      { v: 1, lang: "hi" },
      [],
    ]) {
      expect((await post("/api/verses/report", body)).status, JSON.stringify(body)).toBe(400);
    }
    expect(opsRaw.prepare("SELECT count(*) AS n FROM hindi_reports").get()!.n).toBe(0);
  });

  it("says that a report is too long, as the other routes do", async () => {
    const { post } = await makeApp();
    const res = await post("/api/verses/report", { ...REPORT, note: "x".repeat(17_000) });
    expect(res.status).toBe(413);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("takes JSON only when the content type says JSON, with or without a charset", async () => {
    const { deps } = await makeApp();
    const status = async (type: string) =>
      (await routeRequest(new Request(`${ORIGIN}/api/verses/report`, { method: "POST", headers: { "Content-Type": type, Origin: ORIGIN }, body: JSON.stringify(REPORT) }), deps)).status;
    expect(await status("Application/JSON; charset=utf-8")).toBe(204);
    expect(await status("text/plain; note=application/json")).toBe(400);
    expect(await status("application/json-patch+json")).toBe(400);
  });

  it("stops counting a verse at 20 a day, so nobody can fill the database", async () => {
    const { post, opsRaw } = await makeApp();
    for (let i = 0; i < 25; i++) expect((await post("/api/verses/report", REPORT)).status).toBe(204);
    expect(opsRaw.prepare("SELECT n FROM hindi_reports").get()!.n).toBe(20);
  });

  it("refuses an address over its limit, and counts reports apart from chat", async () => {
    const asked: (string | undefined)[] = [];
    const { post, opsRaw } = await makeApp({ checkAddressLimit: (_req, purpose) => (asked.push(purpose), false) });
    expect((await post("/api/verses/report", REPORT)).status).toBe(429);
    expect(asked).toEqual(["report"]);
    expect(opsRaw.prepare("SELECT count(*) AS n FROM hindi_reports").get()!.n).toBe(0);

    const keys: string[] = [];
    const limiter = { limit: async ({ key }: { key: string }) => (keys.push(key), { success: true }) };
    const req = new Request("https://geeta.local/", { headers: { "CF-Connecting-IP": "203.0.113.7" } });
    await withinAddressLimit(req, limiter);
    await withinAddressLimit(req, limiter, "report");
    expect(keys).toEqual(["203.0.113.7", "report:203.0.113.7"]);
  });

  it("counts a failed report as \"other\", without the verse", async () => {
    const { post, deps, opsDb, opsRaw } = await makeApp();
    deps.health = new HealthRepository(opsDb);
    expect((await post("/api/verses/report", REPORT)).status).toBe(204);
    expect(opsRaw.prepare("SELECT count(*) AS n FROM failure_counts").get()!.n).toBe(0);
    opsRaw.exec("DROP TABLE hindi_reports");
    expect((await post("/api/verses/report", REPORT)).status).toBe(503);
    const rows = opsRaw.prepare("SELECT route, reason, provider_code, n FROM failure_counts").all().map((r) => ({ ...r }));
    expect(rows).toEqual([{ route: "other", reason: "UNAVAILABLE", provider_code: "", n: 1 }]);
    expect(opsRaw.prepare("SELECT count(*) AS n FROM daily_counts").get()!.n).toBe(0);
  });

  it("says it could not be saved when the table is not there, and leaves the rest working", async () => {
    const { post, opsRaw } = await makeApp();
    opsRaw.exec("DROP TABLE hindi_reports");
    const res = await post("/api/verses/report", REPORT);
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("UNAVAILABLE");
    expect((await post("/api/verses/search", { v: 1, q: "2.47" })).status).toBe(200);
  });
});
