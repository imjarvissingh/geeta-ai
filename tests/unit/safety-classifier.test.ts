import { describe, it, expect, vi, afterEach } from "vitest";
import { CloudflareWorkersAIProvider } from "../../src/ai/provider-port.js";
import { SAFETY_MODEL } from "../../src/ai/safety-check.js";
import { withTimeLimits } from "../../src/ai/time-limit.js";

type RunInput = { model: string; messages: { role: string; content: string }[]; max_tokens: number; chat_template_kwargs?: unknown };

function provider(respond: (input: RunInput) => unknown) {
  const calls: RunInput[] = [];
  const ai = {
    run: async (model: string, input: RunInput) => {
      calls.push({ ...input, model });
      return respond(input);
    },
  };
  return { calls, port: new CloudflareWorkersAIProvider(ai as never) };
}

// Gemma answers in the chat-completions shape.
const reply = (level: string) => () => ({
  choices: [{ message: { content: JSON.stringify({ level }) } }],
  usage: { prompt_tokens: 400, completion_tokens: 7, neurons: 4 },
});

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
    await expect(withTimeLimits(port).assessSafety({ message: "x", history: [], signal: ctrl.signal })).rejects.toThrow();
  });

  it("uses the chosen model with its hidden reasoning off", async () => {
    const { calls, port } = provider(reply("ordinary"));
    await port.assessSafety({ message: "x", history: [] });
    expect(calls[0]).toMatchObject({ model: SAFETY_MODEL, chat_template_kwargs: { enable_thinking: false } });
  });
});

describe("Second try when the safety model is slow or fails", () => {
  afterEach(() => vi.useRealTimers());

  it("asks once when the answer comes quickly", async () => {
    const { calls, port } = provider(reply("distress"));
    const out = await port.assessSafety({ message: "x", history: [] });
    expect(calls).toHaveLength(1);
    expect(out.usage.neurons_milli).toBe(4_000);
  });

  it("asks again after a slow first call, and says that the first never reported", async () => {
    vi.useFakeTimers();
    let n = 0;
    const { calls, port } = provider(() => (n++ === 0 ? new Promise(() => {}) : reply("acute_crisis")()));
    const pending = port.assessSafety({ message: "x", history: [] });
    await vi.advanceTimersByTimeAsync(2_000);
    const out = await pending;
    expect(out.level).toBe("acute_crisis");
    expect(calls).toHaveLength(2);
    // The caller adds what the silent one can have cost at most (tests/integration/limits.test.ts).
    expect(out.usage.neurons_milli).toBe(4_000);
    expect(out.unreportedCalls).toBe(1);
  });

  it("asks again at once when the first call fails, and reports a failure when both do", async () => {
    let n = 0;
    const once = provider(() => {
      if (n++ === 0) throw new Error("down");
      return reply("ordinary")();
    });
    expect((await once.port.assessSafety({ message: "x", history: [] })).level).toBe("ordinary");

    const down = provider(() => {
      throw new Error("down");
    });
    await expect(down.port.assessSafety({ message: "x", history: [] })).rejects.toThrow();
    expect(down.calls).toHaveLength(2);
  });
});
