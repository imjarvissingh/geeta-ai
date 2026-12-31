// Geeta AI — after an answer: one small step for today, and a question to go on with (UXR-06). The words are the page's own,
// written ahead, and no AI is asked for them. The question only goes into the box. Nothing is sent until the reader sends it.
import type { CopyKey } from "./copy.js";
import { add, button, byId, el, t } from "./dom.js";

const STEPS = ["step1", "step2", "step3", "step4"] as const satisfies readonly CopyKey[];

/** `ref` is the verse the answer rests on, and `turn` counts the answers, so that two in a row do not say the same.
 *  `hasStep`: the answer ended with a step of its own, as Krishna's voice does, so only the question comes. */
export function nextStep(ref: string, turn: number, hasStep = false): HTMLElement {
  const box = el("section", "next-step");
  // data-t: these take another language with the rest of the page (main.ts).
  const say = <T extends HTMLElement>(node: T, key: CopyKey): T => {
    node.textContent = t(key).replace("{ref}", ref);
    node.dataset.t = key;
    node.dataset.ref = ref;
    return node;
  };
  const go = button("btn", "", () => {
    const box = byId<HTMLTextAreaElement>("chat-input");
    // What someone has begun to write is theirs.
    if (!box.value.trim()) {
      box.value = go.textContent ?? "";
      box.dispatchEvent?.(new Event("input", { bubbles: true }));
    }
    box.focus();
  });
  say(go.firstChild as HTMLElement, "followUp");
  if (!hasStep) add(box, say(el("h3"), "stepTitle"), say(el("p"), STEPS[(new Date().getDate() + turn) % STEPS.length]!));
  add(box, go);
  return box;
}
