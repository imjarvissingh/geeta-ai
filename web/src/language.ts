import type { LangCode } from "../../src/shared/types.js";
import { byId, reading } from "./dom.js";

const notices = { en: "Language changed to English", hi: "भाषा हिन्दी हो गई है", hinglish: "Ab bhaasha Hinglish hai" };

export function markLanguage(announce = false): void {
  for (const lang of Object.keys(notices) as LangCode[]) {
    byId("quick-" + lang).setAttribute("aria-pressed", String(lang === reading.lang));
  }
  if (announce) byId("language-status").textContent = notices[reading.lang];
}

export function bindLanguage(change: (lang: LangCode) => void): void {
  for (const lang of Object.keys(notices) as LangCode[]) {
    byId("quick-" + lang).addEventListener("click", () => {
      if (lang !== reading.lang) change(lang);
    });
  }
}
