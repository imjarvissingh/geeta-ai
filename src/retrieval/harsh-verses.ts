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
  `(?:lost|losing|loss\\s+of)\\s+(?:my|our|his|her|their|a|the)\\s+(?:\\w+\\s+)?${KIN_NOT_FRIENDS}(?!['’]s)`, "passed\\s+away", "passing\\s+(?:away\\s+)?of\\s+(?:my|our)",
  "(?:his|her|their|\\w+['’]s)\\s+(?:\\w+\\s+)?(?:death|passing|funeral|cremation)", "death\\s+of\\s+(?:my|our|a|his|her|their|someone|some\\s*body)", "funeral", "cremat\\w+", "mourning", "bereave\\w*",
  "(?:fear|afraid|scared|terrified)\\s+of\\s+(?:death|dying)",
  `(?:${KIN}\\s+${FILL_HINGLISH}(?:${GONE_HINGLISH})|${KIN_NOT_FRIENDS}\\s+${FILL_HINGLISH}(?:${NOT_THERE_HINGLISH}))`,
  "(?:ki|ke|ka)\\s+(?:maut|mrit?yu|dehaa?nt|nidhan|antim\\s+sanskaa?r)", "dehaa?nt", "nidhan", "swargwas\\w*", "(?:maut|mrit?yu)\\s+(?:ho\\s+ga\\w+|se\\s+dar\\w*)",
  `(?:${KIN}\\s*${FILL_HINDI}(?:${GONE_HINDI})|${KIN_NOT_FRIENDS}\\s*${FILL_HINDI}(?:${NOT_THERE_HINDI}))`,
  "(?:की|के|का)\\s*(?:मौत|मृत्यु|देहांत|देहान्त|निधन|अंतिम\\s*संस्कार)", "देहांत", "देहान्त", "निधन", "स्वर्गवास\\S*", "अंतिम\\s*संस्कार", "(?:मौत|मृत्यु)\\s*(?:हो\\s*ग\\S+|से\\s*डर\\S*)"
);
/** Death, the soul and rebirth as subjects. */
const ABOUT_DEATH = words(
  "death", "dying", "(?:when|after|before|once|if|why\\s+do(?:es)?|must)\\s+(?:we|you|people|someone|a\\s+(?:person|man|body)|the\\s+body)\\s+(?:have\\s+to\\s+)?dies?", "after\\s*-?life", "souls?(?!\\s*-?\\s*(?:mates?|crushing|search\\w*|sucking|less|ful))", "a+tma+n?", "rebirths?", "reborn", "reincarnat\\w*", "immortal\\w*", "mortality", "next\\s+(?:life|birth)", "past\\s+li(?:fe|ves)",
  "maut", "mrit?yu", "marne\\s+ke\\s+ba+d", "rooh", "punar\\s*janm\\w*", "(?:agla|agle|pichh?la|pichh?le)\\s+jana?m", "moksha?", "mukti", "liberation",
  "मौत", "मृत्यु", "मरने\\s*के\\s*बाद", "आत्मा\\S*", "रूह", "पुनर्जन्म", "(?:अगला|अगले|पिछला|पिछले)\\s*जन्म", "मोक्ष", "मुक्ति"
);
/*
 * Listing the ways to hint at a wish to die failed: of 34 new hints, 28 got through ("papa died, can I come too"). So it is
 * the other way round. These verses come up only when every word of the message is on a short list of plain ones. A word
 * nobody thought of shuts them, and the cost is one verse less.
 */
const wordList = (...lines: string[]) => new Set(lines.join(" ").split(/\s+/).map(plainWord));
/** One spelling for ज़ and ज, ँ and ं. */
function plainWord(word: string): string {
  return word.toLowerCase().normalize("NFC").replace(/\u093c/g, "").replace(/\u0901/g, "\u0902").replace(/['’]s$/, "").replace(/[’]/g, "'");
}
const isKin = new RegExp(`^${KIN}s?$`.normalize("NFC"), "iu");

const NEUTRAL = wordList(
  "a an the and of to in on at from by about is are was were has have had been do does did it its this that what who which please",
  "gita geeta bhagavad bhagwat bhagavadgita krishna shri lord verse verses shlok shloka shlokas chapter say says said tell explain teach teaches",
  "hai hain tha thi the ka ke ki ko me mein se ne aur kya kaun ye yeh wo woh ji jee kehti kehta kehte kahti kahta bataya batati batate likha bare baare batao bataiye bataye samjhao samjhaiye mujhe",
  "है हैं था थी थे का के की को में से ने और क्या कौन यह वह ये वे जी गीता श्रीमद्भगवद्गीता कृष्ण श्रीकृष्ण श्लोक अध्याय कहती कहता कहते बताया बताती बताते लिखा बारे बताओ बताइए बताएं समझाओ समझाइए मुझे",
);
/** A question about death, the soul or rebirth. No "how", "if", "better", "again", "when will" or anything about living. */
const STUDY = wordList(
  "where when why after before between or there us we you people person everyone everybody someone humans man animals children one our",
  "soul souls atma atman aatma spirit mind body death die dies dying born birth rebirth rebirths reborn reincarnation reincarnated afterlife immortal immortality eternal mortality karma",
  "mean means meaning definition concept idea describe describes happens happen go goes take takes new another real true exist exists same different difference gender hindu hinduism hindus religion believe",
  "kahan kaha kyu kyun kyon kaunsa hota hoti hote ho baad ba'ad pehle ya hum log logon insaan manushya janwar sab arth matlab fark farq antar paramatma mann mrityu mrutyu maut marne marte punarjanm punarjanam janm janam agla agle pichla pichle sharir shareer jati jata jaati jaata jate leti leta naya nayi amar sach rooh",
  "कहाँ क्यों कौनसा कौन-सा सा होता होती होते हो बाद पहले या हम लोग लोगों इंसान इन्सान मनुष्य जानवर सब अर्थ मतलब फर्क अंतर अन्तर आत्मा आत्माएँ परमात्मा मन मृत्यु मौत मरने मरते पुनर्जन्म जन्म अगला अगले पिछला पिछले शरीर जाती जाता जाते लेती लेता नया नई अमर सच सत्य रूह कर्म धर्म",
);
const QUESTION = wordList("what where why who which is are do does did explain tell describe meaning", "kya kahan kaha kyu kyun kyon kaun kaunsa batao bataiye samjhao samjhaiye matlab arth", "क्या कहाँ क्यों कौन कौनसा कौन-सा बताओ बताइए बताएं समझाओ समझाइए अर्थ मतलब");
/** Someone who died, when and how, and plain grief. No "too", "wish", "want", "with", "without", "left", "done" or "first". */
const GRIEF = wordList(
  "i i'm im my our we he she him her his they their them am but so very much still really just since when how for because after",
  "died dead dying passed passing away death lost losing loss gone funeral cremation cremated mourning bereaved buried",
  "last this week weeks month months year years day days night morning evening ago yesterday today recently suddenly sudden earlier back every",
  "january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday",
  "cancer covid corona accident road heart attack stroke illness ill sick long disease hospital sleep old age surgery kidney",
  "miss missing cry crying cries sad sadness grief grieving remember remembering memories hurts heartbroken stop believe best dear beloved little only young elder younger family house home",
  "afraid scared fear terrified cope accept comfort help talk",
  "mera meri mere main maine hum hamare hamara hamari unka unki unke uska uski uske ab abhi kal aaj parso raat subah din hafte mahine saal pehle pichhle pichle is us bahut achanak ho hua hui hue",
  "guzar gujar guzr gaya gaye gayi gye gyi chal base basi basa mar nahi nahin rahe rahi raha is duniya kho diya dehant dehaant nidhan swargwas swargwasi maut mrityu antim sanskar yaad aati aata aate rona rote roti rota rukta dukh dukhi udaas dard dar lagta lagti bimari beemari accident",
  "मेरा मेरी मेरे मैं मैंने हम हमारे हमारा हमारी उनका उनकी उनके उसका उसकी उसके अब अभी कल आज परसों रात सुबह दिन हफ्ते महीने साल पहले पिछले इस उस बहुत अचानक हो हुआ हुई हुए",
  "गुजर गया गए गई गईं गये गयी चल बसे बसी बसीं बसा मर नहीं रहे रही रहीं रहा दुनिया खो दिया देहांत देहान्त निधन स्वर्गवास मौत मृत्यु अंतिम संस्कार याद आती आता आते रोना रोते रोती रोता रुकता दुख दुखी उदास दर्द डर लगता लगती बीमारी कैंसर कोविड एक्सीडेंट हादसे",
);
/** "I died", "papa guzar gaye, ab main": their own death, not a loss. */
const OWN_DEATH = words(
  "i(?:['’]?m)?\\s+(?:\\w+\\s+){0,2}(?:die|died|dead|dying|gone|passing)", "(?:main?|hum)\\s+(?:\\w+\\s+)?(?:mar|gu[zj]a?r|chal)\\w*", "(?:मैं|हम)\\s+(?:\\S+\\s+)?(?:मर|गु(?:ज़|ज)र|चल)\\S*",
  "(?:i|me|main?|mer[ai]|मैं|मेर[ाी])[\\s.!?।]*$"
);

/** Phrases whose single words are not plain on their own: "live with the loss" is, "live" is not. */
const PLAIN_PHRASES: Array<[RegExp, string]> = [
  [/\blife\s+after\s+(?:death|dying)\b/giu, "afterlife"],
  [/\b(?:next|past|previous)\s+(?:life|lives)\b/giu, "rebirth"],
  [/\bcan(?:['’]?t|not)\s+(?:stop|believe|accept|sleep)\b/giu, "accept"],
  [/\b(?:cope|deal|live)\s+with\s+(?=(?:the|this|his|her|losing|my\s+\w+(?:['’]s)?)\s+(?:sudden\s+)?(?:\w+\s+)?(?:death|loss|grief|passing)\b)/giu, "cope "],
  [/\b(hai|hain|hota|hoti|hote)\s+to\b/giu, "$1 then"],
];

/** Death, the soul, rebirth, or someone who died: then the verses on dying are what the question is about. */
function aboutDeath(message: string): boolean {
  let text = message.replace(ASKING, (asked) => (/^[a-z]/i.test(asked) && !/^(?:mujhe|mai?n)\b/i.test(asked) ? " tell " : asked));
  for (const [phrase, plain] of PLAIN_PHRASES) text = text.replace(phrase, plain);
  const said = text.split(/[^\p{L}\p{M}\p{N}'’-]+/u).filter((w) => /\p{L}/u.test(w)).map(plainWord);
  const allIn = (...lists: Set<string>[]) => said.every((w) => lists.some((l) => l.has(w)) || (lists.includes(GRIEF) && isKin.test(w)));
  if (LOST_SOMEONE.test(message)) return allIn(NEUTRAL, GRIEF) && !OWN_DEATH.test(message);
  return ABOUT_DEATH.test(message) && !aboutThemselves(message) && said.some((w) => QUESTION.has(w)) && allIn(NEUTRAL, STUDY);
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
