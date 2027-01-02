import { afterEach, expect, it, vi } from "vitest";
import { fetchToday } from "../../web/src/book.js";

afterEach(() => vi.unstubAllGlobals());

it.each(["slow-2g", "2g", "3g"])("skips background verse on %s", (effectiveType) => {
  vi.stubGlobal("navigator", { connection: { effectiveType } });
  vi.stubGlobal("fetch", vi.fn());
  void fetchToday();
  expect(fetch).not.toHaveBeenCalled();
});
