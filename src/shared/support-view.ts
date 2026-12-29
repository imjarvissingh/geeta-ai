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
}

export function supportPanelFor(event: string, data: Record<string, unknown>): SupportPanel | null {
  const resources = Array.isArray(data.resources) ? (data.resources as SupportResource[]) : VERIFIED_SUPPORT_RESOURCES;

  if (event === "support") {
    const heading = data.level === "persona_boundary" ? "Who is answering you" : "Support & Verified Helplines";
    return { heading, message: String(data.message ?? ""), resources, takesFocus: true };
  }
  if (event === "warning" && data.code === "SUPPORT_AVAILABLE") {
    return { heading: "Support, if you want it", message: String(data.message ?? ""), resources, takesFocus: false };
  }
  if (event === "error" && data.safety === "SAFETY_UNAVAILABLE") {
    const support = data.support as { message?: string } | undefined;
    return {
      heading: "Message not assessed",
      message: support?.message ?? NOT_ASSESSED_SUPPORT_TEXT.en,
      resources,
      takesFocus: true,
    };
  }
  return null;
}
