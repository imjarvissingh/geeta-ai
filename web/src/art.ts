// Geeta AI — the four paintings, one for each part of the day (ADR-030, ADR-034, web/public/art/README.md). They are cropped, never redrawn or recoloured.
// place() holds each one in its frame so that Krishna is always whole, whatever the shape of the screen.
import type { LangCode } from "../../src/shared/types.js";
import { add, byId, el, link, reading } from "./dom.js";
import { calm } from "./motion.js";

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

/** The day from morning to night. Each painting has its part of it, with colours of its own (styles.css). settle.js keeps the same list. */
export const ORDER: PaintingName[] = ["mountain", "flute", "storm", "ocean"];
/** The hour at which each one's part of the day starts: morning, day, evening, night. */
export const STARTS = [5, 11, 16, 20];
/** In the morning and by day the words stand on a light panel, in the evening and at night on a dark one. */
export const LIGHT: PaintingName[] = ["mountain", "flute"];

/** The painting for this hour, by the reader's own clock. */
export function paintingAt(now: Date): PaintingName {
  const part = STARTS.filter((h) => now.getHours() >= h).length - 1;
  return ORDER[part < 0 ? ORDER.length - 1 : part]!;
}

export const PAINTINGS: Record<PaintingName, Painting> = {
  ocean: {
    widths: [696, 1130, 1695, 2188],
    tall: 2080 / 2188,
    scene: [0.153, 0.843],
    krishna: [0.405, 0.044, 0.667, 0.262],
    whole: { wide: 0.518, high: 0.54, x: 0.422, y: 0.27 },
    near: { wide: 0.304, high: 0.26, x: 0.536, y: 0.155 },
    edge: "#4d4144",
    wall: "#30272a",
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
    wall: "#1e3142",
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

/**
 * The same for any distance: 0 shows the scene, 1 is close to Krishna. Both ends keep him whole, and so does every step
 * between them, because each point moves in a straight line from the one to the other.
 */
export function placeAt(name: PaintingName, close: number, frameWidth: number, frameHeight: number): { width: number; left: number; top: number } {
  const far = place(name, false, frameWidth, frameHeight);
  const near = place(name, true, frameWidth, frameHeight);
  const between = (a: number, b: number) => a + (b - a) * close;
  return { width: between(far.width, near.width), left: between(far.left, near.left), top: between(far.top, near.top) };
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

const files = (name: PaintingName, kind: "avif" | "webp") => PAINTINGS[name].widths.map((w) => `/art/${name}-${w}.${kind} ${w}w`).join(", ");

interface Hung {
  name: PaintingName;
  close: number;
  picture: HTMLPictureElement;
  source: HTMLSourceElement;
  img: HTMLImageElement;
  /** Where it hangs, and the width its file was last chosen for. */
  at: { width: number; left: number; top: number };
  asked: number;
  /** Turns true when the picture can be drawn. */
  seen: Promise<boolean>;
}
let hung: Hung | null = null;
let watched = false;

/** Puts the painting where the frame has room for it now, with a file that is sharp enough and no larger. */
function settle(h: Hung, frame: HTMLElement): void {
  const [wide, high] = [frame.clientWidth, frame.clientHeight];
  // A frame that is not shown, as on a phone's reading screens, loads nothing.
  if (!wide || !high) return;
  h.at = placeAt(h.name, h.close, wide, high);
  h.picture.style.width = `${h.at.width}px`;
  h.picture.style.height = `${h.at.width * PAINTINGS[h.name].tall}px`;
  h.picture.style.left = `${h.at.left}px`;
  h.picture.style.top = `${h.at.top}px`;
  if (h.at.width <= h.asked * 1.15) return;
  const sizes = dots(h.at.width, h.close);
  const first = !h.asked;
  const [before, width] = [h.asked, (h.asked = h.at.width)];
  if (first) return offer(h.name, h.source, h.img, sizes);
  // A sharper file. It is fetched and made ready out of sight, or the bare wall would show for a moment in its place.
  void outOfSight(h.name, sizes).then((good) => {
    if (h.asked !== width) return;
    // Without a connection the painting that hangs there stays, and the next move asks again.
    if (good) h.source.sizes = h.img.sizes = sizes;
    else h.asked = before;
  });
}

/** Two dots of picture to each dot of page is as sharp as old paint needs, even where the phone has three. */
const dots = (width: number, close: number): string => `${Math.round(width * Math.min(1, (close > 0.5 ? 1.4 : 2) / (window.devicePixelRatio || 1)))}px`;

/** Offers the browser every file of a painting, to pick by width. */
function offer(name: PaintingName, source: HTMLSourceElement, img: HTMLImageElement, sizes: string): void {
  source.type = "image/avif";
  source.sizes = img.sizes = sizes;
  source.srcset = files(name, "avif");
  img.srcset = files(name, "webp");
  img.src = `/art/${name}-${PAINTINGS[name].widths[1]}.webp`;
}

/** Fetches the file that the page would pick for this width. Gives whether it can be drawn. */
function outOfSight(name: PaintingName, sizes: string): Promise<boolean> {
  const [picture, source, img] = [el("picture"), el("source"), el("img")];
  add(picture, source, img);
  offer(name, source, img, sizes);
  return ready(img);
}

/** Waits until a picture can be drawn at once. False when it did not come. */
const ready = (img: HTMLImageElement): Promise<boolean> =>
  img.decode ? img.decode().then(() => true, () => false) : Promise.resolve(true);

/** Where the painting is on the screen at this moment, also halfway through a move. */
function seenAt(h: Hung): Hung["at"] {
  const box = h.picture.getBoundingClientRect?.();
  return box?.width ? { width: box.width, left: box.left, top: box.top } : h.at;
}

export interface Move {
  /** How long the painting takes to come closer or go back. */
  ms?: number;
  easing?: string;
}

/**
 * Shows a painting. #art is the room it has on this screen, and .hang behind it stays where it is while the words move over it.
 * The one that hangs there already moves: closer to Krishna for a deeper screen, back again on the way out.
 * Resolves when it can be seen.
 */
export function hang(name: PaintingName, close: number, { ms = 1_100, easing = "cubic-bezier(.3, 0, .1, 1)" }: Move = {}): Promise<boolean> {
  const frame = byId("art");
  const wall = byId("hang");
  wall.style.background = PAINTINGS[name].wall;
  const old = hung;
  const from = old && seenAt(old);
  if (old?.name !== name) {
    const picture = el("picture");
    const source = el("source");
    const img = el("img");
    // It is always made ready first (below, and in settle), so drawing it costs nothing and it never blinks.
    img.decoding = "sync";
    const seen = new Promise<boolean>((done) => {
      img.addEventListener("load", () => void ready(img).then(() => done(true)), { once: true });
      img.addEventListener("error", () => done(false), { once: true });
    });
    img.style.transformOrigin = `${PAINTINGS[name].whole.x * 100}% ${PAINTINGS[name].whole.y * 100}%`;
    add(picture, source, img);
    wall.appendChild(picture);
    hung = { name, close, picture, source, img, at: { width: 0, left: 0, top: 0 }, asked: 0, seen };
  }
  const now = hung!;
  now.close = close;
  now.img.alt = PAINTINGS[name].alt[reading.lang];
  now.img.lang = reading.lang === "hinglish" ? "hi-Latn" : reading.lang;
  settle(now, frame);
  if (!watched && "ResizeObserver" in window) {
    watched = true;
    new ResizeObserver(() => hung && settle(hung, frame)).observe(frame);
  }

  if (old && now !== old) {
    // Another theme. The old painting stays until the new one can be drawn, then the two melt into each other.
    const swap = () => {
      if (calm() || !frame.clientWidth) return old.picture.remove();
      const gone = () => old.picture.remove();
      now.picture.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease-out" }).finished.then(gone, gone);
    };
    now.picture.style.visibility = "hidden";
    void now.seen.then(() => {
      now.picture.style.visibility = "";
      swap();
    });
  } else if (from?.width && frame.clientHeight && !calm()) {
    const to = now.at;
    if (Math.abs(from.width - to.width) > 1 || Math.abs(from.left - to.left) > 1 || Math.abs(from.top - to.top) > 1) {
      now.picture.getAnimations().forEach((a) => a.cancel());
      now.picture.animate(
        [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` }, { transform: "none" }],
        { duration: ms, easing }
      );
    }
  }
  return now.seen;
}

/** Has another painting's file ready before it hangs here. */
export function fetchAhead(name: PaintingName): Promise<boolean> {
  const { clientWidth: wide, clientHeight: high } = byId("art");
  if (!hung || !wide || !high) return Promise.resolve(false);
  return outOfSight(name, dots(placeAt(name, hung.close, wide, high).width, hung.close));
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
