// Builds the page for the shared test copy: same app, plus a banner. TEST_CHAT=on brings the chat box back.
import { resolve } from "node:path";
import { mergeConfig, type Plugin } from "vite";
import base from "../vite.config.js";

const chatOn = process.env.TEST_CHAT === "on";
const siteKey = process.env.TEST_TURNSTILE_SITE_KEY ?? "";
if (chatOn && !siteKey) throw new Error("TEST_CHAT=on needs TEST_TURNSTILE_SITE_KEY (the live key refuses other addresses)");

const banner = `<div role="note" class="test-banner"><strong>Test version.</strong> Not the real Geeta AI. <span lang="hi">यह सिर्फ़ जाँच के लिए है।</span></div>`;
const chatNote = `<div class="warning-box" role="note"><strong>AI chat is switched off here for now.</strong> It comes on once the new safety check passes its tests. Verse Browser and Topics work.</div>`;
const css = `<style>
.test-banner{background:#8a1c1c;color:#fff;text-align:center;padding:.5rem .75rem;font-size:.9rem}
${chatOn ? "" : ".starter-prompts,#chat-form{display:none!important}"}
</style>`;

function swap(html: string, from: string | RegExp, to: string): string {
  const out = html.replace(from, () => to);
  if (out === html) throw new Error(`Test copy: the page changed, nothing matches ${from}`);
  return out;
}

const testPage: Plugin = {
  name: "geeta-test-copy",
  transformIndexHtml: {
    order: "pre",
    handler(html, ctx) {
      let out = swap(html, "</head>", `<meta name="robots" content="noindex, nofollow, noarchive" />${css}</head>`);
      out = swap(out, /(?<=<body[^>]*>)/, banner);
      out = swap(out, /<title>/, "<title>TEST · ");
      if (!ctx.path.endsWith("index.html")) return out;
      if (chatOn) return swap(out, /data-sitekey="[^"]+"/, `data-sitekey="${siteKey}"`);
      out = swap(out, /<script src="https:\/\/challenges\.cloudflare\.com[^>]*><\/script>/, "");
      out = swap(out, /<div class="cf-turnstile"[^>]*><\/div>/, "");
      return swap(out, '<div id="chat-feed"', `${chatNote}<div id="chat-feed"`);
    },
  },
};

export default mergeConfig(base, {
  plugins: [testPage],
  build: { outDir: resolve(__dirname, "built/web") },
});
