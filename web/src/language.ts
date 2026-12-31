// Geeta AI — another language in one tap, from any screen (UXR-07).
import type { LangCode } from "../../src/shared/types.js";
import { byId, reading, t } from "./dom.js";

const LANGS = ["hi", "hinglish", "en"] as const satisfies readonly LangCode[];

/** Shows which one is in use, and says so to someone who cannot see it. */
export function markLanguage(announce = false): void {
  for (const lang of LANGS) byId(`quick-${lang}`).setAttribute("aria-pressed", String(lang === reading.lang));
  if (announce) byId("language-status").textContent = t("languageNow");
}

export function bindLanguage(change: (lang: LangCode) => void): void {
  for (const lang of LANGS) byId(`quick-${lang}`).addEventListener("click", () => lang !== reading.lang && change(lang));
}
