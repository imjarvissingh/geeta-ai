// Geeta AI — "Report this answer". Google Play asks this of every app whose AI writes answers: to tell the developer
// about a hurtful one without leaving the app. It sends a fixed choice and never any words (PRV-06), so it needs no new
// table. "Not really" under an answer sends the reason not_relevant, so the three reasons here are always reports
// (docs/ANDROID.md says how to read them).
import type { CopyKey } from "./copy.js";
import { add, button, el, reading, t } from "./dom.js";
import { fold } from "./verse.js";

/** What is wrong, and which of the server's fixed reasons stands for it. */
const WRONG: [CopyKey, string][] = [["reportHurtful", "tone"], ["reportFalse", "wrong_verse"], ["reportOther", "other"]];

export function reportAnswer(): HTMLElement {
  const status = el("p", "small");
  status.setAttribute("role", "status");
  const choices = WRONG.map(([words, reason]) => {
    const choice = button("btn btn-quiet", t(words), () => void send(reason));
    (choice.firstChild as HTMLElement).dataset.t = words;
    return choice;
  });
  const lock = (on: boolean) => choices.forEach((c) => (c.disabled = on));
  const tell = (words: CopyKey) => {
    status.dataset.t = words;
    status.textContent = t(words);
  };
  async function send(reason: string): Promise<void> {
    lock(true);
    // The server writes the real versions beside it.
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ v: 1, rating: "not_helpful", reason, lang: reading.lang, corpus_version: "page", model_version: "page" }),
    }).catch(() => null);
    if (!res?.ok) lock(false);
    tell(res?.ok ? "reported" : "feedbackFailed");
  }
  const box = fold(t("reportAnswer"));
  (box.firstChild as HTMLElement).dataset.t = "reportAnswer";
  box.className = "report-answer";
  add(box, ...choices, status);
  return box;
}
