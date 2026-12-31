import type { LangCode } from "../../../src/shared/types.js";

type Words = Record<LangCode, string>;

export const UCOPY = {
  stepContext: { en: "Context", hi: "संदर्भ", hinglish: "Context" },
  stepSanskrit: { en: "Sanskrit", hi: "संस्कृत", hinglish: "Sanskrit" },
  stepWords: { en: "Words", hi: "शब्द", hinglish: "Shabd" },
  stepMeaning: { en: "Meaning", hi: "अर्थ", hinglish: "Matlab" },
  stepDepth: { en: "Next", hi: "आगे", hinglish: "Aage" },
  stepsLabel: { en: "Steps to understand this verse", hi: "इस श्लोक को समझने के चरण", hinglish: "Is shlok ko samajhne ke steps" },
  prevStep: { en: "Previous step", hi: "पिछला चरण", hinglish: "Pichhla step" },
  nextStep: { en: "Next step", hi: "अगला चरण", hinglish: "Agla step" },
  chapterTheme: { en: "Chapter theme", hi: "अध्याय का विषय", hinglish: "Adhyay ka vishay" },
  beforeThis: { en: "Just before this verse", hi: "इससे ठीक पहले का श्लोक", hinglish: "Isse theek pehle ka shlok" },
  afterThis: { en: "What comes next", hi: "इसके आगे का श्लोक", hinglish: "Iske aage ka shlok" },
  tapLine: {
    en: "Tap any line to read it on its own.",
    hi: "किसी भी पंक्ति को अलग से पढ़ने के लिए उस पर दबाएँ।",
    hinglish: "Kisi bhi line ko alag se padhne ke liye us par tap karein.",
  },
  lineOf: { en: "Line {n} of {total}", hi: "पंक्ति {n} / {total}", hinglish: "Line {n} / {total}" },
  allLines: { en: "Show all lines together", hi: "सभी पंक्तियाँ एक साथ देखें", hinglish: "Saari lines ek saath dekhein" },
  tapWord: {
    en: "Tap a Sanskrit word to see where it sits in the verse.",
    hi: "श्लोक में किसी संस्कृत शब्द की जगह देखने के लिए उस पर दबाएँ।",
    hinglish: "Shlok me kisi Sanskrit shabd ki jagah dekhne ke liye us par tap karein.",
  },
  wordInLine: { en: "In line {n}:", hi: "पंक्ति {n} में:", hinglish: "Line {n} me:" },
  wordUnchecked: {
    en: "Word-by-word meanings are not yet checked by a Gita scholar, so only the stored Sanskrit words are shown here.",
    hi: "शब्द-दर-शब्द अर्थ की जाँच अभी किसी गीता विद्वान ने नहीं की है, इसलिए यहाँ सिर्फ़ मूल संस्कृत शब्द दिखाए गए हैं।",
    hinglish: "Shabd-dar-shabd matlab abhi kisi Gita scholar ne check nahi kiya hai, isliye yahan sirf asli Sanskrit shabd dikhaye gaye hain.",
  },
  compareBoth: { en: "Compare Hindi & English", hi: "हिन्दी और अंग्रेज़ी साथ देखें", hinglish: "Hindi aur English saath dekhein" },
  hideCompare: { en: "Show one language", hi: "एक ही भाषा देखें", hinglish: "Ek hi bhasha dekhein" },
  noCommentaries: {
    en: "No traditional commentary is stored for this verse yet.",
    hi: "इस श्लोक की पारंपरिक टीका अभी उपलब्ध नहीं है।",
    hinglish: "Is shlok ki commentary abhi available nahi hai.",
  },
  openChapter: { en: "Read in chapter", hi: "अध्याय में पढ़ें", hinglish: "Adhyay me padhein" },
  understandNext: { en: "Understand {ref}", hi: "{ref} को समझें", hinglish: "{ref} ko samjhein" },
  stepCount: { en: "Step {n} of 5", hi: "चरण {n} / 5", hinglish: "Step {n} / 5" },
} satisfies Record<string, Words>;

export type UCopyKey = keyof typeof UCOPY;
export const uSay = (key: UCopyKey, lang: LangCode): string => UCOPY[key][lang];
