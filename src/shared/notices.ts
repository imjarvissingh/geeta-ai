// Geeta AI — every notice the server can put beside an answer, in the three languages of the page (UXR-07).
// The page shows only words from here, picked by name. A code never reaches a reader.
import type { LangCode, WarningCode } from "./types.js";

export type Words = Record<LangCode, string>;

interface Notice {
  code: WarningCode;
  /** null: nothing a reader can use. It stays in the daily counts and off the screen. */
  words: Words | null;
}

export const NOTICES = {
  /** Search by meaning failed and word search took over. Counted as LEXICAL_ONLY (RUNBOOK). */
  word_search: { code: "LEXICAL_ONLY", words: null },
  /** The reply itself says that the question is not about the Gita. */
  out_of_scope: { code: "NO_RELEVANT_VERSE", words: null },
  no_verse: {
    code: "NO_RELEVANT_VERSE",
    words: {
      en: "I did not find a verse that fits this well.",
      hi: "इससे ठीक-ठीक मेल खाता श्लोक नहीं मिला।",
      hinglish: "Isse theek-theek milta shlok nahi mila.",
    },
  },
  one_tradition: {
    code: "SINGLE_TRADITION",
    words: {
      en: "This shows how one line of teachers reads the verse. Others may read it differently.",
      hi: "यहाँ एक ही परंपरा के आचार्यों की व्याख्या है। दूसरे आचार्य इसे अलग समझ सकते हैं।",
      hinglish: "Yahan ek hi parampara ke aacharyon ki vyakhya hai. Doosre aacharya ise alag samajh sakte hain.",
    },
  },
  share_used: {
    code: "GUIDANCE_UNAVAILABLE",
    words: {
      en: "A lot was asked from your internet connection today, so the AI has not answered this one. It can again from 5:30 in the morning, India time.",
      hi: "आपके इंटरनेट कनेक्शन से आज बहुत कुछ पूछा जा चुका है, इसलिए AI ने इसका जवाब नहीं दिया। भारत में सुबह 5:30 बजे से फिर जवाब मिलेंगे।",
      hinglish: "Aapke internet connection se aaj bahut kuch poocha ja chuka hai, isliye AI ne iska jawab nahi diya. India me subah 5:30 baje se phir jawab milenge.",
    },
  },
  hour_used: {
    code: "GUIDANCE_UNAVAILABLE",
    words: {
      en: "You have had all the AI answers for this hour. You can get more within an hour.",
      hi: "इस घंटे के सारे AI जवाब आप ले चुके हैं। एक घंटे के भीतर और मिल जाएँगे।",
      hinglish: "Is ghante ke saare AI jawab aap le chuke hain. Ek ghante ke andar aur mil jayenge.",
    },
  },
  budget_used: {
    code: "GUIDANCE_UNAVAILABLE",
    words: {
      en: "Today’s free AI answers have run out. They start again at 5:30 in the morning, India time.",
      hi: "आज के मुफ़्त AI जवाब ख़त्म हो गए। भारत में सुबह 5:30 बजे फिर शुरू होंगे।",
      hinglish: "Aaj ke free AI jawab khatam ho gaye. India me subah 5:30 baje phir shuru honge.",
    },
  },
  not_written: {
    code: "GUIDANCE_UNAVAILABLE",
    words: {
      en: "The AI could not write an answer this time.",
      hi: "इस बार AI जवाब नहीं लिख सका।",
      hinglish: "Is baar AI jawab nahi likh saka.",
    },
  },
  withheld: {
    code: "GUIDANCE_WITHHELD",
    words: {
      en: "The AI wrote an answer, but it did not pass our check, so it is not shown.",
      hi: "AI ने जवाब लिखा, पर वह हमारी जाँच में सही नहीं निकला, इसलिए यहाँ नहीं दिखाया गया।",
      hinglish: "AI ne jawab likha, par wo hamari jaanch me sahi nahi nikla, isliye yahan nahi dikhaya gaya.",
    },
  },
  part_withheld: {
    code: "PARTIAL_GUIDANCE",
    words: {
      en: "One part of the AI’s answer did not pass our check, so it is left out.",
      hi: "AI के जवाब का एक हिस्सा हमारी जाँच में सही नहीं निकला, इसलिए उसे छोड़ दिया गया है।",
      hinglish: "AI ke jawab ka ek hissa hamari jaanch me sahi nahi nikla, isliye use chhod diya gaya hai.",
    },
  },
  cut_short: {
    code: "PARTIAL_GUIDANCE",
    words: {
      en: "The answer stopped early, so its end may be missing.",
      hi: "जवाब बीच में रुक गया, इसलिए उसका आख़िरी हिस्सा छूट गया हो सकता है।",
      hinglish: "Jawab beech me ruk gaya, isliye uska aakhri hissa chhoot gaya ho sakta hai.",
    },
  },
} as const satisfies Record<string, Notice>;

export type NoticeName = keyof typeof NOTICES;

/** What the page may say for a notice from the server: nothing for one it does not know, or that is not for readers. */
export function noticeWords(name: unknown, lang: LangCode): string | null {
  const known = typeof name === "string" && Object.hasOwn(NOTICES, name) ? (NOTICES[name as NoticeName] as Notice) : null;
  return known?.words?.[lang] ?? null;
}

/** Whole replies that code writes, not the model. */
export const FIXED_REPLIES = {
  which_chapter: {
    en: "Which chapter is verse {n} in? Please include a chapter number from 1 to 18.",
    hi: "आप किस अध्याय का श्लोक {n} देखना चाहते हैं? कृपया अध्याय की संख्या भी लिखिए, 1 से 18 तक।",
    hinglish: "Aap kis adhyay ka shlok {n} dekhna chahte hain? Please adhyay ka number bhi likhiye, 1 se 18 tak.",
  },
  /** Under an answer about an addiction, the reader's own or that of someone close, unless the answer said it (ai/doctor-line.ts). */
  ask_a_doctor: {
    en: "A doctor can help with this, whether it is about you or someone close to you.",
    hi: "इसमें डॉक्टर मदद कर सकते हैं, बात आपकी हो या आपके किसी अपने की।",
    hinglish: "Isme doctor madad kar sakte hain, baat aapki ho ya aapke kisi apne ki.",
  },
  /** Under every such answer, except where only tobacco or gambling is meant. */
  not_all_at_once: {
    en: "With alcohol and some drugs, stopping all at once can be dangerous, so please ask a doctor first.",
    hi: "शराब और कुछ नशे एकदम से छोड़ना ख़तरनाक हो सकता है, इसलिए पहले डॉक्टर से पूछ लीजिए।",
    hinglish: "Sharab aur kuch nashe ekdam se chhodna khatarnaak ho sakta hai, isliye pehle doctor se pooch lijiye.",
  },
  /** Asked at most once in a row, when a message can be read in more than one way. No blame, no refusal, and no man's or woman's form. */
  what_do_you_mean: {
    en: "I want to understand you properly. Could you say a little more about what is on your mind?",
    hi: "आपकी बात ठीक से समझना ज़रूरी है। थोड़ा और बताइए, मन में क्या चल रहा है?",
    hinglish: "Aapki baat theek se samajhna zaroori hai. Thoda aur bataiye, mann me kya chal raha hai?",
  },
  not_the_gita: {
    en: "That is outside the scope of Man Ki Geeta. It knows only the Bhagavad Gita. You can ask something else, or open Read to see its chapters.",
    hi: "यह बात ‘मन की गीता’ ऐप के दायरे से बाहर है। यह सिर्फ़ भगवद्गीता के बारे में जानता है। आप कुछ और पूछ सकते हैं, या “पढ़ें” में इसके अध्याय देख सकते हैं।",
    hinglish: "Ye baat Man Ki Geeta app ke daayre se bahar hai. Ye sirf Bhagavad Gita ke baare me jaanta hai. Aap kuch aur pooch sakte hain, ya Padhein me iske adhyay dekh sakte hain.",
  },
} as const satisfies Record<string, Words>;
