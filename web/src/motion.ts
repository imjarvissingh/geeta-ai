// Geeta AI — moving between screens (ADR-034). The browser's own view transitions do the work: no library, and only
// opacity and transform move. Without them, or for someone who asked for less motion, the next screen is simply there.
import { byId } from "./dom.js";

/** Nothing may move: the person asked for less motion, or the helplines for danger stand on the page (`still`). */
export const calm = (): boolean => document.documentElement.dataset.still === "yes" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * How the next screen comes. "in" goes deeper and "out" comes back the same way. "next" and "prev" turn to a neighbour,
 * a tab or a verse. "light" is another theme or language on the same screen.
 */
export type Way = "in" | "out" | "next" | "prev" | "light" | "none";

const TABS = ["ask", "today", "read", "more"];

/** The tabs are the ground floor. An answer, a chapter and a topic are one step in, and a card is one more. */
function floor(place: string): number {
  const [name, a] = place.split("-");
  if (name === "card") return 2;
  return name === "talk" || name === "topic" || (name === "read" && a) ? 1 : 0;
}

/** Worked out from the two places alone, so that going back always mirrors going in. */
export function wayBetween(from: string, to: string): Way {
  if (from === to) return "none";
  const [a, chapterA, verseA = "1"] = from.split("-");
  const [b, chapterB, verseB = "1"] = to.split("-");
  if (a === "read" && b === "read" && chapterA && chapterB) {
    return Number(chapterB) * 100 + Number(verseB) > Number(chapterA) * 100 + Number(verseA) ? "next" : "prev";
  }
  const step = floor(to) - floor(from);
  if (step || !TABS.includes(a!) || !TABS.includes(b!)) return step < 0 ? "out" : "in";
  return TABS.indexOf(b!) > TABS.indexOf(a!) ? "next" : "prev";
}

interface Transition {
  finished: Promise<unknown>;
  ready: Promise<unknown>;
  skipTransition: () => void;
}
type Starts = Document & { startViewTransition?: (change: () => unknown) => Transition };

let running: Transition | null = null;
/** A screen that needs its words from the internet holds the old one this long at most. Then it opens and shows that it waits. */
const HOLD_MS = 180;

/** In a list, the words that lead to a place carry data-to. On that place, the words they become carry data-land. */
function traveller(place: string): HTMLElement | null {
  const shown = document.querySelector<HTMLElement>("#main-content > .view:not([hidden])");
  // An address can hold anything. Only a plain one is looked for.
  if (!shown || !/^[\w-]+$/.test(place)) return null;
  const words = shown.querySelector<HTMLElement>(`[data-to="${place}"]`) ?? shown.querySelector<HTMLElement>(`[data-to="${place.split("-").slice(0, 2).join("-")}"]`);
  const box = words?.getBoundingClientRect();
  return box && box.bottom > 0 && box.top < innerHeight ? words : null;
}
const landing = (): HTMLElement | null => document.querySelector<HTMLElement>("#main-content > .view:not([hidden]) [data-land]");

/** Changes the screen. `change` may give a promise for the words it still waits for. */
export function move(way: Way, from: string, to: string, change: () => unknown): void {
  const page = document as Starts;
  if (way === "none" || !page.startViewTransition || calm() || document.hidden) return void change();
  running?.skipTransition();
  const root = document.documentElement;
  root.dataset.way = way;

  const carried = new Set<HTMLElement>();
  const carry = (words: HTMLElement | null) => {
    carried.forEach((w) => (w.style.viewTransitionName = ""));
    if (!words) return;
    words.style.viewTransitionName = "carried";
    carried.add(words);
  };
  const old = way === "in" ? traveller(to) : way === "out" ? landing() : null;
  carry(old);
  const mine = page.startViewTransition(async () => {
    const ready = change();
    if (ready instanceof Promise) await Promise.race([ready.catch(() => undefined), new Promise((r) => setTimeout(r, HOLD_MS))]);
    // Only words that were there before can travel. Others come with their screen.
    carry(!old ? null : way === "in" ? landing() : traveller(from));
  });
  running = mine;
  const tidy = () => {
    if (running !== mine) return;
    carry(null);
    running = null;
    delete root.dataset.way;
  };
  // Another tap skips this one. That is no fault.
  mine.ready.catch(() => undefined);
  mine.finished.then(tidy, tidy);
}

/** Danger. Whatever moves stops where it ends, and nothing moves again while the helplines stand (UXR-05). */
export function still(on: boolean): void {
  if (!on) return void delete document.documentElement.dataset.still;
  document.documentElement.dataset.still = "yes";
  running?.skipTransition();
  document.getAnimations?.().forEach((a) => {
    try {
      a.finish();
    } catch {
      // One that has no end is stopped by the style sheet.
    }
  });
}

/* ---------- The first moment ---------- */

/**
 * The page opens on its name, on the colour of the panel (index.html, settle.js). Then the wall slides down behind the
 * words like a curtain and the painting stands there, seen from close and moving back, while the name takes its place at
 * the top of the panel. Everything can be used from the start: the first touch or key ends the show.
 */
export function openCurtain(seen: Promise<boolean>): void {
  const root = document.documentElement;
  const title = byId("opening");
  const wall = byId("curtain");
  const moves: Animation[] = [];
  let over = false;
  const done = () => {
    delete root.dataset.opening;
    title.remove();
  };
  const end = () => {
    if (over) return;
    over = true;
    moves.forEach((a) => a.finish());
    wall.remove();
    for (const type of ["pointerdown", "keydown", "wheel"]) removeEventListener(type, end, true);
  };
  // Later in the same visit there is no show. The painting only comes up softly when it can be drawn.
  if (!root.dataset.opening || calm() || !title.animate) {
    done();
    return void seen.then(() => (calm() || !wall.animate ? wall.remove() : wall.animate([{ opacity: 1 }, { opacity: 0 }], 400).finished.then(() => wall.remove())));
  }
  for (const type of ["pointerdown", "keydown", "wheel"]) addEventListener(type, end, { capture: true, passive: true });

  const mark = byId("mark").getBoundingClientRect();
  const box = title.getBoundingClientRect();
  // The name may still be arriving. Its place in the page, not where it is drawn just now, is where the flight starts.
  const name = title.firstElementChild as HTMLElement;
  const big = { left: name.offsetLeft, top: name.offsetTop, height: name.offsetHeight };
  const slow = { easing: "cubic-bezier(.45, 0, .1, 1)", fill: "both" } as const;
  const toMark = mark.width
    ? `translate(${mark.left - box.left - big.left}px, ${mark.top - box.top - big.top}px) scale(${mark.height / big.height})`
    : "translateY(-1.5rem)";
  title.style.transformOrigin = `${big.left}px ${big.top}px`;
  const landed = title.animate([{ transform: "none", opacity: 1 }, { opacity: mark.width ? 1 : 0, offset: 0.6 }, { transform: toMark, opacity: mark.width ? 1 : 0 }], { duration: 900, ...slow });
  moves.push(landed);
  document.querySelectorAll<HTMLElement>(".sheet > main > .view:not([hidden]) > *, .sheet > nav, .sheet > footer").forEach((part, i) => {
    moves.push(part.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 520, delay: 260 + Math.min(i, 6) * 55, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }));
  });
  landed.finished.then(done, done);
  // The words may show themselves now. The name at the top waits for the large one to land on it.
  root.dataset.opening = "going";
  // The painting comes when it can really be drawn. On a slow line the words are there first, and nobody waits for it.
  void seen.then(() => {
    if (over) return;
    const fall = wall.animate([{ transform: "none" }, { transform: "translateY(100%)" }], { duration: 1_100, ...slow });
    moves.push(fall);
    fall.finished.then(end, end);
  });
}
