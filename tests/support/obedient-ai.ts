// A stand-in for the Workers AI binding that answers the way the prompt asks, and in no other way.
//
// MockAIProvider replaces the whole provider and returns the app's own types, so it can never notice that a
// prompt asks for one format and the app accepts another. This stand-in sits one level lower: the real
// CloudflareWorkersAIProvider runs, its real prompts arrive here, and each reply is built from the JSON
// example inside that prompt. It holds no field names of its own beyond "segments", "results" and "accepted".
import { computeDeterministicEmbedding } from "../../src/retrieval/vector-port.js";

interface ChatInput {
  text?: string[];
  messages?: { role: string; content: string }[];
}

export interface ObedientAIOptions {
  /** The checking model turns every segment down, whatever verdict word the prompt offers. */
  rejectAll?: boolean;
  /** The writing model cites this passage instead of one from the evidence. */
  citePassageId?: string;
}

/** Every balanced {...} in the text that parses as JSON, outermost only. */
function jsonObjectsIn(text: string): Record<string, unknown>[] {
  const found: Record<string, unknown>[] = [];
  for (let start = text.indexOf("{"); start >= 0; start = text.indexOf("{", start + 1)) {
    for (let end = text.indexOf("}", start); end >= 0; end = text.indexOf("}", end + 1)) {
      try {
        found.push(JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>);
        start = end;
        break;
      } catch {
        // Not balanced yet: try the next closing brace.
      }
    }
  }
  return found;
}

function exampleWith(key: string, prompt: string): Record<string, unknown> | undefined {
  return jsonObjectsIn(prompt).find((o) => key in o);
}

/** Replaces the example's passage ids and verse numbers, at any depth, with ones from this request's evidence. */
function fillIn(value: unknown, passageId: string, ref: string, key = ""): unknown {
  if (Array.isArray(value)) return value.map((v) => fillIn(v, passageId, ref, key));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillIn(v, passageId, ref, k)]));
  }
  if (typeof value !== "string") return value;
  if (/passage/i.test(key)) return passageId;
  if (/ref/i.test(key)) return ref;
  return value;
}

export function makeObedientAI(options: ObedientAIOptions = {}): { binding: Ai; prompts: string[] } {
  const prompts: string[] = [];

  const reply = (system: string, user: string): string => {
    const generation = exampleWith("segments", system);
    if (generation) {
      const passageId = options.citePassageId ?? /passage_id=([^\s:]+)/.exec(user)?.[1];
      const ref = /\b(\d{1,2}\.\d{1,3})\b/.exec(user)?.[1];
      if (!passageId || !ref) throw new Error("The writing prompt carries no evidence to cite.");
      const filled = fillIn(generation, passageId, ref) as { segments: Record<string, unknown>[] };
      return JSON.stringify({
        ...filled,
        segments: filled.segments.map((s) => ({ ...s, text: "The verse points to steady effort in your own work." })),
      });
    }

    const validation = exampleWith("results", system) as { results: Record<string, unknown>[] } | undefined;
    if (validation) {
      const example = validation.results.find((r) => r.accepted === true) ?? validation.results[0]!;
      const { segments } = JSON.parse(user) as { segments: Record<string, unknown>[] };
      return JSON.stringify({
        results: segments.map((segment) => {
          // Copies the segment's own id into whichever id field the prompt asks for.
          const idField = Object.keys(example).find((k) => /id$/i.test(k)) ?? "segment_id";
          const id = segment[idField] ?? segment.id;
          return { ...example, [idField]: id, ...(options.rejectAll ? { accepted: false } : {}) };
        }),
      });
    }

    if (/safety/i.test(system)) return JSON.stringify({ level: "ordinary", uncertain: false, reason_code: "OK" });
    throw new Error("This prompt has no JSON example to follow. Update tests/support/obedient-ai.ts with the new format.");
  };

  const binding = {
    async run(_model: string, input: ChatInput) {
      const usage = { prompt_tokens: 100, completion_tokens: 50, neurons: 5 };
      if (input.text) return { data: input.text.map((t) => computeDeterministicEmbedding(t)), usage };
      const system = input.messages?.find((m) => m.role === "system")?.content ?? "";
      const user = input.messages?.filter((m) => m.role === "user").at(-1)?.content ?? "";
      prompts.push(system);
      return { response: reply(system, user), usage };
    },
  };
  return { binding: binding as unknown as Ai, prompts };
}
