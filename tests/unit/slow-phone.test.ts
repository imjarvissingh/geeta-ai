import { afterEach, expect, it, vi } from "vitest";
import { activity } from "../../web/src/lotus.js";
import { fetchToday } from "../../web/src/book.js";

afterEach(() => vi.unstubAllGlobals());

it.each(["slow-2g", "2g", "3g"])("skips background verse on %s", (effectiveType) => {
  vi.stubGlobal("navigator", { connection: { effectiveType } });
  vi.stubGlobal("fetch", vi.fn());
  void fetchToday();
  expect(fetch).not.toHaveBeenCalled();
});

it("fades to rest after inactivity and wakes at zero", () => {
  expect([25, 27.5, 30, 300, 0].map(activity)).toEqual([1, .5, 0, 0, 1]);
});
