// Geeta AI — the four paintings (ADR-030, web/public/art/README.md). They are cropped, never redrawn or recoloured.
// place() holds each one in its frame so that Krishna is always whole, whatever the shape of the screen.
import type { LangCode } from "../../src/shared/types.js";
import { add, byId, el, link, reading } from "./dom.js";

type Words = Record<LangCode, string>;
export type PaintingName = "mountain" | "ocean" | "flute" | "storm";

/** What has to stay in view, as shares of the painting: how much of its width and height, and round which point. */
interface Hold {
  wide: number;
  high: number;
  x: number;
  y: number;
}

interface Painting {
  /** Its files: how wide each one is. */
  widths: number[];
  /** Height for a width of 1. */
  tall: number;
  /** Where the scene inside the painted side borders starts and ends. */
  scene: [number, number];
  /** Where Krishna himself is: left, top, right, bottom. The tests hold place() to it. */
  krishna: [number, number, number, number];
  /** On the opening screen and above a verse. */
  whole: Hold;
  /** During an answer, closer to Krishna. */
  near: Hold;
  /** The colour along its top edge, for the phone's own bar. */
  edge: string;
  /** The colour of its side border, for what is left of a very low frame. */
  wall: string;
  alt: Words;
  title: Words;
  /** Where and when. */
  from: Words;
  tale: Words;
  page: string;
}

/** The order in which they take turns. settle.js keeps the same list. */
export const ORDER: PaintingName[] = ["mountain", "ocean", "flute", "storm"];

export const PAINTINGS: Record<PaintingName, Painting> = {
  ocean: {
    widths: [696, 1130, 1695, 2188],
    tall: 2080 / 2188,
    scene: [0.153, 0.843],
    krishna: [0.405, 0.044, 0.667, 0.262],
    whole: { wide: 0.518, high: 0.54, x: 0.422, y: 0.27 },
    near: { wide: 0.304, high: 0.26, x: 0.536, y: 0.155 },
    edge: "#4d4144",
    wall: "#b8401f",
    alt: {
      en: "A banyan branch on a dark ocean. The child Krishna lies on the top leaf, and the sage Markandeya leans from a lower one.",
      hi: "गहरे सागर पर बरगद की एक टहनी। ऊपर के पत्ते पर बालकृष्ण लेटे हैं, नीचे के पत्ते पर ऋषि मार्कण्डेय।",
      hinglish: "Gehre saagar par bargad ki ek tehni. Upar ke patte par Balkrishna lete hain, neeche ke patte par rishi Markandeya.",
    },
    title: { en: "Markandeya Viewing Krishna in the Cosmic Ocean", hi: "सागर में बालकृष्ण को देखते मार्कण्डेय", hinglish: "Saagar me Balkrishna ko dekhte Markandeya" },
    from: { en: "Basohli, about 1680", hi: "बसोहली, लगभग 1680", hinglish: "Basohli, lagbhag 1680" },
    tale: {
      en: "Adrift alone on an endless ocean, the sage Markandeya finds the child Krishna on a leaf.",
      hi: "अथाह सागर में अकेले भटकते ऋषि मार्कण्डेय को एक पत्ते पर बालकृष्ण मिलते हैं।",
      hinglish: "Athaah saagar me akele bhatakte rishi Markandeya ko ek patte par Balkrishna milte hain.",
    },
    page: "https://www.clevelandart.org/art/1967.241",
  },
  flute: {
    widths: [704, 1144, 1716, 2074],
    tall: 2533 / 2074,
    scene: [0.159, 0.841],
    krishna: [0.407, 0.124, 0.673, 0.726],
    whole: { wide: 0.307, high: 0.66, x: 0.541, y: 0.425 },
    near: { wide: 0.307, high: 0.65, x: 0.541, y: 0.425 },
    edge: "#d34941",
    wall: "#f1a404",
    alt: {
      en: "Krishna, deep blue on a red ground, plays the flute. A brown cow lifts its head to him.",
      hi: "लाल रंग के सामने गहरे नीले कृष्ण बाँसुरी बजा रहे हैं। एक भूरी गाय सिर उठाकर उन्हें देख रही है।",
      hinglish: "Laal rang ke saamne gehre neele Krishna bansuri baja rahe hain. Ek bhoori gaay sir uthakar unhe dekh rahi hai.",
    },
    title: { en: "Krishna Fluting", hi: "बाँसुरी बजाते कृष्ण", hinglish: "Bansuri bajate Krishna" },
    from: { en: "Bundi, about 1675 to 1700", hi: "बूंदी, लगभग 1675 से 1700", hinglish: "Bundi, lagbhag 1675 se 1700" },
    tale: {
      en: "Krishna plays, and even the cow turns to listen.",
      hi: "कृष्ण बाँसुरी बजाते हैं, तो गाय भी मुड़कर सुनने लगती है।",
      hinglish: "Krishna bansuri bajate hain, to gaay bhi mudkar sunne lagti hai.",
    },
    page: "https://www.clevelandart.org/art/2018.157",
  },
  storm: {
    widths: [480, 780, 1170, 1510],
    tall: 2500 / 2090,
    scene: [0.000, 1.000],
    krishna: [0.220, 0.322, 0.366, 0.762],
    whole: { wide: 0.300, high: 0.5, x: 0.300, y: 0.542 },
    near: { wide: 0.300, high: 0.48, x: 0.300, y: 0.542 },
    edge: "#4a4644",
    wall: "#2b2a2a",
    alt: {
      en: "Under a black sky with lightning, Krishna leans on his staff and plays the flute. Cows gather round him and more swim the river.",
      hi: "बिजली वाले काले आसमान के नीचे कृष्ण लाठी से टिककर बाँसुरी बजा रहे हैं। गायें उन्हें घेरे हैं, और कई नदी तैरकर आ रही हैं।",
      hinglish: "Bijli wale kaale aasmaan ke neeche Krishna laathi se tikkar bansuri baja rahe hain. Gaayein unhe ghere hain, aur kai nadi tairkar aa rahi hain.",
    },
    title: { en: "Krishna summoning the cows", hi: "गायों को बुलाते कृष्ण", hinglish: "Gaayon ko bulate Krishna" },
    from: { en: "Pahari kingdoms, about 1780 to 1790", hi: "पहाड़ी शैली, लगभग 1780 से 1790", hinglish: "Pahari shaili, lagbhag 1780 se 1790" },
    tale: {
      en: "A storm is breaking. The cows come back across the river to the sound of Krishna’s flute.",
      hi: "तूफ़ान आने को है। कृष्ण की बाँसुरी सुनकर गायें नदी पार करके लौट आती हैं।",
      hinglish: "Toofan aane ko hai. Krishna ki bansuri sunkar gaayein nadi paar karke laut aati hain.",
    },
    page: "https://www.clevelandart.org/art/1989.339",
  },
  mountain: {
    widths: [533, 867, 1300, 1678],
    tall: 2991 / 2305,
    scene: [0.055, 0.955],
    krishna: [0.300, 0.268, 0.586, 0.828],
    whole: { wide: 0.450, high: 0.75, x: 0.460, y: 0.48 },
    near: { wide: 0.360, high: 0.6, x: 0.442, y: 0.548 },
    edge: "#3a3b3b",
    wall: "#18292c",
    alt: {
      en: "Krishna holds a whole mountain up on one finger. Villagers and cows shelter under it, and Indra rides a white elephant in the storm above.",
      hi: "कृष्ण ने एक उँगली पर पूरा पर्वत उठा रखा है। गाँव के लोग और गायें उसके नीचे हैं, और ऊपर तूफ़ान में इन्द्र सफ़ेद हाथी पर हैं।",
      hinglish: "Krishna ne ek ungli par poora parvat utha rakha hai. Gaanv ke log aur gaayein uske neeche hain, aur upar toofan me Indra safed haathi par hain.",
    },
    title: { en: "Krishna Lifting Mount Govardhan", hi: "गोवर्धन पर्वत उठाते कृष्ण", hinglish: "Govardhan parvat uthate Krishna" },
    from: { en: "Kangra, about 1780 to 1790", hi: "कांगड़ा, लगभग 1780 से 1790", hinglish: "Kangra, lagbhag 1780 se 1790" },
    tale: {
      en: "To shelter his village from Indra’s storm, Krishna holds up Mount Govardhan on one finger.",
      hi: "इन्द्र के तूफ़ान से गाँव को बचाने के लिए कृष्ण गोवर्धन पर्वत को एक उँगली पर उठा लेते हैं।",
      hinglish: "Indra ke toofan se gaanv ko bachane ke liye Krishna Govardhan parvat ko ek ungli par utha lete hain.",
    },
    page: "https://www.clevelandart.org/art/2001.45",
  },
};

export const MUSEUM = "The Cleveland Museum of Art";

/** The painting that opens the page now. The other places show the next ones in turn, unless the reader keeps one. */
export function paintingFor(step: number, kept: PaintingName | "auto"): PaintingName {
  if (kept !== "auto") return kept;
  const first = Math.max(0, ORDER.indexOf(document.documentElement.dataset.art as PaintingName));
  return ORDER[(first + step) % ORDER.length]!;
}

/**
 * Where a painting goes in a frame of this size: its width, and how far its corner is from the frame's.
 * The scene fills the frame if it can. It is never so large that what has to stay in view would be cut. So in a low frame
 * the painting's own border shows at the sides, and beyond that the border's colour goes on.
 */
export function place(name: PaintingName, near: boolean, frameWidth: number, frameHeight: number): { width: number; left: number; top: number } {
  const p = PAINTINGS[name];
  const [start, end] = p.scene;
  const widest = (h: Hold) => Math.min(frameWidth / h.wide, frameHeight / h.high / p.tall);
  // In a low frame the wider view would leave bars at the sides, so it moves in, though never past the closer view.
  const low = !near && widest(p.whole) < frameWidth;
  const hold = near || low ? p.near : p.whole;
  const fill = near ? Infinity : Math.max(frameWidth / (end - start), frameHeight / p.tall);
  // On a computer the painting is large already, so it comes closer by less.
  const limit = near && frameWidth > 600 ? (frameWidth * 1.7) / (end - start) : Infinity;
  const width = Math.min(fill, limit, low ? frameWidth : Infinity, widest(hold));
  const height = width * p.tall;
  const held = frameWidth / 2 - hold.x * width;
  const between = (at: number, a: number, b: number) => Math.min(b, Math.max(a, at));
  let left = (frameWidth - width) / 2;
  if (width * (end - start) >= frameWidth) left = between(held, frameWidth - end * width, -start * width);
  else if (width >= frameWidth) left = between(frameWidth / 2 - ((start + end) / 2) * width, frameWidth - width, 0);
  return { width, left, top: height < frameHeight ? 0 : between(frameHeight / 2 - hold.y * height, frameHeight - height, 0) };
}

/** A small picture of a painting, close to Krishna, for a list of choices. `high` is its height for a width of 1. */
export function smallPicture(name: PaintingName, high: number): HTMLElement {
  const at = place(name, true, 100, 100 * high);
  const frame = el("span", "art-small");
  const img = el("img");
  img.src = `/art/${name}-${PAINTINGS[name].widths[0]}.webp`;
  img.alt = "";
  img.loading = "lazy";
  img.style.width = `${at.width}%`;
  img.style.left = `${at.left}%`;
  img.style.top = `${at.top / high}%`;
  add(frame, img);
  return frame;
}

/** Chosen for a day by the phone's own date. */
export function paintingOfDay(now: Date): PaintingName {
  return ORDER[Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000) % ORDER.length]!;
}

const files = (name: PaintingName, kind: "avif" | "webp") => PAINTINGS[name].widths.map((w) => `/art/${name}-${w}.${kind} ${w}w`).join(", ");

interface Hung {
  name: PaintingName;
  near: boolean;
  picture: HTMLPictureElement;
  source: HTMLSourceElement;
  img: HTMLImageElement;
  /** Where it hangs, and the width its file was last chosen for. */
  at: { width: number; left: number; top: number };
  asked: number;
}
let hung: Hung | null = null;
let watched = false;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Puts the painting where the frame has room for it now, with a file that is sharp enough and no larger. */
function settle(h: Hung, home: HTMLElement): void {
  const [wide, high] = [home.clientWidth, home.clientHeight];
  // A frame that is not shown, as on a phone's reading screens, loads nothing.
  if (!wide || !high) return;
  h.at = place(h.name, h.near, wide, high);
  h.picture.style.width = `${h.at.width}px`;
  h.picture.style.height = `${h.at.width * PAINTINGS[h.name].tall}px`;
  h.picture.style.left = `${h.at.left}px`;
  h.picture.style.top = `${h.at.top}px`;
  if (h.at.width <= h.asked * 1.15) return;
  // Two dots of picture to each dot of page is as sharp as old paint needs, even where the phone has three.
  const enough = Math.min(1, (h.near ? 1.4 : 2) / (window.devicePixelRatio || 1));
  h.source.sizes = h.img.sizes = `${Math.round(h.at.width * enough)}px`;
  if (!h.asked) {
    h.source.srcset = files(h.name, "avif");
    h.img.srcset = files(h.name, "webp");
    h.img.src = `/art/${h.name}-${PAINTINGS[h.name].widths[1]}.webp`;
  }
  h.asked = h.at.width;
}

/** Shows a painting in the frame. The one that hangs there already moves closer to Krishna, or back. */
export function hang(name: PaintingName, near: boolean): void {
  const home = byId("art");
  document.documentElement.dataset.hung = name;
  home.style.background = PAINTINGS[name].wall;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", PAINTINGS[name].edge);
  const old = hung;
  const from = old?.at;
  if (old?.name !== name) {
    const picture = el("picture");
    const source = el("source");
    source.type = "image/avif";
    const img = el("img");
    img.decoding = "async";
    // On a slow line the painting comes up out of its own wall colour instead of snapping in.
    img.addEventListener("load", () => !old && !calm() && img.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out" }), { once: true });
    img.style.transformOrigin = `${PAINTINGS[name].whole.x * 100}% ${PAINTINGS[name].whole.y * 100}%`;
    add(picture, source, img);
    home.appendChild(picture);
    hung = { name, near, picture, source, img, at: { width: 0, left: 0, top: 0 }, asked: 0 };
  }
  const now = hung!;
  now.near = near;
  now.img.alt = PAINTINGS[name].alt[reading.lang];
  now.img.lang = reading.lang === "hinglish" ? "hi-Latn" : reading.lang;
  settle(now, home);
  if (!watched && "ResizeObserver" in window) {
    watched = true;
    new ResizeObserver(() => hung && settle(hung, home)).observe(home);
  }

  if (now === old) {
    const to = now.at;
    if (from?.width && home.clientWidth && !calm() && (from.width !== to.width || from.top !== to.top)) {
      now.picture.animate(
        [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` }, { transform: "none" }],
        { duration: 1_600, easing: "cubic-bezier(.3, 0, .1, 1)" }
      );
    }
  } else if (old) {
    const gone = () => old.picture.remove();
    if (calm() || !home.clientWidth) gone();
    else now.picture.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" }).finished.then(gone, gone);
  }
}

/** Who made it, when, and where it is kept. */
export function credit(home: HTMLElement, name: PaintingName, whole: boolean): void {
  const p = PAINTINGS[name];
  home.textContent = "";
  if (whole) home.appendChild(el("p", "tale", p.tale[reading.lang]));
  const line = el("p", "cred");
  if (whole) add(line, `${p.title[reading.lang]}, `);
  add(line, `${p.from[reading.lang]} · `, link(p.page, MUSEUM));
  home.appendChild(line);
}
