// The frame of the painting, as styles.css works out for each kind of screen. A rule for phones once won on computers too
// and left the painting a third of its height after a question.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ORDER, PAINTINGS, place } from "../../web/src/art.js";

interface Rule {
  media: string;
  selector: string;
  set: Record<string, string>;
}

/** Every rule of the style sheet in order, one for each selector. Written for this file's plain CSS: only @media nests. */
function rules(css: string, media = ""): Rule[] {
  const found: Rule[] = [];
  let at = 0;
  while (at < css.length) {
    const open = css.indexOf("{", at);
    if (open < 0) break;
    let end = open + 1;
    for (let depth = 1; depth; end++) depth += css[end] === "{" ? 1 : css[end] === "}" ? -1 : 0;
    const head = css.slice(at, open).trim();
    const body = css.slice(open + 1, end - 1);
    at = end;
    if (head.startsWith("@media")) found.push(...rules(body, head));
    else if (!head.startsWith("@")) {
      const set = Object.fromEntries(body.split(";").filter((d) => d.includes(":")).map((d) => [d.slice(0, d.indexOf(":")).trim(), d.slice(d.indexOf(":") + 1).trim()]));
      for (const selector of head.split(/,(?![^(]*\))/)) found.push({ media, selector: selector.trim(), set });
    }
  }
  return found;
}
const SHEET = rules(readFileSync("web/src/styles.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, ""));
const WIDE = "(min-width: 60rem), (min-width: 36rem)";

/** What the style sheet gives `.art` or `.sheet`, right under a body in this state. */
function given(target: "art" | "sheet" | "lotus", body: Record<string, string>, wide: boolean, property: string): string | undefined {
  const bodyFits = (part: string) =>
    part.replace(/^body/, "").replace(/:where\(([^)]*)\)/g, "$1").replace(/\[data-([a-z]+)="([^"]*)"\]/g, (all, k: string, v: string) => (body[k] === v ? "" : all)).replace(/\[data-([a-z]+)\]/g, (all, k: string) => (k in body ? "" : all)) === "";
  const weight = (selector: string) => {
    const counted = selector.replace(/:where\([^)]*\)/g, "");
    return (counted.match(/\.[\w-]+|\[[^\]]+\]/g)?.length ?? 0) * 100 + (/\bbody\b/.test(counted) ? 1 : 0);
  };
  let best = -1;
  let value: string | undefined;
  for (const rule of SHEET) {
    if (!(property in rule.set) || (rule.media && !(wide && rule.media.includes(WIDE)))) continue;
    const parts = rule.selector.split(/\s*>\s*|\s+/);
    if (parts.length > 2 || parts.at(-1) !== `.${target}` || (parts.length === 2 && !bodyFits(parts[0]!))) continue;
    if (weight(rule.selector) < best) continue;
    best = weight(rule.selector);
    value = rule.set[property];
  }
  return value;
}

const STATES = ["start", "talk"].flatMap((stage) => ["full", "band", "none"].flatMap((frame) => ["ask", "read", "today"].map((view) => ({ view, stage, frame }))));

describe("The painting beside the words, on a computer or a phone on its side", () => {
  it.each(STATES)("keeps the frame height and shows only the active artwork ($view, $stage, $frame)", (body) => {
    expect(given("art", body, true, "height")).toBe("100svh");
    expect(given("art", body, true, "min-height")).toBe("0");
    const opening = body.frame === "full";
    expect(given("art", body, true, "display")).toBe(opening ? "none" : "block");
    expect(given("lotus", body, true, "display")).toBe(opening ? "block" : "none");
    expect(given("sheet", body, true, "min-height")).toBe("100svh");
  });

  it("keeps Krishna whole and leaves no empty strip, for all four paintings", () => {
    // Laptops, desktops, tablets on their side, and phones on their side, with the browser's own bars taken off.
    const screens = [[1024, 698], [1180, 750], [1280, 617], [1290, 617], [1366, 650], [1440, 789], [1536, 730], [1920, 969], [2560, 1329], [3440, 1329], [3840, 2009], [667, 331], [812, 343], [932, 398]];
    for (const [w, high] of screens) for (const name of ORDER) for (const near of [false, true]) {
      const wide = w! * 0.46;
      const p = PAINTINGS[name];
      const at = place(name, near, wide, high!);
      const [left, top, right, bottom] = p.krishna;
      const tall = at.width * p.tall;
      const label = `${name} ${w}x${high} near:${near}`;
      expect(Math.min(at.left + left * at.width, at.top + top * tall), label).toBeGreaterThanOrEqual(-1);
      expect(at.left + right * at.width, label).toBeLessThanOrEqual(wide + 1);
      expect(at.top + bottom * tall, label).toBeLessThanOrEqual(high! + 1);
      expect(at.top + tall, `${label}: painting ends above the frame's foot`).toBeGreaterThanOrEqual(high! - 1);
    }
  });
});

describe("The painting above the words, on a phone", () => {
  it("still gives room to the answer after a question", () => {
    const talk = { view: "ask", stage: "talk", frame: "band" };
    expect(given("art", talk, false, "height")).toBe("clamp(30svh, 100svh - 24rem, 44svh)");
    expect(given("sheet", talk, false, "min-height")).toBe("70svh");
    expect(given("art", { ...talk, stage: "start" }, false, "height")).toBe("44svh");
    expect(given("sheet", { ...talk, stage: "start" }, false, "min-height")).toBe("56svh");
  });
});
