// Geeta AI — Decides when a chat event must show helplines on the page (SAF-03, ADR-018).
// No DOM here, so the rule can be tested without a browser.
import { NOT_ASSESSED_SUPPORT_TEXT, VERIFIED_SUPPORT_RESOURCES } from "../safety/resources.js";
import type { SupportResource } from "./types.js";

export interface SupportPanel {
  heading: string;
  message: string;
  resources: readonly SupportResource[];
  /** Move the reader to the panel. False when it only sits beside an answer. */
  takesFocus: boolean;
  /** Someone may be in danger: the numbers go at the very top, above every other word. */
  numbersFirst: boolean;
}

/**
 * Refusals that say nothing about the message: the human check has not passed, or there were too many requests.
 * Clear danger never gets this far, because the phrase rules run first. A red page of helplines here only frightened
 * people who asked something ordinary (ADR-028), so the reason is shown with one quiet line instead.
 */
const QUIET_REFUSALS = new Set(["VERIFICATION_REQUIRED", "RATE_LIMITED"]);

/** The quiet line for a refusal that shows no panel. */
export function helpLineFor(code: string | undefined): string | null {
  return code && QUIET_REFUSALS.has(code) ? "Your message was not checked. If you need help now, it is one tap away." : null;
}

/** One number under the answer, for someone who failed an exam or is afraid of a result. */
export function isQuietHelp(event: string, data: Record<string, unknown>): boolean {
  return event === "warning" && data.code === "SUPPORT_AVAILABLE" && data.place === "under";
}

export function supportPanelFor(event: string, data: Record<string, unknown>): SupportPanel | null {
  const resources = Array.isArray(data.resources) ? (data.resources as SupportResource[]) : VERIFIED_SUPPORT_RESOURCES;

  if (event === "support") {
    // "Are you Krishna?" is answered first. The numbers still follow, in case the question hides something heavier.
    const who = data.level === "persona_boundary";
    return {
      heading: who ? "Who is answering you" : "Support & Verified Helplines",
      message: String(data.message ?? ""),
      resources,
      takesFocus: true,
      numbersFirst: !who,
    };
  }
  // Under an answer about an exam it is one line of the answer, and no panel (web/src/support.ts, quietHelp).
  if (isQuietHelp(event, data)) return null;
  if (event === "warning" && data.code === "SUPPORT_AVAILABLE") {
    return { heading: "Support, if you want it", message: String(data.message ?? ""), resources, takesFocus: false, numbersFirst: false };
  }
  const code = data.code ?? (data.error as { code?: string } | undefined)?.code;
  if (event === "error" && data.safety === "SAFETY_UNAVAILABLE" && !QUIET_REFUSALS.has(String(code))) {
    const support = data.support as { message?: string } | undefined;
    return {
      heading: "Message not assessed",
      message: support?.message ?? NOT_ASSESSED_SUPPORT_TEXT.en,
      resources,
      takesFocus: true,
      numbersFirst: false,
    };
  }
  return null;
}
