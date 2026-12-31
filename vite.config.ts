import { defineConfig, type Plugin } from "vite";
import { resolve } from "node:path";

/**
 * Puts the style sheet inside each page. Just after a release a page can come from the old version and ask for a style sheet
 * that is gone, or the other way round, and it then stood there without its design. Now the two always arrive together, and
 * the first screen waits for one answer less.
 */
function stylesInThePage(): Plugin {
  return {
    name: "styles-in-the-page",
    enforce: "post",
    apply: "build",
    generateBundle(_, bundle) {
      for (const page of Object.values(bundle)) {
        if (page.type !== "asset" || !page.fileName.endsWith(".html")) continue;
        page.source = String(page.source).replace(/<link rel="stylesheet"[^>]*href="[^"]*?(assets\/[^"]+\.css)"[^>]*>/g, (all, name: string) => {
          const sheet = bundle[name];
          return sheet?.type === "asset" ? `<style>${String(sheet.source).trim()}</style>` : all;
        });
      }
      for (const name of Object.keys(bundle)) if (name.endsWith(".css")) delete bundle[name];
    },
  };
}

export default defineConfig({
  plugins: [stylesInThePage()],
  root: resolve(__dirname, "web"),
  publicDir: resolve(__dirname, "web/public"),
  build: {
    outDir: resolve(__dirname, "dist/web"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "web/index.html"),
        support: resolve(__dirname, "web/support.html"),
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:8787",
    },
  },
});
