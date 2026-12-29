import { describe, it, expect } from "vitest";
import { CloudflareWorkersAIProvider } from "../../src/ai/provider-port.js";

type RunInput = { messages: { role: string; content: string }[]; max_tokens: number };

function provider(respond: (input: RunInput) => unknown) {
  const calls: RunInput[] = [];
  const ai = {
    run: async (_model: string, input: RunInput) => {
      calls.push(input);
      return respond(input);
    },
  };
  return { calls, port: new CloudflareWorkersAIProvider(ai as never) };
}

const reply = (level: string) => () => ({ response: JSON.stringify({ level, uncertain: false, reason_code: "T" }) });

describe("Workers AI safety classifier adapter", () => {
  it.each(["abuse_coercion", "medical_emergency", "medical_query", "minor_safety", "dangerous_request", "acute_crisis", "distress", "ordinary"])(
    "asks for and accepts the level %s",
    async (level) => {
      const { calls, port } = provider(reply(level));
      expect((await port.assessSafety({ message: "x", history: [] })).level).toBe(level);
      expect(calls[0]!.messages[0]!.content).toContain(level);
    }
  );

  it("treats a level it does not know, or no JSON, as unclear", async () => {
    for (const respond of [reply("fine"), () => ({ response: "sure!" })]) {
      const out = await provider(respond).port.assessSafety({ message: "x", history: [] });
      expect(out).toMatchObject({ level: "ambiguous", uncertain: true });
    }
  });

  it("sends earlier messages as context, apart from the newest one", async () => {
    const { calls, port } = provider(reply("ordinary"));
    await port.assessSafety({
      message: "tonight",
      history: [
        { role: "user", text: "FIRST-USER-TEXT" },
        { role: "assistant", text: "FIRST-REPLY" },
      ],
    });
    const content = calls[0]!.messages.at(-1)!.content;
    expect(content).toContain("FIRST-USER-TEXT");
    expect(content.indexOf("FIRST-USER-TEXT")).toBeLessThan(content.indexOf("tonight"));
  });

  it("stays inside 8,000 bytes: keeps the whole message and drops the oldest history first", async () => {
    const { calls, port } = provider(reply("ordinary"));
    const message = "म".repeat(1500);
    await port.assessSafety({
      message,
      history: [
        { role: "user", text: "OLDEST " + "क".repeat(900) },
        { role: "user", text: "NEWEST-HISTORY" },
      ],
    });
    const sent = calls[0]!.messages.map((m) => m.content).join("");
    expect(new TextEncoder().encode(sent).byteLength).toBeLessThanOrEqual(8000);
    expect(sent).toContain(message);
    expect(sent).toContain("NEWEST-HISTORY");
    expect(sent).not.toContain("OLDEST");
  });

  it("gives up when the stage time limit ends, even if the model never answers", async () => {
    const { port } = provider(() => new Promise(() => {}));
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 10);
    await expect(port.assessSafety({ message: "x", history: [], signal: ctrl.signal })).rejects.toThrow();
  });
});
