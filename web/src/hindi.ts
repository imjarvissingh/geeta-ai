// Geeta AI — the Hindi meanings on verse leaves (SRC-16, ADR-020). They load once, when first needed.
import {
  HINDI_MEANINGS_PATH,
  hindiMeaningFor,
  type HindiMeaningsFile,
  type HindiMeaningView,
} from "../../src/shared/hindi-meanings.js";
import { add, el, link } from "./dom.js";

const LOAD_FAILED = "हिन्दी अर्थ अभी खुल नहीं सका। इंटरनेट देखकर दोबारा कोशिश कीजिए।";
const NOT_CHECKED = "। विद्वान की जाँच बाकी है।";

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
    slot.appendChild(el("p", "leaf-mean", view.text)).lang = "hi";
    if (!view.credit) return false;
    const src = el("p", "leaf-src", "हिन्दी अर्थ: ");
    add(src, link(view.credit.verseUrl, view.credit.attribution.replace(/^.*from /, "")), ", ", link(view.credit.licenceUrl, view.credit.licence));
    if (pending) add(src, NOT_CHECKED);
    slot.appendChild(src);
    return true;
  } catch {
    slot.textContent = "";
    slot.appendChild(el("p", "leaf-src", LOAD_FAILED));
    return false;
  }
}
