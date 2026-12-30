import { afterEach, expect, it, vi } from "vitest";
import { turnBySwipe } from "../../web/src/book.js";
import { calm, watchMotion } from "../../web/src/motion.js";
import { tapFelt } from "../../web/src/verse.js";

afterEach(() => vi.unstubAllGlobals());

it("cancels a verse turn when the finger comes back, even under reduced motion", () => {
  const page = Object.assign(new EventTarget(), { style: { transform: "" } });
  const next = vi.fn();
  vi.stubGlobal("innerWidth", 360);
  vi.stubGlobal("getSelection", () => "");
  vi.stubGlobal("document", { documentElement: { dataset: {} } });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
  turnBySwipe(page as unknown as HTMLElement, undefined, next);
  const touch = (name: string, x: number) => page.dispatchEvent(Object.assign(new Event(name), { touches: [{ clientX: x, clientY: 5 }] }));
  touch("touchstart", 200);
  touch("touchmove", 80);
  expect(page.style.transform).toBe("");
  touch("touchmove", 199);
  touch("touchend", 199);
  expect(next).not.toHaveBeenCalled();
});

it("moves on a good phone that gives few cores, is still for someone who asked for that, and settles when out of sight", () => {
  const finish = vi.fn();
  const vibrate = vi.fn();
  const doc = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} }, getAnimations: () => [{ playState: "running", finish }] });
  vi.stubGlobal("document", doc);
  // Some phones give 2 to every page that asks, whatever they have.
  vi.stubGlobal("navigator", { hardwareConcurrency: 2, vibrate });
  let less = false;
  vi.stubGlobal("window", { matchMedia: () => ({ matches: less }) });
  watchMotion();
  expect(calm()).toBe(false);
  tapFelt();
  expect(vibrate).toHaveBeenCalledOnce();
  less = true;
  tapFelt();
  expect(vibrate).toHaveBeenCalledOnce();
  doc.hidden = true;
  doc.dispatchEvent(new Event("visibilitychange"));
  expect(finish).toHaveBeenCalledOnce();
  expect(doc.documentElement.dataset).toHaveProperty("away");
  // A page opened behind another one still gets its lotus: out of sight is not the same as asked to be still.
  less = false;
  expect(calm()).toBe(false);
  doc.hidden = false;
  doc.dispatchEvent(new Event("visibilitychange"));
  expect(doc.documentElement.dataset).not.toHaveProperty("away");
});
