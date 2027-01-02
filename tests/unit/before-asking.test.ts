import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { say } from "../../web/src/copy.js";

it("associates the processor and privacy reminder with the question in each language (PRV-07)", () => {
  const html = readFileSync("web/index.html", "utf8");
  expect(html).toMatch(/<textarea[^>]*aria-describedby="[^"]*ai-line/);
  expect(html).toMatch(/id="ai-line"[^>]*data-t="aiLine"/);
  for (const lang of ["en", "hi", "hinglish"] as const) {
    const line = say("aiLine", lang);
    expect(line).toContain("Cloudflare Workers AI");
    expect(line).toMatch(/phone number|फ़ोन नंबर/);
    expect(line).toMatch(/Krishna|श्रीकृष्ण/);
  }
});
