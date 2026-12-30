import { afterEach, expect, it, vi } from "vitest";
import { turnBySwipe } from "../../web/src/book.js";
import { watchMotion } from "../../web/src/motion.js";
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

it("suppresses vibration on limited devices and settles animations on hide", () => {
  const finish = vi.fn();
  const vibrate = vi.fn();
  const doc = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} }, getAnimations: () => [{ playState: "running", finish }] });
  vi.stubGlobal("document", doc);
  vi.stubGlobal("navigator", { deviceMemory: 1, vibrate });
  watchMotion();
  tapFelt();
  expect(vibrate).not.toHaveBeenCalled();
  doc.hidden = true;
  doc.dispatchEvent(new Event("visibilitychange"));
  expect(finish).toHaveBeenCalledOnce();
  expect(doc.documentElement.dataset).toHaveProperty("away");
  doc.hidden = false;
  doc.dispatchEvent(new Event("visibilitychange"));
  expect(doc.documentElement.dataset).not.toHaveProperty("away");
});
