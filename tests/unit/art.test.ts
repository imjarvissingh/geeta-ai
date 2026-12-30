// The paintings (ADR-030): Krishna is never cut, whatever the shape of the screen.
import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LIGHT, ORDER, PAINTINGS, paintingAt, place, placeAt, STARTS } from "../../web/src/art.js";
import { openPage } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

/** The slow drift in styles.css makes a painting this much larger, round the point it is held by. */
const DRIFT = 1.05;

describe("Paintings", () => {
  it.each(ORDER.flatMap((name) => [[name, false] as const, [name, true] as const]))("keeps Krishna whole in every frame (%s, near: %s)", (name, near) => {
    const p = PAINTINGS[name];
    const cut: string[] = [];
    for (let w = 280; w <= 1_600; w += 20) {
      for (let h = 140; h <= 1_500; h += 20) {
        const at = place(name, near, w, h);
        const high = at.width * p.tall;
        for (const drift of [1, DRIFT]) {
          const x = (share: number) => at.left + at.width * (p.whole.x + (share - p.whole.x) * drift);
          const y = (share: number) => at.top + high * (p.whole.y + (share - p.whole.y) * drift);
          const [left, top, right, bottom] = p.krishna;
          if (x(left) < -1 || y(top) < -1 || x(right) > w + 1 || y(bottom) > h + 1) cut.push(`${w}x${h} at ${drift}`);
        }
      }
    }
    expect(cut).toEqual([]);
  });

  it("fills the opening screen of an ordinary phone from edge to edge", () => {
    for (const name of ORDER) for (const [w, h] of [[360, 460], [390, 540], [430, 640]] as const) {
      const at = place(name, false, w, h);
      expect(at.width, `${name} ${w}x${h}`).toBeGreaterThanOrEqual(w);
      expect(at.left).toBeLessThanOrEqual(0);
    }
  });

  it("has every file it asks for, and a licence record for each painting", () => {
    const record = readFileSync("web/public/art/README.md", "utf8");
    for (const name of ORDER) {
      for (const w of PAINTINGS[name].widths) for (const kind of ["avif", "webp"]) expect(existsSync(`web/public/art/${name}-${w}.${kind}`), `${name}-${w}.${kind}`).toBe(true);
      expect(record).toContain(PAINTINGS[name].page);
    }
  });

  it("keeps Krishna whole on the way from far to near too", () => {
    for (const name of ORDER) for (const [w, h] of [[360, 160], [360, 282], [390, 343], [390, 500], [430, 640], [593, 617], [883, 969]] as const) for (const close of [0.15, 0.3, 0.55, 0.6, 0.8]) {
      const at = placeAt(name, close, w, h);
      const [left, top, right, bottom] = PAINTINGS[name].krishna;
      const high = at.width * PAINTINGS[name].tall;
      const label = `${name} ${w}x${h} ${close}`;
      expect(Math.min(at.left + left * at.width, at.top + top * high), label).toBeGreaterThanOrEqual(-1);
      expect(at.left + right * at.width, label).toBeLessThanOrEqual(w + 1);
      expect(at.top + bottom * high, label).toBeLessThanOrEqual(h + 1);
    }
  });

  it("follows the day by the reader's own clock, and the early script knows the same hours", () => {
    const at = (hour: number) => paintingAt(new Date(2027, 0, 4, hour, 30));
    expect([4, 5, 10, 11, 15, 16, 19, 20, 23, 0].map(at)).toEqual(["ocean", "mountain", "mountain", "flute", "flute", "storm", "storm", "ocean", "ocean", "ocean"]);
    const early = readFileSync("web/public/settle.js", "utf8");
    const list = (words: string[] | number[]) => JSON.stringify(words).replaceAll(",", ", ");
    expect(early).toContain(`var order = ${list(ORDER)};`);
    expect(early).toContain(`var starts = ${list(STARTS)};`);
    expect(early).toContain(`var light = ${list(LIGHT)};`);
  });

  it("credits the painting on the screen, with the museum's page", async () => {
    const page = await openPage(async () => Response.json({ concepts: [] }), { saved: { geeta_ai_reading_v1: '{"lang":"en","art":"flute"}' } });
    await page.go("read");
    expect(page.$("art-credit").textContent).toContain("Krishna Fluting");
    expect(page.$("art-credit").textContent).toContain("The Cleveland Museum of Art");
  });
});
