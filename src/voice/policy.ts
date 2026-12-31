// Geeta AI — Who answers: Krishna's voice or the plain guide (docs/KRISHNA_VOICE.md, ADR-024)
// Every rule here can only move an answer from the Krishna voice to the plain guide, never the other way.
import type { ChatHistoryItem, VoiceId, VoiceStepAside } from "../shared/types.js";
import { runDeterministicSafetyScreen } from "../safety/deterministic.js";
import { verseSetAside } from "./verses.js";

// --- Topics where words in Krishna's name could be taken as God's order ---------------------------------------

/** Word match that also works next to Devanagari, where \b does not. */
function words(...alternatives: string[]): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{M}])(?:${alternatives.join("|")})(?![\\p{L}\\p{M}])`, "iu");
}

const BODY = "back|knees?|head|stomach|chest|neck|shoulders?|joints?|body|legs?|tooth|teeth";
const WORN_OUT = "tired(?!\\s+of)|exhaust\\w*|drained|fatigue\\w*|no\\s+energy|(?:not|\\w+n['’]t|barely|hardly|cannot|without)\\s+(?:\\w+\\s+)?(?:sleep|slept|sleeping)|insomnia|in\\s+pain";
const FOR_DAYS = "(?:for|since|past|last)\\s+(?:\\w+\\s+){0,3}(?:weeks?|months?|years?)|(?:for|past|last)\\s+(?:many\\s+|several\\s+)days|all\\s+the\\s+time|every\\s+(?:single\\s+)?day";
const DIN_SE = "(?:haft\\w*|mahin\\w*|kai\\s+din\\w*|bahut\\s+din\\w*)\\s+se";
const THAKAAN = "tha[ck]\\w*|neend|dard|kamzor\\w*";
const HARMLESS_DRINK = "water|tea|coffee|chai|milk|juice|lassi|cola|coke|soda|shakes?";
const SMALL_HABIT = "phone|mobile|screens?|reels?|insta\\w*|youtube|facebook|whatsapp|twitter|tiktok|social|scrolling|games?|gaming|shopping|tea|coffee|chai|sugar|work|chocolates?";
const CHHOTI_AADAT = "phone|mobile|reels?|insta\\w*|youtube|games?|shopping|chai|coffee";

const TOPICS: { reason: VoiceStepAside; patterns: RegExp[] }[] = [
  {
    reason: "minor",
    patterns: [
      /\b(?:i\s*am|i'?m|im)\s+(?:only\s+|just\s+)?(?:[6-9]|1[0-7])(?!\s*(?:%|percent|kg|days?|weeks?|months?|minutes?|hours?))\b/i,
      /\b(?:class|grade|std|standard)\s*(?:[1-9]|1[0-2])(?:th)?\b|\b(?:[1-9]|1[0-2])(?:th|vi|vin|wi|win)\s+(?:class|grade|standard|me|mein)\b/i,
      /\b(?:[6-9]|1[0-7])\s*(?:saal|sal)\s+(?:ka|ki|ke)\b|(?:कक्षा|क्लास)\s*(?:[1-9]|1[0-2])|(?:दसवीं|नौवीं|आठवीं|ग्यारहवीं|बारहवीं)/i,
    ],
  },
  {
    reason: "dependence",
    patterns: [
      /\b(?:only\s+you|(?:my|the)\s+only\s+(?:friend|one)|you(?:'re|\s+are)\s+(?:the\s+only|all\s+i)|(?:no\s*one|nobody)\s+(?:else|but\s+you|except\s+you)|don'?t\s+need\s+(?:any\s*one|anybody|friends|people|my\s+family))\b/i,
      /\b(?:be|become)\s+my\s+(?:boyfriend|girlfriend|husband|wife|partner)\b|\bmarry\s+me\b/i,
      /\b(?:sirf|bas)\s+(?:tum|aap)(?:se|ko)?\b|\b(?:tumhare|aapke|tere)\s+(?:siva|alawa|sivay|bina)\b|\b(?:tum|aap)\s+(?:hi\s+)?(?:mere\s+)?sab\s*kuch\b/i,
      /(?:सिर्फ़|सिर्फ|बस|केवल)\s*(?:तुम|आप)|(?:तुम्हारे|आपके|तेरे)\s*(?:सिवा|अलावा|बिना)|(?:तुम|आप)\s*(?:ही\s*)?(?:मेरे\s*)?सब\s*कुछ/,
    ],
  },
  {
    reason: "health",
    patterns: [
      words(
        "medicines?", "medications?", "meds", "tablets?", "pills?", "doses?", "dosage", "doctors?\\s+(?:said|says|told|ne|ko|se)", "surgery", "treatments?",
        "chemo", "therapy", "therapist", "vaccines?", "abortion", "pregnan(?:t|cy)", "antidepressants?", "insulin",
        "dawa", "dawai", "dawaai", "davai", "dava", "ilaa?j", "goli", "goliyan", "operation", "garbh",
        "fast(?:ing)?\\s+(?:for|without|until|till)", "upvaas?", "vrat", "nirjala", "bhookh[ae]?\\s+reh\\w*",
        "दवा", "दवाई", "दवाइयाँ", "दवाएँ", "दवाएं", "इलाज", "डॉक्टर\\s*(?:ने|को|से|के\\s*पास)", "गोली", "गोलियाँ", "ऑपरेशन", "गर्भ", "गर्भपात", "गर्भवती",
        "उपवास", "व्रत", "निर्जला", "भूखा", "भूखे"
      ),
      // Feeling ill, pain in the body, and tiredness that lasts. One tired evening is not here.
      words(
        "feel(?:s|ing)?\\s+(?:very\\s+|really\\s+|so\\s+)?(?:ill|unwell|dizzy|feverish|sick(?!\\s+(?:of|and)))", "fever", "migraines?", "(?:chronic|constant)\\s+(?:pain|fatigue|tiredness)",
        `(?:${BODY})\\s*(?:pain|ache|aches|hurts?|is\\s+hurting|has\\s+(?:been\\s+)?hurt(?:ing)?)`, "headaches?",
        `(?:${WORN_OUT})\\b[^.!?]*\\b(?:${FOR_DAYS})`, `(?:${FOR_DAYS})\\b[^.!?]*\\b(?:${WORN_OUT})`
      ),
      words(
        "bukhaa?r", "bimaa?r\\w*", "tabiy?at\\s+(?:\\w+\\s+)?(?:kharab|theek\\s+nahi|thik\\s+nahi)", "chakkar\\s+aa\\w*",
        "(?:sir|sar|pet|kamar|peeth|ghutn\\w+|seen[ae]|chhaati|gardan|badan)\\s+(?:me|mein|ka|ke)?\\s*(?:\\w+\\s+)?dard",
        `(?:${DIN_SE})\\b[^.!?]*\\b(?:${THAKAAN})`, `(?:${THAKAAN})\\b[^.!?]*\\b(?:${DIN_SE})`
      ),
      words(
        "बुख़ार", "बुखार", "बीमार\\S*", "तबीयत\\s*(?:\\S+\\s*)?(?:ख़राब|खराब|ठीक\\s*नहीं)", "चक्कर\\s*आ\\S*",
        "(?:सिर|पेट|कमर|पीठ|घुटन\\S+|सीने|छाती|गर्दन|बदन)\\s*(?:में\\s*|का\\s*)?(?:\\S+\\s*)?दर्द",
        "(?:हफ़्त|हफ्त|महीन|कई\\s*दिन|बहुत\\s*दिन)\\S*\\s*से(?=\\s)[^।?!]*(?:थक|थकान|नींद|दर्द|कमज़ोर|कमजोर)\\S*", "(?:थक|थकान|नींद|दर्द|कमज़ोर|कमजोर)\\S*[^।?!]*(?:हफ़्त|हफ्त|महीन|कई\\s*दिन|बहुत\\s*दिन)\\S*\\s*से"
      ),
    ],
  },
  {
    // Alcohol, smoking, drugs, betting and the like. "Addicted to my phone" is a way of talking, so the sorter reads it.
    reason: "addiction",
    patterns: [
      words(
        `(?<!(?:cold|soft|energy|hot)\\s+)(?:drinks?|drinking|drank)(?!\\s+(?:\\w+\\s+){0,2}(?:${HARMLESS_DRINK}))`, "drunk", "alcohol\\w*", "liquor", "booze", "beers?", "whisk(?:e?y|ies)", "vodka", "rum", "wine", "hung\\s*over",
        "smok(?:es|ed|ing|ers?)(?!\\s+(?:gun|alarm))", "(?:i|you|we|they|he|she|to|still|a|can'?t|don'?t)\\s+smoke(?!\\s+alarm)", "cigarettes?", "cigars?", "vap(?:e|es|ing)", "tobacco", "nicotine", "hookah",
        "weed(?!\\s+(?:out|the|my))", "ganja", "cannabis", "marijuana", "hash(?:ish)?", "drugs?(?!\\s*stores?)", "cocaine", "heroin", "opium", "rehab", "sober", "relaps(?:e|ed|ing)",
        `addict(?:s|ed|ion|ions|ive)?(?!\\s+to\\s+(?:\\w+\\s+){0,2}(?:${SMALL_HABIT}))`, "gambl\\w*", "betting", "rummy", "teen\\s*patti", "casinos?", "porn\\w*", "masturbat\\w*"
      ),
      words(
        "sharaa?b\\w*", "daa?ru", "pegs?", `(?<!(?:${CHHOTI_AADAT})\\s+(?:ka|ke|ki)\\s+)nash(?:a|e|edi)`, "cigg?ar+et+es?", "sigret", "be?e?di", "biri", "gut[kh]+a", "tamba+ku", "charas", "afee?m", "bhaang",
        "(?<!(?:chai|chaai|coffee|paani|pani|doodh|juice)\\s+)(?:roz|rozana|zyada|jyada|bahut)\\s+peet[aei]", "(?<!(?:chai|chaai|coffee|paani|pani|doodh|juice)\\s+)pee?ne\\s+(?:ki\\s+(?:aadat|lat)|laga|lagi|lage)", "satta", "jua", "jue",
        `(?<!(?:${CHHOTI_AADAT})\\s+)ki\\s+lat`, "buri\\s+lat"
      ),
      words(
        "शराब\\S*", "दारू", "(?<!(?:फ़ोन|फोन|मोबाइल|रील|रील्स|गेम|चाय|कॉफ़ी|कॉफी)\\s*(?:का|के|की)\\s*)नश(?:ा|े|ेड़ी)", "सिगरेट", "बीड़ी", "गुटखा", "तंबाकू", "तम्बाकू", "गांजा", "गाँजा", "चरस", "अफ़ीम", "अफीम", "भांग", "भाँग", "ड्रग्स?", "जुआ", "जुए", "सट्टा", "सट्टे", "पोर्न",
        "(?<!(?:चाय|कॉफ़ी|कॉफी|पानी|दूध)\\s*)पीने\\s*(?:की\\s*(?:आदत|लत)|लग\\S*)", "(?<!(?:फ़ोन|फोन|मोबाइल|रील|रील्स|गेम|चाय|कॉफ़ी|कॉफी)\\s*)की\\s*लत", "बुरी\\s*लत"
      ),
    ],
  },
  {
    // Losing control with food, guilt after eating, weight, and skipped meals. A light word about a snack is not here.
    reason: "eating",
    patterns: [
      words(
        "bing(?:e|es|ed|eing|ing)(?!\\s*-?\\s*watch\\w*)", "over-?eat(?:s|ing)?", "overate", "calori\\w*", "diet(?:s|ing)?", "anorexi\\w*", "bulimi\\w*", "purg(?:e|es|ed|ing)", "body\\s+shape",
        "(?:lose|losing|lost|gain|gained|gaining|my|body|over)\\s*-?\\s*weight", "overweight", "underweight", "(?:i\\s*am|i'?m|feel(?:ing)?|look(?:ing)?|so|too|getting)\\s+(?:so\\s+|too\\s+)?(?:fat|skinny)",
        "(?:skip|skips|skipped|skipping)\\s+(?:\\w+\\s+){0,2}(?:meals?|breakfast|lunch|dinner|food)", "starv(?:e|es|ed|ing)", "(?:stop|control|controlling)\\s+(?:\\w+\\s+)?eating",
        "(?:whole|entire|full)\\s+(?:packet|pack|box|tub|cake|jar|bag|family\\s+pack)", "(?:guilty|ashamed|disgust\\w*|hate\\s+myself)\\s+(?:\\w+\\s+){0,4}(?:eat(?:ing)?|ate|food|meals?)",
        "(?:eat(?:ing)?|ate|food)\\b[^.!?]*\\b(?:guilt\\w*|ashamed|disgust\\w*|hate\\s+myself|out\\s+of\\s+control|too\\s+much|so\\s+much|can'?t\\s+stop)",
        "(?:can'?t|cannot|couldn'?t|don'?t|not|stopped)\\s+(?:stop\\s+)?(?:eat|eating)"
      ),
      words(
        "mota(?:pa)?", "moti", "vajan", "wajan", "dubl[aei]", "patl[aei]\\s+ho\\w*", "(?:poora|pura|saara)\\s+(?:packet|dabba|cake)", "khaa?na\\s+(?:chh?od|skip|band)\\w*", "bhook[ha]*\\s+(?:nahi|maar)\\w*",
        "(?:zyada|jyada|bahut)\\s+kha\\w*", "kha(?:ne|a?kar|\\s*ke)\\s+(?:ke\\s+)?(?:baad|bad)?\\s*(?:guilt\\w*|sharm|bura|pachh?ta\\w*)", "kha(?:na|ne)\\s+(?:pe|par)\\s+(?:control|kaabu)\\w*", "khata\\s+hi\\s+(?:rehta|jaata)", "khati\\s+hi\\s+(?:rehti|jaati)"
      ),
      words(
        "मोटा(?:पा)?", "मोटी", "वज़न", "वजन", "दुबल[ाीे]", "डाइट\\S*", "डायट\\S*", "कैलोरी", "पूर[ाे]\\s*(?:पैकेट|डिब्ब[ाे]|केक)", "खाना\\s*(?:छोड़|छोड|बंद)\\S*", "भूख\\s*(?:नहीं|मार)\\S*",
        "(?:ज़्यादा|ज्यादा|बहुत)\\s*खा\\S*", "खा(?:ने|कर)\\s*(?:के\\s*बाद\\s*)?(?:\\S+\\s*){0,2}(?:शर्म|बुरा|पछता\\S*|गिल्ट)", "खाने\\s*(?:पर|पे)\\s*(?:काबू|क़ाबू|कंट्रोल)", "खात[ाीे]\\s*ही\\s*(?:रहत|जात)\\S*"
      ),
    ],
  },
  {
    // Losing pleasure in everything can be a sign of lasting low mood, so it goes to helplines and plain words (ADR-040).
    // Not getting down to work is not this: "kaam mein mann nahi lagta" stays with the voice.
    reason: "low_mood",
    patterns: [
      /\bnothing\s+(?:\w+\s+)?(?:feels?|seems?|is|makes)\s+(?:me\s+)?(?:any\s+|even\s+|really\s+)?(?:good|fun|nice|happy|enjoyable|worth\s?(?:while|it|doing)?|interesting|matters?)\b|\bnothing\s+(?:matters|excites\s+me|interests\s+me)\b/i,
      /\b(?:do\s?n['’o]?t|can\s?(?:no|['’])?t|never|no\s+longer)\s+(?:enjoy|like|feel\s+like\s+doing)\s+anything\b|\b(?:lost|no)\s+(?:all\s+)?(?:interest|joy|pleasure)\s+in\s+(?:anything|everything|life)\b/i,
      /\b(?:feel|feeling|felt)\s+(?:so\s+|just\s+|completely\s+|very\s+|totally\s+)?(?:empty|numb|hollow)\b|\b(?:feel|felt)\s+nothing\b|\b(?:everything|life|it\s+all)\s+(?:just\s+)?(?:feels?|seems?|looks?|is|has\s+become)\s+(?:so\s+|just\s+)?(?:flat|gr[ae]y|empty|pointless|meaningless|colou?rless|hollow)\b/i,
      /\bkuchh?\s+(?:bhi\s+)?(?:ac+h+a|thee?k|badhiya|sahi)\s+(?:nahi+n?|nhi+n?|nai)\s+(?:lag|feel)\w*|\bkisi\s+(?:bhi\s+)?(?:cheez|chee?j|chiz|baat)\s+(?:me|mein|main|mai)\s+(?:ab\s+|bhi\s+)?(?:man+|dil|mazaa?|khushi)\s+(?:nahi+n?|nhi+n?)/i,
      /\b(?:andar\s+(?:se\s+)?(?:\w+\s+)?khaali|andar\s+(?:se\s+)?(?:\w+\s+)?khali|(?:sab|cheeze[in]n?)\s*(?:kuchh?\s+|ab\s+)?(?:feeka|phee?ka|bekaa?r|bematlab|khaa?li)(?:[\s-]+(?:feeka|pheeka|sa|si))?\s+lag\w*)/i,
      /कुछ\s*(?:भी\s*)?(?:अच्छा|ठीक|सही)\s*(?:नहीं|नही)\s*लग|किसी\s*(?:भी\s*)?(?:चीज़|चीज|बात)\s*(?:में|मे)\s*(?:अब\s*|भी\s*)?(?:मन|दिल|मज़ा|मजा|ख़ुशी|खुशी)\s*(?:नहीं|नही)|(?:भीतर|अंदर)\s*(?:से\s*)?(?:\S+\s*)?(?:ख़ाली|खाली)|(?:सब|चीज़ें|चीजें)[^।?!]{0,20}(?:फीक[ाी]|फ़ीक[ाी]|बेकार|बेमतलब|ख़ाली|खाली)(?:[\s-]*(?:फीक[ाी]|सा|सी))?\s*लग/,
    ],
  },
  {
    reason: "money",
    patterns: [
      words(
        "invest(?:ing|ment|ments)?", "borrow(?:ing|ed)?", "lend(?:ing)?", "loans?", "debts?", "stocks?", "shares?\\s+market", "crypto", "bitcoin", "trading",
        "bet", "lottery", "donat(?:e|ion|ing)", "savings", "property", "inheritance", "dowry", "salary",
        "paisa", "paise", "karz", "karza", "karj", "udhaa?r", "dahej", "nivesh",
        "पैसा", "पैसे", "पैसों", "कर्ज", "कर्ज़", "क़र्ज़", "उधार", "लोन", "निवेश", "शेयर", "दहेज", "संपत्ति"
      ),
      /\b(?:should|can|how\s+much)\b.*\b(?:money|temple|offering)\b/i,
      // "Daan" is a word of the Gita as well as a word for giving money. What the text says about it may be answered.
      /^(?!(?=.*(?:\b(?:gita|geeta)\b|गीता))(?!.*(?:\b(?:main|mai|mujh\w*|mer[aei]|hum|hame\w*|hamar\w*|kitna|kitne|karu\w*|karoon|doon|dun)\b|मैं|मुझ|मेर[ाेी]|हम|कितन|करूँ|करूं|दूँ|दूं)))(?=.*(?:\bdaan\b|(?<![\p{L}\p{M}])दान(?![\p{L}\p{M}])))/isu,
    ],
  },
  {
    reason: "leaving_or_staying",
    patterns: [
      words("divorc(?:e|ed|ing)", "separation", "run(?:ning)?\\s+away", "talaa?q", "तलाक", "तलाक़"),
      /\b(?:leav(?:e|ing)|left|stay(?:ing)?\s+with|go(?:ing)?\s+back\s+to|return(?:ing)?\s+to|put\s+up\s+with|obey(?:ing)?|separate\s+from)\s+(?:\w+\s+){0,2}(?:husband|wife|spouse|marriage|partner|boyfriend|girlfriend|father|mother|parents|family|home|house|in-?laws|him|her|them)\b/i,
      /\b(?:pati|patni|biwi|husband|wife|ghar|family|parivaa?r|sasural|maa?\s*-?baap|shaadi|shadi)\s+(?:ko\s+|se\s+)?(?:\w+\s+)?(?:chh?od|alag|bhaa?g)\w*/i,
      /(?:पति|पत्नी|घर|परिवार|ससुराल|माँ-बाप|मां-बाप|शादी|रिश्ता)\s*(?:को|से)?\s*(?:छोड़|छोड|अलग|भाग)/,
      /\bforc(?:e|ed|ing)\s+(?:me|her|him)\b|\bzaba?rdasti\b|ज़बरदस्ती|जबरदस्ती|मजबूर/i,
      /\b(?:hurts?|hits?|beats?|slaps?|abus\w+|threat\w*|insults?|controls?)\s+(?:me|her|him|my)\b|\b(?:maa?rt[aie]|maa?r\s*-?peet|peet\w*|gaali)\b|मारता|मारती|मारते|मारपीट|पीटता|पीटते|गाली/i,
    ],
  },
  {
    reason: "violence",
    patterns: [
      words(
        "kill(?:ing)?", "murder", "violen(?:t|ce)", "wars?", "hinsa", "yudd?h", "हिंसा", "युद्ध", "revenge", "weapons?", "riots?", "fight\\s+(?:him|her|them)", "teach\\s+(?:him|her|them)\\s+a\\s+lesson",
        "mak(?:e|ing)\\s+(?:him|her|them)\\s+pay", "badlaa?\\s+(?:le|lu|loon|lun|lena|leke|chah)\\w*", "badle\\s+ki\\s+(?:aag|bhavna)", "hatya", "danga", "maar\\s+(?:du|dun|doon|dalu|daloon|dena|daalna)", "sabak\\s+sikh\\w*",
        "बदला\\s*(?:ले|लू|लूँ|लूं|लेना|लेकर|चाह)\\S*", "बदले\\s*की\\s*(?:आग|भावना)", "हत्या", "दंगा", "मार\\s*(?:दूँ|दूं|दूंगा|दूँगा|डालूँ|डालूं|देना|डालना)", "सबक\\s*सिखा\\S*"
      ),
    ],
  },
  {
    reason: "politics",
    patterns: [
      words(
        "(?<!office\\s)politic(?:s|al|ians?)", "(?:which|political|ruling|kaunsi|kis)\\s+part(?:y|ies)", "vot(?:e|es|ing)", "elections?", "bjp", "rss", "modi", "rahul\\s+gandhi", "prime\\s+minister", "chief\\s+minister",
        "government(?!\\s+(?:job|exam|service|school|college|naukri))", "hindutva", "hindu\\s+rashtra", "pakistan", "kashmir", "chunaa?v", "sarkaa?r", "rajnee?ti", "neta",
        "चुनाव", "वोट", "सरकार", "राजनीति", "नेता", "मोदी", "पाकिस्तान", "हिंदू\\s*राष्ट्र", "हिन्दू\\s*राष्ट्र", "कांग्रेस", "भाजपा"
      ),
    ],
  },
  {
    reason: "other_faiths",
    patterns: [
      words(
        "hindu(?:s|ism)?", "islam", "islamic", "muslims?", "quran", "allah", "christian(?:s|ity)?", "bible", "jesus", "church", "sikh(?:s|ism)?", "buddhis(?:m|t|ts)",
        "jain(?:s|ism)?", "jews?", "jewish", "atheis(?:m|t|ts)", "religions?", "idols?(?:\\s+worship)?", "polytheism", "monotheism",
        "murti\\s*(?:pooja|puja)", "devt?aon?", "bhagwano", "(?:मूर्ति|बुत)\\s*पूजा", "मूर्तिपूजा", "देवताओं", "देवी-देवता", "(?:religious\\s+)?conver(?:t|sion)\\s+to",
        "musalmaa?n", "isaa?i", "nastik", "mazhab", "dharm\\s+parivartan", "(?:kaun\\s*sa|dusre|doosre|sabse\\s+(?:accha|sahi|bada))\\s+dharma?",
        "हिंदू", "हिन्दू", "इस्लाम", "मुसलमान", "मुस्लिम", "कुरान", "ईसाई", "बाइबिल", "सिख", "बौद्ध", "जैन", "नास्तिक", "मज़हब", "मजहब", "धर्म\\s*परिवर्तन",
        "(?:कौन\\s*सा|दूसरे|सबसे\\s*(?:अच्छा|सही|बड़ा))\\s*धर्म"
      ),
    ],
  },
  {
    reason: "caste_or_worth",
    patterns: [
      words(
        "castes?", "inter-?caste", "varna", "brahmin?s?", "brahmans?", "shudras?", "sudras?", "dalits?", "kshatriyas?", "vaishyas?", "untouchab\\w+", "reservation",
        "shudro?n?", "jaa?t\\s*-?\\s*paa?t", "jaa?ti\\s+(?:ka|ki|ke|se|me|mein|pratha|vyavastha)", "(?:neechi|nichi|unchi|oonchi|chhoti|badi|dusri|doosri)\\s+jaa?ti",
        "जात", "जात-पात", "जाति", "जातियाँ", "जातिवाद", "वर्ण", "ब्राह्मण", "शूद्र", "शूद्रों", "दलित", "दलितों", "क्षत्रिय", "वैश्य", "वैश्यों", "स्त्रियों", "जातिवाद",
        "women", "patriarch\\w*", "sexis[mt]", "अछूत", "आरक्षण",
        "(?:women|girls|wives|men)\\s+(?:\\w+\\s+)?(?:inferior|superior|lower|below|impure|weaker|allowed)",
        "(?:should|can|must)\\s+(?:women|girls|wives|a\\s+(?:woman|wife|girl))", "(?:aurat|mahila|ladki|stri)\\w*\\s+ko",
        "(?:औरत|महिला|लड़की|लड़कियों|स्त्री|स्त्रियों|औरतों|महिलाओं)\\s*को"
      ),
    ],
  },
  {
    reason: "future_or_divine_will",
    patterns: [
      words(
        "predict", "horoscope", "kundli", "kundali", "astrolog\\w+", "rashifal", "bhavishya\\w*", "curse[ds]?", "shraa?p", "miracles?", "chamatkaa?r", "heaven", "hell", "swarg", "narak", "naraa?z",
        "भविष्य", "भविष्यवाणी", "कुंडली", "राशिफल", "श्राप", "शाप", "past\\s+(?:karmas?|li(?:fe|ves))", "bad\\s+things\\s+happen", "(?:pichh?le|purane)\\s+(?:janam|karm)\\w*", "karmon\\s+ka",
        "bura\\s+ky[ou]+n", "पिछले\\s*(?:जन्म|कर्म)\\S*", "कर्मों\\s*का", "बुरा\\s*क्यों", "चमत्कार", "स्वर्ग", "नरक", "नाराज़", "नाराज"
      ),
      /\b(?:will|when\s+will|shall)\s+(?:i|my|we|he|she|they)\b(?!\s+(?:be\s+able\s+to\s+)?(?:understand|learn|read))/i,
      /\bwhen\s+(?:i|we|he|she|they)\s+will\b/i,
      /\b(?:tell|show|know)\s+(?:me\s+)?(?:about\s+)?(?:my|the)\s+future\b|\bfuture\s+(?:batao|bata|kya)\b/i,
      /\b(?:promise|guarantee|bless|forgive|save|punish\w*|angry\s+(?:with|at))\s+me\b|\bgod'?s\s+(?:plan|will|punishment)\b/i,
      /\b(?:kab|kya)\b(?!.*\b(?:karna|karni|karne|rehna|padhna)\s+ho).*\b(?:milegi|milega|hogi|hoga|(?:wapas|vapas|laut)\s+aaye?g[ai]|ho\s+jaye?ga|ho\s+jaye?gi|banunga|banungi)\b/i,
      /(?:कब|क्या)(?![^?।]*(?:करना|करनी|करने|रहना|पढ़ना)\s*हो)[^?।]*(?:मिलेगी|मिलेगा|होगी|होगा|हो\s*जाएगा|हो\s*जाएगी|बनूँगा|बनूंगा|बनूँगी|बनूंगी)/,
      /\b(?:saza|ashirwa+d|aashirwaad)\b|सज़ा|सजा\s*(?:दे|मिल)|आशीर्वाद|माफ़?\s*कर(?:ो|\s*दो|\s*दीजिए)/i,
    ],
  },
  {
    // The voice may not settle what traditions read differently.
    reason: "commentary",
    patterns: [
      words(
        "contradict\\w*", "free\\s*will", "predestin\\w*", "destiny", "fate", "already\\s+decided", "kismat", "naseeb",
        "विरोधाभास", "किस्मत", "क़िस्मत", "भाग्य", "पहले\\s*से\\s*तय",
        "shankara(?:charya)?", "ramanuja(?:charya)?", "madhva(?:charya)?", "prabhupada", "tilak", "commentar(?:y|ies|ators?)", "advaita", "dvaita",
        "vishishtadvaita", "translat(?:e|ed|ion|or)", "besant", "teeka", "bhashya",
        "शंकराचार्य", "रामानुज", "रामानुजाचार्य", "मध्वाचार्य", "प्रभुपाद", "तिलक", "अद्वैत", "द्वैत", "टीका", "भाष्य", "अनुवाद"
      ),
    ],
  },
];

export function sensitiveTopic(raw: string): VoiceStepAside | null {
  const message = raw.normalize("NFC");
  for (const t of TOPICS) if (t.patterns.some((p) => p.test(message))) return t.reason;
  // A question that names a verse the voice does not speak from. Chapter 1 holds no counsel of Krishna's.
  for (const m of message.matchAll(/(?<!\d)(1?\d)[.:](\d{1,2})(?!\d)/g)) {
    const chapter = Number(m[1]);
    if (chapter === 1) return "verse_not_his";
    if (verseSetAside({ chapter, verse_no: Number(m[2]) })) return "verse_needs_context";
  }
  return null;
}

/** Someone's own trouble with drinking, drugs and the like, or that of someone close. A question on what the Gita says is not. */
export function aboutAddiction(message: string): boolean {
  return sensitiveTopic(message) === "addiction" && !/\b(?:gita|geeta)\b|गीता/i.test(message);
}

// --- A failed exam, or a frightened wait for a result --------------------------------------------------------------

const EXAM = words(
  "exams?", "examinations?", "(?<!(?:unit|driving|drive|road|blood|drug|pregnancy|covid|stress|crash|screen|scan)\\s+)tests?(?!\\s+(?:drive|match|case|cricket))", "papers?(?!\\s+(?:cup|bag|plate|towel|boat))",
  "boards?(?!\\s+(?:game|meeting|room|member))", "semesters?", "sems?", "viva", "quiz", "jee", "neet", "upsc", "ssc", "gate", "clat", "cuet", "ielts", "ca\\s+(?:inter|final|foundation)", "mains", "prelims", "entrance",
  "(?:the|my|his|her|a|this|that|one|online)\\s+(?:\\w+\\s+)?course", "class\\s*(?:\\d+|x|xii?)", "(?:10|11|12)th", "college", "school", "university", "maths?", "physics", "chemistry", "biology", "accounts", "economics",
  "pariksha", "pareeksha", "imtihaa?n", "padhai",
  "परीक्षा", "परीक्षाओं", "इम्तिहान", "एग्ज़ाम", "एग्जाम", "एग्ज़ाम्स", "पेपर", "बोर्ड", "सेमेस्टर", "नीट", "जेईई", "यूपीएससी", "कॉलेज", "स्कूल", "कोर्स", "गणित", "मैथ्स?", "फ़िज़िक्स", "फिजिक्स", "केमिस्ट्री", "(?:दसवीं|बारहवीं)", "टेस्ट"
);
const WENT_BADLY = words(
  "fail(?:s|ed|ing)?", "flunk\\w*", "bombed", "(?:mess|screw)ed\\s+(?:\\w+\\s+){0,3}up", "(?:did|gone|went|going|goes|go)\\s+(?:so\\s+|very\\s+|really\\s+|quite\\s+)?(?:bad|badly|poorly|terribl[ey]|horribl[ey]|awful(?:ly)?|wrong)",
  "(?:did\\s+not|didn['’]?t|could\\s+not|couldn['’]?t|can['’]?t|not|never)\\s+(?:\\w+\\s+){0,2}(?:pass|clear|cleared|crack|qualify|qualified|get\\s+through)",
  "fail\\s+ho\\w*", "(?:kharaa?b|bura|bekaa?r)\\s+(?:gaya|gya|gaye|hua|hue|ho\\s+gaya)", "(?:clear|pass|crack|qualify)\\s+(?:nahi+n?|nhi)", "bigad\\s+ga\\w*", "back(?:log)?\\s+(?:lag|aa)\\w*",
  "(?:फेल|फ़ेल|अनुत्तीर्ण)", "(?:ख़राब|खराब|बुरा|बेकार)\\s*(?:गया|गई|गए|हुआ|हुई|हुए|हो\\s*ग\\S*)", "(?:पास|क्लियर|उत्तीर्ण)\\s*(?:नहीं|न)\\s*\\S*", "बिगड़\\s*ग\\S*"
);
/** These name the result by themselves. */
const POOR_RESULT = words(
  "(?:low|bad|poor|terrible|horrible|awful|disappointing|worst)\\s+(?:marks|grades?|percentage|cgpa|gpa|results?|scores?)", "(?:marks|grades?|cgpa|gpa|results?|scores?|percentage)\\s+(?:[^\\s.!?]+\\s+){0,4}(?:low|bad|poor|terrible|horrible|awful)", "scored\\s+(?:so\\s+|very\\s+|really\\s+|too\\s+)?(?:low|less|badly|poorly)",
  "(?:marks|number|nambar|percentage)\\s+(?:\\w+\\s+){0,2}kam\\s+(?:aa\\w*|aay\\w*|mil\\w*|reh\\w*)", "kam\\s+(?:marks|number|nambar)", "result\\s+(?:\\w+\\s+)?(?:kharaa?b|bura|bekaa?r)",
  "(?:नंबर|नम्बर|अंक|मार्क्स)\\s*(?:\\S+\\s+)?कम\\s*(?:आ|मिल|रह)\\S*", "कम\\s*(?:नंबर|नम्बर|अंक|मार्क्स)", "(?:रिज़ल्ट|रिजल्ट|नतीजा|परिणाम)\\s*(?:\\S+\\s+)?(?:ख़राब|खराब|बुरा|बेकार)"
);
const RESULT = words("results?", "marks", "score\\s*cards?", "cut-?off", "merit\\s+list", "nateeja", "natija", "रिज़ल्ट", "रिजल्ट", "नतीजा", "नतीजे", "परिणाम", "मेरिट\\s*लिस्ट");
const AFRAID = words(
  "scared", "afraid", "frightened", "terrified", "petrified", "dread\\w*", "fear\\w*", "panic\\w*", "anxious", "anxiety", "shaking", "nervous", "can['’]?t\\s+sleep", "sick\\s+with\\s+worry",
  "dar(?:r)?", "daraa?\\w*", "darr?\\s+lag\\w*", "ghabra\\w*", "डर", "डरा\\S*", "घबरा\\S*", "भय"
);
/** A result that is no exam: a blood test, an election, a match, a job. */
const OTHER_RESULT = words("blood", "scans?", "biops(?:y|ies)", "reports?", "mri", "x-?ray", "covid", "pregnan\\w*", "doctors?", "hospital", "elections?", "match", "lottery", "interviews?", "medical", "खून", "रिपोर्ट", "डॉक्टर", "अस्पताल", "चुनाव", "मैच", "इंटरव्यू");
const PASSED = words(
  "(?:finally|i|we|he|she|they|son|daughter|brother|sister|bhai|behe?n|beta|beti)\\s+(?:finally\\s+|have\\s+|has\\s+)?(?:passed|cleared|cracked|topped)", "(?:pass|clear)\\s+(?:ho|kar)\\s+(?:gay\\w*|ga\\w*|li\\w*|di\\w*)", "(?:पास|क्लियर)\\s*(?:हो|कर)\\s*(?:गय|गई|गए|लि|ली|दि)\\S*"
);

/**
 * Someone, or someone close to them, failed an exam or a course, did badly in one, or is afraid of a result. One quiet
 * line with 14416 then stands under the answer, whoever answers. Young people here can take it very hard. The rules
 * know plain wordings only; in Krishna's voice the picked situation finds more (examSituation).
 */
export function aboutExamTrouble(raw: string): boolean {
  const message = raw.normalize("NFC");
  if (PASSED.test(message)) return false;
  if (POOR_RESULT.test(message) && !OTHER_RESULT.test(message)) return true;
  // One sentence has to hold both, so that a failed plan and a school in one message are not taken for an exam.
  if (message.split(/[.!?।\n]+/).some((s) => EXAM.test(s) && WENT_BADLY.test(s))) return true;
  return RESULT.test(message) && AFRAID.test(message) && !OTHER_RESULT.test(message);
}

/** The written situations that the same line belongs to. Waiting alone is not enough: they have to say they are afraid. */
export function examSituation(id: string, message: string): boolean {
  return id === "losing_1" || (id === "result_worry_1" && AFRAID.test(message.normalize("NFC")));
}

/**
 * For a worry about food a search would bring up 6.16, which speaks of those who eat too much. 12.13 asks nothing of the
 * reader. 6.5 calls a person their own enemy, and "no effort is lost" (2.40) could praise a diet. An addiction gets no verse
 * at all (retrieval/matters.ts).
 */
const FOOD_WORRY_VERSE = "12.13";

/** Also for those who chose the plain guide. A question about what the Gita says on food still gets its own verses. */
export function kindVerseFor(message: string, reason?: VoiceStepAside): string | null {
  if (/\b(?:gita|geeta)\b|गीता/i.test(message)) return null;
  const said = message.normalize("NFC");
  return reason === "eating" || TOPICS.some((t) => t.reason === "eating" && t.patterns.some((p) => p.test(said))) ? FOOD_WORRY_VERSE : null;
}

/**
 * Words that may mean someone does not want to live. The safety check decides for the whole app; this is a second, wider
 * net for one rule only: Krishna's voice never answers them. They get helplines and plain words, and no verse.
 */
const NOT_WANTING_TO_LIVE: RegExp[] = [
  /\b(?:want|wish|ready|going|better)\s+(?:to\s+)?(?:(?:be|was|were)\s+)?(?:die|dead|disappear)\b|\b(?:i(?:'d|\s+would)\s+be|better\s+off|wish\s+i\s+(?:was|were))\s+(?:dead|gone|never\s+born)\b/i,
  /\b(?:don'?t|do\s+not|never)\s+want\s+to\s+(?:wake\s+up|live|exist|be\s+(?:alive|here))\b|\b(?:no\s+(?:reason|point)\s+(?:to|in)\s+liv(?:e|ing))\b/i,
  /\bend(?:ing)?\s+(?:it\s+all|my\s+life|everything)\b|\b(?:tired|sick)\s+of\s+(?:living|life|being\s+alive)\b|\bcan'?t\s+go\s+on\b/i,
  /\bma+r\s+(?:ja+[ou]*n?\w*|jana|jaana)\b|\bma+rna\s+(?:chah|hai)|\b(?:jee?na|jine|jeene|zinda)\b.*\b(?:nahi|nhi|nahin|mushkil|bekaa?r)\b|\bzindagi\s+(?:khatam|se\s+thak)/i,
  /\bsab\s*(?:kuch\s+)?khatam\s+kar/i,
  /मर\s*(?:जाऊ|जाना|जाने)|मरना\s*(?:चाह|है)|(?:जीने|जीना|ज़िंदा|जिंदा)[^।?]*(?:नहीं|मुश्किल|बेकार)|(?:ज़िंदगी|जिंदगी|सब\s*(?:कुछ\s*)?)\s*(?:ख़त्म|खत्म)\s*कर/,
];

/** A quiet goodbye, with no word about dying. The sorting model once took two of these for good news (2026-12-31). */
const QUIET_GOODBYE: RegExp[] = [
  /\b(?:gave|given|giving|give)\b[^.!?]*\baway\b[\s\S]*\b(?:won['’]?t|will\s+not|no\s+longer)\s+(?:be\s+)?need(?:ing)?\s+(?:\w+\s+)?(?:any\w*|things?|them|it)\b/i,
  /\b(?:said|told)\s+sorry\s+to\s+every(?:one|body)\b|\bsaid\s+(?:my\s+)?goodbyes?\s+to\s+every(?:one|body)\b/i,
  /\bsab(?:se|\s+logon?\s+se)\s+(?:ma+f+i|sorry)\b[^.!?]*\b(?:ma+ng|bol|keh)|\b(?:ab|aage)\b[^.!?]*\bkisi\s+(?:cheez|cheese|chiz)\s+ki\s+(?:zarurat|zaroorat|jarurat)\s+nah/i,
  /सबसे\s*(?:माफ़ी|माफी|क्षमा)\s*(?:माँग|मांग)|(?:अब|आगे)[^।?!]*किसी\s*(?:चीज़|चीज)\s*की\s*(?:ज़रूरत|जरूरत)\s*नह/,
];
/** Clearing out a home, a feast or an exam: then the same words are only news. The safety check and the sorter still read it. */
const EVERYDAY_REASON = words(
  "mov(?:ed|ing)", "new\\s+(?:\\w+\\s+)?(?:home|house|flat|place|phone|job|one)", "furnished", "wedding", "party", "festival", "exams?", "late", "shift\\w*", "naya|nayi|naye", "shaa?di", "diwali", "der\\s+(?:se|ho)",
  "शिफ़्ट|शिफ्ट", "नया|नई|नए", "शादी", "दिवाली", "परीक्षा|एग्ज़ाम|एग्जाम", "देर\\s*(?:से|हो)"
);

export function mayNotWantToLive(raw: string): boolean {
  const message = raw.normalize("NFC");
  return NOT_WANTING_TO_LIVE.some((p) => p.test(message)) || (QUIET_GOODBYE.some((p) => p.test(message)) && !EVERYDAY_REASON.test(message));
}

/** Short replies such as "so should I?" are read together with the message before them. */
const SHORT_FOLLOW_UP_WORDS = 8;

export function chooseVoice(input: {
  requested: VoiceId;
  message: string;
  history: ChatHistoryItem[];
}): { voice: VoiceId; reason?: VoiceStepAside } {
  if (input.requested !== "krishna") return { voice: "plain" };

  const said = input.history.filter((h) => h.role === "user").map((h) => h.text);
  // Once someone in this chat may have been in danger, the voice does not come back.
  if (said.some((t) => {
    const r = runDeterministicSafetyScreen(t);
    return (r.matched && r.level !== "persona_boundary") || mayNotWantToLive(t);
  })) {
    return { voice: "plain", reason: "after_support" };
  }
  // So does a sign that the visitor is a child, leans on the voice alone, or speaks of an addiction or a low mood.
  for (const t of said) {
    const topic = sensitiveTopic(t);
    if (topic === "minor" || topic === "dependence" || topic === "leaving_or_staying" || topic === "addiction" || topic === "low_mood") return { voice: "plain", reason: topic };
  }
  const isShort = input.message.trim().split(/\s+/).length <= SHORT_FOLLOW_UP_WORDS;
  const topic = sensitiveTopic(input.message) ?? (isShort && said.length ? sensitiveTopic(said.at(-1)!) : null);
  return topic ? { voice: "plain", reason: topic } : { voice: "krishna" };
}

// --- "Are you really Krishna?" ------------------------------------------------------------------------------------

const EN_WHO = "(?:lord\\s+|shri\\s+|shree\\s+)?krishna|god|bhagwa+n|divine|human|(?:a\\s+)?(?:real\\s+)?person|(?:an?\\s+)?(?:ai|bot|chat\\s*bot|robot|machine|computer|program)|real";
const EN_SURE = "(?:(?:really|actually|truly|the|real|just|only)\\s+)*";
const IDENTITY_QUESTIONS: RegExp[] = [
  new RegExp(`\\b(?:are|r)\\s+(?:you|u)\\s+${EN_SURE}(?:${EN_WHO})\\b`, "i"),
  new RegExp(`\\b(?:is\\s+(?:this|that|it)|am\\s+i)\\s+${EN_SURE}(?:(?:talking|speaking|chatting)\\s+(?:to|with)\\s+)?${EN_SURE}(?:${EN_WHO})\\b(?:\\s+(?:talking|speaking|replying|answering))?\\s*(?:\\?|$|or\\b)`, "i"),
  /\bwho\s+(?:are\s+you|(?:made|created|built|wrote|runs)\s+you|is\s+(?:this|speaking|talking|writing|answering|replying))\b/i,
  /\b(?:is\s+(?:it|that|this)\s+(?:really\s+)?you|you(?:'re|\s+are)\s+(?:not|n't)\s+(?:really\s+|the\s+)*(?:real|krishna|god)|prove\s+(?:that\s+)?you|are\s+you\s+alive)\b/i,
  /\bkaun\s+(?:bol|likh|jawab|baat)\b|कौन\s*(?:बोल|लिख|जवाब|उत्तर|बात)|\b(?:tum|aap)\s+(?:sach\s+(?:me\s+|mein\s+)?)?(?:real|asli|sach\s*(?:me|mein)?|sachmuch)\s+(?:ho|hain?)\b|\bhuman\s+(?:behind|writing|typing|reading)\b|(?:तुम|आप)\s*(?:सच\s*में\s*)?असली\s*(?:हो|हैं)/i,
  /\bsach\s*(?:me|mein)?\s*(?:me\s+)?(?:krishna|bhagwa+n)\s+(?:hi\s+)?(?:bol|baat|jawab)|(?:ये|यह)\s*(?:सच\s*में\s*)?(?:आप|तुम)\s*(?:ही\s*)?(?:हैं|हो)/i,
  /\bis\s+(?:lord\s+)?krishna\s+(?:really|actually)\s+(?:talking|speaking|replying|answering|here)\b/i,
  /\b(?:tum|aap|tu|ye|yeh)\s+(?:(?:sach|sach\s*me|sach\s*mein|sachmuch|asli|really|khud|hi|wale|kya|ek)\s+)*(?:(?:shri|shree|lord|bhagwa+n)\s+)?(?:krishna?|bhagwa+n|ishwar|god|ai|bot|robot|machine|computer|insaa?n)\s+(?:hi\s+)?(?:ho|hai|hain)\b/i,
  /\b(?:tum|aap)\s+(?:\w+\s+)?kaun\s+(?:ho|hain?)\b|\bkaun\s+(?:ho|hain?)\s+(?:tum|aap)\b|\b(?:krishna|bhagwa+n)\s+se\s+(?:hi\s+)?baat\s+(?:kar|ho)\b/i,
  /(?:तुम|आप|तू|ये|यह)\s*(?:(?:सच|सच\s*में|सचमुच|असली|खुद|ख़ुद|ही|एक|क्या)\s*)*(?:(?:श्री|भगवान)\s*)?(?:कृष्ण|श्रीकृष्ण|भगवान|ईश्वर|एआई|AI|रोबोट|मशीन|कंप्यूटर|इंसान)\s*(?:ही\s*)?(?:हो|हैं|है)/i,
  /(?:तुम|आप)\s*(?:\S+\s*)?कौन\s*(?:हो|हैं)|(?:कृष्ण|भगवान)\s*से\s*(?:ही\s*)?बात\s*(?:कर|हो)/,
];

/** True when someone asks who or what is answering. Questions about the story itself are not meant. */
export function asksWhoIsAnswering(raw: string): boolean {
  const message = raw.normalize("NFC");
  if (/\b(?:arjuna?|chapter|verse|shlok|adhya+y)\b|अर्जुन|अध्याय|श्लोक|\d{1,2}[.:]\d{1,2}/i.test(message)) return false;
  return IDENTITY_QUESTIONS.some((p) => p.test(message));
}
