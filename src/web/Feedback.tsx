import { type FormEvent, useEffect, useRef, useState } from "react";
import { FeedbackReason } from "../contracts/api.ts";
import { post } from "./api.ts";
import type { Text } from "./text.ts";

/** Rates one answer. Sends a fixed choice and the server's own receipt; there is no text box (PRD-08). */
export function Feedback({ id, receipt, t }: { id: string; receipt: string; t: Text }) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "closed">("idle");
  const result = useRef<HTMLParagraphElement>(null);
  const over = state === "sent" || state === "closed";
  useEffect(() => {
    if (over) result.current?.focus(); // the buttons are gone, so focus must not fall back to the page
  }, [over]);

  async function send(rating: "helpful" | "not_helpful", reason?: string) {
    if (state === "sending" || over) return;
    setState("sending");
    try {
      const r = await post("/api/feedback", { rating, receipt, ...(reason ? { reason } : {}) });
      // Refused receipts stay refused. Anything else can be sent again: the server keeps one rating per receipt.
      setState(r.ok ? "sent" : r.status === 400 || r.status === 403 ? "closed" : "failed");
    } catch {
      setState("failed");
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    send("not_helpful", String(new FormData(e.currentTarget).get("reason") ?? ""));
  }

  const message = {
    idle: "",
    sending: t.feedbackSending,
    sent: t.feedbackSent,
    failed: t.feedbackFailed,
    closed: t.feedbackClosed,
  }[state];
  return (
    <div className="space-y-2" data-testid="feedback" data-state={state}>
      {!over && (
        <>
          <fieldset className="space-y-2">
            <legend>{t.feedback}</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-disabled={state === "sending"} onClick={() => send("helpful")}>
                {t.helpful}
              </button>
              <button
                type="button"
                aria-expanded={asking}
                aria-disabled={state === "sending"}
                onClick={() => setAsking(!asking)}
              >
                {t.notHelpful}
              </button>
            </div>
          </fieldset>
          {asking && (
            <form method="post" onSubmit={submit} className="flex flex-wrap items-center gap-2">
              <label htmlFor={`${id}-reason`}>{t.reason}</label>
              <select id={`${id}-reason`} name="reason">
                <option value="">{t.noReason}</option>
                {FeedbackReason.options.map((r) => (
                  <option key={r} value={r}>
                    {t[`reason_${r}`]}
                  </option>
                ))}
              </select>
              <button type="submit" aria-disabled={state === "sending"}>
                {t.sendFeedback}
              </button>
            </form>
          )}
          <p className="text-soft text-sm">{t.feedbackPrivacy}</p>
        </>
      )}
      <p role="status" ref={result} tabIndex={-1}>
        {message}
      </p>
    </div>
  );
}
