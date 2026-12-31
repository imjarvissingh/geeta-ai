import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { say } from "../../web/src/copy.js";

it("associates the processor and privacy reminder with the question in each language (PRV-07)", () => {
  const html = readFileSync("web/index.html", "utf8");
  expect(html).toMatch(/<textarea[^>]*aria-describedby="[^"]*ai-line/);
  expect(html).toMatch(/id="ai-line"[^>]*data-t="aiLine(Voice)?"/);
  // Both voices carry the reminder: Krishna's is the one a new reader sees first.
  for (const [key, lang] of (["aiLine", "aiLineVoice"] as const).flatMap((k) => (["en", "hi", "hinglish"] as const).map((l) => [k, l] as const))) {
    const line = say(key, lang);
    expect(line).toContain("Cloudflare Workers AI");
    expect(line).toMatch(/phone number|फ़ोन नंबर/);
    expect(line).toMatch(/Krishna|श्रीकृष्ण/);
  }
});
