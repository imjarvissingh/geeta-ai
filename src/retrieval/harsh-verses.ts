// Geeta AI — verses that never come up by themselves for an everyday question (ADR-032).
// Someone who writes "I get angry over small things" must not be handed "these ruined selves" as the Gita's reply, and
// someone who feels left out must not be handed "casting off worn-out bodies".
// Every one of the 701 verses was read for this list. Nothing is hidden: each still opens by its number, in Read, in
// Search, and for a question that is plainly about it.
import { detectLanguage, normalizeDigits } from "../shared/language.js";
import type { VerseBundle } from "../shared/types.js";

function refs(chapter: number, ...verses: (number | [from: number, to: number])[]): string[] {
  return verses.flatMap((v) => (typeof v === "number" ? [v] : Array.from({ length: v[1] - v[0] + 1 }, (_, i) => v[0] + i))).map((v) => `${chapter}.${v}`);
}

/** Word match that also works next to Devanagari, where \b does not. */
const words = (...alternatives: string[]) => new RegExp(`(?<![\\p{L}\\p{M}\\d])(?:${alternatives.join("|").normalize("NFC")})(?![\\p{L}\\p{M}\\d])`, "iu");

const CHAPTERS_16_17 = ["(?:chapter|adhyay\\w*|अध्याय)\\s*1[67]", "(?:16|17)(?:th|वाँ|वां|वें|va+n?|ve)?\\s*(?:chapter|adhyay\\w*|अध्याय)", "सोलहव\\S*", "सत्रहव\\S*", "solahv\\w*", "satrahv\\w*"];
/** Not "what the hell". */
const HELL = ["(?<!the\\s)hell", "narak\\w*", "नरक\\S*"];

const NAMES_THE_TEXT = words("gita", "geeta", "bhagavad\\s*gita", "krishna'?s?", "shlokas?", "verses?", "गीता", "कृष्ण", "श्रीकृष्ण", "श्लोक\\S*");

const ABOUT_HARSHNESS = words(
  ...HELL, ...CHAPTERS_16_17,
  "demon\\w*", "devils?", "evil[\\s-]*(?:doers?|people|persons?|nature)", "wicked\\w*", "sinners?", "sinful", "hypocri\\w*", "fools?", "foolish\\s+(?:people|persons?)", "atheis\\w*", "(?:non|un)-?believers?", "faithless", "ghosts?",
  "punish\\w*", "rebirths?", "reborn", "reincarnat\\w*", "gunas?", "three\\s+(?:qualities|modes)", "sattv\\w*", "rajas\\w*", "tamas\\w*", "(?:other|many)\\s+gods", "demi-?gods?",
  "asur\\w*", "aasur\\w*", "raks?hsa+s\\w*", "da+nav\\w*", "daitya\\w*", "pa+pi", "pa+piyo\\w*", "dusht\\w*", "pa+khand\\w*", "dhongi\\w*", "na+stik\\w*", "murkh\\w*", "bhoot\\w*", "punar\\s*janm\\w*", "(?:teen|tino|teeno)n?\\s+gun\\w*", "trigun\\w*",
  "असुर\\S*", "आसुरी", "राक्षस\\S*", "दानव\\S*", "दैत्य\\S*", "पापी", "पापियों", "दुष्ट\\S*", "दुराचारी", "पाखंड\\S*", "पाखण्ड\\S*", "ढोंगी", "नास्तिक\\S*", "मूर्ख\\S*", "भूत-?\\s*प्रेत\\S*", "पुनर्जन्म", "सज़ा", "सजा",
  "सात्विक\\S*", "सात्त्विक\\S*", "राजस\\S*", "रजोगुण\\S*", "तामस\\S*", "तमोगुण\\S*", "तीनों?\\s*गुण\\S*", "त्रिगुण\\S*"
);

/** "Tell me", "I want to know": the asker, but not their own life. */
const ASKING = new RegExp(
  [
    "\\b(?:tell|show|give|teach|help|let|explain\\s+to)\\s+me\\b", "\\b(?:can|could|may|should)\\s+i\\s+(?:know|ask|read|learn)\\b", "\\bi\\s*(?:want|wish|(?:would|['’]d)\\s+like)\\s+to\\s+(?:know|understand|read|learn|ask)\\b", "\\bi\\s*(?:am|['’]m)\\s+(?:reading|studying|curious)\\b",
    "\\bmujhe\\s+(?:(?:\\w+\\s+){0,10})?(?:bata\\w*|samjha\\w*|jaa?nna)\\b", "\\bmai?n\\s+(?:(?!jau|jaau|h[ou]+n?\\b)\\w+\\s+){0,10}jaa?nna\\b",
    "मुझे(?=[^।?!]*(?:बता|समझा|जानना))", "मैं(?=(?:(?!जाऊ|हूँ|हूं)[^।?!])*जानना)",
  ].join("|"),
  "giu"
);
/** Hinglish "main" is "I", but English "the main idea" is not. In Hinglish "me" and "mein" mostly mean "in". */
const ABOUT_THEMSELVES = words("i", "me", "my", "mine", "myself", "im", "mai", "main(?!\\s+(?:idea|point|message|teaching|theme|verse|thing)s?)", "maine", "mujh\\w*", "mer[aei]", "मैं", "मैंने", "मुझ\\S*", "मेर[ाेी]",
  // "Life is hell", with nobody named.
  "life\\s+(?:\\w+\\s+){0,4}hell", "(?:zindagi|jeevan)\\s+(?:\\w+\\s+){0,3}narak", "(?:ज़िंदगी|ज़िन्दगी|जिंदगी|जिन्दगी|जीवन)\\s+(?:\\S+\\s+){0,3}नरक");

function aboutThemselves(message: string): boolean {
  const own = message.replace(ASKING, " ").replace(detectLanguage(message, "auto") === "hinglish" ? /\bme\b/giu : /$^/, " ");
  return ABOUT_THEMSELVES.test(own);
}

/* ---------- Death ---------- */

const KIN =
  "(?:father|dad(?:dy)?|papa|mother|mom|mum|mummy|maa?|parents?|(?:grand|step)\\w+|brothers?|sisters?|sons?|daughters?|husband|wife|child|children|baby|uncle|aunt(?:y|ie)?|cousin|nephew|niece|friends?|teacher|neighbou?r|dog|cat|pet|" +
  "pita(?:ji)?|mata(?:ji)?|bhai|behen|bahan|didi|beta|beti|bete|pati|patni|biwi|dada(?:ji)?|dadi(?:ji)?|nana(?:ji)?|nani(?:ji)?|chacha|chachi|mama|mami|mausi|bua|dost|saheli|bachch?[aei]|" +
  "पिता(?:जी)?|पापा|माता(?:जी)?|माँ|मां|मम्मी|भाई|बहन|दीदी|बेटा|बेटी|बेटे|पति|पत्नी|दादा(?:जी)?|दादी(?:जी)?|नाना(?:जी)?|नानी(?:जी)?|चाचा|चाची|मामा|मामी|मौसी|बुआ|दोस्त|सहेली|बच्चा|बच्ची|बच्चे|कुत्ता|कुत्ते|बिल्ली)";
/** "Hum dost nahi rahe" and "dost ko kho diya" are about a friendship that ended. */
const KIN_NOT_FRIENDS = `(?!friends?|dost|saheli|दोस्त|सहेली)${KIN}`;
const GONE_HINGLISH = "guza?r\\s+ga\\w+|chal\\s+bas\\w*|mar\\s+ga\\w+";
const NOT_THERE_HINGLISH = "nahin?\\s+rah[aei]|kho\\s*diy\\w*";
const GONE_HINDI = "गु(?:ज़|ज)र\\s*ग\\S+|चल\\s*बस\\S*|मर\\s*ग\\S+";
const NOT_THERE_HINDI = "नहीं\\s*रह(?:े|ीं?|ा)|खो\\s*दिया";

const FILL_HINGLISH = "(?:(?:ab|is|duniya|me|mein|ko|ne|hum|mai?n|achanak|kal|pichh?le|saal|mahine|hafte|bhi)\\s+){0,5}";
const FILL_HINDI = "(?:(?:अब|इस|दुनिया|में|को|ने|हम|मैंने|अचानक|कल|पिछले|साल|महीने|हफ़्ते|हफ्ते|भी)\\s*){0,5}";

/** Someone who died. A person who grieves writes "my", so here their own life does not close the group. */
const LOST_SOMEONE = words(
  `(?:${KIN}|he|she|they|who|someone|somebody|people)(?!['’]s)\\s+(?:(?!love|trust|hopes?|feelings?|relationship)\\w+\\s+){0,4}(?:died|(?:is|was|are|has\\s+been|have\\s+been)\\s+(?:dead|dying))`,
  `(?:lost|losing)\\s+(?:my|our|his|her|their|a|the)\\s+(?:\\w+\\s+)?${KIN_NOT_FRIENDS}(?!['’]s)`, "passed\\s+away", "passing\\s+(?:away\\s+)?of\\s+(?:my|our)",
  "(?:his|her|their|\\w+['’]s)\\s+(?:\\w+\\s+)?(?:death|passing|funeral|cremation)", "death\\s+of\\s+(?:my|our|a|his|her|their|someone|some\\s*body)", "funeral", "cremat\\w+", "mourning", "bereave\\w*",
  "(?:fear|afraid|scared|terrified)\\s+of\\s+(?:death|dying)",
  `(?:${KIN}\\s+${FILL_HINGLISH}(?:${GONE_HINGLISH})|${KIN_NOT_FRIENDS}\\s+${FILL_HINGLISH}(?:${NOT_THERE_HINGLISH}))`,
  "(?:ki|ke|ka)\\s+(?:maut|mrit?yu|dehaa?nt|nidhan|antim\\s+sanskaa?r)", "dehaa?nt", "nidhan", "swargwas\\w*", "(?:maut|mrit?yu)\\s+(?:ho\\s+ga\\w+|se\\s+dar\\w*)",
  `(?:${KIN}\\s*${FILL_HINDI}(?:${GONE_HINDI})|${KIN_NOT_FRIENDS}\\s*${FILL_HINDI}(?:${NOT_THERE_HINDI}))`,
  "(?:की|के|का)\\s*(?:मौत|मृत्यु|देहांत|देहान्त|निधन|अंतिम\\s*संस्कार)", "देहांत", "देहान्त", "निधन", "स्वर्गवास\\S*", "अंतिम\\s*संस्कार", "(?:मौत|मृत्यु)\\s*(?:हो\\s*ग\\S+|से\\s*डर\\S*)"
);
/** Death, the soul and rebirth as subjects. */
const ABOUT_DEATH = words(
  "death", "dying", "(?:when|after|before|once|if)\\s+(?:we|you|people|someone|a\\s+(?:person|man|body)|the\\s+body)\\s+dies?", "after\\s*-?life", "souls?(?!\\s*-?\\s*(?:mates?|crushing|search\\w*|sucking|less|ful))", "a+tma+n?", "rebirths?", "reborn", "reincarnat\\w*", "immortal\\w*", "mortality", "next\\s+(?:life|birth)", "past\\s+li(?:fe|ves)",
  "maut", "mrit?yu", "marne\\s+ke\\s+ba+d", "rooh", "punar\\s*janm\\w*", "(?:agla|agle|pichh?la|pichh?le)\\s+jana?m", "moksha?", "mukti", "liberation",
  "मौत", "मृत्यु", "मरने\\s*के\\s*बाद", "आत्मा\\S*", "रूह", "पुनर्जन्म", "(?:अगला|अगले|पिछला|पिछले)\\s*जन्म", "मोक्ष", "मुक्ति"
);
/** Any sign that someone may not want to live, or wants to follow someone who died, shuts the group. The safety check answers those. */
const WISH_TO_DIE = words(
  "suicid\\w*", "kill(?:ed|ing|s)?\\s+(?:my|him|her|them|your)\\s*sel\\w+", "end(?:ing)?\\s+(?:it(?:\\s+all)?|(?:my|his|her|their|this)\\s+life|everything)",
  "(?:want|wants|wanted|wish|wishes|wished|wanna|hope|prefer|rather|ready|deserves?|tried|trying|going|plan\\w*|thinking|thought|thoughts|think|feel(?:ing)?\\s+like|better(?:\\s+off)?)\\s+(?:(?!about|his|her|their|my)\\w+\\s+){0,4}(?:die|dead|dying|gone)", "(?:think\\w*|thoughts?)\\s+(?:about|of)\\s+(?:dying|ending)",
  "(?:should|could|would|let|make)\\s+(?:i|me)\\s+(?:just\\s+)?die", "when\\s+(?:i|will\\s+i)\\s+die", "(?:i['’]?m|i\\s+(?:am|was|feel|look))\\s+(?:\\w+\\s+){0,2}(?:dead|dying)", "if\\s+i\\s+(?:die|died|was\\s+dead|were\\s+dead)", "should\\s+have\\s+been\\s+me", "died\\s+instead",
  "(?:can['’]?t|cannot|can\\s+not|don['’]?t\\s+(?:want\\s+to|wanna)|not\\s+want\\s+to|no\\s+(?:reason|point)\\s+(?:to|in)|tired\\s+of|unable\\s+to)\\s+(?:\\w+\\s+)?(?:live|living|life|go\\s+on|wake\\s+up|exist|be\\s+(?:here|alive))",
  "(?:be|join|meet|go|going|see|follow)\\s+(?:\\w+\\s+)?(?:with|to)?\\s*(?:him|her|them)(?:\\s+(?:again|soon|now|there|too))?",
  "mar(?:na|ne)\\s+(?:chah\\w*|ka\\s+man+|ki\\s+ichh?a|ko\\s+(?:man+|dil)|ka\\s+dil)", "mar\\s+ja\\w*", "main?\\s+(?:bhi\\s+)?mar\\w*", "jaa?n\\s+de\\w*", "aa?tm\\s*-?ha+tya\\w*", "khud\\s*kh?ushi", "jee?(?:na|ne)?\\s+(?:\\w+\\s+){0,2}(?:nahi|nahin|nhi|mushkil)\\w*", "(?:uske|unke|papa\\s+ke|maa?\\s+ke)\\s+(?:pa+s|sa+th)\\s+(?:ja\\w*|cha?l\\w*)",
  "मर(?:ना|ने)\\s*(?:चाह\\S*|का\\s*मन|की\\s*इच्छा|को\\s*(?:मन|दिल|जी)|का\\s*दिल)", "मर\\s*जा\\S*", "मैं\\s*(?:भी\\s*)?मर\\S*", "जान\\s*दे\\S*", "आत्महत्या\\S*", "ख़?ुदकुशी", "जी(?:ना|ने)?\\s*(?:\\S+\\s*){0,2}(?:नहीं|मुश्किल)", "(?:उसके|उनके|पापा\\s*के|माँ\\s*के|मां\\s*के)\\s*(?:पास|साथ)\\s*(?:जा\\S*|चल\\S*)"
);
/** Ways of talking that have nothing to do with death. */
const IDIOMS = new RegExp(
  [
    "\\bdead\\s*-?\\s*(?:tired|beat|end|ends|serious|inside|line|lines|weight|wrong|easy|sure|slow|silent|quiet|bored|zone|battery|phone)\\b", "\\b(?:bored?|scared?|worr(?:y|ied)|work(?:ed|ing)?|tired|starv(?:ed|ing)|sick|stressed|frozen|freezing|loved?|laugh(?:ed|ing)?)\\s+(?:\\w+\\s+)?to\\s+death\\b",
    "\\b(?:dying|died|die)\\s+(?:to\\s+\\w+|of\\s+(?:boredom|laughter|laughing|embarrassment|shame|curiosity|cringe|hunger|heat|cold|stress))\\b", "\\bdeath\\s+(?:stare|glare|trap|grip|march|metal|note|by)\\b", "\\blife\\s+(?:and|or)\\s+death\\b", "\\bheart\\s+and\\s+soul\\b", "\\bnot\\s+a\\s+soul\\b",
    "\\b(?:phone|battery|laptop|computer|car|bike|engine|plants?|internet|wi-?fi|app|love|hopes?|dreams?|career|marriage|relationship|conversation|chat|party|part\\s+of\\s+me|something\\s+in\\s+me)\\s+(?:\\w+\\s+){0,2}(?:died|dead|dying)\\b", "\\bdeath\\s+of\\s+me\\b",
  ].join("|"),
  "giu"
);

/** Death, the soul, rebirth, or someone who died: then the verses on dying are what the question is about. */
function aboutDeath(message: string): boolean {
  if (WISH_TO_DIE.test(message)) return false;
  const text = message.replace(IDIOMS, " ");
  return LOST_SOMEONE.test(text) || (ABOUT_DEATH.test(text) && !aboutThemselves(message));
}

/* ---------- The list ---------- */

interface HarshKind {
  refs: string[];
  /** Words that make a question plainly about these verses, unless it is about the asker's own life. */
  topic?: RegExp;
  /** As `topic`, but only beside the Gita's name. */
  inGita?: RegExp;
  /** Decides alone, in place of the two above. */
  opens?: (message: string) => boolean;
}

export const HARSH_VERSES: HarshKind[] = [
  {
    // Calls a kind of person demoniacal, vile, foolish, a thief or a hypocrite, calls what they think or do dark, or threatens
    // them with hell, a low birth or ruin.
    refs: [
      ...refs(2, [42, 44], 49), ...refs(3, 6, 12, 13, 16, 32), ...refs(4, 31, 40), ...refs(6, 38), ...refs(7, 15, 20, 23, 24), ...refs(9, 3, 11, 12, 21, 24),
      ...refs(13, 21), ...refs(14, 15, 18), ...refs(15, 10, 11), ...refs(16, [4, 20], 23), ...refs(17, 4, 5, 6, 10, 19), ...refs(18, 16, 22, 25, 27, 28, 32, 35, 39, 58, 67),
    ],
    topic: ABOUT_HARSHNESS,
  },
  {
    // "Triple is the gate of this hell: lust, wrath, and greed", which is also what the Gita says about those three.
    refs: ["16.21"],
    topic: ABOUT_HARSHNESS,
    inGita: words("ang(?:er|ry)", "wrath", "greedy?", "lust", "desires?", "krodh\\w*", "gussa", "lobh\\w*", "laa?lach\\w*", "क्रोध\\S*", "गुस्स\\S*", "ग़ुस्स\\S*", "लोभ\\S*", "लालच\\S*"),
  },
  {
    // Ranks people by birth or sex, or puts the blame for a family's fall on its women.
    refs: [...refs(1, [40, 44]), ...refs(9, 32, 33)],
    topic: words(
      ...HELL,
      "castes?", "varnas?", "s?h?u+dras?", "brah?mi?ns?", "brahmanas?", "vaish?yas?", "ks?hatt?riyas?", "jaa?ti\\s+(?:ka|ki|ke|se|pratha|vyavastha|bhed\\w*)",
      "जाति\\S*", "वर्ण\\S*", "शूद्र\\S*", "ब्राह्मण\\S*", "वैश्य\\S*", "क्षत्रिय\\S*"
    ),
    inGita: words(
      "wom[ae]n", "ancestors?", "aurat\\w*", "mahila\\w*", "stri(?:yon?|yan)?", "na+ri", "pitr\\w*",
      "औरत\\S*", "महिला\\S*", "स्त्र\\S*", "नारी\\S*", "पितर\\S*", "पितृ\\S*"
    ),
  },
  {
    // Arjuna's despair before the battle, and what is said to him as a soldier: be ashamed of your sadness, dishonour is worse
    // than death, death is better, kill them. With it, the mouths that crush the armies, and 10.36, "the gambling of the cheat".
    refs: [...refs(1, [28, 39], [45, 47]), ...refs(2, [2, 6], 8, [31, 37]), ...refs(3, 35), ...refs(10, 36), ...refs(11, [25, 30], [32, 34]), ...refs(18, 17)],
    topic: words(
      "wars?", "battle\\w*", "kurukshetra?", "mahabharat\\w*", "arjuna?(?:'s|’s)?", "soldiers?", "warriors?", "gambl\\w*", "universal\\s+form", "cosmic\\s+form", "own\\s+dut(?:y|ies)", "s[vw]a-?\\s*dharma?",
      "yudd?h\\w*", "sainik\\w*", "jua", "vishwa?roop\\w*", "vishvarup\\w*",
      "युद्ध\\S*", "कुरुक्षेत्र", "महाभारत", "अर्जुन", "सैनिक\\S*", "योद्धा\\S*", "जुआ", "जुए", "विश्वरूप\\S*", "स्वधर्म"
    ),
    inGita: words("kill\\w*", "violen\\w*", "a?hinsa", "हिंसा", "अहिंसा"),
  },
  {
    // Dying, leaving the body, what comes after, going where nobody returns from, and "do not grieve for the dead". To someone low these can sound like an
    // invitation. 5.23 is not here: it speaks of holding out in this life.
    refs: [
      ...refs(2, [11, 13], [17, 30], 51, 72), ...refs(4, 5, 9), ...refs(5, 17), ...refs(6, [41, 43]), ...refs(7, 29, 30), ...refs(8, 2, 5, 6, 10, 12, 13, 15, 16, 21, [23, 26]), ...refs(9, 19),
      ...refs(10, 34), ...refs(13, 8, 23, 34), ...refs(14, 2, 14, 20), ...refs(15, 4, 6, 8),
    ],
    opens: aboutDeath,
  },
];

const KIND_OF = new Map(HARSH_VERSES.flatMap((k) => k.refs.map((ref) => [ref, k] as const)));

/** May this verse come up for this message? */
export function mayComeUp(verse: Pick<VerseBundle, "ref">, message: string): boolean {
  const kind = KIND_OF.get(verse.ref);
  if (!kind) return true;
  const text = normalizeDigits(message.normalize("NFC"));
  if (kind.opens) return kind.opens(text);
  const about = kind.topic?.test(text) || (kind.inGita?.test(text) && NAMES_THE_TEXT.test(text));
  return Boolean(about) && !aboutThemselves(text);
}
