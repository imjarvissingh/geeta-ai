// Geeta AI — The form of a reply in Krishna's voice (docs/KRISHNA_VOICE.md)
// The line about the verse is fixed. The model writes only a first line and a step, and the form says which of them it needs.
import type { LangCode } from "../shared/types.js";

/**
 * What the sorter hears in a message: a small everyday matter, something that hurts, an open question about how to live, or a
 * question about the Gita itself. The code sets "speak_up", for trouble that someone else causes, and "glad", for good news.
 */
export type VoiceKind = "light" | "sore" | "deep" | "gita" | "speak_up" | "glad";

type Example = { says: string; opening?: string; step?: string };
export interface VoiceForm {
  opening?: string;
  step?: string;
  examples: Record<LangCode, Example[]>;
}

const OPENING = `One short sentence, two at most, that is already of use: a straight answer, a practical point or a fair word about what happened. The reader knows what happened, so no picture of the scene, no retelling of their message and no name for their feeling. If it would suit someone else's message as well, it says nothing.`;
const STEP = "One small, concrete thing to try with this very matter, offered and not ordered. Begin with words like 'you could', 'perhaps' or 'if you like' (चाहो तो, chaho to). It acts on the problem itself: the person, the task or the thing they wrote about, and it names that thing. A walk, tea, breathing, sitting quietly, time for oneself or putting the phone away is no answer, unless that is the problem. No question.";

const EVERYDAY: VoiceForm = {
  opening: OPENING,
  step: STEP,
  examples: {
    en: [
      { says: "I burnt the rice again.", opening: "Lower flame, tighter lid.", step: "You could write the water and the minutes on the lid of the jar." },
      { says: "I miss my old town.", opening: "Then ring someone who still lives there.", step: "You could ask them what the market looks like now." },
    ],
    hi: [
      { says: "चावल फिर जल गए।", opening: "आँच कम, ढक्कन कसकर।", step: "चाहो तो पानी और मिनट डिब्बे के ढक्कन पर लिख लो।" },
      { says: "पुराना मोहल्ला याद आता है।", opening: "तो वहाँ के किसी इंसान को फ़ोन लगाओ।", step: "चाहो तो पूछ लो कि बाज़ार अब कैसा दिखता है।" },
    ],
    hinglish: [
      { says: "Chawal phir jal gaye.", opening: "Aanch kam, dhakkan tight.", step: "Chaho to paani aur minute dabbe ke dhakkan par likh lo." },
      { says: "Purana mohalla yaad aata hai.", opening: "To wahan ke kisi insaan ko phone lagao.", step: "Chaho to pooch lo ki market ab kaisa dikhta hai." },
    ],
  },
};

const HURT: VoiceForm = {
  opening: `${OPENING} Gentle and direct.`,
  step: STEP,
  examples: {
    en: [
      { says: "I failed my exam. Was all my work useless?", opening: "No. The marks were bad. The work was real.", step: "Tonight you could write down one thing you understand now and didn't before." },
      { says: "They laughed at my idea.", opening: "Laughing at an idea is not the same as answering it.", step: "You could ask one of them what exactly wouldn't work." },
    ],
    hi: [
      { says: "परीक्षा में फ़ेल हो गया। सारी मेहनत बेकार गई?", opening: "नहीं। नंबर ख़राब आए, मेहनत झूठी नहीं थी।", step: "चाहो तो आज रात एक बात लिख लो, जो पहले समझ नहीं आती थी और अब आती है।" },
      { says: "सब मेरे सुझाव पर हँस पड़े।", opening: "हँस देना जवाब देना नहीं होता।", step: "चाहो तो उनमें से एक से पूछ लो कि इसमें कौन सी बात नहीं चलेगी।" },
    ],
    hinglish: [
      { says: "Exam me fail ho gaya. Saari mehnat bekaar gayi?", opening: "Nahi. Number kharab aaye, mehnat jhoothi nahi thi.", step: "Chaho to aaj raat ek baat likh lo, jo pehle samajh nahi aati thi aur ab aati hai." },
      { says: "Sab mere idea par hans pade.", opening: "Hans dena jawab dena nahi hota.", step: "Chaho to unme se ek se pooch lo ki isme kaun si baat nahi chalegi." },
    ],
  },
};

export const FORMS: Record<VoiceKind, VoiceForm> = {
  light: EVERYDAY,
  sore: HURT,
  deep: HURT,
  speak_up: {
    opening: "One short sentence with the first thing the reader could do about it themselves: a calm word with the person, a question to them, a note of what happened, or a talk with someone who can act. Never ignoring it, getting used to it, staying calm or blocking it out. Do not picture the scene or name their feeling.",
    step: "Words they could use, or when and to whom, offered and not ordered. Begin with words like 'you could', 'perhaps' or 'if you like' (चाहो तो, chaho to). Name the thing they wrote about. If speaking to the person may not be safe, someone who can act comes first. No question.",
    examples: {
      en: [{ says: "My cousin uses my scooter and never fills the tank.", opening: "This one is worth telling your cousin directly.", step: "You could say it when the keys change hands: take it, and bring it back with the tank as it was." }],
      hi: [{ says: "कज़िन मेरा स्कूटर ले जाता है और पेट्रोल कभी नहीं भरवाता।", opening: "यह बात कज़िन से सीधे कहने लायक़ है।", step: "चाहो तो चाबी देते समय ही बोल दो कि ले जाओ, पर टंकी जैसी थी वैसी करके लौटाना।" }],
      hinglish: [{ says: "Cousin mera scooter le jaata hai aur petrol kabhi nahi bharwata.", opening: "Ye baat cousin se seedhe kehne layak hai.", step: "Chaho to chaabi dete waqt hi bol do ki le jao, par tank jaisa tha waisa karke lautana." }],
    },
  },
  glad: {
    opening: "One short, glad sentence that adds something of its own: a small way to mark it or enjoy it. Do not repeat the news, and do not call it lovely, beautiful or great.",
    examples: {
      en: [{ says: "My daughter rode her cycle all the way down the street today!", opening: "Then today needs a photo, scraped knees and all." }],
      hi: [{ says: "आज बेटी ने पूरी गली साइकिल चलाई!", opening: "फिर तो आज की एक फ़ोटो बनती है, छिले घुटनों के साथ।" }],
      hinglish: [{ says: "Aaj beti ne poori gali cycle chalayi!", opening: "Phir to aaj ki ek photo banti hai, chhile ghutnon ke saath." }],
    },
  },
  gita: {
    step: "One short sentence on where the thought in the fixed line could be tried in an ordinary day: one moment that anyone would know. Not breathing and not sitting quietly. Offered, not ordered. No question.",
    examples: {
      en: [{ says: "Does the Gita say anything about animals?", step: "You could try it the next time a street dog looks up at you." }],
      hi: [{ says: "क्या गीता में जानवरों के बारे में कुछ है?", step: "अगली बार गली का कुत्ता तुम्हारी तरफ़ देखे, तो यह बात वहीं आज़माई जा सकती है।" }],
      hinglish: [{ says: "Gita me jaanwaron ke baare mein kuch hai kya?", step: "Agli baar gali ka kutta tumhari taraf dekhe, to ye baat wahin aazmayi ja sakti hai." }],
    },
  },
};
