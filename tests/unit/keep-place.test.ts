import { describe, expect, it } from "vitest";
import { keepPlace } from "../../web/src/keep-place.js";

/** Blocks one under another. A number is a paragraph of that height. */
type Page = number | Page[];
type Node = { children: Node[]; getBoundingClientRect: () => { top: number; height: number } };
const tall = (p: Page): number => (typeof p === "number" ? p : p.reduce<number>((sum, kid) => sum + tall(kid), 0));
function draw(p: Page, top = 0): Node {
  let y = top;
  const children = typeof p === "number" ? [] : p.map((kid) => { const node = draw(kid, y); y += tall(kid); return node; });
  return { children, getBoundingClientRect: () => ({ top, height: tall(p) }) };
}
/** The page before, scrolled by `y`, and then drawn again in another language. Where on the new page is the reading line? */
function change(before: Page, after: Page, y: number): number {
  const view = draw(before, -y);
  const moved = keepPlace(view as unknown as Element, 200);
  Object.assign(view, draw(after, -y));
  return y + moved() + 200;
}

describe("The place on the page when the language changes", () => {
  it("keeps the same paragraph at the reading line when the words above grow", () => {
    // 2000 px of talk above; the line stands halfway in the third part.
    expect(change([[1000], [1000], [400, 400], 900], [[1300], [1250], [400, 400], 900], 2000 + 600 - 200)).toBe(2550 + 600);
  });
  it("keeps to the verse when its parts come in another order", () => {
    expect(change([500, [100, 300], 900], [700, [100, 200, 100, 400], 900], 500 + 200 - 200)).toBe(700 + 400);
  });
  it("passes over what is hidden, and stays when there is nothing below", () => {
    expect(change([0, 600, 0, 600], [0, 800, 0, 600], 900 - 200)).toBe(800 + 300);
    expect(change([100], [150], 0)).toBe(200);
  });
});
