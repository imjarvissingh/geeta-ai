// A stand-in for the Workers AI binding that answers the way the prompt asks, and in no other way.
//
// MockAIProvider replaces the whole provider and returns the app's own types, so it can never notice that a
// prompt asks for one format and the app accepts another. This stand-in sits one level lower: the real
// CloudflareWorkersAIProvider runs, its real prompts arrive here, and each reply takes the form that prompt asks for.
import { computeDeterministicEmbedding } from "../../src/retrieval/vector-port.js";

interface ChatInput {
  text?: string[];
  messages?: { role: string; content: string }[];
}

export interface ObedientAIOptions {
  /** The checking model turns every segment down, whatever verdict word the prompt offers. */
  rejectAll?: boolean;
  /** The writing model names this verse instead of one from the evidence. */
  citeRef?: string;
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

export function makeObedientAI(options: ObedientAIOptions = {}): { binding: Ai; prompts: string[] } {
  const prompts: string[] = [];

  const reply = (system: string, user: string): string => {
    // The writing prompt asks for plain paragraphs under a first line that names the verses.
    if (/^First line: "Verses:"/m.test(system)) {
      const ref = options.citeRef ?? /\bVerse (\d{1,2}\.\d{1,3})\b/.exec(user)?.[1];
      if (!ref) throw new Error("The writing prompt carries no evidence to cite.");
      // It writes in the language the prompt names, because an answer in another one is turned down.
      const paragraphs = /^Write natural Hinglish/m.test(system)
        ? "Ye sochne wali baat hai.\n\nYe shlok kehta hai ki apna kaam mann se karo.\n\nAaj aap kaunsa ek kadam le sakte hain?"
        : /^Write natural spoken Hindi/m.test(system)
          ? "यह सोचने वाली बात है।\n\nयह श्लोक कहता है कि अपना काम मन से करो।\n\nआज आप कौन-सा एक क़दम ले सकते हैं?"
          : "That is a fair thing to wonder about.\n\nThe verse points to steady effort in your own work.\n\nWhat is one step you could take today?";
      return `Verses: ${ref}\n\n${paragraphs}`;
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

    if (exampleWith("matter", system)) return JSON.stringify({ about: user, matter: "other" });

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
