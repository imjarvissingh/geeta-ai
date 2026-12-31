// Geeta AI — when the place may be drawn, and when it must stand still or not be there at all (ADR-035, UXR-05).
// The words and buttons never wait for it. The drawing itself is in lotus.ts, which is fetched after them.
import { byId, t } from "./dom.js";
import { calm } from "./motion.js";

/** Every screen is a view of the same flower: home, waiting for an answer, the answer, and the reading rooms. */
export type Pose = "home" | "wait" | "answer" | "today" | "read" | "chapter" | "card" | "mine";
/** What is particular to one page of a room: how far the flower is turned for it, and the lights on its ring. */
export interface Spot {
  turn?: number;
  /** One for each chapter, or for each saved verse. */
  lamps?: number;
  /** The one that stands at the top and shines: the chapter the reader is in, from 0. */
  lit?: number;
}
export interface World {
  /** Goes to a view, or away. */
  go: (pose: Pose | null, spot: Spot) => void;
  /** How much of the page has really arrived, 0 to 1. The flower opens and the ring closes with it. */
  grown: (share: number) => void;
  pause: (on: boolean) => void;
  /** A ring of light goes out from the flower. */
  stir: () => void;
  /** The room, the light or the words have changed. */
  again: () => void;
}

const canvas = () => byId<HTMLCanvasElement>("lotus");
const PAUSED_KEY = "geeta_ai_still";
let world: Promise<World | null> | null = null;
let pose: Pose | null = null;
let spot: Spot = {};
let paused = false;
let grown = 0;

/** A phone that saves data or has little room gets the picture. It weighs less than the drawing's own program would cost it. */
function light(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return nav.connection?.saveData === true || (nav.deviceMemory ?? 8) < 2 || window.matchMedia("(prefers-reduced-data: reduce), (forced-colors: active)").matches;
}

/** The flower as a picture: made by the same drawing, whole and open. */
function picture(): null {
  document.documentElement.dataset.flower = "picture";
  byId("motion").hidden = true;
  return null;
}

function open(): Promise<World | null> {
  if (light() || typeof WebGL2RenderingContext === "undefined") return Promise.resolve(picture());
  return import("./lotus.js")
    .then((made) => made.makeWorld(canvas(), byId("art"), calm))
    .then((mine) => {
      if (!mine) return picture();
      canvas().addEventListener("gone", () => {
        world = Promise.resolve(picture());
      });
      document.documentElement.dataset.flower = "drawn";
      byId("motion").hidden = calm();
      mine.pause(paused);
      return mine;
    })
    .catch(picture);
}

/** Shows this view of the place, or none. */
export function stand(next: Pose | null, at: Spot = {}): void {
  pose = next;
  spot = at;
  if (!next) stopSound();
  if (!next && !world) return;
  world ??= open();
  void world.then((w) => {
    if (pose !== next || spot !== at) return;
    w?.go(next, at);
    w?.grown(grown);
  });
}

/** Something good happened, such as a verse saved. The place answers with a ring of light. */
export const stir = (): void => void world?.then((w) => pose && w?.stir());

/** Something the page needs has arrived. Whatever happens on the line, the flower is open after four seconds. */
export function arrivals(parts: Promise<unknown>[]): void {
  let here = 0;
  const step = (share: number) => {
    grown = Math.max(grown, share);
    void world?.then((w) => pose && w?.grown(grown));
  };
  const one = () => step(++here / parts.length);
  parts.forEach((part) => part.then(one, one));
  setTimeout(() => step(1), 4_000);
}

/** The light or the size of the words has changed. */
export const relight = (): void => void world?.then((w) => pose && w?.again());

/* ---------- Two small controls: stop the movement, and a quiet sound that is off until someone asks for it ---------- */

let audio: AudioContext | null = null;
export function stopSound(): void {
  void audio?.close();
  audio = null;
  byId("sound").setAttribute("aria-pressed", "false");
}

/** A low, slow chord made on the phone itself, after Astra's. Nothing is fetched. */
function startSound(): void {
  audio = new AudioContext();
  const all = audio.createGain();
  all.gain.value = 0;
  all.gain.linearRampToValueAtTime(0.1, audio.currentTime + 2.5);
  all.connect(audio.destination);
  for (const [i, pitch] of [146.83, 220, 293.66, 294.05].entries()) {
    const tone = audio.createOscillator();
    const own = audio.createGain();
    const breath = audio.createOscillator();
    const deep = audio.createGain();
    tone.frequency.value = pitch;
    own.gain.value = 0.26;
    breath.frequency.value = 0.05 + i * 0.013;
    deep.gain.value = 0.1;
    breath.connect(deep).connect(own.gain);
    tone.connect(own).connect(all);
    tone.start();
    breath.start();
  }
  byId("sound").setAttribute("aria-pressed", "true");
}

export function nameControls(): void {
  byId("motion-word").textContent = t(paused ? "playMotion" : "pauseMotion");
  byId("motion").dataset.paused = String(paused);
}

export function initPlace(): void {
  try {
    paused = localStorage.getItem(PAUSED_KEY) === "yes";
  } catch {
    // Storage is off. It moves until someone stops it.
  }
  nameControls();
  const sound = byId("sound");
  sound.hidden = typeof AudioContext === "undefined";
  sound.addEventListener("click", () => (audio ? stopSound() : startSound()));
  byId("motion").addEventListener("click", () => {
    paused = !paused;
    try {
      if (paused) localStorage.setItem(PAUSED_KEY, "yes");
      else localStorage.removeItem(PAUSED_KEY);
    } catch {
      // The choice still holds until the page closes.
    }
    nameControls();
    void world?.then((w) => w?.pause(paused));
  });
  // Once words have gone under Back and Help, those two get a ground of their own (styles.css).
  let down = false;
  // On a phone these two scroll away with the flower. They are gone before they reach Back and Help, at any size of letters.
  let past = false;
  const controls = byId("scene-controls");
  window.addEventListener("scroll", () => {
    if (past !== controls.getBoundingClientRect().top < byId("top").getBoundingClientRect().bottom) {
      past = !past;
      document.body.toggleAttribute("data-past", past);
    }
    if (down === window.scrollY > 24) return;
    down = !down;
    document.body.toggleAttribute("data-down", down);
  }, { passive: true });
  document.addEventListener?.("visibilitychange", () => document.hidden && stopSound());
}
