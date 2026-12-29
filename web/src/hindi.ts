// Geeta AI — the Hindi meanings on verse leaves (SRC-16, ADR-020). They load once, when first needed.
import {
  HINDI_MEANINGS_PATH,
  hindiMeaningFor,
  type HindiMeaningsFile,
  type HindiMeaningView,
} from "../../src/shared/hindi-meanings.js";
import { add, button, el, link } from "./dom.js";

const LOAD_FAILED = "हिन्दी अर्थ अभी खुल नहीं सका। इंटरनेट देखकर दोबारा कोशिश कीजिए।";
const NOT_CHECKED = "। इसकी जाँच अभी किसी विद्वान ने नहीं की है।";
const REPORT_BUTTON = "यह हिन्दी गलत लगती है";
const REPORT_SENDING = "भेज रहे हैं…";
const REPORT_THANKS = "धन्यवाद। आपने बताया कि यह हिन्दी गलत लगती है, और हमने इसे दर्ज कर लिया है।";
const REPORT_FAILED = "माफ़ कीजिए, आपकी बात दर्ज नहीं हो सकी। कृपया थोड़ी देर बाद फिर कोशिश करें।";

let file: Promise<HindiMeaningsFile> | null = null;

function load(): Promise<HindiMeaningsFile> {
  file ??= fetch(HINDI_MEANINGS_PATH).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<HindiMeaningsFile>;
  });
  // A failed load is not remembered, so the next leaf tries again.
  file.catch(() => (file = null));
  return file;
}

/** One tap says the Hindi looks wrong. Only the verse and the language are sent. */
function reportRow(verseId: string): HTMLElement {
  const row = el("div", "report");
  const status = el("p", "leaf-src");
  status.setAttribute("role", "status");
  const report = button("text-btn", REPORT_BUTTON, () => void send());
  const send = async () => {
    report.disabled = true;
    status.textContent = REPORT_SENDING;
    try {
      const res = await fetch("/api/verses/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ v: 1, verse_id: verseId, lang: "hi" }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      report.hidden = true;
      status.textContent = REPORT_THANKS;
    } catch {
      report.disabled = false;
      status.textContent = REPORT_FAILED;
    }
  };
  add(row, report, status);
  return row;
}

export async function hindiMeaning(verseId: string): Promise<HindiMeaningView | null> {
  return hindiMeaningFor(await load(), verseId);
}

/**
 * Fills a place on a leaf with the Hindi meaning and its credit.
 * Resolves to false when there is no meaning to read, so the leaf can open the English instead.
 */
export async function fillHindi(slot: HTMLElement, verseId: string): Promise<boolean> {
  slot.lang = "hi";
  try {
    const pending = (await load()).review_status !== "reviewed";
    const view = await hindiMeaning(verseId);
    slot.textContent = "";
    if (!view) return false;
    slot.appendChild(el("p", view.credit ? "leaf-mean" : "leaf-src", view.text)).lang = "hi";
    if (!view.credit) return false;
    const src = el("p", "leaf-src", "हिन्दी अर्थ: ");
    add(src, link(view.credit.verseUrl, view.credit.attribution.replace(/^.*from /, "")), ", ", link(view.credit.licenceUrl, view.credit.licence));
    if (pending) add(src, NOT_CHECKED);
    add(slot, src, reportRow(verseId));
    return true;
  } catch {
    slot.textContent = "";
    slot.appendChild(el("p", "leaf-src", LOAD_FAILED));
    return false;
  }
}
