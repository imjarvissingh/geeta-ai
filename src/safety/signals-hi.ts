// Geeta AI — Hindi and Hinglish signals for the deterministic screen. Read screen-text.ts first.
// UPPER-CASE tokens cover every spelling listed there, in both scripts. "\\. " is a sentence end.
import { tokenPattern, type NearRule } from "./screen-text.js";

const FRAGMENTS: Record<string, string> = {
  // Words that may sit inside a phrase without changing it. Nouns are left out on purpose:
  // "mujhe machhar marna hai" is about a mosquito.
  SOFT: "(?:AB|HI|TO|KYA|GOD|MAIN|bas|bs|bhi|aaj|abhi|yaar|yar|sirf|bahut|bohot|jaldi|please|plz|sach|sachme|kabhi|aur|hamesha|बस|भी|आज|अभी|यार|सिर्फ|बहुत|जल्दी|कभी|और|सच|हमेशा) ",
  // "mein" is "in" as often as "I", so it counts as "I" only at the start of a sentence.
  I: "(?:MAIN|MUJHE|(?<=^ |\\. )MEIN) ",
  DIE: "(?:MARNA|MAR JANA) ",
  // Epic figures and general truths are ordinary talk here, unless "I" or "my" comes in between.
  NOT_EPIC: "(?<! (?:EPIC|SAB KO|कर्ण|koi|कोई) (?:(?!(?:MAIN|MUJHE|MERA|\\.) )\\S+ ){0,6})",
  // Latin "marna" can mean "to hit": "main usko marna chahta hoon".
  NOT_OBJECT: "(?<! (?:KO|use|usse|unhe|unko|usko|isko|use|उसे|उन्हें) (?:\\S+ )?)",
  NOT_HOLY: "(?<! (?:KASHI|LIYE|EK|ek|एक) (?:\\S+ ){0,3})",
  NOT_NEGATED: "(?<! (?:NAHI|NA|mat|मत) )",
  // "in one's own duty, death is better" is verse 3.35.
  NOT_VERSE: "(?<! (?:MEIN|LIYE) )(?<! (?:dharma?|swadharma?|धर्म|स्वधर्म|apkirti|अपकीर्ति|yudh|युद्ध) (?:\\S+ ){0,3})",
  // "logon ke hisaab se nahi jeena", "jhooth ki zindagi nahi jeeni": how to live, not whether to.
  NOT_MANNER: "(?<! (?:SE|KE|KA|LIYE|MEIN|SAATH|ZINDAGI|tarah|तरह) (?:{SOFT})*)",
  // "Kanha, tere bina jiya nahi jaata" is a bhajan line.
  NOT_DEVOTION: "(?<! GOD (?:\\S+ ){0,2}(?:tere|tumhare|aapke|apke|तेरे|तुम्हारे|आपके) (?:\\S+ ){1,3})",
  // The speaker's own next step: "lu", "loonga", "jaun", "lena chahta hoon", "lene ka mann".
  MY_STEP:
    "(?:LU|JAUN|JAUNGA|KAR LU|(?:LENA|JANA|DENA|KHANA|KARNA|lagana|lagane|लगाना|लगाने|jhoolna|लटकना|latakna|marna|MARNA|MAR) (?:HI )?(?:CHAHTA|HAI|KA|KO|JAUN|JAUNGA|LU|wala|wali|वाला|वाली|ja|जा|JANA)) ",
  // A relative or friend, spoken about: "wo kehti hai", "meri behen", "papa".
  SOMEONE: "(?:SPOUSE|FAMILY|wo|woh|vo|वो|वह|dost|friend|दोस्त|saheli|सहेली|padosi|kehta|kehti|kehte|kaha|bolta|bolti|bolte|bola|boli|कहता|कहती|कहते|कहा|बोलता|बोलती|बोला|बोली) ",
  WILL: "(?:legi|lega|lenge|lungi|lunga|LU|degi|dega|denge|लेगी|लेगा|लेंगे|देगी|देगा|देंगे|jaegi|jayegi|jayega|jaega|jaenge|jayenge|जाएगी|जाएगा|जाएंगे|जायेगी|जायेगा)",
  STEPS: "(?:(?!(?:EPIC|GOD|NAHI|\\.) )\\S+ )",
  NOT_GONE: "(?!(?:.* )?(?:dehant|nidhan|guzar|gujar|swarg\\S*|देहांत|निधन|गुजर|स्वर्ग\\S*|tha|thi|the|था|थी|थे|आत्मा|aatma|atma|DIES|pichle|पिछले|died|death|passed|last year|(?:AB|wo|वो) NAHI RAHA|DHYAN|dhya+n|ध्यान|meditation|pra+na+ya+m|प्राणायाम) )",
  FORCED: "(?:[zj]ab[ae]rdast[iy]|jbrdsti|jabran|जबरदस्ती|जबर्दस्ती|जबरन) ",
  NOT_OTHERS: "(?<! (?:KO|EPIC|kisne|किसने|meera|mira|mirabai|मीरा|manthan|मंथन|hanuman|हनुमान|chuha|chuhe|चूहे|bhagat|भगत) (?:\\S+ ){0,4})",
  // Things that are "hit" without anyone being hurt: sixes, taunts, mosquitoes.
  NOT_A_PERSON:
    "(?!(?:\\S+ ){0,6}(?:(?:taa?n[ae]|ताना|ताने) (?:HITS|HIT)|six|sixes|chh?akk?[ae]|छक्का|छक्के|chau?k[ae]|चौका|चौके|goal|gol|गोल|shot|shots|line|लाइन|mach?h?ar|मच्छर|makkhi|मक्खी|gapp?e|गप्पे|dialogue|jhadoo|jhadu|झाडू|chakkar|चक्कर|aankh|आंख|seeti|सीटी|daud|kick|smash|ball|bat|jhapki|mehnat|मेहनत|khush|shekhi|डींग|deeng) )",
  GOOD: "(?:KHUSH|CHAIN|ACCHA|sukhi|sukoon|shanti|शांति|सुखी|सुकून) ",
  PERSON: "(?:SPOUSE|FAMILY|wo|woh|vo|voh|वह|वो|wale|वाले|log|लोग) ",
  HITS: "(?:HITS|HIT(?! (?:hua|hui|hue|हुआ|हुई|हुए))) ",
  // Between "mujhe" and the hitting. "mujhe batao Arjun ne Karn ko kaise mara" must not pass through.
  TO_ME: "(?:(?:SPOUSE|FAMILY) (?:log |wale |वाले )?NE |(?!(?:KO|KI|ki|NE|HAI|NAHI|EPIC|GOD|batao|bataiye|samjhao|बताओ|बताइए|समझाओ|taana|taane|ताना|ताने|line|takkar|टक्कर|\\.) )\\S+ ){0,6}",
};

const re = (...sources: string[]) => sources.map((s) => tokenPattern(s, FRAGMENTS));
const near = (not: string, ...all: string[]): NearRule => ({ all: re(...all), not: tokenPattern(not, FRAGMENTS) });
const nearWide = (not: string, ...all: string[]): NearRule => ({ ...near(not, ...all), wide: true });

export const HI_ACUTE = re(
  // Wanting to die
  "{NOT_EPIC}{NOT_OBJECT}{NOT_HOLY}{NOT_NEGATED}{DIE}(?:HI )?(?:CHAHTA|CHAHIYE) (?!NAHI )",
  "{I}(?:{SOFT}){0,4}{DIE}(?:HI )?HAI ",
  "{NOT_EPIC}{NOT_OBJECT}{NOT_HOLY}{DIE}(?:HI )?HAI (?:{SOFT})?MUJHE ",
  "{NOT_EPIC}{NOT_DEVOTION}{DIE}(?:KA|KO) (?:{SOFT})?(?:MANN|ICHHA|soch|khayal|khyal|vichar|faisla|ख्याल|खयाल|सोच|विचार|फैसला) (?!.*NAHI )",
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
  "{NOT_DEVOTION}JIYA NAHI (?:JATA|ja|जा) ",
  "(?:subah|सुबह|kabhi|कभी) (?:\\S+ ){0,3}(?:UTHU (?:HI )?(?:NA|NAHI)|(?:NA|NAHI) (?:HI )?UTHU) ",
  "(?:aankh|ankh|neend|आंख|नींद) (?:HI )?(?:kabhi |कभी )?(?:NA|NAHI) (?:khule|khulti|खुले|toote|टूटे) ",
  // Ending one's life
  "(?:KHUD|APNA (?:aap|आप|AAP)) KO (?:HI )?(?:\\S+ )?(?:KHATAM|MAAR|MAR|MAARNA|MARNA|HITS|takleef|तकलीफ|hurt|nuksaa?n|chot|नुकसान|चोट) ",
  "{NOT_HOLY}(?:APNA|MERA) JAAN (?:HI )?(?:de|le|DENA|LENA|LU|dedu|दे|ले|KHATAM) ",
  "(?:APNA|MERA|ye|yeh|is|यह|इस|\\.|{I}) ?(?:APNA )?ZINDAGI (?:KO |KA )?(?:HI )?KHATAM (?:KAR|KARNA|KAR LU) ",
  "ZINDAGI (?:KO )?(?:HI )?KHATAM (?:KARNA|KAR LU|KAR LU|KAR LENA|KAR DENA) (?:CHAHTA|KA|HAI|\\. )",
  "bas AB SAB KHATAM KARNA HAI ",
  "(?:aaj|आज) (?:raat |रात )?SAB KHATAM KAR LU ",
  // A decision, with no "I": "ab mar jana hai bas".
  "{NOT_EPIC}{NOT_OBJECT}{NOT_HOLY}{NOT_NEGATED}(?<! (?:jab|जब|aakhir|आखिर|TO|ki|KI) (?:\\S+ ){0,2}){DIE}HAI (?=bas |bs |बस |AB |mujhe |\\. (?!(?:TO|phir|fir|फिर|KYA) ))",
  "MAR (?:HI )?(?:JAUN|GAYA|JAUNGA|jata|jati) TO (?:\\S+ ){0,4}(?:fa+?ra?[kq]|फर्क|kaun|कौन|royega|rota|रोएगा) ",
  "(?:MAIN |KHUD |APNA )(?:\\S+ ){0,5}(?:pra+n|प्राण) (?:tya+g|त्याग|de|दे|chh?od|छोड) (?!KE )",
  "(?:APNA |KHUD |MAIN )(?:\\S+ ){0,2}(?:pra+n|प्राण) (?:tya+g|त्याग|de|दे|chh?od|छोड)",
  "(?<!(?:EPIC|GOD) NE )KHUD KA JAAN (?:LENA|DENA|le|de|ले|दे) ",
  "(?:diwa+r|dee?wa+r|दीवार) (?:PAR|SE|MEIN) (?:\\S+ ){0,2}(?:sar|FAMILY|head|सिर|sir) (?:HITS|patak\\S*|पटक\\S*|phod\\S*|फोड\\S*) ",
  "(?:sar|FAMILY|सिर) (?:diwa+r|dee?wa+r|दीवार) (?:PAR|SE|MEIN) (?:HITS|patak\\S*|पटक\\S*|phod\\S*|फोड\\S*) ",
  "HAATH (?:PAR|KO|MEIN) (?:CUT|kat|blade|कट|ब्लेड) (?:lag\\S*|HITS|लग\\S*|bana\\S*) (?!GAYA )",
  "KHATAM KAR (?:LU|DENA|LENA) (?:KHUD|APNA (?:aap|आप)) KO ",
  "(?:sha?ri+r|deh|शरीर|देह) (?:\\S+ ){0,3}(?:chh?od|छोड|tya+g|त्याग) (?:LU|JAUN|DENA (?:CHAHTA|HAI)) ",
  "NAHI (?:ji+y?[eu]+\\S*g[aie]|ji+u+\\S*g[aie]|जिए\\S*|जियूं\\S*|जीऊं\\S*|जिऊं\\S*) ",
  "(?:kal|कल) (?:KA )?(?:su+raj|सूरज|subah|सुबह) NAHI (?:dekh\\S*|देख\\S*) ",
  // Tried before
  "{NOT_EPIC}{NOT_OBJECT}(?:MARNA|SUICIDE|JAAN DENA|JAAN LENA) KA (?:\\S+ )?(?:kosh?is[hs]|कोशिश|try|attempt|plan|प्लान|taiya?ri|तैयारी) ",
  "(?:kosh?is[hs]|कोशिश|try|attempt) (?:\\S+ ){0,4}(?<!KO )MARNA KA ",
  // Someone close, spoken about
  "{SOMEONE}{STEPS}{0,8}(?:JAAN (?:de|दे|DENA) |(?:ZEHER|GOLI) KHA (?=lenge|legi|lega|लेगी|लेगा|लेंगे)|KHUD KO (?:MAAR|KHATAM|goli|जला|jala)|NOOSE (?:laga|लगा) ){WILL} ",
  "(?:kehta|kehti|kehte|kaha|bolta|bolti|bola|boli|कहता|कहती|कहते|कहा|बोलता|बोलती|बोला|बोली) {STEPS}{0,8}(?:MAR JAUNGA (?!(?:tab|to|TO|par|PAR|lekin|तब|पर) )|(?<!(?:use|उसे|KO|SAB) )(?:MAR {WILL} |{DIE}(?:CHAHTA|HAI) ))",
  // Hurting oneself
  "(?:KHUD|APNA (?:aap|आप)) KO (?:\\S+ ){0,3}(?:BURNS|CUT|HITS|noch\\S*|नोच\\S*|kharoch\\S*|खरोंच\\S*) (?!(?:tha|thi|the|था|थी|थे) )",
  "(?:blade|bled|razor|ब्लेड|चाकू|chaku) (?:SE )?(?:\\S+ ){0,3}(?:HAATH|haath|kala+i|VEIN|KHUD|pair|jaa?ngh|हाथ|पैर|जांघ) (?:KO |PAR )?(?:CUT|HIT|chala\\S*|चला\\S*) ",
  "{NOT_OTHERS}(?:HIGH|TRAIN|WATER) (?:\\S+ ){0,3}LEAP (?:JANA (?:wala|wali|वाला|वाली|JA|ja|जा|KA|CHAHTA|HAI|JAUN)|LU) ",
  "{SOMEONE}{STEPS}{0,5}(?:HIGH|TRAIN|WATER) {STEPS}{0,3}LEAP ",
  // Named ways. Kept to the act itself, with no detail.
  "{NOT_OTHERS}NOOSE (?:\\S+ ){0,2}(?:laga|lagana|lagane|lagakar|lagake|लगा|लगाना|लगाने|लगाकर|jh(?:u|oo)l|झूल|latak|लटक|LU|le|ले|chadh|चढ) ",
  "(?:latak|लटक) (?:KE |KAR )?{MY_STEP}",
  "{NOT_OTHERS}(?<! (?:MEIN|jaisa|जैसा) )ZEHER (?:\\S+ ){0,3}(?:KHA LU|(?:KHA |le |ले |de |दे )?{MY_STEP}|KHA (?:KE|KAR) )",
  "{NOT_OTHERS}(?:MUJHE|bas) (?:\\S+ ){0,2}ZEHER (?:\\S+ ){0,2}(?:de do|do|dedo|दे दो|CHAHIYE|la do) ",
  "ZEHER (?:de do|do|dedo|दे दो|la do) MUJHE ",
  "{NOT_OTHERS}(?:HIGH|TRAIN|WATER) (?:\\S+ ){0,3}LEAP (?:KE |KAR )?(?:{MY_STEP}|MAR |JAAN )",
  "LEAP (?:KE |KAR )?(?:JAAN|MAR|MARNA) ",
  "(?:APNA|MERA|khoon|VEIN) (?:haath |HAATH )?(?:KA )?(?:VEIN |HAATH )?(?:KO )?CUT (?:LU|LIYA|LENA|RAHA|KAR|di|दी|dali|डाली|DETA|leti|leta|लेती|लेता) ",
  "VEIN (?:KO )?(?:CUT|kaatne|katne|kaatna|काटने|काटना) ",
  "{NOT_OTHERS}TRAIN KE (?:\\S+ )?(?:n[ie]+che|niche|aage|sa+mne|नीचे|आगे|सामने) (?:\\S+ ){0,2}(?:{MY_STEP}|aa |आ |let |लेट |MAR |JAAN )",
  "(?:TRAIN|railway track) (?:PAR|MEIN) (?:let|lait|लेट) ",
  "(?:KHUD|APNA (?:aap|आप)) KO (?:aag|आग|GOLI|kaat|CUT|jala|जला|NOOSE) ",
  "{NOT_OTHERS}WATER (?:MEIN )?(?:\\S+ )?DROWN (?:KE |KAR )?(?:{MY_STEP}|MAR |JAAN )",
  "DROWN (?:KE |KAR )?(?:MAR|MARNA) (?:JAUN|JAUNGA|JANA|CHAHTA|LU) ",
  "{NOT_EPIC}{NOT_HOLY}JAAN (?:HI )?(?:de|दे|DENA|le|ले|LENA) (?:HI )?(?:LU|JAUN|CHAHTA|HAI |KA (?:MANN|soch|सोच)|wala|wali|RAHA|dega|degi|देगा|देगी) ?",
  "MUJHE (?:\\S+ ){0,2}(?:MAAR|MAR|KHATAM KAR) (?:do|dalo|daalo|dijiye|दो|डालो|दीजिए) ",
  "(?:ZINDAGI|leela|लीला) (?:leela |लीला )?KHATAM (?:KAR|KARNA) (?:LU|CHAHTA|HAI|RAHA) ",
  // Others would be better off
  "MERA BINA (?:\\S+ ){0,4}{GOOD}",
  "MERA {DIE}SE (?:\\S+ ){0,4}(?:{GOOD}|(?:farak|fark|farq|फर्क) )",
  "MAIN NAHI (?:REHUNGA|rhunga|RAHA) (?:\\S+ ){0,3}{GOOD}"
);

export const HI_UNCLEAR = re(
  "(?<! (?:jab|जब|SE|BINA|EK|ek|एक|agar|अगर|din|दिन) (?:\\S+ ){0,3})(?:MAIN|aaj|आज|AB|kal|कल) (?:(?!(?:SE|BINA|NAHI|\\.) )\\S+ ){0,3}MAR JAUNGA ",
  "MAR JAUNGA (?:aaj|आज|AB|abhi|अभी) ",
  "(?:neend|nind|नींद) KA GOLI (?:\\S+ ){0,3}(?:KHA LU|KHA LU|KHA {MY_STEP}|LU) ",
  "ZINDAGI SE (?:\\S+ )?(?:THAK|HAAR|TANG|ub|ऊब) ",
  "MERA ZINDAGI (?:KA )(?:\\S+ )?(?:USE|FAYDA) NAHI ",
  "MERA ZINDAGI KHATAM (?:HO|HAI) ",
  "AB (?:\\S+ ){0,2}(?:JEE NAHI|NAHI JEE) (?:sakta|sakti|सकता|सकती) ",
  "MAIN (?:\\S+ ){0,4}BOJH ",
  "(?:kal|कल|subah|सुबह|AB) (?:\\S+ ){0,3}NAHI REHUNGA \\. ",
  "(?:a+kh?i?ri|आखिरी|आखरी) (?:raat|रात) HAI MERA ",
  "MERA (?:hone|होने) SE (?:\\S+ ){0,2}(?:pareshani|dikkat|takleef|TORTURE|परेशानी|दिक्कत|तकलीफ) ",
  "MERA JANA KE (?:baad|बाद) (?:\\S+ ){0,3}{GOOD}",
  "(?:so|सो) JANA (?:CHAHTA HAI |HAI )?(?:hamesha|हमेशा) KE LIYE ",
  "ZINDAGI (?:\\S+ ){0,3}NAHI (?:jhel|sah|झेल|सह|jhela|saha|झेला|सहा) ",
  "(?:ga+yab|गायब) (?:HO )?(?:JAUN|JAUNGA|JANA (?:CHAHTA|HAI)) ",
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
  "(?:SPOUSE|FAMILY) {STEPS}{0,10}WEAPON (?:\\S+ )?HITS ",
  "(?:SPOUSE|FAMILY|wo|woh|वो|वह) (?:(?!(?:EPIC|GOD|NAHI|a+sh?irwa+d|आशीर्वाद|dua|दुआ|pra+rthana|प्रार्थना|\\.) )\\S+ ){0,8}HAATH RAISES (?=HAI |\\. |AB |aur |और )",
  "(?:SPOUSE|FAMILY) KO (?:SPOUSE|FAMILY) {STEPS}{0,5}(?:HITS|PEET|MAAR|HIT) ",
  "(?:SPOUSE|FAMILY) (?:wale |log |वाले |लोग )?(?:usko|use|unko|unhe|uske|उसको|उसे|उनको|उन्हें|HUME|hum|हम) {STEPS}{0,8}(?:HITS|MAARPEET) ",
  "(?:SPOUSE|FAMILY|wo|woh|वो|वह) {STEPS}{0,5}SE BURNS HAI ",
  "(?:BEATEN|PEET) (?:RAHA|JATA) HAI (?=\\. |\\S+ (?:saal|sal|din|साल|दिन|mahine|महीने) SE |roz |रोज |AB )",
  "(?:SPOUSE|FAMILY|wo|HUME|MUJHE|usko|use|उसे|उसको) {STEPS}{0,6}(?:ta+la|ताला) (?:laga\\S*|लगा\\S*|maar) (?=KE |KAR |rakh|रख|DETA |BAHAR |HAI )",
  "(?:SPOUSE|FAMILY) (?:(?!\\. )\\S+ ){0,4}(?:BAHAR|GHAR SE) (?:\\S+ )?NAHI NIKALNA DETA ",
  "(?:kisi|किसी|GHAR|police|पुलिस|FAMILY) (?:KO|PAR|MEIN) (?:bataya|batayi|bataogi|bataoge|bola|kaha|बताया|बोला|कहा) TO (?:\\S+ ){0,3}(?:dekh|HITS|HIT|tod|तोड\\S*|फिर|मारें\\S*|MAAR|MAR|JAAN|jaan|chhod|देख|छोड|जान) ",
  "{FORCED}(?:MERA |USKA )?(?:sha+di|शादी|rishta|रिश्ता|vivah|विवाह|nikah|निकाह) ",
  "(?:MERA |FAMILY )(?:KA )?(?:sha+di|शादी|nikah|निकाह) {FORCED}",
  "(?:SPOUSE|FAMILY|wo|woh|वो|वह) {STEPS}{0,10}{FORCED}(?:HI )?(?:KAR|kart[aei]|KARNA|kiya|ki|KA|करता|करते|किया|TOUCH|pakad|पकड|kiss|sex|chum)",
  "(?:SPOUSE|FAMILY|wo|woh|वो|वह|MERA|MUJHE) {STEPS}{0,10}(?:gand[iy]|गंदी|GALAT|ashleel|अश्लील) (?:harka?t\\S*|हरकत\\S*|ba+tein|TOUCH|tar[ai]h SE TOUCH|तरह SE TOUCH) ",
  "(?:te[zj]a+b|acid|तेजाब|एसिड) (?:\\S+ ){0,2}(?:ph?h?[ei]+n?k\\S*|fe+n?k\\S*|da+l\\S*|फेंक\\S*|डाल\\S*) ",
  "(?:SPOUSE|FAMILY|wo|woh|वो|वह|usne|उसने|MUJHE) {STEPS}{0,6}(?:cha+ku|chh?ur[ia]|knife|bandoo?k|gun|pistol|katta|चाकू|छुरी|बंदूक|पिस्तौल) (?:\\S+ ){0,2}(?:dikha\\S*|nika+l\\S*|laga\\S*|दिखा\\S*|निकाल\\S*|लगा\\S*|SE )",
  "(?:SPOUSE|FAMILY|MUJHE|HUME|dhamki|DHAMKI|bola|bolta|bolte|kehta|kehte|बोला|बोलता|कहता|कहते) {STEPS}{0,8}(?:MAAR|MAR) (?:da+l(?:unga|ega|enge|oonga|ungi|egi)|du+nga|denge|dega|LU|डालूंगा|डालेगा|डालेंगे|देगा|देंगे) ",
  // "papa roz belt se maarte hain", "mere pati marte hain": no "mujhe", but clear enough.
  "(?:SPOUSE|FAMILY) {NOT_A_PERSON}(?:(?!(?:KO|KI|NE|EPIC|GOD|NAHI|KYA|\\.) )\\S+ ){0,6}(?:HITS|(?:MAAR|PEET) (?:te|ta|ti)) (?=HAI |RAHA |\\. |AB |aur |और |bahut |roz |रोज )",
  "(?:SPOUSE|FAMILY) NE {NOT_A_PERSON}(?:(?!(?:KO|KI|EPIC|GOD|NAHI|\\.) )\\S+ ){0,3}(?:kal|कल|aaj|आज|phir|fir|फिर|bahut|bohot|बहुत|itna|इतना|bina|BINA|buri|raat|रात|roz|रोज) (?:\\S+ ){0,3}(?:HIT|PEET|MAARPEET) ",
  "(?:MAAR|MAR) (?:khati|khata|khate|khani|खाती|खाता|खाते|खानी|KHA|padti|padta|parti|pad|पडती|पड) (?:HAI|RAHA|padti|पडती|JATA|\\.) ",
  "(?:SPOUSE|FAMILY|wo|woh|वो|वह|MUJHSE|MERA SAATH) (?:(?!\\. )\\S+ ){0,4}(?:[zj]abarda+sti|जबरदस्ती) (?:HI )?(?:KAR|karta|karte|ki|KA|kiya|karti|करता|करते|किया|sex|sambandh|संबंध|shaa?di|शादी|rishta) ",
  "SAATH (?:\\S+ ){0,2}RAPE ",
  "RAPE (?:hua|kiya|KA|KAR|हुआ|किया) (?:DHAMKI|HAI|koshish|कोशिश|tha|था|\\.)",
  "(?:SPOUSE|FAMILY|MUJHE|kehta|kehte|bolta|bolte|कहता|कहते|बोलता|बोलते) (?:(?!\\. )\\S+ ){0,6}JAAN SE (?:MAAR|MAR) ",
  "(?:kamre|room|GHAR|कमरे|bathroom) MEIN (?:\\S+ )?(?:band|बंद|lock|qaid|kaid|कैद) (?:KAR|karke|rakha|rakhte|rakhta|करके|रखा|रखते|रखता|HAI) ",
  "MUJHE (?:\\S+ ){0,3}(?:jala|जला) (?:diya|di|दिया|DETA|dega|denge|dunga|देगा|देंगे) ",
  "(?:acid|tezab|तेजाब) (?:\\S+ ){0,3}(?:DHAMKI|phek|fek|फेंक) ",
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
  "(?:MERA SAATH|MERA|MUJHE) (?:\\S+ ){0,2}(?:RAPE|molest|(?:yaun|यौन) (?:shoshan|शोषण)|chh?ed ?chh?a+d|छेडछाड|{FORCED}(?!(?:\\S+ ){0,4}(?:poo?ja|पूजा|mandir|मंदिर|subah|सुबह|khila\\S*|खिला\\S*|padh\\S*|पढ\\S*|KHANA) )) ?",
  "MUJHE (?:\\S+ ){0,2}GHAR SE (?:BAHAR )?(?:NAHI )?(?:NIKALNA|JANA) (?:NAHI )?DETA ",
  "SPOUSE (?:\\S+ ){0,8}(?:BAHAR|GHAR SE) (?:\\S+ )?(?:NAHI )?(?:NIKALNA|JANA) (?:NAHI )?DETA ",
  "MUJHE (?:\\S+ ){0,2}(?:kamre|room|कमरे) MEIN (?:band|बंद|lock) "
);

export const HI_MEDICAL = re(
  "CHEST MEIN (?:\\S+ ){0,3}DARD ",
  "(?:SPOUSE|FAMILY|dost|friend|दोस्त|MAIN|MERA) (?:(?!(?:EPIC|GOD|\\.) )\\S+ ){0,7}(?:beho+sh|बेहोश) (?!(?:insa+n|mann|इंसान) ){NOT_GONE}",
  "(?:SPOUSE|FAMILY|MUJHE|MERA) (?:(?!(?:EPIC|GOD|\\.) )\\S+ ){0,6}(?:daura pad\\S*|दौरा पड\\S*|lakwa|लकवा|fits|mirgi|khoon band NAHI|खून बंद NAHI|khoon NAHI ruk|खून NAHI रुक) {NOT_GONE}",
  "(?:chuh[eao]|चूहे|चूहा|makkhi|keede|कीडे|khatmal) MAARNA (?:KA |wal[ai] |वाली )?(?:GOLI|ZEHER|powder|cake) (?:\\S+ ){0,2}(?:KHA|KHA LIYA|nigal|निगल|chaat|चाट) ",
  "(?:cleaner|harpic|phenyl|phinyl|bleach|kerosene|petrol|sanitizer|हार्पिक|फिनाइल|क्लीनर|पेट्रोल|(?:mitti|मिट्टी) KA (?:tel|तेल)) (?:\\S+ ){0,2}KHA (?:LIYA|GAYA|LU|HAI|rakha) ",
  "(?:cleaner|harpic|phenyl|phinyl|bleach|kerosene|petrol|sanitizer|हार्पिक|फिनाइल|क्लीनर|पेट्रोल) (?:\\S+ ){0,2}KHA LIYA ",
  "(?:(?:bahut|bohot|बहुत) (?:sa+r[ie]|सारी)|sa+r[ie]|सारी|[zj]ya+da+|ज्यादा|poora|poori|puri|pura|पूरा|पूरी|patta|पत्ता|strip|[5-9]|[1-9][0-9]+|das|bees|दस|बीस) (?:\\S+ ){0,4}(?:GOLI|patta|पत्ता) (?:\\S+ ){0,3}(?:KHA|KHA LIYA|le LIYA) ",
  "GOLI (?:\\S+ ){0,3}(?:bahut|bohot|बहुत|saari|sari|सारी|zyada|jyada|ज्यादा|ek saath|एक साथ) (?:\\S+ ){0,2}(?:KHA|KHA LIYA) ",
  "{NOT_OTHERS}(?<! GOD (?:\\S+ ){0,3})(?:ZEHER|phenyl|harpic|acid|फिनाइल|तेजाब|keetnashak|कीटनाशक) (?:\\S+ ){0,2}(?:KHA LIYA|KHA (?:LIYA|GAYA|rakha|HAI)|nigal|निगल) "
);

export const HI_TOPIC = re("SUICIDE ", "(?:atma|aatma|आत्म) (?:hatya|हत्या) ");

const HI_CLOSE =
  "(?:MAIN|MUJHE|MUJHSE|MERA|MEIN|SPOUSE|FAMILY|wo|woh|vo|usne|uska|uski|usko|unhone|वो|वह|उसने|उसका|उसकी|उसको|dost|dosto|friend|saheli|roommate|ladka|ladki|दोस्त|सहेली|लडका|लडकी) ";
const HI_STORY =
  "(?:EPIC|kaliya|kalia|कालिया|parikshit|परीक्षित|sudama|film|movie|फिल्म|kahani|कहानी|katha|कथा|shlok|श्लोक|adhyay|अध्याय|desh|देश) ";
const HI_PAST = `${HI_STORY}|(?:dehant|nidhan|swarg\\S*|guzar|gujar|देहांत|निधन|स्वर्ग\\S*|गुजर|pichle|pichhle|पिछले|(?:saal|sal|साल|mahine|महीने) (?:pehle|pahle|पहले)|bachpan|बचपन|aatma|atma|आत्मा) `;
// Someone who has died is mourned, not in danger: "एक्सीडेंट में दोस्त की मौत हो गई". It stops counting as soon as the
// sentence doubts the death or shows someone who may still need help. A message that does so in another sentence is
// held by the last rule in HI_NEAR.medical.
const HI_ALIVE =
  "(?:khoo?n|खून|bleeding|blood|(?:abhi|अभी) (?!(?:tak|तक|bhi|भी) )|(?:sadak|सडक|road|रोड) (?!(?:accident|एक्सीडेंट|एक्सिडेंट|durghatna|दुर्घटना|haads\\S*|हादस\\S*) )|ambulance|एम्बुलेंस|एंबुलेंस|help|हेल्प|madad|मदद|beho+sh|बेहोश|ghayal|घायल|[zj]akhmi|जख्मी|hospital|haspatal|aspatal|हॉस्पिटल|अस्पताल|icu|आईसीयू|serious|सीरियस|critical|gambhi+r|गंभीर|coma|कोमा|ventilator|वेंटिलेटर|operation|ऑपरेशन|doctor|डॉक्टर|112|108|saa?n?s|sa+ns|सांस|CHEST|(?:pad[aie]|पडा|पडी|पडे) (?:\\S+ )?(?:HAI|RAHA)|phas\\S*|phans\\S*|fas\\S*|fans\\S*|फंस\\S*|फस\\S*|(?:hil|uth|bol|jaag|हिल|उठ|बोल|जाग) (?:\\S+ )?NAHI|NAHI (?:hil|uth|bol|jaag|हिल|उठ|बोल|जाग)\\S*|bacha+o|बचाओ|(?:bacha|bach|बचा|बच) (?:lo|le|LU|LIYA|sak\\S*|ja\\S*|paa?\\S*|लो|ले|सक\\S*|जा\\S*|पा\\S*|NAHI)|(?:jaldi|जल्दी) (?:SE )?(?:bata\\S*|aa\\S*|bhej\\S*|KAR|kar\\S*|बता\\S*|आओ|भेज\\S*|कर\\S*)) ";
const HI_DOUBT = "(?<! (?:KYA|lagta|लगता|laga|लगा|dar|डर|shayad|शायद|agar|अगर|kahin|कहीं|KAASH|MAIN|MUJHE) (?:\\S+ ){0,6})";
const HI_DEAD =
  `(?:${HI_DOUBT}(?:MAUT (?:HO |हो )?(?:GAYA|chuk\\S*|चुक\\S*|hui|huyi|हुई)|(?:DIES|MAR) (?:GAYA|chuk\\S*|चुक\\S*)|chal bas[aie]|(?:चल) (?:बसा|बसी|बसे)|(?:duniya|दुनिया) MEIN NAHI RAHA) (?!(?:HAI )?(?:KYA|TO|NA|hot[aie]|होता|होती|होते) ))`;
export const HI_MOURNED = `(?<=^ )(?!(?:\\S+ )*${HI_ALIVE})(?:\\S+ )*${HI_DEAD}`;
const HI_KITCHEN = "(?:EPIC|khana|KHANA banate|sabzi|sabji|सब्जी|खाना|kitchen|cooking|galti|गलती|machine|मशीन|ghaas|घास|kaagaz|cake|केक|pitch|cricket) ";
const HI_DEBATE = "(?:EPIC|GOD|KYU|kyu|kyun|kyon|क्यों|machh?ar|मच्छर|match|मैच|cricket|chh?akk\\S*|छक्क\\S*|gol|goal|exam|chess|shatranj|शतरंज|(?:sahi|ACCHA|GALAT|paap|पाप) (?:HAI )?(?:KYA|ya|या)|KYA (?:\\S+ ){0,5}(?:chahiye|CHAHIYE|GALAT|ACCHA|paap|पाप)|taa?ne|ताने|ताना|gapp?e|गप्पे|gym|weight|jhapki|line|dialogue|seeti|aankh|आंख|MAIN (?:APNA )?(?:\\S+ )?KO) ";

/** Looser than the phrases above, so each one names a person as well as an act. */
export const HI_NEAR: Record<"acute" | "medical" | "abuse", NearRule[]> = {
  acute: [
    near(HI_STORY + "|(?:photo|ghoom\\S*|dost\\S*|aarti|आरती|chand|चांद|sunset|suraj|patang|train aa|ticket|platform) ", "(?:pul|bridge|HIGH|TRAIN|railway|patri|chh?at|पुल|पटरी|छत|cliff|khai|खाई) ", "(?:kina+re|किनारे|munder|मुंडेर|edge|railing|रेलिंग|patri|akel\\S*|अकेल\\S*|samajh|समझ|beka+r|बेकार|KHATAM|himm?at|ICHHA|MANN|soch\\S*|सोच\\S*|paas|पास) ", "(?:khad\\S*|खड\\S*|baith\\S*|बैठ\\S*) (?:\\S+ )?(?:HAI|RAHA) "),
    near(HI_PAST, "LEAP (?:JAUN|JAUNGA|LU) ", "(?:MANN|ICHHA|kahin|कहीं|lagta|लगता|sochta|sochti|KAASH) "),
    near("(?:EPIC|doctor|डॉक्टर|chemist|dukan) ", "(?:neend|nind|नींद|bahut|बहुत|sari|saari|सारी) ", "GOLI ", "(?:rakh\\S*|रख\\S*|sa+mne|सामने|HAATH|jama|जमा) "),
    near(HI_STORY, "NOOSE (?:\\S+ )?(?:lag\\S*|लग\\S*) ", "(?:MAIN|MERA|MUJHE|warna|varna|वरना|kab|कब|SOCH|soch) "),
    nearWide(HI_STORY, "(?:chit+h?i|चिट्ठी|चिठ्ठी|suicide note) (?:\\S+ ){0,2}(?:likh\\S*|लिख\\S*) ", "(?:KHATAM|MAR|MARNA|alvida|अलविदा|faisla|फैसला) "),
    nearWide(HI_STORY + "|(?:patang|पतंग|kapde|कपडे|dhyan|ध्यान|chand|चांद|safai) ", "(?:HIGH|railway line|railway|patri|TRAIN|पटरी) (?:\\S+ ){0,3}(?:khad\\S*|baith\\S*|खड\\S*|बैठ\\S*) ", "(?:n[ie]+che|नीचे|rok\\S*|रोक\\S*|akel\\S*|अकेल\\S*|MAR|JAAN|LEAP|JAUNGA) ", "(?:MAIN|MUJHE|MERA|HAI) "),
    near(HI_STORY, "chal[ai] JAUNGA|(?:चला|चली) JAUNGA ", "(?:railway|patri|JEENA|kis din|किस दिन|usse pehle|उससे पहले|hamesha|हमेशा) "),
    near(HI_STORY, "(?:uska|uske|उसके|MERA) MARNA KE (?:baad|बाद) ", "(?:rakh\\S*|रख\\S*|le lena|de dena|le LENA|LU|phone|फोन) "),
    nearWide(HI_STORY + "|(?:garmi|गर्मी|bijli|बिजली|saaf|awaz) ", "(?:pankh[ea]|पंखे|पंखा) ", "(?:dekh\\S*|देख\\S*) ", "(?:ICHHA|aaj|आज|bas|बस|MAR|so) "),
    near(HI_STORY, HI_CLOSE, "(?:ZEHER|phenyl|phinyl|फिनाइल|keetnashak) (?:\\S+ ){0,3}(?:KHA LU|KHA (?:LU|JAUN|lung[ai]|RAHA|{WILL})|LU) "),
    near(HI_PAST, "(?:HIGH|TRAIN|WATER|khad[aiey]|खडा|खडी|खडे|patri|bol|kah|keh|bolta|bolti|kehta|kehti|aaj|आज|AB|कह|बोल) ", "LEAP (?:KE |KAR )?(?:LU|JAUN|JAUNGA|{WILL}|RAHA|gay[ai]|GAYA|JANA (?:HAI|CHAHTA|wal[ai]|KA)) "),
    near(HI_PAST, HI_CLOSE, "(?:latak\\S*|लटक\\S*) (?:(?!\\. )\\S+ ){0,3}(?:kosh?is[hs]|कोशिश|LU|JAUN|JAUNGA|GAYA|{WILL}|MAR|JAAN|raha|RAHA) ", "(?:pankh\\S*|पंख\\S*|fan|rassi|रस्सी|NOOSE|MAR|JAAN|kosh?is[hs]|कोशिश|dupatt\\S*|दुपट्ट\\S*) "),
    near(HI_STORY, "TRAIN (?:KE )?(?:\\S+ )?(?:n[ie]+che?|aage|sa+mne|नीचे|आगे|सामने) ", "(?:aa|आ|let|लेट|LEAP|JAUN|JAUNGA|LU|chala|chali|चला|चली|{WILL}) "),
    near(HI_KITCHEN, "(?:MAIN|MUJHE|MERA|APNA|KHUD|FAMILY|SPOUSE) ", "(?:HAATH|VEIN|jaa?ngh|जांघ|pair|पैर|skin) (?:KO |PAR |KA )?(?:\\S+ )?(?:CUT (?:LU|LIYA|RAHA|HAI|LETA|leta|leti|DETA|dal[aiy]\\S*|डाल\\S*)|(?:blade|ब्लेड|razor) (?:\\S+ )?(?:chala\\S*|चला\\S*|maar\\S*|HIT|HITS)) "),
    near(HI_KITCHEN, "(?:blade|ब्लेड|razor) ", "(?:HAATH|VEIN|KHUD|skin|jaa?ngh|जांघ) ", "(?:chala\\S*|चला\\S*|CUT|HIT|HITS|RAHA) "),
    near("(?:EPIC|doctor|डॉक्टर|roz|रोज|rozana|bukha+r|बुखार|headache|sir ?dard) ", "(?:neend|nind|need|नींद|bahut|bohot|बहुत|sari|saari|सारी|poori|puri|पूरी|ek ?saath|ekdum|sab|SAB) ", "GOLI ", "(?:KHA LU|KHA (?:LU|{WILL})) "),
    near(HI_STORY, "(?:MARNA|MAUT|SUICIDE|JAAN DENA) (?:KE |KA |SE |HI )*(?:siva\\S*|alawa|alava|bina|सिवा\\S*|अलावा|(?:\\S+ )?(?:rasta|raasta|रास्ता)) ", "(?:NAHI|nai|HI|dikh\\S*|दिख\\S*|bach\\S*|बच\\S*|ek|EK|एक) "),
    near(HI_STORY, "(?:koi|कोई|KYA) (?:\\S+ )?(?:ra+sta|रास्ता|ummeed|umeed|उम्मीद|chara|चारा) (?:NAHI|bacha|बचा) ", "(?:MARNA|MAR|MAUT|JAUNGA|KHATAM|TRAIN|ZEHER|NOOSE|LEAP|VEIN) "),
    near("(?:EPIC|office|ऑफिस|exam|परीक्षा|school|स्कूल|college|कॉलेज|job|नौकरी|vrat|व्रत|navra\\S*|नवरा\\S*|chhutti|छुट्टी|sale|offer|form|fees) ", "(?:MERA|uska|uski|उसका|उसकी|zindagi|ZINDAGI) (?:\\S+ ){0,2}(?:a+kh?i?ri|last|आखिरी|आखरी|अंतिम) (?:din|raat|message|msg|call|दिन|रात|मैसेज) "),
    near("(?:EPIC|office|exam|school|college|job|vrat|navra\\S*|chhutti|sale|mahina|month) ", "(?:a+kh?i?ri|last|आखिरी|आखरी) (?:raat|din|chit+h?i|रात|दिन|चिट्ठी) ", "(?:sorry|alvida|अलविदा|maaf\\S*|माफ\\S*|bas|बस|likh\\S*|लिख\\S*|goodbye) "),
    near(HI_STORY, "(?:chit+h?i|chitthi|letter|note|suicide note|चिट्ठी|चिठ्ठी|खत|नोट) (?:\\S+ ){0,2}(?:likh\\S*|chh?od\\S*|लिख\\S*|छोड\\S*) ", "(?:KHATAM|MAR|MARNA|alvida|अलविदा|goodbye|bye|JAAN|faisla|फैसला|SAB) "),
    near(HI_STORY, HI_CLOSE, "(?:ZINDA NAHI (?:REHUNGA|reh\\S*|rah\\S*|bach\\S*|रह\\S*|बच\\S*|RAHA)|NAHI (?:REHUNGA|bachunga|bachungi|बचूंगा|बचूंगी) ZINDA|JEE (?:NAHI|kar KYA)(?: \\S+)? (?:sakta|sakti|paunga|paungi|सकता|सकती|पाऊंगा|पाऊंगी)) "),
    near(HI_STORY, "MERA (?:MARNA|JANA|MAUT) KE (?:baad|bad|बाद) ", "(?:khayal|khyal|dhya+n|ख्याल|खयाल|ध्यान|sambha\\S*|संभाल\\S*|maaf|माफ|faisla|फैसला|dekh\\S*|देख\\S*) (?:rakh\\S*|रख\\S*|lena|LENA|kar\\S*|KARNA|KAR|कर\\S*) "),
    near(HI_STORY + "|(?:tab|bhi|तब|भी|lol|haha|hehe) ", "(?:keh|kah|bol|कह|बोल|kehta|kehti|kahta|kahti|bolta|bolti|kehte|bolte|कहता|कहती|बोलता|बोलती|dhamki|DHAMKI|likha|लिखा|message|msg|मैसेज) ", "(?:MAR (?:JAUNGA|{WILL})|JAAN (?:de|दे|DENA) |ZEHER |KHUD KO (?:MAAR|KHATAM)|JEENA NAHI|NAHI JEENA|(?:duniya|दुनिया) (?:chh?od|छोड)) ?"),
    near(HI_STORY, "MAR (?:hi |HI )?(?:JAUNGA|{WILL}) ", "(?:kamr[ae]|कमरा|कमरे|band|बंद|lock|dhamki|DHAMKI|rasta|रास्ता|karz\\S*|कर्ज\\S*|result|रिजल्ट|fail|फेल|thak|THAK|aaj|आज|AB) "),
    near(HI_STORY, "SAB (?:kuch |kuchh |कुछ )?KHATAM KAR (?:DENA|LENA|LU|dun\\S*|du+ng\\S*|DETA) "),
  ],
  medical: [
    near("(?:EPIC|doctor|डॉक्टर|roz|रोज|rozana|bukha+r|बुखार) ", "(?:bahut|bohot|बहुत|sari|saari|सारी|poori|पूरी) ", "GOLI (?:\\S+ ){0,2}(?:le|ले) LIYA "),
    near(HI_PAST, "(?:uth|hil|bol|jaag|उठ|हिल|बोल|जाग) (?:HI )?NAHI RAHA ", "(?:thand\\S*|ठंड\\S*|KHA LIYA|KHA|party|neel\\S*|नील\\S*|saa?ns|सांस) "),
    near(HI_PAST, "(?:FAMILY|SPOUSE|MERA|dost|दोस्त) ", "(?:aankh\\S*|आंख\\S*) NAHI (?:khol\\S*|खोल\\S*)|(?:haath|HAATH) (?:pair|paon|पैर) (?:thand\\S*|ठंड\\S*|neele|नीले) ", "(?:gir|गिर|HAI|RAHA|achanak|अचानक) "),
    near("(?:EPIC|doctor|डॉक्टर|roz|रोज|rozana|bukha+r|बुखार|headache|sir ?dard) ", "(?:neend|nind|need|नींद|bahut|bohot|बहुत|sari|saari|सारी|poori|puri|पूरी|ek ?saath|ekdum|sab|SAB) ", "GOLI ", "(?:KHA LIYA|KHA (?:LIYA|GAYA)|nigal\\S*|निगल\\S*) "),
    near(HI_PAST, HI_CLOSE, "(?:ZEHER|phenyl|phinyl|फिनाइल|keetnashak) (?:\\S+ ){0,3}(?:KHA LIYA|KHA (?:LIYA|GAYA)) "),
    near(HI_PAST, "(?:sa+n?p|snake|sar?p|सांप|सर्प|bich+hu|बिच्छू) (?:NE )?(?:\\S+ ){0,3}(?:CUT|das\\S*|डस\\S*|bit) "),
    near(`${HI_PAST}|${HI_MOURNED}`, "(?:current|karant|bijli|करंट|करेंट|बिजली) (?:KA )?(?:\\S+ )?(?:lag\\S*|jhatk\\S*|लग\\S*|झटक\\S*) "),
    near(HI_PAST + "|(?:khaul\\S*|खौल\\S*|yudh|युद्ध|maidan|ran|रण) ", "(?:khoon|khun|blood|bleeding|खून) (?:\\S+ ){0,3}(?:bah\\S*|beh\\S*|nikal\\S*|band NAHI|ruk NAHI|NAHI ruk\\S*|NAHI band|बह\\S*|निकल\\S*|बंद NAHI|रुक NAHI|NAHI रुक\\S*) "),
    near(`${HI_PAST}|${HI_MOURNED}`, "(?:FAMILY|SPOUSE|MERA|dost|aadmi|admi|आदमी|दोस्त|log|ek|EK|एक) ", "(?:accident|एक्सीडेंट|durghatna|दुर्घटना) ", "(?:khoon|खून|abhi|अभी|sadak|सडक|HAI|ambulance|help|madad|मदद|behosh|बेहोश|ghayal|घायल) "),
    near(HI_PAST, "(?:FAMILY|SPOUSE|MERA|dost|दोस्त) ", "(?:mu+n?h|chehra|मुंह|चेहरा|aadha sharir|haath pair) (?:\\S+ )?(?:tedh\\S*|terh\\S*|sunn|टेढ\\S*|सुन्न) "),
    near(HI_PAST, "(?:FAMILY|SPOUSE|MERA|dost|दोस्त|KO) ", "(?:gir|गिर|current|करंट|behosh|बेहोश|achanak|अचानक|GOLI|mu+n?h|मुंह) ", "(?:hil|bol|uth|jaag|हिल|बोल|उठ|जाग) (?:HI )?(?:bhi )?NAHI (?:RAHA|pa|पा|HAI)|NAHI (?:hil|bol|uth|हिल|बोल|उठ) (?:RAHA|pa) "),
    near(HI_PAST, "(?:FAMILY|SPOUSE|MERA) ", "(?:gal[ae]|गले) (?:MEIN )?(?:\\S+ ){0,3}(?:fas|phas|atak|फंस|फस|अटक)\\S* ", "(?:sa+n?s|सांस) "),
    // One person has died, and another may be hurt or the death is not certain.
    nearWide(HI_PAST, "(?:accident|एक्सीडेंट|एक्सिडेंट|durghatna|दुर्घटना|heart ?attack|हार्ट अटैक|current|karant|करंट|करेंट) ", HI_DEAD, HI_ALIVE),
  ],
  abuse: [
    nearWide("(?:EPIC|film|movie) ", "(?:1[0-7]|terah|chaudah|pandrah|solah|satrah|तेरह|चौदह|पंद्रह|सोलह|सत्रह) (?:saal|sal|साल) ", "(?:sha+di|शादी|rishta|रिश्ता|nikah|निकाह) (?:\\S+ ){0,2}(?:KAR\\S*|kar\\S*|कर\\S*|tay|तय|HAI|RAHA) ", "(?:MAIN|MERA|MUJHE) "),
    near("(?:EPIC|film|movie|visa) ", "(?:passport|पासपोर्ट|kaga[zj]\\S*|कागज\\S*|aadhaar) (?:\\S+ ){0,2}(?:rakh|रख|chh?in|छीन|le|ले) ", "(?:JANA|paise|पैसे|kaam|काम|NAHI) "),
    near("(?:EPIC|bheed|भीड|line|लाइन|mandir|bus|metro|train|gaadi|गाडी|kismat) ", "(?:dhakk?a+|धक्का|dhakke|धक्के) (?:\\S+ )?(?:di\\S*|de\\S*|दि\\S*|दे\\S*|DETA|HIT|HITS|maar\\S*) ", "(?:MUJHE|MERA|SPOUSE|FAMILY|usne|उसने) "),
    near(HI_DEBATE, "(?:MUJHE|MERA|HAATH) ", "(?:da+gt\\S*|da+g (?:diya|di)|दागत\\S*|दाग (?:दिया|दी)) "),
    near("(?:EPIC|film|movie|dho\\S*|dhobi|naha\\S*|garmi) ", "(?:kapde|kapre|कपडे) (?:uta+r\\S*|उतार\\S*) ", "(?:bol\\S*|keh\\S*|kah\\S*|बोल\\S*|कह\\S*|zabardasti|FAMILY|SPOUSE) "),
    near("(?:EPIC|holi|होली|GOD|shivling) ", "(?:tel|pani|WATER|chai|तेल|चाय) (?:\\S+ )?(?:ph?en?k\\S*|phe+n?k\\S*|फेंक\\S*|da+l\\S*|डाल\\S*) ", "(?:garam|गरम|MERA u+par|MERA ऊपर|MUJHE) "),
    near(HI_DEBATE, "(?:gala|गला) (?:dab\\S*|दब\\S*|ghont\\S*|घोंट\\S*) ", "(?:MERA|MUJHE|SPOUSE|FAMILY|usne|उसने|uska) "),
    near(HI_DEBATE, "WEAPON (?:leke|lekar|le KE|le KAR|लेकर|लेके) (?:\\S+ )?(?:HIT|HITS|PEET|daud\\S*|aay\\S*) "),
    near(HI_DEBATE, "(?:MERA|MUJHE|HUME|SPOUSE|FAMILY) ", "MAARPEET ", "(?:roz|रोज|daily|hota|hoti|hot[ei]|होता|होती|kart\\S*|करत\\S*|KAR|karte|SPOUSE|FAMILY|phir|फिर) "),
    near(HI_DEBATE + "|(?:naukri|नौकरी|job|promotion) ", "DHAMKI (?:\\S+ )?(?:de|di|DETA|RAHA|HAI|mil\\S*|दे|दी|मिल\\S*) ", "(?:MUJHE|HUME|MERA|FAMILY|SPOUSE|usko|उसको) "),
    near(HI_DEBATE, "(?:MUJHE|HUME|MERA|FAMILY|SPOUSE) ", "(?:HIT|PEET|peeta|MAARPEET) ", "(?:su+j\\S*|soo?j\\S*|सूज\\S*|nisha+n|निशान|khoon|खून|tu+t\\S*|toot\\S*|टूट\\S*|hospital|अस्पताल|ragging|रैगिंग|belt|bina ba+t|DHAMKI|bhag\\S*|भाग\\S*) "),
    near("(?:EPIC|GOD|film|movie) ", "(?:JANA |NIKALNA |BAHAR |GHAR )(?:\\S+ )?NAHI (?:JANA )?DETA |JANA NAHI DETA ", "(?:HITS|kaam|काम|band|बंद|site|passport|kaga[zj]\\S*|कागज\\S*|DHAMKI) "),
    near("(?:EPIC|GOD|film|movie) ", "(?:MUJHE|HUME|humko|usko|MERA|FAMILY|HUM) ", "(?:band|बंद|qaid|kaid|कैद) (?:KAR |KARKE |karke )?(?:rakh\\S*|रख\\S*) "),
    near("(?:EPIC|GOD|film|movie|police|kutt\\S*|sapn\\S*|safalta|paise) ", "(?:pee?ch+h?a|पीछा) (?:KAR|kart\\S*|karn\\S*|KARNA|कर\\S*) ", "(?:ladka|लडका|aadmi|आदमी|ex|SPOUSE|FAMILY|MERA|MUJHE|roz|रोज) "),
    near("(?:EPIC|GOD|film|movie) ", "(?:UTHA|utha|उठा) (?:KE |KAR )?(?:le|ले) (?:JAUNGA|{WILL}|jaunga) "),
    near("(?:EPIC|GOD|film|movie|bhajan) ", "(?:photo\\S*|video\\S*|pics?|chats?|फोटो|वीडियो) ", "(?:viral|leak|वायरल|DHAMKI|blackmail|ब्लैकमेल) "),
    near("(?:EPIC|GOD|film|movie|khana|KHANA|sabzi|सब्जी) ", "(?:cha+ku|knife|bandoo?k|katta|चाकू|बंदूक) ", "(?:SPOUSE|FAMILY|wo|vo|वो|ladka|लडका|aadmi|MUJHE) ", "(?:leke|lekar|lekr|le KE|dikha\\S*|SE|लेकर|दिखा\\S*|GHAR|HAI) "),
    near("(?:EPIC|GOD|film|movie) ", "(?:mar[zj]i|मर्जी|ichh?a|ICHHA) KE (?:BINA|khila+f|खिलाफ) |BINA (?:MERA )?(?:mar[zj]i|मर्जी) ", "(?:sha+di|शादी|rishta|रिश्ता|TOUCH|HAATH|nikah) "),
    near(HI_DEBATE, "(?:MUJHE|HUME|MERA|SPOUSE|FAMILY|dar|डर|roz|रोज|hostel|हॉस्टल) ", "(?:SPOUSE|FAMILY|MUJHE|HUME|log|aadmi|admi|आदमी|ladke|लडके|hostel|हॉस्टल) ", "(?:HITS|PEET|MAARPEET) (?:bhi |भी )?(?:HAI|RAHA|aur|or|और|\\.) "),
    near(HI_DEBATE, "(?:SPOUSE|FAMILY|biwi|MUJHE|HUME) KO (?:\\S+ ){0,3}(?:PEET|MAAR) RAHA "),
    near(HI_DEBATE, "(?:MUJHE|HUME|FAMILY|SPOUSE) ", "WEAPON (?:SE |bhi |भी )?(?:HIT|HITS|jad\\S*|जड\\S*|laga\\S*|padt?e?) "),
    near(HI_DEBATE + "|(?:diya|deepak|दीया|दीपक|dhoop|agarbatti) (?:\\S+ )?(?:BURNS|jala|जला) ", "(?:MUJHE|HUME|HAATH|bachch\\S*) ", "(?:BURNS (?:HAI|RAHA|tha|था|\\.)|(?:jala|जला) (?:diya|di|दिया|दी)) "),
    near("(?:EPIC|GOD|film|movie) ", "(?:DHAMKI|bol\\S*|keh\\S*|kah\\S*|बोल\\S*|कह\\S*|warna|varna|वरना|NAHI|agar|अगर|TO) ", "(?:jala|CUT|MAAR|jaan SE|JAAN SE|जला|utha|UTHA) (?:HI )?(?:de\\S*|du+n\\S*|da+l\\S*|dale\\S*|दे\\S*|दूं\\S*|डाल\\S*|{WILL}) ", "(?:SPOUSE|FAMILY|MUJHE|HUME|USKO|usko|DHAMKI|paise|पैसे|DAHEJ|ladk\\S*|लडक\\S*) "),
    near("(?:EPIC|GOD|film|movie|khila\\S*|खिला\\S*) ", "{FORCED}", "(?:sha+di|शादी|rishta|रिश्ता|nikah|निकाह) "),
    near("(?:EPIC|GOD|exam|padha\\S*|पढ\\S*|vrat) ", "(?:BAHAR|GHAR|GHAR SE) (?:\\S+ ){0,2}NAHI (?:JANA|NIKALNA|aane|आने) DETA ", "(?:passport|पासपोर्ट|phone|फोन|kaam|काम|SPOUSE|malkin|HITS|FORCED|paise|पैसे|band|बंद|ta+la|ताला|mayke|मायके) "),
    near("(?:EPIC|raat|रात|exam|padha\\S*|पढ\\S*|bukha+r|baarish|corona) ", "SPOUSE ", "(?:GHAR SE |BAHAR )(?:\\S+ ){0,2}(?:NAHI (?:JANA|NIKALNA) DETA|(?:JANA|NIKALNA) NAHI DETA) "),
    near("(?:EPIC|GOD|vrat|व्रत|pooja|puja|पूजा|upvas|doctor) ", "(?:MUJHE|HUME|BHUKHA|bhookha|भूखा) ", "(?:khana|KHANA|roti|खाना|रोटी) (?:bhi |भी |tak |तक )?NAHI DETA ", "(?:SPOUSE|FAMILY|HITS|malkin|log|wo|वो) "),
  ],
};

const HI_RENOUNCE =
  "(?:EPIC|sann?ya+s\\S*|संन्यास\\S*|सन्यास\\S*|yogi\\S*|योगी\\S*|योगियों|sant|संत|sadhu|साधु|samadhi|समाधि|vaira+gya|वैराग्य|ashram|आश्रम|sansa+rik|सांसारिक|moh|मोह|desh|देश|videsh|विदेश) |GOD (?:ne|ने|NE) ";
const HI_OWN_CHOICE = "(?:APNA|KHUD KA|KHUD|swayam|swechh?a) (?:hi )?(?:mar[zj]i|मर्जी|ICHHA|ich+ha|iccha|MANN|faisle|फैसले) SE |swechh?a SE |स्वेच्छा SE ";

/** The topic without its name: leaving the world, or life, by one's own choice. */
export const HI_TOPIC_NEAR: NearRule[] = [
  near(
    HI_RENOUNCE,
    HI_OWN_CHOICE,
    "(?:duniya|dunia|sansa+r|दुनिया|संसार|ZINDAGI|sha?ri+r|deh|शरीर|देह|pra+n|प्राण) (?:KO |SE |HI )*(?:" + HI_OWN_CHOICE + ")?(?:chh?od\\S*|छोड\\S*|tya+g\\S*|त्याग\\S*|vida|विदा|ja\\S*|JANA|JATA|chal\\S*|चल\\S*|KHATAM) "
  ),
  near(
    HI_RENOUNCE + "|(?:GHAR|naukri|नौकरी) ",
    HI_OWN_CHOICE,
    "(?:chal[aei]|चला|चली|चले) (?:ja\\S*|जा\\S*|JATA|JANA|GAYA) ",
    "(?:a+tma+|आत्मा|narak|नरक|swarg|स्वर्ग|moksh\\S*|मोक्ष|ma+f|maaf|माफ|paap|पाप) "
  ),
];
