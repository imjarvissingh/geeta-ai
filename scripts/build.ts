/** Builds the web app and both Worker entries into dist/. Nothing here can deploy. */
import { build } from "vite";

const root = new URL("..", import.meta.url).pathname;
export async function buildWeb(watch = false) {
  await build({ configFile: `${root}vite.config.ts`, logLevel: "warn", build: watch ? { watch: {} } : {} });
}
export async function buildWorker(entry: "local" | "index") {
  await build({
    configFile: false,
    root,
    logLevel: "warn",
    publicDir: false,
    ssr: { target: "webworker", noExternal: true },
    build: {
      ssr: `src/worker/${entry}.ts`,
      outDir: `dist/worker-${entry === "index" ? "release" : "local"}`,
      emptyOutDir: true,
      target: "es2024",
      minify: false,
      rolldownOptions: { output: { entryFileNames: "worker.js", codeSplitting: false } },
    },
  });
}
if (import.meta.main) await Promise.all([buildWeb(), buildWorker("local"), buildWorker("index")]);
