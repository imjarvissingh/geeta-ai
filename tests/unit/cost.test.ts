// The budget ledger and its prices (audit findings 7 and 8, CST-02, CST-04).
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { livePricingConfig, priceStage1Milli, priceStage2GenerationAndValidationMilli, withPricedUsage } from "../../src/ai/pricing.js";
import { initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { OperationsRepository } from "../../src/data/ops-repo.js";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { PROVISIONAL_RATES } from "../../src/shared/constants.js";

const BIG = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const FAST = "@cf/meta/llama-3.1-8b-instruct-fast";

async function invoked() {
  const db = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await initOperationsDatabase(db);
  const ops = new OperationsRepository(db);
  await ops.reserve({ id: "r", dayUtc: "2026-12-29", pool: "guided", amountMilli: 100, capMilli: 1_000, nowSec: 1 });
  await ops.invoke("r");
  const settle = (reportedMilli: number | null, reliable = true) => ops.settle({ id: "r", reportedMilli, reliable, nowSec: 2 });
  return { ops, settle };
}

describe("Two cost reports for one request at the same moment", () => {
  it.each([
    ["high first", [140, 20]],
    ["low first", [20, 140]],
  ])("keeps the overrun after settling, %s", async (_n, [a, b]) => {
    const { ops, settle } = await invoked();
    await settle(10);
    await Promise.all([settle(a!), settle(b!)]);
    expect(await ops.getReservation("r")).toMatchObject({ used: 140, reported: 140, discrepancy: 1 });
  });

  it.each([
    ["high first", [140, 20]],
    ["low first", [20, 140]],
  ])("keeps the overrun when both are the first report, %s", async (_n, [a, b]) => {
    const { ops, settle } = await invoked();
    await Promise.all([settle(a!), settle(b!)]);
    expect(await ops.getReservation("r")).toMatchObject({ used: 140, reported: 140, discrepancy: 1, state: "SETTLED_CONFIRMED" });
  });

  it("never lowers a full charge when a small report arrives beside a missing one", async () => {
    const { ops, settle } = await invoked();
    await Promise.all([settle(null, false), settle(20)]);
    expect(await ops.getReservation("r")).toMatchObject({ used: 100, reported: 20 });
  });
});

describe("Live prices", () => {
  const cfg = livePricingConfig(BIG, "none")!;

  it("refuses a model without a known price", () => {
    expect(livePricingConfig("@cf/some/new-model", "none")).toBeNull();
  });

  it("does not take a missing output count for free output", async () => {
    const usage = async (model: string) => {
      const ai = withPricedUsage({ run: async () => ({ usage: { prompt_tokens: 10 } }) } as unknown as Ai);
      return ((await ai.run(model as never, {} as never)) as unknown as { usage: { neurons?: number } }).usage.neurons;
    };
    expect(await usage("@cf/google/gemma-4-26b-a4b-it")).toBeUndefined();
    // The search model writes nothing, so the input is its whole cost.
    expect(await usage("@cf/baai/bge-m3")).toBeCloseTo(0.01075);
  });

  it("turns token counts into Neurons at Cloudflare's rates", async () => {
    // Real totals from this account on 2026-12-28: 221.77 and 20.75 Neurons.
    const run = async (model: string, prompt_tokens: number, completion_tokens: number) => {
      const ai = withPricedUsage({ run: async () => ({ response: "x", usage: { prompt_tokens, completion_tokens } }) } as unknown as Ai);
      return (await ai.run(model as never, {} as never)) as unknown as { response: string; usage: { neurons?: number } };
    };
    expect((await run(BIG, 1596, 875)).usage.neurons).toBeCloseTo(221.77, 1);
    expect((await run(FAST, 1736, 390)).usage.neurons).toBeCloseTo(20.75, 1);
    expect((await run("@cf/some/new-model", 10, 10)).usage.neurons).toBeUndefined();
  });

  it("keeps a figure Cloudflare reports itself, and leaves an empty report empty", async () => {
    const reply = (usage: unknown) => withPricedUsage({ run: async () => ({ usage }) } as unknown as Ai).run(BIG as never, {} as never) as Promise<unknown>;
    expect(await reply({ prompt_tokens: 10, completion_tokens: 1, neurons: 7 })).toEqual({ usage: { prompt_tokens: 10, completion_tokens: 1, neurons: 7 } });
    expect(await reply({ prompt_tokens: 0 })).toEqual({ usage: { prompt_tokens: 0 } });
    expect(await reply(undefined)).toEqual({ usage: undefined });
  });

  it("holds more than a real turn can cost, so a normal answer never trips the overrun lock", () => {
    // One short verse and a short question, with every output limit used up.
    const evidence = "P-V0094-en: Thy business is with the action only, never with its fruits.";
    const held =
      priceStage1Milli("Hi", "Hi", cfg) + priceStage2GenerationAndValidationMilli(`Message: Hi\nEvidence:\n${evidence}`, evidence, cfg);
    const cost = (rate: { i: number; o: number }, input: number, output: number) => (input * rate.i + output * rate.o) / 1_000;
    const big = { i: 26_668 , o: 204_805 };
    const fast = { i: 4_119, o: 34_868 };
    const worst = cost(fast, 420, 80) + cost(big, 450, 600) + cost(big, 1_100, 200);
    expect(held).toBeGreaterThan(worst);
  });

  it("reserves for the same output limits the live calls ask for", () => {
    const src = readFileSync("src/ai/provider-port.ts", "utf8");
    const limits = [...src.matchAll(/max_tokens: (\d+)/g)].map((m) => Number(m[1]));
    const { safetyMaxOutputTokens, matterMaxOutputTokens, generationMaxOutputTokens, validationMaxOutputTokens } = PROVISIONAL_RATES;
    // Safety, matter, the two readings for Krishna's voice, writing and checking.
    expect(limits.length).toBe(6);
    expect(limits[0]).toBeLessThanOrEqual(safetyMaxOutputTokens);
    expect(limits[1]).toBeLessThanOrEqual(matterMaxOutputTokens);
    expect(limits[2]).toBeLessThanOrEqual(PROVISIONAL_RATES.sorterMaxOutputTokens);
    expect(limits[3]).toBeLessThanOrEqual(PROVISIONAL_RATES.pickerMaxOutputTokens);
    expect(limits.at(-1)).toBeLessThanOrEqual(validationMaxOutputTokens);
    expect(Math.max(...limits)).toBeLessThanOrEqual(generationMaxOutputTokens);
  });
});
