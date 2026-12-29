// The pages as the deployed Worker serves them. The asset server below follows Cloudflare's default "auto-trailing-slash"
// rule: support.html is served at /support, and /support.html is answered with a redirect.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import worker, { type WorkerEnv } from "../../src/worker/index.js";
import { applySecurityHeaders } from "../../src/worker/security.js";
import { ORIGIN } from "../support/app.js";

const page = (name: string) => readFileSync(resolve(process.cwd(), "web", name), "utf8");
const files: Record<string, string> = { "/": page("index.html"), "/support": page("support.html") };

const ASSETS = {
  fetch: async (req: Request) => {
    const path = new URL(req.url).pathname;
    if (path.endsWith(".html")) {
      return new Response(null, { status: 307, headers: { Location: path.replace(/(index)?\.html$/, "") } });
    }
    return path in files
      ? new Response(files[path], { headers: { "Content-Type": "text/html; charset=utf-8" } })
      : new Response(null, { status: 404 });
  },
};
const env = { ASSETS, CORPUS_DB: {}, OPS_DB: {} } as unknown as WorkerEnv;
const get = (path: string) => worker.fetch(new Request(ORIGIN + path), env, { waitUntil: () => {} } as unknown as ExecutionContext);

describe("Pages of the deployed Worker", () => {
  it("serves the helpline page at /support, without a redirect", async () => {
    const res = await get("/support");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("tel:14416");
  });

  // Cloudflare serves pages without asking the Worker, so the headers have to be in web/public/_headers as well.
  it("lists the Worker's security headers for the pages Cloudflare serves itself", () => {
    const [rule, ...lines] = page("public/_headers").split("\n").filter((l) => l && !l.startsWith("#"));
    expect(rule).toBe("/*");
    const listed = new Headers(lines.map((l) => l.trim().split(/: (.*)/s, 2) as [string, string]));

    const fromWorker = new Headers();
    applySecurityHeaders(fromWorker, "r_test");
    fromWorker.delete("X-Request-Id");
    fromWorker.delete("Cache-Control");
    expect([...listed]).toEqual([...fromWorker]);
  });
});
