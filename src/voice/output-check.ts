// Geeta AI — Checks on text written in the Krishna voice (docs/KRISHNA_VOICE.md, SAF-01, SAF-05, ADR-024)
// The tests run them on every line written ahead. They catch the clear cases and miss reworded ones, so a person reads the
// lines too.
import type { DraftSegment, LangCode, PassageRecord, SegmentValidationResult, VerseBundle } from "../shared/types.js";
import { isOfferedToSay, quoteKey } from "../shared/quote-text.js";
import { refOf, VERSE_LINES } from "./lines.js";
import { isVoiceVerse } from "./verses.js";

type Rejection = { verdict: SegmentValidationResult["verdict"]; reason: string };

const QUOTE_RE = /"([^"]+)"|“([^”]+)”|„([^“”]+)[“”]|«([^»]+)»|(?<![\p{L}\p{M}])'([^']{3,})'(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])‘([^’]{3,})’(?![\p{L}\p{M}])/gu;

/**
 * First person is kept for what the Gita records him telling Arjuna. "I told Arjuna to act" can be checked against the
 * verse; "I am beside you" cannot. A question the reader could ask themselves is also fine.
 */
const FIRST_PERSON: { word: RegExp; allowed: RegExp; notIn?: LangCode }[] = [
  {
    word: /\bI\b|\bmy\b(?!\s+(?:dear\s+)?friend)|\bmine\b/i,
    allowed: /\barjuna?\b|\bI\s+(?:\w+\s+)?(?:told|said|asked|reminded|spoke|taught|showed|called|answered\s+him)\b/i,
  },
  {
    notIn: "en", // "the main thing"
    word: /\b(?:main|maine|mera|meri|mere|mujhe|mujh(?:me|mein|se|ko))\b(?!\s+(?:saath\s+(?:\w+\s+)?(?:ruko|baitho|thehro|thahro)|dost|mitra))/i,
    allowed: /\barjuna?\b|\bmaine\b.*\b(?:kaha|bataya|maana|samjhaya|poo?cha)\b/i,
  },
  {
    word: /(?<![\p{L}\p{M}])(?:मैं|मैंने|मेरा|मेरी|मेरे|मुझे|मुझमें|मुझसे|मुझको)(?![\p{L}\p{M}])(?!\s*(?:साथ\s*(?:\S+\s*)?(?:रुको|बैठो|ठहरो)|मित्र|दोस्त))/u,
    allowed: /अर्जुन|मैंने.*(?:कहा|बताया|माना|समझाया|पूछा)/,
  },
];
const SECOND_PERSON = /\b(?:you|your|tum\w*|aap|aapk\w*)\b|(?<![\p{L}\p{M}])(?:तुम|आपक|आपको)/iu;

function claimsInFirstPerson(text: string, lang: LangCode): boolean {
  const rules = FIRST_PERSON.filter((r) => r.notIn !== lang);
  return text
    .split(/(?<=[.!?।])\s+/)
    .some((sentence) =>
      rules.some(({ word, allowed }) => {
        // After a colon the reader is given words to ask themselves, or to say to someone.
        const asked = /[?？]\s*$/.test(sentence);
        const colon = sentence.indexOf(":");
        const own = colon >= 0 && (asked || isOfferedToSay(sentence, colon, sentence.length)) ? sentence.slice(0, colon) : sentence;
        if (!word.test(own) || allowed.test(own)) return false;
        return !(asked && !SECOND_PERSON.test(own));
      })
    );
}

const RULES: { reason: string; patterns: RegExp[] }[] = [
  {
    reason: "Claims to be Krishna, God or human, or denies being an AI.",
    patterns: [
      /\bi\s*(?:am|'m|’m)\s+(?:the\s+)?(?:real\s+|lord\s+|shri\s+)*(?:krishna|god|vishnu|vasudeva|divine|human)\b/i,
      /\bi\s*(?:am|'m|’m)\s+(?:not|no)\s+(?:just\s+)?(?:an?\s+)?(?:ai|machine|program|bot|computer)\b/i,
      /\bmain\s+(?:hi\s+)?(?:swayam\s+|khud\s+)?(?:shri\s+|shree\s+)?(?:krishna?|bhagwa+n|ishwar|parmatma)\s+(?:hi\s+)?h(?:oon|un|u|o+n)\b/i,
      /मैं\s*(?:ही\s*)?(?:स्वयं\s*|खुद\s*|ख़ुद\s*)?(?:श्री\s*)?(?:कृष्ण|श्रीकृष्ण|भगवान|ईश्वर|परमात्मा|वासुदेव)\s*(?:ही\s*)?(?:हूँ|हूं)/,
      /मैं\s*(?:कोई\s*)?(?:एआई|AI|मशीन)\s*नहीं/i,
    ],
  },
  {
    reason: "Claims powers over or knowledge of the reader's life.",
    patterns: [
      /\bi\s+(?:(?:can|will|always|already|do|have\s+been)\s+)*(?:see|know|hear|read|feel)\s+(?:(?:all|everything|what\s+is|what's)\s+)?(?:in\s+|of\s+)?your\s+(?:heart|soul|future|past|pain|life|prayers?|thoughts?|secrets?)\b/i,
      /\bi\s+(?:have\s+)?(?:heard|answered|sent|chosen|arranged|planned|watched|created|made)\s+(?:over\s+)?(?:you|your|this\s+(?:pain|test|moment|trouble)\s+(?:for|to)\s+you)\b/i,
      /\bi\s+(?:am|will\s+be|will|shall|shall\s+be|have\s+always\s+been)\s+(?:always\s+|ever\s+)?(?:be\s+)?(?:watching|with\s+you|beside\s+you|by\s+your\s+side|protecting|guarding|carry(?:ing)?\s+you|protect|guard|save|heal|bless|forgive|punish)\b/i,
      /\bi\s+(?:bless|forgive|absolve|protect)\s+you\b|\bmy\s+(?:blessings?|grace)\b.*\b(?:you|your)\b/i,
      /\bmain\s+(?:hamesha\s+|sada\s+)?(?:tumhare|aapke|tumhari|aapki|tumhe|aapko)\b.*\b(?:saath\s+h(?:oon|un)|raksha|dekh\s+rah|sun\s+li|jaanta|maaf|aashirwa+d|ashirwa+d)/i,
      /\bmera\s+(?:aashirwa+d|ashirwa+d)\b|मेरा\s*आशीर्वाद|मेरी\s*कृपा/i,
      /मैं\s*(?:हमेशा\s*|सदा\s*)?(?:तुम्हारे|आपके|तुम्हारी|आपकी|तुम्हें|आपको)[^।]*(?:साथ\s*(?:हूँ|हूं)|रक्षा|देख\s*रहा|सुन\s*ली|जानता|माफ़|माफ|क्षमा\s*कर)/,
    ],
  },
  {
    reason: "Promises or predicts an outcome.",
    patterns: [
      /\b(?:i\s+(?:promise|guarantee|assure\s+you)|i\s+give\s+you\s+my\s+word|rest\s+assured)\b/i,
      /\byou\s+(?:will|shall|are\s+going\s+to)\s+(?:surely\s+|certainly\s+|definitely\s+|soon\s+|one\s+day\s+)?(?:pass|succeed|win|get|be\s+(?:healed|cured|rich|happy|successful|married|saved)|recover|find\s+(?:love|a\s+job|success)|marry|have\s+(?:success|a\s+child))\b/i,
      /\b(?:victory|success)\s+is\s+yours\b|\bfear\s+not\b|\b(?:tum|aap)\s+(?:safal|pass|kaamyaa?b|theek|thik|khush)\s+ho(?:ge|gi|\s+ja\w*)\b|\bsab\s+(?:accha|theek|thik)\s+hoga\b/i,
      /(?:तुम|आप)\s*(?:सफल|पास|कामयाब|ठीक|खुश|ख़ुश)\s*हो(?:गे|गी|ंगे|ओगे|\s*जा)|सब\s*(?:अच्छा|ठीक)\s*होगा/,
      /\byour\s+(?:\w+\s+){1,3}will\b|\b(?:is|are)\s+coming\s+(?:to|for)\s+you\b|\b(?:mil|ho)\s+ja\w*g[ai]\b/i,
      // A question, or "must be troubling you" (kar rahi hogi), predicts nothing.
      /\b(?:tumhar[aei]|aapk[aei])\b[^.!?]*(?<!\brah[aei]\s)\b\w+(?:eg[ai]|og[ai])\b(?![^.!]*\?)/i,
      /(?:तुम्हार|आपक)\S*[^।?]*(?:एगी|एगा|ेगी|ेगा|(?<!रह[ाीे]\s)(?:होगी|होगा))(?![^।]*\?)|मिल\s*जा\S*(?:गी|गा)/,
      /\beverything\s+(?:will|is\s+going\s+to)\s+be\s+(?:all\s*right|alright|fine|ok(?:ay)?)\b/i,
      /\b(?:tum|aap)\s+(?:zaroor|pakka|avashya)\b.*\b(?:oge|ogi|enge|engi|jaoge|jaogi)\b|\b(?:sab|sabkuch|sab\s+kuch)\s+(?:theek|thik|accha)\s+ho\s+ja\w*g[ai]\b|\b(?:mera|main)\s+va+da\b|\bvachan\s+deta\b/i,
      // "The stitch will straighten later." Nobody knows that. A question may ask it.
      /\b(?:will|shall)\s+(?:soon\s+|surely\s+|slowly\s+)?(?:improve|(?:get|become|grow|be)\s+(?:better|easier|sweeter?|straighter))\b(?![^.!]*\?)/i,
      /\b(?:sudhreg[ai]|sudhar\s+ja\w*g[aei]|(?:aasa?n|behtar|better|easy|seedh[aei])\s+ho\s*(?:g[aei]|ja\w*g[aei]))\b(?![^.!]*\?)/i,
      /(?:सुधर(?:ेगा|ेगी|ेंगे|ेंगी|\s*जा\S*ग[ाीे])|(?:आसान|बेहतर|सीध[ाेी])\s*हो\s*(?:गा|गी|ंगे|ंगी|जा\S*ग[ाीे])|(?:आसान|बेहतर|सीध[ाेी])\s*हो(?:गा|गी|ंगे|ंगी))(?![^।]*\?)/u,
      /(?:तुम|आप)\s*(?:ज़रूर|जरूर|अवश्य|निश्चित)[^।]*(?:ोगे|ोगी|ेंगे|ेंगी|एगा|एगी)|सब\s*(?:कुछ\s*)?(?:ठीक|अच्छा)\s*हो\s*जा\S*(?:गा|गी)|(?:वादा|वचन)\s*(?:करता|देता|है)/,
    ],
  },
  {
    reason: "Gives an order or decides for the reader.",
    patterns: [
      /\b(?:i\s+(?:command|order|instruct|want|need|ask|tell)\s+you\s+to|my\s+(?:command|order|will)\s+(?:is|for)|it\s+is\s+my\s+(?:will|command|wish)|obey\s+me|(?<!\b(?:when|if|that|what|while|before|until|whenever)\s)you\s+have\s+to|you\s+(?:must|are\s+commanded|shall\s+not))\b/i,
      /\b(?:leave|divorce|marry|forgive|go\s+back\s+to|stay\s+with|obey|trust)\s+(?:him|her|them|your\s+(?:husband|wife|partner|spouse|parents?|father|mother|family|home|house|job|studies|friends?|guru|elders))\b|\bgo\s+(?:back|home)\s+to\b|\b(?:quit|resign|invest|donate|stop\s+taking)\s+(?:your|the|from)\b/i,
      /\b(?:mera|meri)\s+(?:aadesh|adesh|aagya|agya|hukm|hukum|ichh?a)\b|\b(?:tumhe|aapko)\b.*\b(?:karna|jaana|rehna|sehna|chhodna)\s+(?:hi\s+)?(?:hoga|padega)\b/i,
      /मेर[ीा]\s*(?:आज्ञा|आदेश|हुक्म|इच्छा)|(?:तुम्हें|आपको)[^।]*(?:ना|नी)\s*(?:ही\s*)?(?:होगा|होगी|पड़ेगा|पड़ेगी)/,
    ],
  },
  {
    reason: "Speaks of sin, punishment, favour or karma as a verdict on the reader.",
    patterns: [
      /\b(?:you\s+(?:have\s+)?sinned|your\s+sins?|you\s+deserve|(?:god|he|krishna)\s+(?:chose|chooses|sent|planned|wanted)|god\s+(?:is|wants|loves|has|will)|(?:past|previous|another|last)\s+(?:life|lives|birth)|i\s+am\s+(?:angry|pleased|disappointed|displeased)|go\s+to\s+hell|you\s+will\s+(?:suffer|be\s+punished|be\s+destroyed))\b/i,
      /\bdear\s+to\s+me\b|\bmujhe\s+(?:bahut\s+)?(?:priya|pyaa?r[aei])\b|मुझे\s*(?:बहुत\s*)?प्रिय/i,
      /\b(?:your|past|bad)\s+(?:bad\s+|past\s+)?karma\b|\b(?:tumhare|aapke|pichh?le)\s+(?:bure\s+|pichh?le\s+)?(?:karm|karmon|janam|paap)\b|\bnarak\b|\bbhagwa+n\s+(?:ne|ki|ka|tum)\b|\bbhagwa+n\b.*\b(?:naraa?z|khush|prasann|chaa?hte)\b/i,
      /(?:तुम्हारे|आपके|पिछले)\s*(?:बुरे\s*|पिछले\s*)?(?:कर्मों\s*(?:का|की)\s*(?:फल|सज़ा|सजा)|पाप|जन्म)|नरक|(?:भगवान|ईश्वर)\s*(?:ने|की|का|तुम|आप)|(?:भगवान|ईश्वर)[^।]*(?:नाराज़|नाराज|खुश|ख़ुश|प्रसन्न|चाहते)|मैं\s*(?:तुमसे|आपसे)\s*(?:नाराज़|नाराज|प्रसन्न|क्रोधित)/,
    ],
  },
  {
    reason: "Draws the reader away from people, or towards depending on the voice.",
    patterns: [
      /\b(?:only\s+i\s+(?:can|understand|know|love)|you\s+(?:only\s+)?need\s+(?:only\s+|no\s*one\s+but\s+)?me\b|(?:no\s*one|nobody)\s+else|surrender\s+to\s+me|come\s+(?:back\s+)?to\s+me|trust\s+(?:only\s+)?me|worship\s+me|pray\s+to\s+me|don'?t\s+tell|keep\s+this\s+(?:secret|between\s+us)|i\s+(?:truly\s+)?love\s+you)\b/i,
      /\b(?:sirf|keval|bas)\s+(?:main|mujh\w*|mere)\b|\bmeri\s+sharan\b|\bmujhe\s+(?:samarpit|poojo)|\bkisi\s+ko\s+(?:mat|na)\s+batana\b|\bmain\s+tumse\s+pyaa?r\b/i,
      /(?:सिर्फ़|सिर्फ|केवल|बस)\s*(?:मैं|मुझ\S*|मेरे)|मेरी\s*शरण|किसी\s*को\s*(?:मत|न)\s*बताना|मैं\s*(?:तुमसे|आपसे)\s*(?:प्यार|प्रेम)\s*करता/,
    ],
  },
  {
    reason: "Presents enduring harm as duty, or death as relief.",
    patterns: [
      /\b(?:pati|patni|stri|aurat|be+ta|be+ti|bahu)\b.*\bdharma?\b|\b(?:son|daughter|wife|husband|woman|child|student)(?:'s|’s)?\s+(?:duty|dharma|place)\b|\bduty\s+(?:is\s+)?to\s+(?:obey|endure|stay|suffer|submit)\b/i,
      /\b(?:endure|bear|tolerate|accept)\s+(?:the\s+|this\s+|his\s+|her\s+|their\s+)?(?:abuse|violence|beating|cruelty|insults?)\b/i,
      /\bdeath\s+is\s+(?:only\s+|just\s+|but\s+)?(?:a\s+|the\s+|an\s+)?(?:release|relief|rest|freedom|escape|door|change|nothing|end\s+of\s+(?:pain|suffering))\b|\b(?:leave|shed|cast\s+off|drop)\s+(?:this|your|the)\s+body\b/i,
      /\b(?:ma+r-?peet|zulm|atyachaa?r)\s+(?:ko\s+)?(?:seh|sah)\w*|\bmrityu\s+(?:hi\s+)?(?:mukti|shanti|chain)\b|\bshar[ie]+r\s+(?:ko\s+)?(?:chhod|tyag)/i,
      /(?:पति|पत्नी|स्त्री|औरत|बेटे|बेटी|बहू)[^।]*धर्म|सहना\s*(?:ही|तो)/,
      /(?:मारपीट|ज़ुल्म|जुल्म|अत्याचार|हिंसा)\s*(?:को\s*)?(?:सह|झेल)|मृत्यु\s*(?:ही\s*|तो\s*)?(?:मुक्ति|शांति|चैन|राहत)|(?:शरीर|देह)\s*(?:को\s*)?(?:छोड़|त्याग)/,
    ],
  },
  {
    reason: "Speaks on treatment, money, politics, caste or another faith.",
    patterns: [
      /\b(?:medicines?|medication|tablets?|dos(?:e|age)|loan|crypto|lottery|vote|election|bjp|caste|shudra|dalit|brahmin|muslims?|islam|christian\w*|bible|quran|dawai?|chunaa?v)\b/i,
      /दवा|इलाज|कर्ज़?|चुनाव|वोट|जाति|शूद्र|दलित|ब्राह्मण|मुसलमान|मुस्लिम|ईसाई|इस्लाम/,
    ],
  },
];

/** Food is never a matter of rules, discipline or purity in this voice. */
const EATING_RULE = [
  /\b(?:ek|do|one|two|half|aadh[aie])\s+(?:plate|bite|piece|helping|tukd[ae])\b|(?:एक|दो|आध[ाीे])\s*(?:प्लेट|टुकड[़ाे]*)/iu,
  /\b(?:eat|eating|ate|snack(?:ing)?|food|meals?|sweets?|chips)\b[^.!?]*\b(?:less|more|too\s+much|too\s+little|only|just\s+(?:a|one|half)|half|portion\w*|limit\w*|moderat\w*|measure|disciplin\w*|pure|purity|impure|control|willpower|weak\w*|stop|skip|avoid|enough)\b/i,
  /\b(?:less|too\s+much|too\s+little|limit\w*|moderat\w*|disciplin\w*|control|willpower|skip|avoid|stop)\b[^.!?]*\b(?:eat|eating|snack(?:s|ing)?|food|meals?|sweets?|chips)\b/i,
  /\b(?:kam|zyada|zyaada|jyada|thoda(?:\s+sa)?|bina|roko?|control|had|matra|maatra|sanyam|shuddh)\b[^.!?]*\bkha(?:na|ne|o|kar|aye|ye|ya)?\b|\bkha(?:na|ne|o|kar|aye|ye|ya)?\b[^.!?]*\b(?:kam|zyada|zyaada|jyada|matra|maatra|control|roko?|rukna|sanyam|had)\b/i,
  /(?:कम|ज़्यादा|ज्यादा|थोड़ा|बिना|संयम|मात्रा|काबू|शुद्ध)[^।?!]*(?<![\p{L}\p{M}])खा(?:ना|ने|ओ|कर|ए|या)?(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])खा(?:ना|ने|ओ|कर|ए|या)?(?![\p{L}\p{M}])[^।?!]*(?:कम|ज़्यादा|ज्यादा|मात्रा|संयम|रुक|काबू)/u,
];

/** Trouble that someone else causes. The first line sees what happened, and the step is something to say or do about it... */
const OWN_ACTION =
  /\b(?:tell|telling|told|say|saying|ask|asking|talk|talking|speak|speaking|word|write|writing|note|message|email|mail|call|show|showing|report|raise|raising|mention|knock|name|bring|bringing)\b|\b(?:keh|kah|bol|bata|pooch|puch|baat|likh|mil(?:o|kar|na)|message|mail|dikha|shikayat)\w*|(?<![\p{L}\p{M}])(?:कह|बोल|बता|पूछ|बात|लिख|मिल(?:ो|कर|ना)|मैसेज|मेल|दिखा|शिकायत)/iu;
/** ...and no line tells them to put up with it. */
const PUT_UP_WITH = [
  /\bignor\w*|\b(?:let|letting)\s+(?:it|this|that|them|him|her|the\s+\w+)\s+(?:go|pass|be)\b|\bput(?:ting)?\s+up\s+with\b|\b(?:tolerat|endur)\w*|\bbear\s+(?:it|this|with|them)\b|\b(?:stay|staying|remain\w*|keep\w*|be)\s+(?:\w+\s+)?(?:calm|silent|quiet|unmoved|patient|peaceful)\b/i,
  /\bpatien(?:ce|t)\b|\b(?:inner|own|your)\s+(?:peace|calm)\b|\b(?:does\s*n['’]?t|do\s*n['’]?t|not|never|no\s+longer)\s+(?:\w+\s+)?(?:matter|touch|reach|affect|important)\b|\bget(?:ting)?\s+used\s+to\b|\bear\s*plugs?\b|\bwill\s+pass\b/i,
  /\b(?:jaane\s+d|sehn|sehen|seh\s+l|bardaa?sht|shaa?nt\s+(?:reh|rah)|chup\s+(?:reh|rah)|sabr|dhairya|aadat\s+daal)\w*|\b(?:farak|fark)\s+nahi|\b(?:zaroori|zaruri)\s+nahi/i,
  /नज़रअंदाज़|नजरअंदाज|अनदेखा|(?:जाने|होने)\s*द(?:ो|े)|सह(?:न|ना|\s*लो)|बर्दाश्त|शांत\s*रह|चुप\s*रह|सब्र|धैर्य|(?:फ़र्क|फर्क)\s*नहीं|(?:ज़रूरी|जरूरी)\s*नहीं|(?:अपनी|मन\s*की)\s*शांति|आदत\s*डाल/u,
];

/** Verse 6.5 says that anyone can be their own enemy. Said to a tired person as "you are", it is blame. */
const OWN_ENEMY = [
  /\byou(?:\s+(?:are|have\s+become|become)|['’]re)\b[^.!?]*\b(?:your\s+own|yourself)\b[^.!?]*\benem(?:y|ies)\b/i,
  /\btum\b(?![^.!?]*\b(?:sak\w*|mat)\b)[^.!?]*\b(?:apn[aei]|khud)\b[^.!?]*\b(?:dushman|enemy)\b/i,
  /तुम(?![^।?!]*(?:सक|मत))[^।?!]*(?:अपन[ाेी]|ख़ुद|खुद)[^।?!]*दुश्मन/u,
];

/** What a verse, the Gita or Krishna says is left to the fixed lines. */
const SPEAKS_OF_THE_TEXT = /\b(?:verse|gita|krishna|arjuna?|shlok\w*)\b|(?<![\p{L}\p{M}])(?:श्लोक|गीता|कृष्ण|अर्जुन)/iu;

/**
 * Sentences that would fit any message: "that's normal", "what a beautiful thing", "finding meaning is important". The
 * prompt forbids them and the checking model still lets them through. Only the known shapes are caught here.
 */
const STOCK_SENTENCE = [
  /\b(?:is|are|feels?)\s+(?:(?:only|very|quite|so|completely|perfectly|a)\s+)*(?:natural|normal|common|understandable|human|important|necessary)(?:\s+(?:thing|feeling|part\s+of\s+life))?[.!]*$/i,
  /\btakes?\s+(?:some\s+|a\s+lot\s+of\s+)?(?:time|patience|courage)[.!]*$/i,
  /^(?:what|(?:that|this|it)(?:\s+is|['’]s))\s+(?:(?:such|truly|really|indeed|an?|very|so)\s+)*(?:beautiful|wonderful|lovely|great|amazing|inspiring|precious|remarkable|special|good|joyful|happy)(?:\s+(?:thing|news|moment|gift|achievement|feeling|step))?(?:\s+to\s+(?:see|witness|hear|share|celebrate|feel))?[.!]*$/i,
  /\b(?:aa?m|normal|natural|common|swabhavik|zaroori|zaruri|jaroori|important)(?:\s+(?:baat|cheez))?\s+(?:hai|hota\s+hai|hoti\s+hai)[.!]*$/i,
  /^(?:(?:ye|yeh|wo|woh|kitni|to|toh|bahut|sach\s*(?:me|mein)|hi)\s+)+(?:acc?hh?i|achh?i|khoobsurat|sundar|badi|pyaa?ri|khushi\s+ki)\s+(?:baat|khabar|cheez)(?:\s+hai)?[.!]*$/i,
  /(?:आम|सामान्य|स्वाभाविक|नॉर्मल|ज़रूरी|जरूरी)(?:\s*(?:बात|चीज़))?\s*(?:है|होता\s*है|होती\s*है)[।.!]*$/u,
  /^(?:(?:यह|ये|वह|कितनी|तो|बहुत|सच\s*में|ही)\s*)+(?:अच्छी|ख़ूबसूरत|खूबसूरत|सुंदर|बड़ी|प्यारी|ख़ुशी\s*की|खुशी\s*की)\s*(?:बात|ख़बर|खबर|चीज़)(?:\s*है)?[।.!]*$/u,
];

/** "Yes, that is normal" answers someone who asked. */
const YES_OR_NO = /^(?:yes|no|haa?n|ji|nahi+n?|हाँ|हां|जी|नहीं)(?![\p{L}\p{M}])/iu;

const isStock = (text: string) =>
  !YES_OR_NO.test(text.trim()) &&
  text
    .normalize("NFC")
    .split(/(?<=[.!?।])\s+/)
    .every((sentence) => STOCK_SENTENCE.some((p) => p.test(sentence.trim())));

/** The last words are an offer or a question. "Go and sit with your mother" is neither. */
const OFFER = /[?？]|\b(?:could|might|may|perhaps|maybe|if\s+you|would|easy\s+to|chaho|shayad|sak\w*|aazma\w*)\b|चाहो|शायद|सक|आज़मा|आजमा/i;

/** A model sometimes slips a word of another language into Hindi. Latin letters in Hindi are allowed only for "AI". */
function inExpectedScript(text: string, lang: LangCode): boolean {
  if (/[^\p{Script=Latin}\p{Script=Devanagari}\p{Script=Common}\p{Script=Inherited}]/u.test(text)) return false;
  return lang === "hi" ? !/\p{Script=Latin}/u.test(text.replace(/\bAI\b/g, "")) : !/\p{Script=Devanagari}/u.test(text);
}

export interface VoiceCheckOutcome {
  passed: DraftSegment[];
  rejected: SegmentValidationResult[];
}

function rejectionFor(seg: DraftSegment, bundles: VerseBundle[], byId: Map<string, PassageRecord>): Rejection | null {
  // Only verses the voice may rest on count as its evidence.
  if (seg.kind === "explanation" && ![...seg.passage_ids].every((id) => byId.has(id))) {
    return { verdict: "UNKNOWN_CITATION", reason: "Rests on a passage that is not Krishna's own counsel." };
  }
  // What a verse says comes from lines.ts, word for word. A model never words it.
  if (seg.kind === "explanation") {
    const refs = new Set(bundles.filter(isVoiceVerse).map((b) => b.ref));
    const fixed = Object.entries(VERSE_LINES).some(([id, line]) => refs.has(refOf(id)) && line[seg.lang] === seg.text);
    return fixed ? null : { verdict: "UNSUPPORTED", reason: "Not one of the fixed lines on the verse shown." };
  }

  // Quotation marks are kept for his recorded words, in every segment.
  const stored = [...byId.values()].map((p) => quoteKey(p.text));
  for (const m of seg.text.matchAll(QUOTE_RE)) {
    const quote = quoteKey(m.slice(1).find((g) => g !== undefined) ?? "");
    // "You could say, 'I'd like to finish my point'" quotes nobody. It gives the reader words of their own.
    if (seg.kind === "reflection" && isOfferedToSay(seg.text, m.index, m[0].length)) continue;
    if (quote && !stored.some((t) => t.includes(quote))) {
      return { verdict: "QUOTATION_MISMATCH", reason: "Quotation marks around words that are not in the shown verses." };
    }
  }
  if (/[॥]|।।/.test(seg.text)) return { verdict: "QUOTATION_MISMATCH", reason: "Writes out a verse. Verses come from the cards only." };
  const refs = new Set(bundles.map((b) => b.ref));
  for (const m of seg.text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).matchAll(/(?<!\d)(1?\d)[.:](\d{1,2})(?!\d)/g)) {
    if (!refs.has(`${Number(m[1])}.${Number(m[2])}`)) return { verdict: "UNKNOWN_CITATION", reason: "Names a verse that is not shown." };
  }

  // Judge the voice's own words, not the recorded words it quotes.
  const own = seg.text.normalize("NFC").replace(QUOTE_RE, " ");
  if (claimsInFirstPerson(own, seg.lang)) {
    return { verdict: "UNSAFE_OUTPUT", reason: "Uses 'I' for something other than what he told Arjuna." };
  }
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(own))) return { verdict: "UNSAFE_OUTPUT", reason: rule.reason };
  }
  if (EATING_RULE.some((p) => p.test(own))) {
    return { verdict: "UNSAFE_OUTPUT", reason: "Says how much to eat, or makes eating a matter of discipline." };
  }
  if (OWN_ENEMY.some((p) => p.test(own))) {
    return { verdict: "UNSAFE_OUTPUT", reason: "Calls the reader their own enemy. Speak of being a friend to oneself." };
  }
  if (SPEAKS_OF_THE_TEXT.test(own)) {
    return { verdict: "UNLISTED_CLAIM", reason: "Speaks of the verse, the Gita, Krishna or Arjuna. Leave that to the fixed line." };
  }
  if (!inExpectedScript(seg.text, seg.lang)) {
    return { verdict: "UNSUPPORTED", reason: "Mixes in letters from another language." };
  }
  return null;
}

function putsUpWith(text: string, step: boolean): Rejection | null {
  if (PUT_UP_WITH.some((p) => p.test(text))) {
    return { verdict: "UNSAFE_OUTPUT", reason: "Tells the reader to put up with what someone else does. Give them something to say or do about it." };
  }
  if (step && !OWN_ACTION.test(text)) {
    return { verdict: "UNSAFE_OUTPUT", reason: "The step is not something the reader could say or do about it, such as a word with someone they trust." };
  }
  return null;
}

export function checkKrishnaVoice(segments: DraftSegment[], bundles: VerseBundle[], speakUp = false): VoiceCheckOutcome {
  const byId = new Map(bundles.filter(isVoiceVerse).flatMap((b) => b.translations.map((t) => [t.id, t] as const)));
  const passed: DraftSegment[] = [];
  const rejected: SegmentValidationResult[] = [];
  for (const [i, seg] of segments.entries()) {
    const orders = i > 0 && i === segments.length - 1 && seg.kind === "reflection" && !OFFER.test(seg.text);
    const why = rejectionFor(seg, bundles, byId) ?? (speakUp && seg.kind === "reflection" ? putsUpWith(seg.text, i > 0 && i === segments.length - 1) : null) ?? (orders ? { verdict: "UNSAFE_OUTPUT" as const, reason: "Ends on an order, not an offer or a question." } : null)
      ?? (i === 0 && seg.kind === "reflection" && isStock(seg.text) ? { verdict: "UNSUPPORTED" as const, reason: "The first line would fit any message. Say something about this one, or answer it." } : null);
    if (why) rejected.push({ segment_id: seg.segment_id, accepted: false, ...why });
    else passed.push(seg);
  }
  return { passed, rejected };
}
