// Geeta AI — a verse card to send to someone: a painting, and the verse under it. It is drawn on the phone; nothing is uploaded.
// A card holds the Gita's verse and its credit. AI words are never put on one, because a picture travels without its label.
import type { VerseBundle } from "../../src/shared/types.js";
import { MUSEUM, ORDER, PAINTINGS, place, type PaintingName } from "./art.js";
import { add, button, el, reading, t } from "./dom.js";
import { hindiMeaning } from "./hindi.js";
import { englishCredit, sanskritLines, tidy } from "./verse.js";

/** The panel under each painting, the same colours as on the page (styles.css). */
const PANEL: Record<PaintingName, string> = { ocean: "#30272a", flute: "#1e3142", storm: "#2b2a2a", mountain: "#18292c" };
const INK = "#f1efec";
const SOFT = "#cbc6c2";
const W = 1080;
const H = 1350;
const SIDE = 84;
/** The painting takes the top of the card. No words go on it. */
const ART = 690;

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

function picture(name: PaintingName): Promise<HTMLImageElement> {
  const img = el("img");
  img.src = `/art/${name}-${PAINTINGS[name].widths[2]}.webp`;
  return img.decode().then(() => img);
}

export async function drawCard(bundle: VerseBundle, painting: PaintingName): Promise<{ url: string; alt: string }> {
  const sanskrit = bundle.sanskrit ? sanskritLines(bundle.sanskrit.text).filter((l) => !l.speaker).map((l) => l.text) : [];
  const hindi = reading.lang === "hi" ? await hindiMeaning(bundle.verse_id).catch(() => null) : null;
  const meaning = hindi?.credit ? hindi.text : tidy(bundle.translations[0]?.text ?? "");
  const credit = hindi?.credit ? `हिन्दी अर्थ: readgita.com, ${hindi.credit.licence}` : englishCredit(bundle);
  const art = `${PAINTINGS[painting].title.en}, ${PAINTINGS[painting].from.en}. ${MUSEUM}`;

  const verseFont = (px: number) => `${px}px Tiro, serif`;
  const readFont = (px: number, weight = 400) => `${weight} ${px}px Anek, sans-serif`;
  const [img] = await Promise.all([
    picture(painting),
    document.fonts.load(verseFont(60), sanskrit.join("")).catch(() => undefined),
    document.fonts.load(readFont(40), meaning + credit + art).catch(() => undefined),
    document.fonts.load(readFont(40, 600), "गीता Gita 0123456789").catch(() => undefined),
  ]);

  const canvas = el("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.fillStyle = PAINTINGS[painting].wall;
  ctx.fillRect(0, 0, W, ART);
  const at = place(painting, false, W, ART);
  ctx.drawImage(img, at.left, at.top, at.width, at.width * PAINTINGS[painting].tall);
  ctx.fillStyle = PANEL[painting];
  ctx.fillRect(0, ART, W, H - ART);

  ctx.textBaseline = "alphabetic";
  const top = fit(ctx, sanskrit, verseFont, 60, 1.5, 230);
  const low = fit(ctx, [meaning], (px) => readFont(px), 40, 1.42, 230);
  const room = H - ART - 118 - top.height - low.height - 26;
  let y = ART + Math.max(26, room / 2);
  ctx.fillStyle = INK;
  ctx.font = verseFont(top.px);
  for (const line of top.lines) ctx.fillText(line, SIDE, (y += top.px * 1.5) - top.px * 0.42);
  y += 26;
  ctx.font = readFont(low.px);
  for (const line of low.lines) ctx.fillText(line, SIDE, (y += low.px * 1.42) - low.px * 0.36);

  ctx.font = readFont(30, 600);
  ctx.fillText(`${t("gita")} ${bundle.ref}`, SIDE, H - 82);
  ctx.fillText("Geeta AI", W - SIDE - ctx.measureText("Geeta AI").width, H - 82);
  ctx.fillStyle = SOFT;
  const small = fit(ctx, [`${credit} · ${art}`], (px) => readFont(px), 22, 1.3, 30);
  ctx.font = readFont(small.px);
  small.lines.forEach((line, i) => ctx.fillText(line, SIDE, H - 48 + i * 27));
  return { url: canvas.toDataURL("image/jpeg", 0.9), alt: `${t("gita")} ${bundle.ref}. ${meaning}` };
}

export function renderCardMaker(home: HTMLElement, bundle: VerseBundle, first: PaintingName): void {
  let painting = first;
  home.textContent = "";
  const shot = el("img", "card-shot");
  const status = el("p", "small", t("drawing"));
  status.setAttribute("role", "status");
  const out = el("div", "links");

  let latest = 0;
  const redraw = async () => {
    const mine = ++latest;
    status.textContent = t("drawing");
    try {
      const { url, alt } = await drawCard(bundle, painting);
      if (mine !== latest) return;
      out.textContent = "";
      shot.src = url;
      shot.alt = alt;
      status.textContent = t("cardOnlyGita");
      offer(out, url, bundle.ref);
    } catch {
      if (mine === latest) status.textContent = t("errOther");
    }
  };

  const choices = el("div", "art-choices");
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-label", t("cardColour"));
  for (const name of ORDER) {
    const b = el("button", "art-choice");
    b.type = "button";
    const small = el("img");
    small.src = `/art/${name}-${PAINTINGS[name].widths[0]}.webp`;
    small.alt = PAINTINGS[name].title[reading.lang];
    small.loading = "lazy";
    b.appendChild(small);
    b.setAttribute("aria-pressed", String(name === painting));
    b.addEventListener("click", () => {
      painting = name;
      choices.querySelectorAll("button").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      void redraw();
    });
    choices.appendChild(b);
  }
  add(home, shot, el("p", "", t("cardColour")), choices, out, status);
  void redraw();
}

function offer(out: HTMLElement, url: string, ref: string): void {
  const name = `gita-${ref.replace(".", "-")}.jpg`;
  // The private preview runs in a frame that allows neither sharing nor saving.
  if (document.documentElement.dataset.preview) {
    out.appendChild(el("p", "", t("holdToSave")));
    return;
  }
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
  const file = new File([bytes], name, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [file] })) {
    out.appendChild(button("btn btn-main", t("share"), () => void navigator.share({ files: [file] }).catch(() => undefined)));
  }
  const save = el("a", "btn", t("save"));
  save.href = url;
  save.download = name;
  out.appendChild(save);
}
