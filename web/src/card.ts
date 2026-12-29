// Geeta AI — a verse card to send to someone. It is drawn on the phone; nothing is uploaded.
// A card holds the Gita's verse and its credit. AI words are never put on one, because a picture travels without its label.
import type { VerseBundle } from "../../src/shared/types.js";
import type { CopyKey } from "./copy.js";
import { add, button, el, reading, t } from "./dom.js";
import { hindiMeaning } from "./hindi.js";
import { englishCredit, sanskritLines, tidy } from "./leaf.js";

type Colour = "haldi" | "neel" | "laal";
const COLOURS: Record<Colour, { ground: string; ink: string; rule: string }> = {
  haldi: { ground: "#f6bc1c", ink: "#1b1440", rule: "#960d16" },
  neel: { ground: "#2136a8", ink: "#ffffff", rule: "#f6bc1c" },
  laal: { ground: "#960d16", ink: "#ffe9b8", rule: "#f6bc1c" },
};
const W = 1080;
const H = 1350;
const SIDE = 130;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/ /)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > width) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return line ? [...lines, line] : lines;
}

/** The largest size at which the text fits its box, and the lines it makes there. */
function fit(ctx: CanvasRenderingContext2D, parts: string[], font: (px: number) => string, from: number, leading: number, maxHeight: number) {
  for (let px = from; ; px -= 4) {
    ctx.font = font(px);
    const lines = parts.flatMap((p) => wrap(ctx, p, W - SIDE * 2));
    const wide = lines.some((l) => ctx.measureText(l).width > W - SIDE * 2);
    if (px <= 28 || (!wide && lines.length * px * leading <= maxHeight)) return { px, lines, height: lines.length * px * leading };
  }
}

export async function drawCard(bundle: VerseBundle, colour: Colour): Promise<{ url: string; alt: string }> {
  const { ground, ink, rule } = COLOURS[colour];
  const sanskrit = bundle.sanskrit ? sanskritLines(bundle.sanskrit.text).filter((l) => !l.speaker).map((l) => l.text) : [];
  const hindi = reading.lang === "hi" ? await hindiMeaning(bundle.verse_id).catch(() => null) : null;
  const meaning = hindi?.credit ? hindi.text : tidy(bundle.translations[0]?.text ?? "");
  const credit = hindi?.credit ? `हिन्दी अर्थ: readgita.com, ${hindi.credit.licence}` : englishCredit(bundle);

  const verseFont = (px: number) => `${px}px "Jaini Verse", serif`;
  const readFont = (px: number, weight = 400) => `${weight} ${px}px Mukta, sans-serif`;
  await Promise.all([
    document.fonts.load(verseFont(80), sanskrit.join("")),
    document.fonts.load(readFont(40), meaning + credit),
    document.fonts.load(readFont(40, 600), "गीता Gita 0123456789"),
  ]).catch(() => undefined);

  const canvas = el("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rule;
  for (const x of [46, 60, W - 65, W - 51]) ctx.fillRect(x, 0, 5, H);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = ink;
  ctx.font = readFont(44, 600);
  ctx.fillText(`${t("gita")} ${bundle.ref}`, SIDE, 128);

  const top = fit(ctx, sanskrit, verseFont, 104, 1.38, 560);
  const low = fit(ctx, [meaning], (px) => readFont(px), 50, 1.5, 400);
  const gap = 130;
  const footer = 110;
  let y = 190 + Math.max(0, (H - 190 - footer - top.height - gap - low.height) / 2);
  ctx.font = verseFont(top.px);
  for (const line of top.lines) ctx.fillText(line, SIDE, (y += top.px * 1.38) - top.px * 0.3);
  y += gap / 2;
  ctx.beginPath();
  ctx.arc(W / 2, y, 17, 0, Math.PI * 2);
  ctx.fillStyle = rule;
  ctx.fill();
  y += gap / 2 - 10;
  ctx.fillStyle = ink;
  ctx.font = readFont(low.px);
  for (const line of low.lines) ctx.fillText(line, SIDE, (y += low.px * 1.5) - low.px * 0.35);

  ctx.font = readFont(27);
  ctx.fillText(credit, SIDE, H - 62);
  const name = "Geeta AI";
  ctx.font = readFont(27, 600);
  ctx.fillText(name, W - SIDE - ctx.measureText(name).width, H - 62);
  return { url: canvas.toDataURL("image/png"), alt: `${t("gita")} ${bundle.ref}. ${meaning}` };
}

export function renderCardMaker(home: HTMLElement, bundle: VerseBundle): void {
  let colour: Colour = "haldi";
  home.textContent = "";
  const picture = el("img", "card-shot");
  const status = el("p", "small", t("drawing"));
  status.setAttribute("role", "status");
  const out = el("div", "stack");

  const redraw = async () => {
    status.textContent = t("drawing");
    out.textContent = "";
    try {
      const { url, alt } = await drawCard(bundle, colour);
      picture.src = url;
      picture.alt = alt;
      status.textContent = t("cardOnlyGita");
      offer(out, url, bundle.ref);
    } catch {
      status.textContent = t("errOther");
    }
  };

  const colours = el("div", "picks-colour");
  colours.setAttribute("role", "group");
  colours.setAttribute("aria-label", t("cardColour"));
  for (const c of Object.keys(COLOURS) as Colour[]) {
    const b = button("swatch", t(c as CopyKey), () => {
      colour = c;
      colours.querySelectorAll("button").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      void redraw();
    });
    b.style.background = COLOURS[c].ground;
    b.style.color = COLOURS[c].ink;
    b.setAttribute("aria-pressed", String(c === colour));
    colours.appendChild(b);
  }
  add(home, picture, el("p", "", t("cardColour")), colours, out, status);
  void redraw();
}

function offer(out: HTMLElement, url: string, ref: string): void {
  const name = `gita-${ref.replace(".", "-")}.png`;
  // The private preview runs in a frame that allows neither sharing nor saving.
  if (document.documentElement.dataset.preview) {
    out.appendChild(el("p", "", t("holdToSave")));
    return;
  }
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
  const file = new File([bytes], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    out.appendChild(button("btn btn-main", t("share"), () => void navigator.share({ files: [file] }).catch(() => undefined)));
  }
  const save = el("a", "btn", t("save"));
  save.href = url;
  save.download = name;
  out.appendChild(save);
}
