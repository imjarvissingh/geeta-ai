// Geeta AI — Hindi verse meanings (SRC-16), kept apart from the reviewed corpus (ADR-020).
// They are modern meanings by readgita.com, not Besant's translation, and say so wherever they are shown.
import { detectLanguage } from "./language.js";
import type { RequestLang } from "./types.js";

export const HINDI_MEANINGS_PATH = "/data/hindi-meanings.json";

export interface HindiMeaningEntry {
  verse_id: string;
  /** Chapter.verse in the source set (700-verse numbering). */
  source_ref: string;
  text: string;
}

export interface HindiMeaningsFile {
  source_id: "SRC-16";
  /** The corpus these entries were matched against, by Sanskrit text. */
  corpus_version: string;
  attribution: string;
  author: string;
  licence: string;
  licence_url: string;
  source_url: string;
  source_commit: string;
  source_sha256: string;
  /** Changes to "reviewed" only when a named Gita reader has signed docs/HINDI_REVIEW.md. */
  review_status: "pending" | "reviewed";
  unmatched: { verse_id: string; reason: string }[];
  /** Verses whose Hindi was doubted. Their text is left out until a Gita reader settles it. */
  withheld: { verse_id: string; source_ref: string; reason: string }[];
  meanings: HindiMeaningEntry[];
}

export interface HindiMeaningView {
  text: string;
  notes: string[];
  credit?: { attribution: string; verseUrl: string; licence: string; licenceUrl: string };
  /** Opens a report with the verse filled in. Nothing is stored by the app. */
  reportUrl?: string;
}

const REPORT_PAGE = "https://github.com/imjarvissingh/geeta-ai/issues/new";

function reportUrl(ref: string): string {
  const title = `हिन्दी अर्थ में गलती: श्लोक ${ref}`;
  const body = `श्लोक ${ref} के हिन्दी अर्थ में क्या गलत है?\n\n\n(यह सबको दिखेगा। अपनी निजी जानकारी न लिखें।)`;
  return `${REPORT_PAGE}?${new URLSearchParams({ title, body })}`;
}

export const HINDI_LABEL = "हिन्दी अर्थ · आज की भाषा में";
const NOT_BESANT = "यह readgita.com का आज की हिन्दी में लिखा अर्थ है, एनी बेसेंट का अनुवाद नहीं।";
const NOT_REVIEWED = "इसकी जाँच अभी किसी विद्वान ने नहीं की है। इसमें गलती हो सकती है।";
const NO_MEANING = "इस श्लोक का हिन्दी अर्थ अभी उपलब्ध नहीं है।";
const WITHHELD = "इस श्लोक के हिन्दी अर्थ पर हमें पूरा भरोसा नहीं है, इसलिए उसे यहाँ नहीं दिखाया गया है।";

/** What to show for one verse, or null when the file says nothing about it. */
export function hindiMeaningFor(file: HindiMeaningsFile, verseId: string): HindiMeaningView | null {
  const entry = file.meanings.find((m) => m.verse_id === verseId);
  if (!entry) {
    if (file.withheld.some((w) => w.verse_id === verseId)) return { text: WITHHELD, notes: [] };
    return file.unmatched.some((u) => u.verse_id === verseId) ? { text: NO_MEANING, notes: [] } : null;
  }
  const [chapter, verse] = entry.source_ref.split(".");
  return {
    text: entry.text,
    notes: file.review_status === "reviewed" ? [NOT_BESANT] : [NOT_BESANT, NOT_REVIEWED],
    credit: {
      attribution: file.attribution,
      verseUrl: `https://readgita.com/hi/chapter-${chapter}/verse-${verse}`,
      licence: file.licence,
      licenceUrl: file.licence_url,
    },
    reportUrl: reportUrl(entry.source_ref),
  };
}

/** Whether this visitor reads Hindi: their own choice first, then a Hindi question, then the browser's language. */
export function readsHindi(choice: RequestLang, browserLang: string, question = ""): boolean {
  if (choice !== "auto") return choice === "hi";
  return /^hi\b/i.test(browserLang) || detectLanguage(question) === "hi";
}
