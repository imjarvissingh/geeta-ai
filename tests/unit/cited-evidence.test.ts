import { expect, it } from "vitest";
import { CloudflareWorkersAIProvider } from "../../src/ai/provider-port.js";
import { readPlainReply } from "../../src/ai/plain-guide.js";
import type { VerseBundle } from "../../src/shared/types.js";

it.each(["1.1", "none"])("checks all paragraphs with only their evidence (%s)", async (ref) => {
  const bundles = [1, 2, 3].map(n => ({
    ref: "1." + n,
    translations: [{ id: "t" + n, text: "synthetic " + n }],
    commentaries: [{ id: "c" + n, text: "note " + n }],
  })) as VerseBundle[];
  const segments = readPlainReply("Verses: " + ref + "\nFirst\n\nSecond\n\nThird", "en", bundles);
  if (ref !== "none") segments[1]!.claims[0]!.passage_ids.push("c2");
  let payload = "";
  const ai = new CloudflareWorkersAIProvider({
    async run(_: string, input: { messages: { content: string }[] }) {
      payload = input.messages[1]!.content;
      return { response: '{"results":[]}' };
    },
  } as unknown as Ai);
  await ai.validateSemantics({ segments, bundles });
  const { segments: checked, evidence } = JSON.parse(payload);
  expect(checked.map((s: { text: string }) => s.text)).toEqual(["First", "Second", "Third"]);
  expect(evidence).toEqual(ref === "none" ? [] : [
    { ref: "1.1", passages: bundles[0]!.translations },
    { ref: "1.2", passages: bundles[1]!.commentaries },
  ]);
});
