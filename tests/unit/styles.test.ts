// The style sheet: letters that stand out, and the room each screen gives the lotus.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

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
/** How far apart two colours are, as WCAG counts it. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, blue] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

describe("Night and day", () => {
  const set = (selector: string) => SHEET.filter((r) => !r.media && r.selector === selector).reduce((all, r) => ({ ...all, ...r.set }), {} as Record<string, string>);
  it.each([["night", ":root"], ["night, shown beside the other", '[data-theme="dark"]'], ["day", '[data-theme="light"]']])("%s: every letter stands out from its panel, for eyes of sixty too", (_, selector) => {
    const own = { ...set(":root"), ...set(selector) };
    for (const ink of ["--ink", "--soft", "--tap", "--danger"]) expect(contrast(own["--panel"]!, own[ink]!), ink).toBeGreaterThanOrEqual(6);
  });
});

describe("The words of an answer, a chapter or a verse over the lotus, on a phone", () => {
  // The flower goes on moving behind the words. Only a veil of the panel's own colour stands between them, so the hardest
  // moment is the brightest thing in the scene behind it at night, and the darkest by day.
  const veil = parseInt(/--veil: (\d+)%/.exec(readFileSync("web/src/styles.css", "utf8"))![1]!, 10) / 100;
  const through = (panel: string, behind: string) =>
    `#${[1, 3, 5].map((i) => Math.round(parseInt(panel.slice(i, i + 2), 16) * veil + parseInt(behind.slice(i, i + 2), 16) * (1 - veil)).toString(16).padStart(2, "0")).join("")}`;
  const set = (selector: string) => Object.assign({}, ...SHEET.filter((r) => !r.media && r.selector === selector).map((r) => r.set)) as Record<string, string>;
  it.each([["night", 'body[data-place]', "#ffffff"], ["day", '[data-theme="light"] body[data-place]', "#000000"]])("can be read at every moment (%s)", (_, selector, behind) => {
    const own = { ...set(":root"), ...set(selector) };
    for (const ink of ["--ink", "--soft", "--tap"]) expect(contrast(through(own["--panel"]!, behind), own[ink]!), ink).toBeGreaterThanOrEqual(6);
  });
});

describe("The room each screen gives the lotus, on a phone", () => {
  const phone = SHEET.filter((r) => r.media.startsWith("@media (max-width: 850px) and (min-height: 34.01rem), "));
  const room = (selector: string) => phone.find((r) => r.selector === selector)?.set["--lotus"];
  it("is large on the opening, a band in the rooms, a strip in a chapter, and nothing beside the helplines", () => {
    expect(room("body[data-place]")).toBe("min(40svh, 90vw)");
    expect(room('body[data-place]:not([data-stage="start"])')).toBe("min(36svh, 84vw)");
    expect(room('body[data-place][data-stage="room"]')).toBe("min(29svh, 70vw)");
    expect(room('body[data-place][data-band="low"]')).toBe("4.4rem");
    expect(room('body[data-place="none"][data-stage]')).toBe("0rem");
  });
  it("lets the last of them win, since all but the first weigh the same", () => {
    const at = (selector: string) => phone.findIndex((r) => r.selector === selector && "--lotus" in r.set);
    expect(at('body[data-place]:not([data-stage="start"])')).toBeLessThan(at('body[data-place][data-stage="room"]'));
    expect(at('body[data-place][data-stage="room"]')).toBeLessThan(at('body[data-place][data-band="low"]'));
    expect(phone.filter((r) => "--lotus" in r.set).at(-1)!.selector).toBe('body[data-place="none"][data-stage]');
  });
});

describe("The box to tick, and the two controls", () => {
  const set = (selector: string) => Object.assign({}, ...SHEET.filter((r) => r.selector === selector).map((r) => r.set)) as Record<string, string>;
  it("gives Cloudflare's box its room before it is drawn, so that it comes onto the screen whole", () => {
    expect(set(".bot-check.wanted")["min-height"]).toBe("65px");
  });
  it("hides Sound and Pause where they would lie over the top line, and a tap there goes to Back", () => {
    expect(set("[data-past] .scene-controls:not(:focus-within)").opacity).toBe("0");
    expect(set("[data-past] .scene-controls:not(:focus-within) button")["pointer-events"]).toBe("none");
  });
});

describe("Five design rules (ADR-041)", () => {
  const files = ["styles.css", "language.css", "touch.css"].map((f) => readFileSync(`web/src/${f}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""));
  // What a person in danger sees is left as it was tested.
  const lines = files.join("\n").split("\n").filter((l) => !/\.support|\.call|soft-help|help-room/.test(l));
  const one = (selector: string) => Object.assign({}, ...SHEET.filter((r) => !r.media && r.selector === selector).map((r) => r.set)) as Record<string, string>;

  it("uses five sizes of letters, none under 15px, and only credits that small", () => {
    const named = [...lines.join("\n").matchAll(/--t-(\w+):/g)].map((m) => m[1]);
    expect(named).toEqual(["small", "body", "lead", "title", "hero"]);
    expect(parseFloat(one(":root")["--t-small"]!) * 18).toBeGreaterThanOrEqual(15);
    // The app's name on the first screen, and controls that must fit on one line, measure themselves by the screen.
    const loose = lines.filter((l) => /font-size: (?!var\(--t-)/.test(l) && !/^\s*(html|\.wordmark)|clamp\(18px|min\(var\(--t-hero\)|font-size: 18px/.test(l));
    expect(loose).toEqual([]);
    expect(SHEET.filter((r) => r.set["font-size"] === "var(--t-small)").map((r) => r.selector)).toEqual([".cred", ".overline"]);
  });

  it("keeps the room between things on the grid", () => {
    const off = lines.flatMap((l) => [...l.matchAll(/(?<![\w-])(?:margin(?:-top|-bottom|-left|-right|-block|-inline)?|(?:row-|column-)?gap): ([^;}]+)/g)].map((m) => m[1]!)).filter((v) => /[\d.]+rem/.test(v) && !/3\.4rem/.test(v));
    expect(off).toEqual([]);
  });

  it("keeps the letters clear on the glass, over the brightest or darkest thing behind it, with the veil or without", () => {
    const mix = (a: string, b: string, share: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
    const part = (name: string, from = one(":root")) => parseInt(from[name]!) / 100;
    const veiled = SHEET.find((r) => r.media && r.selector === 'body[data-place]:not([data-stage="start"])' && "--glass" in r.set)!.set;
    for (const [selector, behind] of [["body[data-place]", "#ffffff"], ['[data-theme="light"] body[data-place]', "#000000"]] as const) {
      const own = { ...one(":root"), ...(selector.includes("light") ? one('[data-theme="light"]') : {}), ...one(selector) };
      // The shine is there at the top of the card and gone at its foot.
      for (const [veil, glass, sheen] of [part("--sheen", own), 0].flatMap((s) => [[part("--veil"), part("--glass", veiled), s], [0, part("--glass"), s]] as const)) {
        const under = mix(own["--panel"]!, behind, veil);
        const ground = mix(own["--tap"]!, mix(own["--shine"]!.replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3"), mix(own["--panel"]!, under, glass), sheen), part("--glow"));
        for (const ink of ["--ink", "--soft", "--tap"]) expect(contrast(ground, own[ink]!), `${selector} ${ink}, veil ${veil}`).toBeGreaterThanOrEqual(ink === "--ink" ? 7 : 4.5);
      }
    }
  });

  it("blurs only where the lotus is drawn, and never for someone who asked for less", () => {
    const css = files[0]!;
    expect(css.match(/[^-]backdrop-filter: blur/g)).toHaveLength(2);
    expect(css).toMatch(/prefers-reduced-transparency: no-preference\) and \(prefers-reduced-motion: no-preference\)[^@]*\[data-flower="drawn"\]:not\(\[data-still\]\)[^@]*backdrop-filter: blur/);
  });
});
