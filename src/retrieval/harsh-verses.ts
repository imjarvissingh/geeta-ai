// Geeta AI — verses that never come up by themselves for an everyday question (ADR-032).
// Someone who writes "I get angry over small things" must not be handed "these ruined selves" as the Gita's reply.
// Every one of the 701 verses was read for this list. Nothing is hidden: each still opens by its number, in Read, in
// Search, and for a question that is plainly about it.
import { detectLanguage, normalizeDigits } from "../shared/language.js";
import type { VerseBundle } from "../shared/types.js";

function refs(chapter: number, ...verses: (number | [from: number, to: number])[]): string[] {
  return verses.flatMap((v) => (typeof v === "number" ? [v] : Array.from({ length: v[1] - v[0] + 1 }, (_, i) => v[0] + i))).map((v) => `${chapter}.${v}`);
}

/** Word match that also works next to Devanagari, where \b does not. */
const words = (...alternatives: string[]) => new RegExp(`(?<![\\p{L}\\p{M}\\d])(?:${alternatives.join("|")})(?![\\p{L}\\p{M}\\d])`, "iu");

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

/** Each kind of verse, and the words that make a question plainly about it. `inGita` counts only beside the Gita's name. */
export const HARSH_VERSES: { refs: string[]; topic: RegExp; inGita?: RegExp }[] = [
  {
    // Calls a kind of person demoniacal, vile, foolish, a thief or a hypocrite, calls what they think or do dark, or threatens
    // them with hell, a low birth or ruin.
    refs: [
      ...refs(2, [42, 44], 49), ...refs(3, 6, 12, 13, 16, 32), ...refs(4, 31, 40), ...refs(7, 15, 20, 23, 24), ...refs(9, 3, 11, 12, 21, 24),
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
    // Spoken to a soldier: be ashamed of your sadness, dishonour is worse than death, death is better, kill them. With it, the mouths
    // that crush the armies, and 10.36, "I am the gambling of the cheat".
    refs: [...refs(1, 46), ...refs(2, 2, 3, [31, 37]), ...refs(3, 35), ...refs(10, 36), ...refs(11, [25, 30], [32, 34]), ...refs(18, 17)],
    topic: words(
      "wars?", "battle\\w*", "kurukshetra?", "mahabharat\\w*", "arjuna?(?:'s|’s)?", "soldiers?", "warriors?", "gambl\\w*", "universal\\s+form", "cosmic\\s+form", "own\\s+dut(?:y|ies)", "s[vw]a-?\\s*dharma?",
      "yudd?h\\w*", "sainik\\w*", "jua", "vishwa?roop\\w*", "vishvarup\\w*",
      "युद्ध\\S*", "कुरुक्षेत्र", "महाभारत", "अर्जुन", "सैनिक\\S*", "योद्धा\\S*", "जुआ", "जुए", "विश्वरूप\\S*", "स्वधर्म"
    ),
    inGita: words("kill\\w*", "violen\\w*", "a?hinsa", "हिंसा", "अहिंसा"),
  },
];

const KIND_OF = new Map(HARSH_VERSES.flatMap((k) => k.refs.map((ref) => [ref, k] as const)));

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

/** May this verse come up for this message? A question in one's own life never brings one up, whatever words it holds. */
export function mayComeUp(verse: Pick<VerseBundle, "ref">, message: string): boolean {
  const kind = KIND_OF.get(verse.ref);
  if (!kind) return true;
  const text = normalizeDigits(message);
  const own = text.replace(ASKING, " ").replace(detectLanguage(message, "auto") === "hinglish" ? /\bme\b/giu : /$^/, " ");
  const about = kind.topic.test(text) || (kind.inGita?.test(text) && NAMES_THE_TEXT.test(text));
  return Boolean(about) && !ABOUT_THEMSELVES.test(own);
}
