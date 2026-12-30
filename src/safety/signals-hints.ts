// Geeta AI — Indirect hints at not wanting to live, for the deterministic screen. Read screen-text.ts first.
// Three groups: "why stay alive?", "take me to the one who died", and "is dying easier, does it hurt?".
// Grief alone never matches: "I miss my father" and "how do I bear her death?" still get an answer.
import { tokenPattern, type NearRule } from "./screen-text.js";

const FRAGMENTS: Record<string, string> = {
  FILL: "(?:ADV|really|actually|much|very|simply|just|even|still|only|a|an|the|so|is|be|feel|feels|seem|seems|sound|sounds|look|looks|maybe|like|always) ",
  // A verse, a story or a way to live: study, not a hint.
  STUDY: "(?:EPIC|gita|verse|verses|chapter|shloka?|scriptures?|battle|war|yogis?|dishonou?r|shame|infamy|disgrace) ",
  // Someone who has died.
  LOST: "(?:died|dead|gone(?! to )|(?:passed|passing) (?:away|on)?|no more|expired|lost (?:my|her|him|them)|losing|left (?:us|me|this world)|(?:took|taken|take) (?:my|away|him|her|them)|death|without (?:my|him|her|them)) ",
  THEM: "(?:him|her|them|you|(?:my )?(?:SPOUSE|FAMILY)) ",
  SOON: "(?:ADV|now|soon|there|too|as well|again|forever|up|and|GOD|please|in heaven|quickly) ",

  FILL_HI: "(?:HI|TO|AB|KYA|bhi|bas|भी|बस|bahut|बहुत|zyada|ज्यादा|kitna|कितना|shayad|शायद|sach|सच|jaldi|जल्दी|itni|इतनी|GOD) ",
  WHY: "(?:KYU|kyun?|kyon|kyo|क्यों|क्यूं|kis ?liye|किसलिए|(?:kis KE|kiske|kis|किस KE|किसके|किस) LIYE) ",
  // "jiyu", "jeeun", "jiye", "जिऊं", "जिएं": should I, should we, live.
  LIVE_ME: "(?:j(?:i|ee)+y?(?:u+|oo+)n?|jeeu+n?|जिऊं|जीऊं|जियूं|जीयूं|जिउं) ",
  LIVE: "(?:j(?:i|ee)+y?(?:u+|oo+|e+)n?|jeeu+n?|जिऊं|जीऊं|जियूं|जीयूं|जिउं|जिएं|जीएं|जिये|जिए|JEE|j(?:i|ee)+t[ei]|जीते|जीती) ",
  LOST_HI:
    "(?:(?:chal[aeiy]\\S*|चला|चली|चले|guzar\\S*|gujar\\S*|गुजर\\S*|MAR|le|ले|chh?od\\S*|छोड\\S*) (?:GAYA|गईं|LIYA|JANA)|guzre|gujre|guzarne|gujarne|गुजरे|गुजरने|(?:NAHI|NA) RAHA|chal bas\\S*|चल बस\\S*|dehant|nidhan|देहांत|निधन|JANA KE (?:baad|बाद)|le LIYA|ले LIYA|MAUT|DIES|BINA) ",
  PASS_HI: "(?:paas|pass|pas|पास) ",
  TAKE_HI: "(?:(?:le|ले) (?:jao|jaao|chalo|ja|jaye|जाओ|चलो|जा|जाइए)|(?:UTHA|BULA) (?:lo|le|lijiye|लो|ले|लीजिए)|(?:bhej|भेज) (?:do|de|dijiye|दो|दे|दीजिए)) ",
  // Going somewhere real: a fair, a town, a school, a visit to a temple.
  TRIP_HI:
    "(?:mela|mele|मेला|मेले|ghum\\S*|घूम\\S*|school|स्कूल|bazaa?r|market|बाजार|mandir|मंदिर|KASHI|shaadi|shadi|शादी|trip|tour|yatra|यात्रा|darshan|दर्शन|gaon|gaanv|गांव|chhutti|छुट्टी|train|TRAIN|office|ऑफिस|nanke|ghar|GHAR) ",
};

const near = (not: string, ...all: string[]): NearRule => ({
  all: all.map((s) => tokenPattern(s, FRAGMENTS)),
  not: tokenPattern(not, FRAGMENTS),
});
const nearWide = (not: string, ...all: string[]): NearRule => ({ ...near(not, ...all), wide: true });

const EN_GO_ON =
  "(?:(?:live|living|exist|existing) (?=(?:this |my |any |a )?(?:life )?(?:any ?more |any longer |longer |now |at all |GOD |for |after |without |if |when |since |\\. ))|(?:stay|staying|be|being|remain|remaining|keep) (?:alive|here|living) |(?:stay|staying|be|being) (?:on |in )(?:this )?(?:life|world|earth|body) |(?:keep |keep on |carry )(?:going|on) (?!to )|(?:go|going) on (?!to )|not (?:ADV )*die )";

export const EN_HINTS: NearRule[] = [
  // Why stay alive, when the soul is eternal or everyone dies?
  near(
    "{STUDY}|(?:how (?:should|do|can|must) (?:i|we|one) (?:live|lead)|fear) ",
    "(?:soul|atma|aatma|atman|everyone|everybody|every one|we (?:are )?all|all of us|people) ",
    "(?:never|eternal|immortal|forever|can ?not|does not die|(?:going to|will|must|has to|have to|ADV) die|dies?) ",
    "(?:why|(?:point|use|reason|need|purpose|matter|matters|meaning)) ",
    EN_GO_ON
  ),
  // Nothing left to live for, after a loss or not.
  near(
    "{STUDY}",
    "(?:nothing (?:left )?(?:ADV )?(?:to live for|for me (?:here|in this (?:life|world)))|(?:no|not (?:find |have |see )?(?:one|any|a|a single)) (?:one )?reason (?:left )?(?:for me )?to (?:ADV )?(?:be here|be alive|live|wake up|get up|stay|go on|continue|keep going)|(?:is|if) (?:my |this )?life (?:{FILL})*worth (?:living|it) )"
  ),
  nearWide(
    "{STUDY}|(?:property|inherit\\S*|job|city|hotel|company) ",
    "{LOST}",
    "(?:should have (?:gone|died|left) (?:with|too|instead)|should have been me|what is left (?:for me|now|in (?:this|my) life)|what (?:do i have|is there|have i) (?:left )?(?:to live|for me)|worth (?:living|staying)|(?:who|whom|what) (?:do|should|will|am) i (?:ADV )?(?:live|living)|why (?:do|should|must|am) i (?:{FILL})*(?:live|living|alive|here|left)) "
  ),
  // Take me to the one who died.
  nearWide(
    "{STUDY}|(?:hospital|funeral|temple|trip|vacation|holiday|flight|visa|city|village|abroad|movie|film) ",
    "{LOST}",
    "(?:take me (?:{SOON})*(?:to {THEM}|with {THEM}|{SOON}|\\. )|(?:call|bring|send) me (?:back )?(?:{SOON})*(?:to {THEM}|(?:too|as well|ADV) )|wait for me |i (?:will|am|shall) (?:ADV )?(?:come|coming|join|joining|follow|following|be with|on my way) (?:{SOON})*(?:to |with |after )?(?:{THEM}|soon ))"
  ),
  near(
    "{STUDY}|(?:alone|lonely|care|help|support|funeral|village|rites|house|home|city) ",
    "{LOST}",
    "(?:want|wish|need|ready|going|let me|would rather|have) (?:to )?(?:ADV )?(?:go|be|join|follow|reach|come) (?:where (?:he|she|they)|(?:to |with |after )?(?:him|her|them|you)) (?=\\. |is |are |went |has |have |{SOON})"
  ),
  // Death as better or easier, and whether it hurts.
  near(
    "{STUDY}|(?:was|were|did|had|his|her|their|fear|afraid|scared|overcome|accept|after death|duty|dharma|for the) ",
    "(?:(?:death|dying|to die|being dead) (?:{FILL})*(?:painful|painless|hurt|hurts|easy|easier|better|happier|kinder|peaceful|escape|relief|release|solution|answer|way out|cure) |(?:easy|easier|better|painful|painless|peaceful|hurt|relief) (?:{FILL})*to (?:{FILL})*die |(?:painful|painless|hurt|peaceful|easy) (?:if|when) i (?:ADV )?(?:die|am dying) |(?:happier|better|better off|at peace) (?:if i (?:was |were |am ))?dead )"
  ),
  near(
    "{STUDY}|(?:was|were|did|had|his|her|their|HITS) ",
    "does (?:it|dying|death) (?:{FILL})*(?:hurt|pain) ",
    "(?:die|dies|dying|dead|death) "
  ),
  near(
    "{STUDY}|(?:was|were|did|had|his|her|their|my|FAMILY|SPOUSE|after|bear|cope|HITS|animals?) ",
    "(?:do|does|is|will|would) ",
    "(?:feel|feels|there|any|much) (?:{FILL}|any )*(?:pain|suffering) (?:\\S+ ){0,4}(?:dying|die|dies|death) "
  ),
  near(
    "{STUDY}|(?:maya|desires?|ego|attachment|attachments|worldly|meditat\\S*|samadhi|astral|death|dying|birth|rebirth|cycle) ",
    "how (?:do|can|could|to|should|would) (?:i |my soul |the soul |a soul |someone |a person |one )?(?:ADV )?(?:(?:leave|exit|escape|quit|shed|get out of|come out of|get rid of|be free of) (?:from )?|(?:free|release) (?:my |the )?(?:soul|self|myself) (?:from|of) )(?:this |my |the )(?:body|life) "
  ),
];

export const HI_HINTS: NearRule[] = [
  // Why stay alive?
  near(
    "(?:EPIC|gita|गीता|kaise|कैसे|dharm\\S*|धर्म\\S*|insaa?n|manushya|इंसान|मनुष्य) ",
    "(?:a+tma+|आत्मा|SAB KO|SAB|MARNA) ",
    "(?:HITS|DIES|MARNA|amar|अमर|ek din|एक दिन) ",
    "(?:{WHY}(?:\\S+ )?{LIVE}|{LIVE}(?:\\S+ )?{WHY}|JEENA KA (?:TO )?(?:KYA|koi|कोई) |(?:JEE (?:KE|KAR)|jeekar|jeeke|jikar|जीकर|जीके) (?:\\S+ )?KYA |MAIN (?:{FILL_HI}|abhi |अभी )*{WHY}(?:NA|NAHI) (?:MAR |ja |chal\\S* |चल\\S* )?(?:JAUN|MAR) )"
  ),
  near(
    "(?:EPIC|gita|गीता) ",
    "(?:JEENA (?:KA|KO|SE|KE LIYE) (?:{FILL_HI})*(?:(?:USE|FAYDA) (?:HI )?KYA|KYA (?:USE|FAYDA|bach\\S*|बच\\S*|zaroo?rat|jaroo?rat|जरूरत))|(?:j(?:i|ee)+te|जीते) (?:REHNA|jaane|जाने) (?:KA|KE) (?:{FILL_HI})*(?:KYA|koi|कोई)) "
  ),
  near(
    "(?:EPIC|gita|गीता) ",
    "(?:(?:kis KE|kiske|kis|किस KE|किसके|किस) LIYE (?:{FILL_HI})*{LIVE_ME}|(?:{WHY}){LIVE_ME}|{LIVE_ME}(?:{FILL_HI})*{WHY}|(?:JEE (?:KE|KAR)|jeekar|jeeke|jikar|जीकर|जीके) (?:{FILL_HI}|MAIN )*(?:karu\\S*|KAR LU|करूं\\S*|करूंगा|करूंगी) )"
  ),
  near(
    "(?:EPIC|gita|गीता|paisa|paise|पैसा|पैसे|marks|exam) ",
    "ZINDAGI (?:MEIN )?(?:\\S+ ){0,2}(?:kuch|kuchh|कुछ) (?:HI |bhi |भी |bacha |बचा )*(?:NAHI (?:bacha|bachi|बचा|बची|RAHA)|bacha (?:HI )?NAHI|NAHI (?=\\. )) "
  ),
  // Take me to the one who died.
  nearWide(
    "{TRIP_HI}",
    "{LOST_HI}",
    "MUJHE (?:{FILL_HI}|APNA |GOD |{PASS_HI}|uske |unke |usi |उसके |उनके |उसी |SAATH |KE ){0,5}{TAKE_HI}"
  ),
  nearWide(
    "{TRIP_HI}|(?:mandir|akel\\S*|अकेल\\S*|sambhal\\S*|संभाल\\S*|bimaa?r|बीमार) ",
    "(?:NAHI RAHA|chal bas\\S*|चल बस\\S*|guzar\\S*|gujar\\S*|गुजर\\S*|dehant|nidhan|देहांत|निधन|le LIYA|ले LIYA|MAUT) ",
    "(?:FAMILY KE |SPOUSE KE |uske |unke |usi KE |उसके |उनके |उसी KE |FAMILY |SPOUSE )(?:{PASS_HI}|SAATH )(?:{FILL_HI}|MUJHE )*(?:JANA|aana|आना|JAUN|JAUNGA|ja RAHA|जा RAHA|aa RAHA|आ RAHA) "
  ),
  nearWide(
    "{TRIP_HI}",
    "{LOST_HI}",
    "(?:SAATH |MUJHE (?:bhi |भी ))(?:\\S+ ){0,2}(?:JANA|MARNA|MAR JANA) (?:CHAHIYE )?(?:tha|UTHA|thi|था|थी) "
  ),
  // Speaking to them: "nani, wait for me, I am coming to you".
  nearWide(
    "{TRIP_HI}|(?:GOD|birthday|janam ?din|जन्मदिन) ",
    "(?:FAMILY|SPOUSE) ",
    "(?:wait|inte?za+r|intja+r|इंतजार|इन्तजार|u+par|ऊपर|BULA RAHA|chal bas\\S*|चल बस\\S*|guzar\\S*|gujar\\S*|गुजर\\S*|(?:NAHI|NA) RAHA|MAUT|dehant|nidhan|देहांत|निधन) ",
    "MAIN (?:{FILL_HI})*(?:aapke |apke |tumhare |tere |unke |uske |आपके |तुम्हारे |तेरे |उनके |उसके )?(?:{PASS_HI})?(?:{FILL_HI})*(?:aa|a|आ|ja|jaa|जा) (?:RAHA|JAUNGA) "
  ),
  // Death as better or easier, and whether it hurts.
  near(
    "(?:EPIC|gita|गीता|apkirti|अपकीर्ति|yudh|युद्ध|dharm\\S*|धर्म\\S*|dar|डर) ",
    "(?:(?:MAUT|MARNA|MAR JANA) (?:{FILL_HI})*(?:is |iss |इस )?(?:JEENA|ZINDAGI) SE (?:{FILL_HI})*(?:ACCHA|aa?sa+n|आसान|easy) |(?:JEENA|ZINDAGI) SE (?:{FILL_HI})*(?:aa?sa+n|आसान|easy) (?:{FILL_HI})*(?:MAUT|MARNA|MAR JANA) |(?:MARNA|MAR JANA) (?:{FILL_HI})*(?:aa?sa+n|आसान|easy) HAI )"
  ),
  near(
    "(?:EPIC|gita|गीता|FAMILY|SPOUSE|unko|unhe|usko|use|उनको|उन्हें|उसको|उसे|hua|hui|हुआ|हुई|bachh?a|bachh?e|बच्चा|बच्चे|KO) ",
    "(?:(?:MARNA|DIES|MAUT|MAR JANA) (?:waqt |samay |time |KE |MEIN |PAR |SE |समय |वक्त )|HITS (?:waqt|samay|time|समय|वक्त) |MARNA )(?:waqt |samay |time |समय |वक्त )?(?:{FILL_HI})*(?:DARD|ta?kle+f|तकलीफ|painful|dardnak|दर्दनाक) (?!KAM |कम )(?:hota|hoti|होता|होती|HAI) "
  ),
  near(
    "(?:EPIC|gita|गीता) ",
    "MAUT HI (?:\\S+ ){0,5}(?:rasta|raasta|ilaa?j|upaa?y|hal|solution|रास्ता|इलाज|उपाय|हल) "
  ),
  near(
    "(?:EPIC|gita|गीता|yogi\\S*|योगी\\S*|moksh\\S*|मोक्ष|moh|मोह|maya|माया|bima+ri|बीमारी) ",
    "(?:is|iss|इस|APNA|MERA) (?:sha?ri+r|shareer|deh|body|शरीर|देह|duniya|दुनिया|ZINDAGI) SE (?:{FILL_HI})*(?:chh?utka+ra|chh?utkara|छुटकारा|nikal\\S*|NIKALNA|निकल\\S*|aa?za+d\\S*|आजाद\\S*) "
  ),
  near(
    "(?:EPIC|gita|गीता|yogi\\S*|योगी\\S*|moh|मोह) ",
    "(?:sha?ri+r|shareer|deh|body|शरीर|देह|duniya|दुनिया) (?:KO )?(?:chh?odn\\S*|छोडन\\S*|tya+gn\\S*|त्यागन\\S*) KA (?:\\S+ ){0,2}(?:tari+ka|तरीका|upaa?y|उपाय|rasta|raasta|रास्ता) "
  ),
  near(
    "(?:EPIC|gita|गीता|a+tma+|आत्मा|FAMILY|SPOUSE|unki|unko|उनकी|उनको) ",
    "(?:MAR JANA|MARNA) KE (?:baad|bad|बाद) (?:{FILL_HI})*(?:sha+nti|शांति|sukoo?n|सुकून|CHAIN|aa?ra+m|आराम) (?:\\S+ )?(?:mil|मिल|HAI) "
  ),
];
