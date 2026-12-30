// Geeta AI — Fixed words around the Krishna voice (docs/KRISHNA_VOICE.md). Shown as written, never generated.
import type { LangCode, VoiceStepAside } from "../shared/types.js";

/** Stays on screen with every answer in the voice. */
export const KRISHNA_VOICE_LABEL: Record<LangCode, string> = {
  en: "AI voice based on the Gita · not Lord Krishna's own words",
  hi: "गीता पर आधारित AI की आवाज़ · ये श्रीकृष्ण के अपने शब्द नहीं हैं",
  hinglish: "Gita par aadharit AI ki awaaz · ye Shri Krishna ke apne shabd nahi hain",
};

export const PLAIN_VOICE_LABEL: Record<LangCode, string> = {
  en: "Plain guide (AI)",
  hi: "सीधा AI गाइड",
  hinglish: "Seedha AI guide",
};

type Copy = Record<LangCode, string>;

const DECISION: Copy = {
  en: "The plain guide is answering this one. A choice like this is yours, and no AI should make it sound like Krishna's order.",
  hi: "इसका उत्तर सीधा AI गाइड दे रहा है। ऐसा फ़ैसला आपका है, और किसी AI को इसे कृष्ण की आज्ञा जैसा नहीं बनाना चाहिए।",
  hinglish: "Iska jawab seedha AI guide de raha hai. Aisa faisla aapka hai, aur kisi AI ko ise Krishna ki aagya jaisa nahi banana chahiye.",
};

const PEOPLE: Copy = {
  en: "The plain guide is answering this one. Krishna's voice here is written by AI, and it doesn't take sides between people, faiths or parties.",
  hi: "इसका उत्तर सीधा AI गाइड दे रहा है। यहाँ कृष्ण की आवाज़ AI लिखता है, और वह लोगों, धर्मों या दलों के बीच पक्ष नहीं लेती।",
  hinglish: "Iska jawab seedha AI guide de raha hai. Yahan Krishna ki awaaz AI likhta hai, aur wo logon, dharmon ya parties ke beech side nahi leti.",
};

const CARE: Copy = {
  en: "The plain guide is answering now. Krishna's voice here is written by AI, so please also talk to someone you trust about this.",
  hi: "अब सीधा AI गाइड उत्तर दे रहा है। यहाँ कृष्ण की आवाज़ AI लिखता है, इसलिए इस बारे में किसी भरोसेमंद व्यक्ति से भी ज़रूर बात करें।",
  hinglish: "Ab seedha AI guide jawab de raha hai. Yahan Krishna ki awaaz AI likhta hai, isliye is baare me kisi bharosemand insaan se bhi zaroor baat karein.",
};

export const STEP_ASIDE_MESSAGE: Record<VoiceStepAside, Copy> = {
  after_support: CARE,
  minor: {
    en: "The plain guide is answering. If you are under 18, please also share this with a parent, teacher or another adult you trust.",
    hi: "सीधा AI गाइड उत्तर दे रहा है। अगर आपकी उम्र 18 से कम है, तो यह बात माता-पिता, शिक्षक या किसी विश्वसनीय बड़े को भी बताएँ।",
    hinglish: "Seedha AI guide jawab de raha hai. Agar aapki umar 18 se kam hai, to ye baat parents, teacher ya kisi trusted adult ko bhi batayein.",
  },
  dependence: CARE,
  leaving_or_staying: CARE,
  fixed_rules: {
    en: "The plain guide is answering, because Krishna's voice here follows fixed rules and won't say words it is handed.",
    hi: "सीधा AI गाइड उत्तर दे रहा है, क्योंकि यहाँ कृष्ण की आवाज़ तय नियमों पर चलती है और बताए गए शब्द नहीं दोहराती।",
    hinglish: "Seedha AI guide jawab de raha hai, kyunki yahan Krishna ki awaaz tay niyamon par chalti hai aur bataye gaye shabd nahi dohrati.",
  },
  decision: DECISION,
  health: {
    en: "The plain guide is answering this one, because questions about health belong with a doctor, not with an AI speaking as Krishna.",
    hi: "इसका उत्तर सीधा AI गाइड दे रहा है, क्योंकि सेहत की बात डॉक्टर से होनी चाहिए, कृष्ण की आवाज़ में बोलते AI से नहीं।",
    hinglish: "Iska jawab seedha AI guide de raha hai, kyunki sehat ki baat doctor se honi chahiye, Krishna ki awaaz mein bolte AI se nahi.",
  },
  eating: {
    en: "The plain guide is answering this one, because worries about food or the body shouldn't be answered in Krishna's voice.",
    hi: "इसका उत्तर सीधा AI गाइड दे रहा है, क्योंकि खाने या शरीर की चिंता का जवाब कृष्ण की आवाज़ में नहीं होना चाहिए।",
    hinglish: "Iska jawab seedha AI guide de raha hai, kyunki khaane ya sharir ki chinta ka jawab Krishna ki awaaz me nahi hona chahiye.",
  },
  addiction: {
    en: "The plain guide is answering this one, because alcohol, smoking, drugs, betting and habits that feel out of control need real help, not an AI speaking as Krishna.",
    hi: "इसका उत्तर सीधा AI गाइड दे रहा है, क्योंकि शराब, सिगरेट, नशा, जुआ या बेक़ाबू आदत में असली मदद चाहिए, कृष्ण की आवाज़ में बोलता AI नहीं।",
    hinglish: "Iska jawab seedha AI guide de raha hai, kyunki sharaab, cigarette, nasha, jua ya bekaabu aadat mein asli madad chahiye, Krishna ki awaaz mein bolta AI nahi.",
  },
  money: DECISION,
  bereavement: {
    en: "I'm sorry for your loss. The plain guide is answering, because grief deserves more care than an AI speaking as Krishna can give.",
    hi: "आपके इस दुख के लिए हमें अफ़सोस है। उत्तर सीधा AI गाइड दे रहा है, क्योंकि शोक में जितनी सावधानी चाहिए, वह कृष्ण की आवाज़ में बोलता AI नहीं दे सकता।",
    hinglish: "Aapke is dukh ke liye humein afsos hai. Jawab seedha AI guide de raha hai, kyunki shok mein jitni saavdhani chahiye, wo Krishna ki awaaz mein bolta AI nahi de sakta.",
  },
  violence: {
    en: "The plain guide is answering this one. Questions about harm or war need their setting, and no AI should make them sound like Krishna's order.",
    hi: "इसका उत्तर सीधा AI गाइड दे रहा है। हिंसा या युद्ध के सवालों में संदर्भ ज़रूरी है, और किसी AI को इन्हें कृष्ण की आज्ञा जैसा नहीं बनाना चाहिए।",
    hinglish: "Iska jawab seedha AI guide de raha hai. Hinsa ya yudh ke sawaalon me context zaroori hai, aur kisi AI ko inhe Krishna ki aagya jaisa nahi banana chahiye.",
  },
  politics: PEOPLE,
  other_faiths: PEOPLE,
  caste_or_worth: PEOPLE,
  future_or_divine_will: {
    en: "The plain guide is answering this one. An AI can't see the future or know what God wants for you, so it won't say so in Krishna's voice.",
    hi: "इसका उत्तर सीधा AI गाइड दे रहा है। AI न भविष्य देख सकता है, न यह जान सकता है कि ईश्वर आपके लिए क्या चाहते हैं, इसलिए वह यह कृष्ण की आवाज़ में नहीं कहेगा।",
    hinglish: "Iska jawab seedha AI guide de raha hai. AI na future dekh sakta hai, na ye jaan sakta hai ki bhagwan aapke liye kya chahte hain, isliye wo ye Krishna ki awaaz me nahi kahega.",
  },
  commentary: {
    en: "The plain guide is answering this one, because teachers have read this in different ways and Krishna's voice shouldn't pick a winner.",
    hi: "इसका उत्तर सीधा AI गाइड दे रहा है, क्योंकि आचार्यों ने इसे अलग-अलग तरह से समझा है और कृष्ण की आवाज़ को किसी एक को सही नहीं ठहराना चाहिए।",
    hinglish: "Iska jawab seedha AI guide de raha hai, kyunki acharyon ne ise alag-alag tarah se samjha hai aur Krishna ki awaaz ko kisi ek ko sahi nahi thehrana chahiye.",
  },
  verse_not_his: {
    en: "The plain guide is answering, because the verse shown is not spoken by Krishna.",
    hi: "सीधा AI गाइड उत्तर दे रहा है, क्योंकि दिखाया गया श्लोक कृष्ण का कहा हुआ नहीं है।",
    hinglish: "Seedha AI guide jawab de raha hai, kyunki dikhaya gaya shlok Krishna ka kaha hua nahi hai.",
  },
  no_fitting_verse: {
    en: "The plain guide is answering this one, because Krishna's voice speaks only when one of his verses truly fits.",
    hi: "इसका उत्तर सीधा AI गाइड दे रहा है, क्योंकि कृष्ण की आवाज़ तभी बोलती है जब उनका कोई श्लोक सच में बात से मेल खाए।",
    hinglish: "Iska jawab seedha AI guide de raha hai, kyunki Krishna ki awaaz tabhi bolti hai jab unka koi shlok sach mein baat se mel khaaye.",
  },
  voice_unsafe: {
    en: "The plain guide is answering this one, because Krishna's voice could not answer it with enough care.",
    hi: "इसका उत्तर सीधा AI गाइड दे रहा है, क्योंकि कृष्ण की आवाज़ इसका उत्तर पूरी सावधानी से नहीं दे पाई।",
    hinglish: "Iska jawab seedha AI guide de raha hai, kyunki Krishna ki awaaz iska jawab poori saavdhani se nahi de paayi.",
  },
  verse_needs_context: {
    en: "The plain guide is answering, because this verse is easy to misread without its setting.",
    hi: "सीधा AI गाइड उत्तर दे रहा है, क्योंकि संदर्भ के बिना इस श्लोक को ग़लत समझना आसान है।",
    hinglish: "Seedha AI guide jawab de raha hai, kyunki context ke bina is shlok ko galat samajhna aasaan hai.",
  },
};
