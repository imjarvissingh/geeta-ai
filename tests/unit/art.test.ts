// The paintings (ADR-030): Krishna is never cut, whatever the shape of the screen.
import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ORDER, PAINTINGS, paintingAt, place, STARTS } from "../../web/src/art.js";
import { openPage } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

describe("Paintings", () => {
  it.each(ORDER.flatMap((name) => [[name, false] as const, [name, true] as const]))("keeps Krishna whole in every frame (%s, near: %s)", (name, near) => {
    const p = PAINTINGS[name];
    const cut: string[] = [];
    for (let w = 280; w <= 1_600; w += 20) {
      for (let h = 140; h <= 1_500; h += 20) {
        const at = place(name, near, w, h);
        const high = at.width * p.tall;
        const [left, top, right, bottom] = p.krishna;
        if (at.left + left * at.width < -1 || at.top + top * high < -1 || at.left + right * at.width > w + 1 || at.top + bottom * high > h + 1) cut.push(`${w}x${h}`);
      }
    }
    expect(cut).toEqual([]);
  });

  it("fills an upright frame from edge to edge", () => {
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

  it("follows the day by the reader's own clock, and the early script knows the same hours", () => {
    const at = (hour: number) => paintingAt(new Date(2027, 0, 4, hour, 30));
    expect([4, 5, 10, 11, 15, 16, 19, 20, 23, 0].map(at)).toEqual(["ocean", "mountain", "mountain", "flute", "flute", "storm", "storm", "ocean", "ocean", "ocean"]);
    const early = readFileSync("web/public/settle.js", "utf8");
    const list = (words: string[] | number[]) => JSON.stringify(words).replaceAll(",", ", ");
    expect(early).toContain(`var order = ${list(ORDER)};`);
    expect(early).toContain(`var starts = ${list(STARTS)};`);
  });

  it("hangs whole under today's verse, with its story, its credit and the museum's page", async () => {
    const page = await openPage(async () => Response.json({ concepts: [] }), { saved: { geeta_ai_reading_v1: '{"lang":"en","art":"flute"}' } });
    await page.go("today");
    const home = page.$("today-art");
    expect(home.textContent).toContain("Krishna Fluting");
    expect(home.textContent).toContain("The Cleveland Museum of Art");
    // Its own shape, so nothing is cut and nothing jumps when it comes.
    const img = home.all("img")[0]! as unknown as { width: number; height: number; alt: string };
    expect(img.height / img.width).toBeCloseTo(PAINTINGS.flute.tall, 2);
    expect(img.alt).toContain("Krishna");
    const css = readFileSync("web/src/styles.css", "utf8");
    expect(css).toMatch(/\.today-art img \{[^}]*width: 100%; height: auto;/);
    expect(/\.today-art img \{[^}]*\}/.exec(css)![0]).not.toMatch(/object-fit|aspect-ratio|filter|opacity/);
  });
});
