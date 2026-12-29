// Geeta AI — Local Development HTTP Server wrapping the exact Worker router
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../data/sqlite-adapter.js";
import { buildCorpusDatabase, initOperationsDatabase } from "../data/corpus-builder.js";
import { CorpusRepository } from "../data/corpus-repo.js";
import { OperationsRepository } from "../data/ops-repo.js";
import { HealthRepository } from "../data/health-repo.js";
import { LocalMockVectorIndex } from "../retrieval/vector-port.js";
import { MockAIProvider } from "../ai/provider-port.js";
import { LocalMockTurnstileVerifier } from "../worker/chat-orchestrator.js";
import { routeRequest } from "../worker/router.js";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

export async function startLocalServer(port = Number(process.env.PORT ?? 8787)) {
  const root = process.cwd();
  const corpusDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  const opsDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await buildCorpusDatabase(corpusDb, undefined, { applyReadOnlyTriggers: true, migrationsRoot: root });
  await initOperationsDatabase(opsDb, root);

  const corpus = new CorpusRepository(corpusDb);
  const ops = new OperationsRepository(opsDb);
  const health = new HealthRepository(opsDb);
  const chunks = await corpus.getAllChunks();
  const vectorIndex = new LocalMockVectorIndex("geeta-synthetic-v1-mock-bge-m3-1024-v1", chunks);
  const ai = new MockAIProvider();
  const turnstile = new LocalMockTurnstileVerifier();
  const webDistDir = resolve(root, "dist/web");

  const server = createServer(async (req, res) => {
    const host = req.headers.host ?? `127.0.0.1:${port}`;
    const url = new URL(req.url ?? "/", `http://${host}`);

    const chunksBuf: Buffer[] = [];
    for await (const c of req) chunksBuf.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    const bodyBuf = Buffer.concat(chunksBuf);

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) v.forEach((val) => headers.append(k, val));
      else if (v !== undefined) headers.set(k, v);
    }

    const webReq = new Request(url.toString(), {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : bodyBuf,
    });

    const webRes = await routeRequest(webReq, {
      corpus,
      ops,
      health,
      ai,
      vectorIndex,
      turnstile,
      sessionSecret: "local-dev-ephemeral-secret",
      pricingConfig: { modelVersion: ai.modelVersion, reasoningBilling: "none" },
      serveStatic: async (sReq) => {
        const p = new URL(sReq.url).pathname;
        const rel = p === "/" ? "index.html" : p === "/support" ? "support.html" : p.replace(/^\/+/, "");
        const filePath = resolve(webDistDir, rel);
        if (!filePath.startsWith(webDistDir) || !existsSync(filePath)) return null;
        const bytes = readFileSync(filePath);
        const ct = MIME[extname(filePath)] ?? "application/octet-stream";
        return new Response(bytes, { status: 200, headers: { "Content-Type": ct } });
      },
    });

    res.statusCode = webRes.status;
    webRes.headers.forEach((val, key) => {
      if (key.toLowerCase() === "set-cookie") {
        // In local http:// dev, strip Secure so browsers can test cookies on http://127.0.0.1 if needed
        res.appendHeader(key, val);
      } else {
        res.setHeader(key, val);
      }
    });

    if (!webRes.body) {
      res.end();
      return;
    }
    const reader = webRes.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) res.write(value);
    }
    res.end();
  });

  await new Promise<void>((resolveListen) => server.listen(port, "127.0.0.1", resolveListen));
  return {
    server,
    port,
    close: () =>
      new Promise<void>((resolveClose) => {
        server.close(() => {
          corpusDb.close();
          opsDb.close();
          resolveClose();
        });
      }),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startLocalServer().then(({ port }) => {
    console.log(`Geeta AI local server running at http://127.0.0.1:${port} (synthetic corpus + mock providers)`);
  });
}
