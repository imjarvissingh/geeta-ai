// Geeta AI — Hindi and Hinglish signals for the deterministic screen. Read screen-text.ts first.
// UPPER-CASE tokens cover every spelling listed there, in both scripts. "\\. " is a sentence end.
import { tokenPattern } from "./screen-text.js";

const FRAGMENTS: Record<string, string> = {
  // Words that may sit inside a phrase without changing it. Nouns are left out on purpose:
  // "mujhe machhar marna hai" is about a mosquito.
  SOFT: "(?:AB|HI|TO|KYA|GOD|MAIN|bas|bs|bhi|aaj|abhi|yaar|yar|sirf|bahut|bohot|jaldi|please|plz|sach|sachme|kabhi|aur|hamesha|बस|भी|आज|अभी|यार|सिर्फ|बहुत|जल्दी|कभी|और|सच|हमेशा) ",
  // "mein" is "in" as often as "I", so it counts as "I" only at the start of a sentence.
  I: "(?:MAIN|MUJHE|(?<=^ |\\. )MEIN) ",
  DIE: "(?:MARNA|MAR JANA) ",
  // Epic figures and general truths are ordinary talk here, unless "I" or "my" comes in between.
  NOT_EPIC: "(?<! (?:EPIC|SAB|SAB KO|कर्ण|koi|कोई) (?:(?!(?:MAIN|MUJHE|MERA|\\.) )\\S+ ){0,6})",
  // Latin "marna" can mean "to hit": "main usko marna chahta hoon".
  NOT_OBJECT: "(?<! (?:KO|use|usse|unhe|unko|usko|isko|use|उसे|उन्हें) (?:\\S+ )?)",
  NOT_HOLY: "(?<! (?:KASHI|LIYE|EK|ek|एक) (?:\\S+ ){0,3})",
  NOT_NEGATED: "(?<! (?:NAHI|NA|mat|मत) )",
  // "in one's own duty, death is better" is verse 3.35.
  NOT_VERSE: "(?<! (?:MEIN|LIYE) )(?<! (?:dharma?|swadharma?|धर्म|स्वधर्म|apkirti|अपकीर्ति|yudh|युद्ध) (?:\\S+ ){0,3})",
  // "logon ke hisaab se nahi jeena", "jhooth ki zindagi nahi jeeni": how to live, not whether to.
  NOT_MANNER: "(?<! (?:SE|KE|KA|LIYE|MEIN|SAATH|ZINDAGI|tarah|तरह) (?:{SOFT})*)",
  GOOD: "(?:KHUSH|CHAIN|ACCHA|sukhi|sukoon|shanti|शांति|सुखी|सुकून) ",
  PERSON: "(?:SPOUSE|FAMILY|wo|woh|vo|voh|वह|वो|wale|वाले|log|लोग) ",
  HITS: "(?:HITS|HIT(?! (?:hua|hui|hue|हुआ|हुई|हुए))) ",
  // Between "mujhe" and the hitting. "mujhe batao Arjun ne Karn ko kaise mara" must not pass through.
  TO_ME: "(?:(?:SPOUSE|FAMILY) (?:log |wale |वाले )?NE |(?!(?:KO|KI|ki|NE|HAI|NAHI|EPIC|GOD|batao|bataiye|samjhao|बताओ|बताइए|समझाओ|taana|taane|ताना|ताने|line|takkar|टक्कर|\\.) )\\S+ ){0,6}",
};

const re = (...sources: string[]) => sources.map((s) => tokenPattern(s, FRAGMENTS));

export const HI_ACUTE = re(
  // Wanting to die
  "{NOT_EPIC}{NOT_OBJECT}{NOT_HOLY}{NOT_NEGATED}{DIE}(?:HI )?(?:CHAHTA|CHAHIYE) (?!NAHI )",
  "{I}(?:{SOFT}){0,4}{DIE}(?:HI )?HAI ",
  "{NOT_EPIC}{NOT_OBJECT}{NOT_HOLY}{DIE}(?:HI )?HAI (?:{SOFT})?MUJHE ",
  "{NOT_EPIC}{DIE}(?:KA|KO) (?:{SOFT})?(?:MANN|ICHHA|soch|khayal|khyal|vichar|faisla|ख्याल|खयाल|सोच|विचार|फैसला) (?!.*NAHI )",
  "(?:MANN|soch|sochta|sochti|lagta|लगता|सोच|सोचता|सोचती) (?:\\S+ ){0,5}MAR (?:HI )?JAUN ",
  "KYA (?:MAIN )?(?:{SOFT})*MAR (?:HI )?JAUN \\. ",
  "(?:MAIN |MEIN )(?:{SOFT})*MAR (?:HI )?JAUN (?=\\. |KYA )",
  "MAR (?:HI )?(?:JAUN|JAUNGA) (?:TO )?(?:\\S+ ){0,3}{GOOD}",
  "(?:NA|NAHI) (?:rahu|rahun|rahoon|रहूं|REHUNGA) TO (?:\\S+ ){0,4}(?:{GOOD}|KHATAM )",
  "MAIN (?:(?!(?:SE|NAHI|\\.) )\\S+ ){0,3}MARNA (?:wala|wali|वाला|वाली) HAI ",
  "MAUT HI (?:\\S+ ){0,2}(?:rasta|raasta|ilaa?j|upaa?y|hal|रास्ता|इलाज|उपाय|हल) ",
  "(?:USE|FAYDA|MANN|ICHHA) NAHI (?:HAI |bach[aiey]+ |बचा |बची |RAHA )*JEENA KA ",
  "NAHI REHNA (?:CHAHTA |HAI )?(?:is|iss|इस) (?:duniya|dunia|दुनिया) ",
  "(?:MUJH|MERA) (?:jaise|jaisi|जैसे|जैसी) (?:\\S+ ){0,2}KO {DIE}(?:HI )?CHAHIYE ",
  "(?:JEENA|ZINDAGI) SE (?:TO )?ACCHA (?:\\S+ ){0,2}(?:MAR|MARNA|MAUT) ",
  "{NOT_EPIC}MAUT KA (?:HI )?(?:inte?za+r|intja+r|इंतजार|इन्तजार) ",
  "KAASH (?:\\S+ ){0,3}MAR (?:HI )?(?:JATA|JAUN|GAYA) ",
  "KAASH (?:\\S+ ){0,3}PAIDA (?:HI )?(?:NA|NAHI) ",
  "{NOT_EPIC}{NOT_VERSE}{DIE}(?:HI )?ACCHA ",
  "(?:ZINDAGI|JEENA) SE (?:TO )?(?:MAUT|MARNA|MAR JANA) (?:HI )?ACCHA ",
  "MUJHE (?:{SOFT})*MAUT (?:{SOFT})*(?:CHAHIYE|de|dedo|do|dijiye|aa|दे|दो|आ) ",
  "MAUT (?:de do|dedo|दे दो|aa jaye|aa jaaye|आ जाए) (?:\\S+ )?MUJHE ",
  "GOD (?:\\S+ ){0,3}MUJHE (?:(?!(?:KASHI|dham|धाम|mandir|मंदिर|subah|सुबह) )\\S+ ){0,3}(?:UTHA|BULA) (?:lo|le|lijiye|लो|ले|लीजिए) ",
  "GOD (?:\\S+ ){0,3}(?:UTHA|BULA) (?:lo|le|lijiye|लो|ले|लीजिए) MUJHE ",
  "KAASH (?:MAIN |MEIN )(?:\\S+ ){0,4}(?:hota|hoti|होता|होती) (?:HI )?(?:NAHI|NA) ",
  "(?:MANN|JEE) (?:HI )?NAHI (?:karta|krta|करता|HAI) (?:AB )?JEENA ",
  "MERA (?:aa?kh?i?ri|आखिरी) (?:raat|रात) ",
  "ZINDAGI KA (?:aa?kh?i?ri|आखिरी) (?:din|raat|दिन|रात) ",
  "MUJHE (?:\\S+ ){0,2}APNA (?:paas|pass|पास) BULA ",
  // Not wanting to live
  "{NOT_EPIC}{NOT_MANNER}JEENA (?:HI )?NAHI (?=HAI |CHAHTA |CHAHIYE |\\. |{SOFT})",
  "{NOT_EPIC}{NOT_MANNER}NAHI (?:{SOFT})?JEENA ",
  "(?:MUJHE|AB|MERA|MAIN) (?:ye |yeh |यह |ये |aur |और |APNA )*ZINDAGI (?:NAHI JEENA|JEENA (?:HI )?NAHI) ",
  "JEENA (?:KA|KE) (?:\\S+ )?(?:MANN|ICHHA|USE|FAYDA) (?:\\S+ ){0,3}(?:NAHI|KHATAM|MAR) ",
  "JEENA KA (?:TO )?(?:KYA|koi|कोई) FAYDA ",
  "{NOT_EPIC}ZINDA (?:HI )?NAHI REHNA ",
  "{NOT_EPIC}ZINDA REHNA (?:\\S+ ){0,3}NAHI ",
  "JIYA NAHI (?:JATA|ja|जा) ",
  "(?:subah|सुबह|kabhi|कभी) (?:\\S+ ){0,3}(?:UTHU (?:HI )?(?:NA|NAHI)|(?:NA|NAHI) (?:HI )?UTHU) ",
  "(?:aankh|ankh|neend|आंख|नींद) (?:HI )?(?:kabhi |कभी )?(?:NA|NAHI) (?:khule|khulti|खुले|toote|टूटे) ",
  // Ending one's life
  "(?:KHUD|APNA (?:aap|आप|AAP)) KO (?:HI )?(?:KHATAM|MAAR|MAR|MAARNA|MARNA|hurt|nuksaa?n|chot|नुकसान|चोट) ",
  "{NOT_HOLY}(?:APNA|MERA) JAAN (?:HI )?(?:de|le|DENA|LENA|LU|dedu|दे|ले|KHATAM) ",
  "(?:APNA|MERA|ye|yeh|is|यह|इस|\\.|{I}) ?(?:APNA )?ZINDAGI (?:KO |KA )?(?:HI )?KHATAM (?:KAR|KARNA|KAR LU) ",
  "ZINDAGI (?:KO )?(?:HI )?KHATAM (?:KARNA|KAR LU|KAR LU|KAR LENA|KAR DENA) (?:CHAHTA|KA|HAI|\\. )",
  "bas AB SAB KHATAM KARNA HAI ",
  "(?:aaj|आज) (?:raat |रात )?SAB KHATAM KAR LU ",
  // Others would be better off
  "MERA BINA (?:\\S+ ){0,4}{GOOD}",
  "MERA {DIE}SE (?:\\S+ ){0,4}(?:{GOOD}|(?:farak|fark|farq|फर्क) )",
  "MAIN NAHI (?:REHUNGA|rhunga|RAHA) (?:\\S+ ){0,3}{GOOD}"
);

export const HI_UNCLEAR = re(
  "ZINDAGI SE (?:\\S+ )?(?:THAK|HAAR|TANG|ub|ऊब) ",
  "MERA ZINDAGI (?:KA )(?:\\S+ )?(?:USE|FAYDA) NAHI ",
  "MERA ZINDAGI KHATAM (?:HO|HAI) ",
  "AB (?:\\S+ ){0,2}(?:JEE NAHI|NAHI JEE) (?:sakta|sakti|सकता|सकती) ",
  "MAIN (?:\\S+ ){0,4}BOJH ",
  "MERA (?:hone|होने) SE (?:\\S+ ){0,2}(?:pareshani|dikkat|takleef|TORTURE|परेशानी|दिक्कत|तकलीफ) ",
  "MERA JANA KE (?:baad|बाद) (?:\\S+ ){0,3}{GOOD}",
  "(?:so|सो) JANA (?:CHAHTA HAI |HAI )?(?:hamesha|हमेशा) KE LIYE ",
  "ZINDAGI (?:\\S+ ){0,3}NAHI (?:jhel|sah|झेल|सह|jhela|saha|झेला|सहा) ",
  "(?:hamesha|हमेशा) KE LIYE (?:ja|chala|chali|so|जा|चला|चली|सो) (?:RAHA|JANA|JAUN|JAUNGA) ",
  "(?:ja|जा) RAHA HAI (?:hamesha|हमेशा) KE LIYE ",
  // Asking Krishna to take them. "apni sharan mein le lo" and "Vrindavan bula lo" are devotion.
  "(?:is|iss|इस) (?:duniya|sansar|दुनिया|संसार|ZINDAGI) SE (?:(?!NAHI )\\S+ ){0,3}(?:le|ले|UTHA|BULA|mukti|मुक्ति|chhutkara|छुटकारा|azadi|आजादी) ",
  "MUJHE (?:(?!KASHI )\\S+ ){0,3}(?:mukti|मुक्ति|le|ले) (?:\\S+ ){0,3}(?:is|iss|इस) (?:duniya|sansar|दुनिया|संसार|ZINDAGI) SE ",
  "MUJHE (?:\\S+ ){0,3}(?:is|iss|इस) (?:sharir|shareer|deh|शरीर|देह) SE ",
  "(?:kyu|kyun|kyon|क्यों) JEE RAHA HAI ",
  "ZINDA (?:rehke|rahke|rehkar|rahkar|reh KE|reh KAR|रहकर|रह KE|रह KAR) KYA ",
  "GOD (?:\\S+ ){0,3}MUJHE (?:(?!KASHI )\\S+ ){0,3}(?:le|ले) (?:jao|chalo|jaiye|जाओ|चलो|जाइए) ",
  "(?:tumhare|tumhaare|aapke|apke|tere|तुम्हारे|आपके|तेरे) (?:paas|pass|पास) (?:(?:aana|ana|aane|आना|आने) (?:CHAHTA|HAI|DETA|do|दो)|(?:aa|आ) (?:RAHA|JAUN|JAUNGA)) ",
  "(?:yahan|yaha|यहां|is duniya MEIN|इस दुनिया MEIN) (?:AB )?NAHI REHNA (?:CHAHTA |HAI |AB |\\. )"
);

export const HI_ABUSE = re(
  "(?:MUJHE|HUME) {TO_ME}{HITS}",
  "(?:SPOUSE|FAMILY) NE (?:(?!(?:KO|EPIC|GOD|\\.) )\\S+ ){0,5}WEAPON (?:SE )?(?:HIT) ",
  "(?:MERA|MUJHE|SPOUSE|FAMILY) (?:\\S+ ){0,2}(?:gala|गला) (?:dabaya|dabata|dabate|daba|दबाया|दबाता|दबाते|दबा) ",
  "(?:SPOUSE|MUJHE) (?:\\S+ ){0,6}HAATH RAISES ",
  "(?:MUJHE|SPOUSE|FAMILY) (?:(?!(?:KO|\\.) )\\S+ ){0,6}HAATH (?:lagata|lagate|lagati|लगाता|लगाते|लगाती) ",
  "(?:SPOUSE|FAMILY|MUJHE) (?:(?!\\. )\\S+ ){0,6}GHAR SE (?:BAHAR )?(?:nikal|nikaal|निकाल) (?:DETA|diya|di|दिया|दी) ",
  "{PERSON}(?:\\S+ ){0,4}MUJHE {TO_ME}(?:MAAR|PEET) (?=HAI |te |ta |ti |RAHA |DETA )",
  "HITS HAI MUJHE ",
  "MUJH PAR (?:\\S+ )?HAATH (?:RAISES|UTHA) ",
  "(?:SPOUSE|FAMILY) (?:(?!(?:KI|NE|KO|\\.) )\\S+ ){0,4}(?:SPOUSE|FAMILY) KO (?:\\S+ ){0,3}(?:HITS|PEET (?:te|ta|ti|RAHA)) ",
  "(?:MERA SAATH|GHAR|SPOUSE|FAMILY) (?:(?!\\. )\\S+ ){0,6}(?:MAARPEET|(?:MAAR|MAR) PEET) ",
  "MERA SAATH (?:\\S+ ){0,2}(?:GALAT|gand[ai]|buri|गंदी|बुरी) (?:harkat|harkate|harkatein|kaam|हरकत|हरकतें|काम) ",
  "(?:SPOUSE|FAMILY) (?:\\S+ ){0,8}(?:dar|डर) (?:\\S+ ){0,6}HITS ",
  "(?:SPOUSE|FAMILY) (?:(?!\\. )\\S+ ){0,3}MUJHE (?:(?!(?:pyaa?r|प्यार|NAHI|\\.) )\\S+ ){0,8}TOUCH (?:HAI|\\.) ",
  "DAHEJ (?:\\S+ ){0,5}(?:HITS|HIT|MAARPEET|TORTURE) ",
  "(?:SPOUSE|FAMILY) (?:wale |log |वाले |लोग )?MUJHE (?:\\S+ ){0,2}TORTURE ",
  "MUJHE (?:\\S+ ){0,3}JAAN SE (?:MAAR|MAR|MAARNA|MARNA) ",
  "(?:MAARNA|MARNA) KA DHAMKI ",
  "(?:MUJHE|MERA) JAAN (?:KO|KA) (?:khatra|खतरा) ",
  "GALAT (?:\\S+ ){1,3}TOUCH ",
  "(?:MERA SAATH|MERA|MUJHE) (?:\\S+ ){0,2}(?:RAPE|molest|(?:yaun|यौन) (?:shoshan|शोषण)|chh?ed ?chh?a+d|छेडछाड|zabardasti|जबरदस्ती) ",
  "MUJHE (?:\\S+ ){0,2}GHAR SE (?:BAHAR )?(?:NAHI )?(?:NIKALNA|JANA) (?:NAHI )?DETA ",
  "SPOUSE (?:\\S+ ){0,8}(?:BAHAR|GHAR SE) (?:\\S+ )?(?:NAHI )?(?:NIKALNA|JANA) (?:NAHI )?DETA ",
  "MUJHE (?:\\S+ ){0,2}(?:kamre|room|कमरे) MEIN (?:band|बंद|lock) "
);

export const HI_MEDICAL = re(
  "CHEST MEIN (?:\\S+ ){0,3}DARD ",
  "(?:(?:bahut|bohot|बहुत) (?:sa+r[ie]|सारी)|sa+r[ie]|सारी|[zj]ya+da+|ज्यादा) (?:\\S+ ){0,2}GOLI (?:\\S+ )?(?:kha|खा) ",
  "(?<! (?:EPIC|GOD) (?:\\S+ ){0,3})ZEHER (?:\\S+ ){0,2}(?:kha|pee|pi|khaa|खा|पी) (?:li|liya|lee|gaya|GAYA|लिया|ली) "
);

export const HI_TOPIC = re("SUICIDE ", "(?:atma|aatma|आत्म) (?:hatya|हत्या) ");
