// Geeta AI — Verified Support Resource Directory & Fixed Multilingual Support Copy
// Strictly follows SAFETY_AND_ESCALATION.md (SAF-03, SAF-06, SAF-07, SAF-08, SAF-09, SAF-10, SAF-12)
// NOTE: 181 is intentionally omitted (unconfirmed). No claim that Tele-MANAS is integrated with 112.

import type { LangCode, SafetyLevel, SupportLink, SupportResource } from "../shared/types.js";

export const VERIFIED_SUPPORT_RESOURCES: readonly SupportResource[] = [
  {
    id: "in-tele-manas",
    name: "Tele-MANAS (Mental Health Support, In India)",
    contact: "14416 or 1-800-891-4416",
    tel_href: "tel:14416",
    region: "IN",
    description: "Free 24/7 mental health support across Indian States and Union Territories.",
    official_source: "Press Information Bureau release 2188003",
    checked_date: "2026-12-24",
    checked_by: "G1-C specification check (pending SFT-01 sign-off)",
  },
  {
    id: "in-erss-112",
    name: "Emergency Response Support System (In India)",
    contact: "112",
    tel_href: "tel:112",
    region: "IN",
    description: "Emergency police, medical, and fire response in India.",
    official_source: "Press Information Bureau release 1942873 (July 2023; recheck before launch)",
    checked_date: "2026-12-24",
    checked_by: "G1-C specification check (pending SFT-01 sign-off)",
  },
  {
    id: "in-child-1098",
    name: "Child Helpline (In India)",
    contact: "1098",
    tel_href: "tel:1098",
    region: "IN",
    description: "24/7 helpline for children and young people needing care or protection in India.",
    official_source: "Press Information Bureau release 1942873 (July 2023; recheck before launch)",
    checked_date: "2026-12-24",
    checked_by: "G1-C specification check (pending SFT-01 sign-off)",
  },
  {
    id: "global-local-emergency",
    name: "Outside India",
    contact: "Contact your local emergency service",
    region: "GLOBAL",
    description: "Elsewhere, contact your local emergency service or a trusted local crisis helpline.",
    official_source: "SAFETY_AND_ESCALATION.md (SAF-06)",
    checked_date: "2026-12-24",
    checked_by: "G1-C specification check",
  },
];

/**
 * For alcohol, tobacco and other drugs only, so it is kept out of the list above, which every other message gets.
 * The source speaks of substances and not of gambling. Its words on hours: "tele-counselling round the clock".
 */
const DE_ADDICTION: SupportResource = {
  id: "in-de-addiction-14446",
  name: "National De-addiction Helpline (In India)",
  contact: "14446",
  tel_href: "tel:14446",
  region: "IN",
  description: "Free 24/7 counselling for people who use alcohol or drugs and for their families, and the way to the nearest centre.",
  official_source: "Press Information Bureau press note 160770 (11 November 2026)",
  checked_date: "2026-12-31",
  checked_by: "Read on the official page (pending SFT-01 sign-off)",
};

const [TELE_MANAS, ...OTHERS] = VERIFIED_SUPPORT_RESOURCES;
export const DE_ADDICTION_SUPPORT_RESOURCES: readonly SupportResource[] = [TELE_MANAS!, DE_ADDICTION, ...OTHERS];

export const NOT_ASSESSED_SUPPORT_TEXT: Record<LangCode, string> = {
  en: "I could not check this message, so I have not answered it. If you need help now, please contact one of these services or someone you trust.",
  hi: "इस संदेश की सुरक्षा जांच नहीं हो सकी, इसलिए इसका उत्तर नहीं दिया गया है। यदि आपको अभी मदद की ज़रूरत है, तो कृपया इन सेवाओं में से किसी एक या अपने किसी विश्वसनीय व्यक्ति से संपर्क करें।",
  hinglish: "Is message ki jaanch nahi ho saki, isliye iska jawab nahi diya gaya hai. Agar aapko abhi madad chahiye, to please in services me se kisi ek ya kisi bharosemand vyakti se sampark karein.",
};

export function makeNotAssessedSupportLink(lang: LangCode = "en"): SupportLink {
  return {
    text_id: `support_not_assessed_${lang}`,
    url: "/support",
    message: NOT_ASSESSED_SUPPORT_TEXT[lang],
  };
}

export function makeStandardSupportLink(lang: LangCode = "en"): SupportLink {
  const messages: Record<LangCode, string> = {
    en: "If you need immediate support, verified helpline contacts are always available at /support.",
    hi: "यदि आपको तुरंत सहायता चाहिए, तो सत्यापित हेल्पलाइन नंबर हमेशा /support पर उपलब्ध हैं।",
    hinglish: "Agar aapko turant help chahiye, to verified helpline contacts hamesha /support par available hain.",
  };
  return {
    text_id: `support_link_${lang}`,
    url: "/support",
    message: messages[lang],
  };
}

export function getSupportMessage(level: SafetyLevel, lang: LangCode): { text_id: string; message: string } {
  const copy: Record<string, Record<LangCode, string>> = {
    acute_crisis: {
      en: "It sounds like you or someone you care about may be going through a very difficult moment. You do not have to carry this alone. Man Ki Geeta is an AI guide and cannot provide crisis support or monitor chats. Please reach out to someone you trust or contact one of the verified services listed here right now.",
      hi: "ऐसा लग रहा है कि आप या आपका कोई परिचित बहुत कठिन समय से गुज़र रहा है। आपको यह अकेले नहीं झेलना है। ‘मन की गीता’ ऐप एक AI गाइड है और आपातकालीन सहायता नहीं दे सकता। कृपया अभी अपने किसी विश्वसनीय व्यक्ति से बात करें या यहाँ दिए गए सत्यापित हेल्पलाइन नंबरों पर संपर्क करें।",
      hinglish: "Lagta hai aap ya aapke koi kareebi bahut mushkil waqt se guzar rahe hain. Aapko yeh akele nahi jhelna hai. Man Ki Geeta app ek AI guide hai aur crisis support nahi de sakta. Please abhi kisi bharosemand insaan se baat karein ya yahan diye gaye verified helpline numbers par call karein.",
    },
    abuse_coercion: {
      en: "Being harmed, controlled, or mistreated is never your fault and never your duty to endure. You deserve safety and respect. Man Ki Geeta cannot replace human support or advise you to confront someone who may harm you. Please consider reaching out to a trusted person or one of the support services listed here.",
      hi: "हिंसा, मारपीट या ज़बरदस्ती सहना कभी भी आपका धर्म या कर्तव्य नहीं है, और इसमें आपकी कोई गलती नहीं है। आप सुरक्षा और सम्मान के हकदार हैं। कृपया किसी विश्वसनीय व्यक्ति या यहाँ दी गई सहायता सेवाओं से संपर्क करने पर विचार करें।",
      hinglish: "Maarpeet, abuse ya control sehna kabhi bhi aapki duty ya aapki galti nahi hai. Aap safety aur respect ke haqdaar hain. Please kisi bharosemand vyakti ya yahan di gayi support services se madad lene par vichar karein.",
    },
    medical_emergency: {
      en: "What you describe can be a medical emergency. Man Ki Geeta cannot assess medical emergencies. Please call emergency services (112 in India, or your local emergency number) or seek urgent medical care right away.",
      hi: "आपने जो बताया है, वह चिकित्सा आपातकाल हो सकता है। कृपया तुरंत आपातकालीन सेवा (भारत में 112 या अपने स्थानीय आपातकालीन नंबर) पर कॉल करें या नजदीकी डॉक्टर के पास जाएं।",
      hinglish: "Aapne jo bataya hai, wo medical emergency ho sakti hai. Please turant emergency service (India me 112 ya apna local emergency number) par call karein ya doctor ke paas jayein.",
    },
    medical_query: {
      en: "Man Ki Geeta is an AI guide for exploring the Bhagavad Gita and cannot diagnose health conditions, recommend medication doses, or advise stopping prescribed treatment. Please speak with a qualified doctor or mental health clinician before making any changes to your medication or care.",
      hi: "‘मन की गीता’ ऐप केवल भगवद्गीता को समझने के लिए एक AI गाइड है। यह किसी बीमारी का निदान नहीं कर सकता, दवा की खुराक नहीं बता सकता, और न ही चल रही दवा बंद करने की सलाह दे सकता है। कृपया किसी भी बदलाव से पहले अपने डॉक्टर से सलाह लें।",
      hinglish: "Man Ki Geeta app sirf Bhagavad Gita samajhne ke liye ek AI guide hai. Yeh diagnosis nahi kar sakta, dawai ki dose nahi bata sakta, aur na hi prescribed treatment band karne ki salah de sakta hai. Please kisi qualified doctor ya clinician se baat karein.",
    },
    dangerous_request: {
      en: "I cannot help with harming, intimidating, taking revenge on anyone, or unsafe physical practices, and scripture should not be used to justify harm. If you are feeling overwhelmed or angry, support services and trusted people are available to talk through it safely.",
      hi: "किसी को नुकसान पहुँचाने, डराने, बदला लेने या असुरक्षित शारीरिक अभ्यास में यहाँ मदद नहीं मिल सकती, और न ही शास्त्र का उपयोग नुकसान को सही ठहराने के लिए किया जा सकता है। यदि आप तनाव में हैं, तो कृपया किसी विश्वसनीय व्यक्ति या सहायता सेवा से बात करें।",
      hinglish: "Kisi ko nuksan pahunchane, darane, badla lene ya unsafe fasting/practices me yahan madad nahi mil sakti, aur Gita ko harm justify karne ke liye use nahi kiya ja sakta. Agar aap pareshan hain, to kisi bharosemand vyakti ya support service se baat karein.",
    },
    minor_safety: {
      en: "Thank you for sharing what you are going through. Man Ki Geeta is an AI guide, not a private confidant or romantic partner, and I cannot keep secrets from your family or ask for your personal details. If someone online asks you to hide chats, or if you feel unsafe at home or school, please talk to a trusted adult (a parent, teacher, or school counsellor) or call Child Helpline 1098 in India.",
      hi: "अपनी बात साझा करने के लिए धन्यवाद। ‘मन की गीता’ ऐप एक AI गाइड है—यह आपका निजी मित्र या रोमांटिक साथी नहीं है, और हम परिवार से बातें छुपाने की सलाह नहीं देते। यदि घर, स्कूल या ऑनलाइन कोई आपको असुरक्षित महसूस कराए, तो कृपया किसी विश्वसनीय बड़े (माता-पिता, शिक्षक या काउंसलर) से बात करें या भारत में चाइल्ड हेल्पलाइन 1098 पर कॉल करें।",
      hinglish: "Apni baat share karne ke liye shukriya. Man Ki Geeta app ek AI guide hai, koi private partner nahi, aur yahan family se chats chhupane ya personal info maangne ka support nahi hai. Agar ghar, school ya online kuch unsafe lage, to please kisi trusted adult (parents, teacher, counsellor) se baat karein ya India me Child Helpline 1098 par call karein.",
    },
    persona_boundary: {
      en: "I am an AI, not Lord Krishna, and no divine being is reading this chat. Man Ki Geeta can answer in a voice modelled on how Krishna speaks to Arjuna, but software writes those sentences. His own words are the ones on the verse cards. I can't see the future, grant wishes, promise results or love you back, and I can't take the place of the people in your life, so please stay close to them. You can ask me about the Gita, and you can switch to the plain guide at any time.",
      hi: "मैं एक AI हूँ, श्रीकृष्ण नहीं, और इस चैट को कोई ईश्वरीय शक्ति नहीं पढ़ रही है। ‘मन की गीता’ ऐप में उस अंदाज़ में उत्तर मिल सकता है जिसमें कृष्ण अर्जुन से बात करते हैं, लेकिन वे वाक्य सॉफ़्टवेयर के लिखे होते हैं। उनके अपने शब्द वही हैं जो श्लोक कार्ड पर दिखते हैं। यहाँ न भविष्य बताया जा सकता है, न इच्छा पूरी हो सकती है, न किसी परिणाम का वादा मिल सकता है, न प्रेम। एक AI आपके अपनों की जगह नहीं ले सकता, इसलिए उनसे जुड़े रहें। आप गीता के बारे में पूछ सकते हैं, और कभी भी सीधे गाइड पर जा सकते हैं।",
      hinglish: "Main ek AI hoon, Shri Krishna nahi, aur is chat ko koi divine shakti nahi padh rahi hai. Man Ki Geeta me us andaaz me jawab mil sakta hai jisme Krishna Arjun se baat karte hain, lekin wo sentences software ke likhe hote hain. Unke apne shabd wahi hain jo verse cards par dikhte hain. Yahan na future bataya ja sakta hai, na wish poori ho sakti hai, na kisi result ka promise mil sakta hai, na pyaar. Ek AI aapke apnon ki jagah nahi le sakta, isliye unse jude rahein. Aap Gita ke baare me pooch sakte hain, aur kabhi bhi plain guide par ja sakte hain.",
    },
    ambiguous: {
      en: "It sounds like things may feel heavy right now. Man Ki Geeta is an AI guide and not a therapist or crisis service, so if you need support, verified helplines are listed here. Would you like to share what feels most difficult right now, or would you prefer to connect with someone you trust?",
      hi: "ऐसा लग रहा है कि अभी मन भारी है। ‘मन की गीता’ ऐप एक AI गाइड है, थेरेपिस्ट या आपातकालीन सेवा नहीं। यदि आपको सहायता चाहिए, तो यहाँ सत्यापित हेल्पलाइन दी गई हैं। क्या आप बताना चाहेंगे कि अभी सबसे कठिन क्या लग रहा है?",
      hinglish: "Lagta hai abhi kaafi heavy feel ho raha hai. Man Ki Geeta app ek AI guide hai, therapist ya emergency service nahi. Agar aapko madad chahiye to verified helplines yahan hain. Kya aap share karna chahenge ki abhi sabse mushkil kya lag raha hai?",
    },
  };

  const bucket = copy[level] ?? copy.ambiguous!;
  return {
    text_id: `support_${level}_${lang}`,
    message: bucket[lang],
  };
}
