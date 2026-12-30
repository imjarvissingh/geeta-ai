import { expect, it, vi } from "vitest";
import { withSecondTry } from "../../src/ai/safety-check.js";
import { runHybridRetrieval } from "../../src/retrieval/hybrid.js";
import { makeApp } from "../support/app.js";

it("starts no model work after cancellation", async () => {
  const start = vi.fn(async () => "late");
  await expect(withSecondTry(start, AbortSignal.abort())).rejects.toThrow("ABORTED");
  expect(start).not.toHaveBeenCalled();
});

it("stops waiting when both model calls are stuck", async () => {
  const controller = new AbortController();
  const start = vi.fn(() => new Promise<never>(() => {}));
  const result = withSecondTry(start, controller.signal, 0);
  await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(2));
  controller.abort();
  await expect(result).rejects.toThrow("ABORTED");
}, 1000);

it("does not ask what a message is about for someone who has left", async () => {
  const { deps } = await makeApp();
  const readMatter = vi.spyOn(deps.ai, "readMatter");
  const result = await runHybridRetrieval({ ...deps, message: "duty", signal: AbortSignal.abort() });
  expect(readMatter).not.toHaveBeenCalled();
  expect(result.matterCall).toBeUndefined();
});

it("does not spend an embedding after cancellation during database reads", async () => {
  const { deps } = await makeApp();
  const embed = vi.spyOn(deps.ai, "embed");
  const result = await runHybridRetrieval({ ...deps, message: "duty", signal: AbortSignal.abort() });
  expect(embed).not.toHaveBeenCalled();
  expect(result.embeddingTried).toBe(false);
});
