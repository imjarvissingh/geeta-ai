// Geeta AI — shows Hindi meanings on verse cards for people who read Hindi (SRC-16).
// Text only ever goes in through textContent (SEC-01).
import {
  HINDI_LABEL,
  HINDI_MEANINGS_PATH,
  hindiMeaningFor,
  type HindiMeaningsFile,
} from "../../src/shared/hindi-meanings.js";
import { quoteNoteFor } from "../../src/shared/quoted-speech.js";

const LOAD_FAILED = "हिन्दी अर्थ अभी लोड नहीं हो सका।";
const REPORT_BUTTON = "यह हिन्दी गलत लगती है";
const REPORT_SENDING = "भेज रहे हैं…";
const REPORT_THANKS = "धन्यवाद। आपने बताया कि यह हिन्दी गलत लगती है, और हमने इसे दर्ज कर लिया है।";
const REPORT_FAILED = "माफ़ कीजिए, आपकी बात दर्ज नहीं हो सकी। कृपया थोड़ी देर बाद फिर कोशिश करें।";

let on = false;
let file: Promise<HindiMeaningsFile> | null = null;

function load(): Promise<HindiMeaningsFile> {
  file ??= fetch(HINDI_MEANINGS_PATH).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<HindiMeaningsFile>;
  });
  // A failed load is not remembered, so the next card tries again.
  file.catch(() => (file = null));
  return file;
}

function line(tag: "p" | "span", className: string, text: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function link(href: string, text: string): HTMLAnchorElement {
  const a = document.createElement("a");
  a.href = href;
  a.textContent = text;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

/** One tap says the Hindi looks wrong. Only the verse and the language are sent. */
function reportRow(verseId: string): HTMLElement {
  const row = document.createElement("div");
  row.className = "feedback-row";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn-ghost";
  button.textContent = REPORT_BUTTON;
  const status = line("span", "status-note", "");
  status.setAttribute("role", "status");
  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = REPORT_SENDING;
    try {
      const res = await fetch("/api/verses/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ v: 1, verse_id: verseId, lang: "hi" }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      button.hidden = true;
      status.textContent = REPORT_THANKS;
    } catch {
      button.disabled = false;
      status.textContent = REPORT_FAILED;
    }
  });
  row.appendChild(button);
  row.appendChild(status);
  return row;
}

async function show(slot: HTMLElement): Promise<void> {
  slot.hidden = !on;
  if (!on || slot.dataset.filled) return;
  try {
    const view = hindiMeaningFor(await load(), slot.dataset.verseId ?? "");
    if (slot.dataset.filled) return;
    slot.dataset.filled = "yes";
    slot.textContent = "";
    if (!view) return;
    slot.appendChild(line("span", "badge-label", HINDI_LABEL));
    const quote = quoteNoteFor(slot.dataset.verseId ?? "");
    if (quote) slot.appendChild(line("p", "quote-note", quote.hi));
    slot.appendChild(line("p", "devanagari", view.text));
    if (view.notes.length > 0) slot.appendChild(line("p", "verse-meta", view.notes.join(" ")));
    if (view.credit) {
      const credit = line("p", "verse-meta", "श्रेय: ");
      credit.appendChild(link(view.credit.verseUrl, view.credit.attribution));
      credit.appendChild(document.createTextNode(" · "));
      credit.appendChild(link(view.credit.licenceUrl, view.credit.licence));
      slot.appendChild(credit);
    }
    if (view.credit) slot.appendChild(reportRow(slot.dataset.verseId ?? ""));
  } catch {
    if (!slot.dataset.filled) slot.textContent = LOAD_FAILED;
  }
}

/** The place on a verse card where the Hindi meaning goes. Hidden until the visitor reads Hindi. */
export function hindiSlot(verseId: string): HTMLElement {
  const slot = document.createElement("div");
  slot.className = "verse-translation verse-hindi";
  slot.lang = "hi";
  slot.dataset.verseId = verseId;
  void show(slot);
  return slot;
}

/** Turns Hindi meanings on or off for every card, including those already on the page. */
export function setHindiReader(reads: boolean): void {
  on = reads;
  document.querySelectorAll<HTMLElement>(".verse-hindi").forEach((slot) => void show(slot));
}
