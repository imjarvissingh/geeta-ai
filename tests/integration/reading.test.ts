import { expect, it } from "vitest";
import { routeRequest } from "../../src/worker/router.js";
import { makeApp, ORIGIN, countingAi } from "../support/app.js";
import { buildPublicCorpus } from "../support/public-corpus.js";

const request = () => new Request(ORIGIN + "/api/browse/paths/restless-mind");

it("links the question to the reply and practice with the original passages", async () => {
  const { ai, calls } = countingAi();
  const corpus = await buildPublicCorpus();
  const { deps } = await makeApp({ corpus, ai });
  const response = await routeRequest(request(), deps);
  expect(response.status).toBe(200);
  expect(response.headers.has("Set-Cookie")).toBe(false);
  const data = await response.json() as { steps: { prompt: Record<string, string>, verse: { ref: string } }[] };
  expect(data).toMatchObject({ scholar_review: "pending", v: 1 });
  expect(data.steps.map(s => s.verse.ref)).toEqual(["6.34", "6.35", "6.26", "6.17"]);
  for (const step of data.steps) {
    expect(step.verse).toEqual((await corpus.resolveVerse(6, Number(step.verse.ref.slice(2))))?.primary);
    for (const lang of ["en", "hi", "hinglish"]) expect(step.prompt[lang]).toBeTruthy();
  }
  expect(calls).toEqual([]);
});

it("withholds an incomplete path", async () => {
  const { deps } = await makeApp();
  expect((await routeRequest(request(), deps)).status).toBe(503);
});
