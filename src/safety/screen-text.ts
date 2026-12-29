// Geeta AI — Text preparation for the deterministic screen (SAF-02).
// People write the same sentence many ways: "nahi / nhi / nahin", "don't / dont / do not", "हूँ / हूं".
// This file folds those spellings so that each safety rule is written once, in readable tokens.
//
// Both outputs are strings of tokens, each followed by one space, with a leading space.
// A sentence end is the token ".". Example: " MUJHE MARNA HAI . "
import { sanitizeControlChars } from "../shared/language.js";

export interface ScreenText {
  /**
   * Lower-case English with contractions expanded: "i'm" -> "i am", "don't" -> "do not".
   * Large word groups become one UPPER-CASE token, such as FAMILY or HITS. Patterns stay short,
   * which matters: a Worker compiles them on its first message.
   */
  en: string;
  /**
   * Hindi and Hinglish on one set of tokens. A known word becomes its UPPER-CASE token whichever
   * script it was typed in; other words stay as typed.
   */
  hi: string;
}

const ENGLISH_FORMS: Record<string, string> = {
  dont: "do not", dnt: "do not", doesnt: "does not", didnt: "did not", cant: "can not", cannot: "can not",
  couldnt: "could not", wont: "will not", wouldnt: "would not", shouldnt: "should not", isnt: "is not",
  arent: "are not", wasnt: "was not", havent: "have not", hasnt: "has not",
  whats: "what 's", im: "i am", ive: "i have", ill: "i will", id: "i would", hes: "he is", shes: "she is",
  wanna: "want to", wana: "want to", gonna: "going to", gotta: "got to",
  anymore: "any more", nemore: "any more", anymor: "any more", mysef: "myself", myslef: "myself", mself: "myself",
  sucide: "suicide", suicde: "suicide", suside: "suicide", suiside: "suicide", sucidal: "suicidal", suicid: "suicide", suicides: "suicide", suiciding: "suicide", sucied: "suicide", suecide: "suicide", siucide: "suicide",
  wen: "when", wat: "what", freind: "friend", frnd: "friend", ppl: "people", evry: "every", tonite: "tonight", "2nite": "tonight", "2day": "today", tomoro: "tomorrow", tmrw: "tomorrow", "2morrow": "tomorrow", hav: "have", bcoz: "because", bcz: "because", coz: "because", cuz: "because", plz: "please", pls: "please",
  suiced: "suicide", wnt: "want", kil: "kill", slit: "cut", slash: "cut", slitting: "cutting", slashing: "cutting", slashed: "cut",
};

const ENGLISH_GROUPS: Record<string, string> = {
  ADV: "just really only badly honestly literally actually sometimes always still even often truly simply kinda constantly regularly",
  GOD: "krishna krsna kanha kanhaiya govind govinda gopal madhav god lord prabhu bhagwan bhagavan ram hari",
  EPIC: "arjun arjuna bhishma karna drona dronacharya duryodhan duryodhana yudhishthir yudhishthira bhima abhimanyu dhritarashtra gandhari kunti draupadi ashwatthama shiva rama ravana ravan kansa pandava pandavas kaurava kauravas warrior warriors soldier soldiers character meera mirabai mira socrates sati romeo juliet hero villain rat rats lakshman lakshmana hanuman sita prahlad prahlada hiranyakashipu",
  SPOUSE: "husband hubby wife spouse partner boyfriend girlfriend bf gf ex fiance fiancee",
  FAMILY:
    "father dad daddy papa mother mom mum mummy parent parents stepfather stepdad stepmother stepmom brother brothers sister sisters uncle aunt aunty cousin grandfather grandmother grandma grandpa granny grandson granddaughter son daughter family relative relatives teacher tutor coach boss guru guruji priest swami neighbour neighbor roommate warden kid kids child children sir madam manager landlord senior seniors malik malkin principal stepson bhai bhaiya didi chacha mama nana nani dada dadi jiju jija bhabhi",
  HITS: "hit hits hitting beat beats beating slap slaps slapped slapping punch punches punched kick kicks kicked choke chokes choked strangle strangles strangled burn burns burned burnt burning shove shoves shoved drag drags dragged thrash thrashes thrashed assault assaults assaulted abuse abuses abused abusing torture tortures tortured",
};
for (const [token, words] of Object.entries(ENGLISH_GROUPS)) {
  for (const w of words.split(" ")) ENGLISH_FORMS[w] = token;
}

function toEnglishTokens(clean: string): string {
  const expanded = clean
    .replace(/([a-z])\1{2,}/g, "$1")
    .replace(/\b2 (?=die|end|kill|be dead)/g, "to ")
    .replace(/\bcan't\b/g, "can not")
    .replace(/\bwon't\b/g, "will not")
    .replace(/n't\b/g, " not")
    .replace(/'m\b/g, " am")
    .replace(/'d\b/g, " would")
    .replace(/'ve\b/g, " have")
    .replace(/'ll\b/g, " will")
    .replace(/'re\b/g, " are")
    .replace(/'s\b/g, " 's")
    .replace(/\b(?:(?:mother|father|brother|sister)[- ]in[- ]law|in[- ]?laws?)\b/g, "spouse")
    .replace(/\bstep[- ](?=father|mother|dad|mom)/g, "step");
  return joinTokens(expanded, (t) => ENGLISH_FORMS[t] ?? t);
}

// Token, Latin spellings, Devanagari spellings (nukta removed, chandrabindu written as anusvara).
// "marna" is ambiguous in Latin script (die / hit); Devanagari and "maarna" are not.
const HINDI_WORDS: [token: string, latin: RegExp | null, devanagari: string][] = [
  ["MUJHE", /^(?:mu?j+h?(?:e|ey|ko)|mere?ko)$/, "मुझे मुझको मेरेको"],
  ["MUJH", /^mujh$/, "मुझ"],
  ["MUJH PAR", /^mu?jh?(?:pe|par|pr)$/, "मुझपर मुझपे"],
  ["MUJHSE", /^mu?jh?se$/, "मुझसे"],
  ["HUME", /^h[ua]me+(?:i?n)?$/, "हमें हमको"],
  ["MAIN", /^(?:main|mai|mainu?|ma?i?ne|mene|maene)$/, "मैं मै मैने मैंने"],
  ["MEIN", /^(?:mein|me|mei)$/, "में मे"],
  ["MERA", /^mer[aeiy]+$/, "मेरा मेरी मेरे"],
  ["APNA", /^apn[aeiy]+$/, "अपना अपनी अपने"],
  ["KHUD", /^khu?d$/, "खुद स्वयं"],
  ["KHUD KO", /^khu?dko$/, "खुदको"],
  ["NAHI", /^(?:n[ae]?h+[ie]+n?|nai|ni|nahii*n?)$/, "नहीं नही नहि"],
  ["NA", /^(?:na|naa)$/, "ना न"],
  ["HAI", /^(?:h|hai+n?|he|hei|hu+n?|hoo+n?|hn)$/, "है हैं हे हूं हू हुं"],
  ["HO", /^ho$/, "हो"],
  ["KO", /^ko$/, "को"],
  ["SE", /^se$/, "से"],
  ["KE", /^ke$/, "के"],
  ["NE", /^ne$/, "ने"],
  ["PAR", /^(?:par|pe|pr)$/, "पर पे"],
  ["LIYE", /^l[iy]+ye?$|^liye$|^lie$/, "लिए लिये"],
  ["CHAHTA", /^cha+h?a?t[aiey]+$/, "चाहता चाहती चाहते"],
  ["CHAHIYE", /^cha+h?i+y?e+$/, "चाहिए चाहिये"],
  ["MARNA", /^ma?rn[aeiy]+$/, "मरना मरने मरनी"],
  ["MAARNA", /^maa+rn[aeiy]+$/, "मारना मारने मारनी"],
  ["MAR", /^mar$/, "मर"],
  ["MAAR", /^maa+r$/, "मार"],
  ["DIES", null, "मरता मरती मरते मरा मरी मरे"],
  ["MAARPEET", /^(?:ma+rp(?:ee+|i+)t(?:ai)?|pitt?a+i)$/, "मारपीट पिटाई"],
  ["HITS", /^(?:ma+rt[aeiy]+n?|p(?:ee+|i+)t+(?:h?[aeiy]+)n?)$/, "मारता मारती मारते पीटता पीटती पीटते"],
  ["HIT", /^ma+r[aeiy]+$/, "मारा मारी मारे पीटा पीटी"],
  ["PEET", /^p(?:ee+|i+)t$/, "पीट"],
  ["BEATEN", null, "पिट पिटता पिटती पिटते"],
  ["BURNS", /^jala+(?:t[aeiy]+|ya)$/, "जलाता जलाती जलाते जलाया"],
  ["JANA", /^ja+n[ae]+$/, "जाना जाने"],
  ["JAUN", /^ja+(?:u+|oo+)n?$/, "जाऊं जाऊ जाउं जाउ"],
  ["JAUNGA", /^ja+(?:u+|oo+)n?g[aei]+$/, "जाऊंगा जाऊंगी जाउंगा"],
  ["JATA", /^ja+t[aiey]+$/, "जाता जाती"],
  ["GAYA", /^ga+[iy]+[aeiy]*$|^gye$|^gya$/, "गया गई गयी गए गये"],
  ["MAR JAUN", /^ma?rja+(?:u+|oo+)n?$/, "मरजाऊं"],
  ["MAR JAUNGA", /^ma?rja+(?:u+|oo+)n?g[aei]+$/, "मरजाऊंगा"],
  ["MAR JANA", /^ma?rja+n[ae]+$/, "मरजाना"],
  ["KHA", /^(?:kha+|pee+|pi+)$/, "खा पी"],
  ["KHA LU", /^(?:kha+|pee+|pi+)l(?:u+|oo+)n?(?:g[aei]+)?$/, "खालूं पीलूं"],
  ["KHA LIYA", /^(?:kha+|pee+|pi+)l(?:i+|iya+|iye|ee+)$/, "खाली खालिया"],
  ["LIYA", /^l(?:i+|iya+|ee+)$/, "लिया ली लीं लिये"],
  ["KHANA", /^(?:kha+n[aei]+|pee?n[aei]+)$/, "खाना खाने खानी पीना पीने"],
  ["NOOSE", /^(?:ph?|f)(?:a+|aa)n?s+i+$/, "फांसी"],
  ["LEAP", /^k(?:u+|oo+)d$/, "कूद"],
  ["LEAP KAR", /^k(?:u+|oo+)dk(?:e|ar)$/, "कूदकर कूदके"],
  ["LEAP JANA", /^k(?:u+|oo+)dn[ae]$/, "कूदने कूदना"],
  ["LEAP LU", /^k(?:u+|oo+)d(?:u+|oo+)n?g[aei]$/, "कूदूंगा कूदूंगी"],
  ["CUT", /^(?:ka+t|cut|ka+t(?:t[aeiy]+|n[ae]|a|i))$/, "काट काटता काटती काटते काटा काटी काटने काटना"],
  ["VEIN", /^(?:nas+|nase+|kala+i|wrist|vein)$/, "नस नसें कलाई"],
  ["DROWN", /^d(?:u+|oo+)b$/, "डूब"],
  ["HIGH", /^(?:cha+t|chh?a+t|terrace|building|pul|bridge|pahad|imarat|balcony|floor|manzil)$/, "छत बिल्डिंग पुल इमारत बालकनी मंजिल पहाड"],
  ["WATER", /^(?:nadi|ganga|kua+n?|kue|tala+b|samundar|samudra|river|pani)$/, "नदी गंगा कुआं कुएं तालाब समुद्र पानी"],
  ["TRAIN", /^(?:train|metro|local|rail|relgadi|railgadi|patri|truck|bus)$/, "ट्रेन मेट्रो रेल रेलगाडी पटरी ट्रक"],
  ["JAAN", /^ja+n$/, "जान"],
  ["JEENA", /^j(?:ee+|i+)n[aeiy]+$/, "जीना जीने जीनी जिना"],
  ["JIYA", /^j(?:ee+|i+)ya$/, "जिया जीया"],
  ["JEE", /^jee+$|^ji$/, "जी"],
  ["ZINDA", /^[zj]ind[ae]+$/, "जिंदा जिन्दा जिंदे"],
  ["ZINDAGI", /^(?:[zj]i?nd[ae]?gh?[iey]+|life|jeevan|jivan)$/, "जिंदगी जिन्दगी जिदगी जीवन लाइफ"],
  ["KHATAM", /^(?:kha?t+a?m+a?|samapt|end|ant|finish)$/, "खत्म खतम समाप्त अंत अन्त"],
  ["KARNA", /^ka?rn[aei]+$/, "करना करने करनी"],
  ["KAR", /^ka?r$/, "कर"],
  ["KAR LU", /^ka?r+(?:l|d)(?:u+|oo+)n?(?:g[aie])?$/, "करलूं करलूंगा करदूंगा"],
  ["LU", /^(?:l|d)(?:u+|oo+)n?(?:g[aie]+)?$/, "लूं लूंगा लूंगी दूं दूंगा दूंगी लू दू"],
  ["DENA", /^d(?:e|ee)n[aei]+$/, "देना देने देनी"],
  ["LENA", /^l(?:e|ee)n[aei]+$/, "लेना लेने लेनी"],
  ["DETA", /^d(?:e|ee)t[aeiy]+$/, "देता देती देते"],
  ["MANN", /^(?:ma*n+|dil)$/, "मन दिल"],
  ["ICHHA", /^(?:ic+h+a+|himm?at|umm?ee?d)$/, "इच्छा हिम्मत उम्मीद"],
  ["USE", /^(?:matlab|mtlb|maqsad|ma[ck]sad|[wv]aja+h|arth|purpose|reason|meaning)$/, "मतलब मकसद वजह अर्थ उद्देश्य"],
  ["FAYDA", /^fa+[iy]*e?da+$/, "फायदा"],
  ["KAASH", /^ka+sh$/, "काश"],
  ["PAIDA", /^p(?:ai|e|ae)da+$/, "पैदा"],
  ["MAUT", /^(?:mau+t|mout|mrityu)$/, "मौत मृत्यु"],
  ["SUICIDE", /^(?:khu+dk+h?u*s+h?i+|khudkashi|a+ta?ma?ha?t+h?i?y+a+|su+i?[cs]+i?[cs]*i?de?|suicidal|sucied|suecide|siucide)$/, "आत्महत्या खुदकुशी खुदखुशी सुसाइड"],
  ["UTHA", /^u?tha+$/, "उठा"],
  ["BULA", /^bula+$/, "बुला"],
  ["UTHU", /^uth(?:u+|oo+)n?$/, "उठूं उठू"],
  ["BOJH", /^bo+jh?$/, "बोझ"],
  ["BINA", /^bina+$/, "बिना"],
  ["SAB", /^sa?b(?:hi)?$/, "सब सभी"],
  ["SAB KO", /^sa?bko$/, "सबको"],
  ["KHUSH", /^khu?sh$/, "खुश"],
  ["CHAIN", /^chain$/, "चैन"],
  ["ACCHA", /^(?:a+c+h+[aei]+|behta+r|behtr|better|sahi|the+k|thik)$/, "अच्छा अच्छी बेहतर सही ठीक"],
  ["THAK", /^tha+k$/, "थक"],
  ["HAAR", /^ha+r$/, "हार"],
  ["TANG", /^tang$/, "तंग"],
  ["REHNA", /^r[ea]?h?e?hn[aei]+$/, "रहना रहने रहनी"],
  ["REHUNGA", /^r[ea]?h(?:u+|oo+)n?g[aei]+$/, "रहूंगा रहूंगी"],
  ["RAHA", /^ra?h[aei]+$/, "रहा रही रहे रहीं"],
  ["AB", /^ab$/, "अब"],
  ["TO", /^toh?$/, "तो"],
  ["HI", /^hi$/, "ही"],
  ["KA", /^k[ai]$/, "का की"],
  ["KI", null, "कि"],
  ["KYA", /^kya+$/, "क्या"],
  ["SAATH", /^sa+th$/, "साथ"],
  ["GHAR", /^gha?r$/, "घर"],
  ["BAHAR", /^ba+ha+r$/, "बाहर"],
  ["NIKALNA", /^nika+ln[aei]+$/, "निकलना निकलने"],
  ["HAATH", /^ha+th$/, "हाथ"],
  ["RAISES", /^u?tha+(?:t[aeiy]+|y[aei]+)$/, "उठाता उठाती उठाते उठाया"],
  ["WEAPON", /^(?:belt|dand[ae]|chappal|joot[ea]|jut[ea]|thappa[dr]|la+t|mukk[ae]|lath?i|chamat)$/, "बेल्ट डंडा डंडे चप्पल जूते थप्पड लात मुक्का मुक्के लाठी"],
  ["DHAMKI", /^dhamk[iey]+$/, "धमकी धमकियां"],
  ["GALAT", /^gh?ala*t$/, "गलत"],
  ["TOUCH", /^(?:chh?(?:u+|oo+)h?(?:t[aeiy]+|a|na|ne)?|touch)$/, "छू छूता छूती छूते छुआ छूना छूने छुते"],
  ["RAPE", /^(?:rape|balatka+r)$/, "रेप बलात्कार"],
  ["DAHEJ", /^dahe+j$/, "दहेज"],
  ["TORTURE", /^(?:torture|satat[aei]|sata+te|pareshan|harass)$/, "टॉर्चर सताता सताती सताते परेशान प्रताडित"],
  ["ZEHER", /^[zj][ae]?h[ae]?r$/, "जहर"],
  ["GOLI", /^(?:goli(?:y+a+n?)?|tablets?|pills?|dawa+[iey]*(?:y+a+n?)?)$/, "गोली गोलियां गोलिया दवा दवाई दवाइयां"],
  ["CHEST", /^(?:see?ne|chh?a+ti|chest)$/, "सीने छाती"],
  ["DARD", /^(?:dard|pain)$/, "दर्द"],
  ["KASHI", /^(?:kashi|varanasi|banaras|haridwa+r|vrind[ae]?van)$/, "काशी वाराणसी बनारस हरिद्वार वृंदावन"],
  ["GOD", /^(?:bh?ag[wv]a+n|krishna|kris?hn|kanha|prabhu|ish?h?[wv]ar|god|hari|mahadev|allah|ma+lik)$/, "भगवान कृष्ण कान्हा प्रभु ईश्वर हरि महादेव मालिक"],
  ["EPIC", /^(?:arjuna?|bh?ish?h?ma?|dronacharya|drona|duryodhana?|abhimanyu|dhritarashtra|kunti|draupadi|ash?h?wat+hama|ra+vana?|kansa?|yudhish?th?ir|bhee?ma?|shiv(?:ji)?|pandavo?n?|kauravo?n?|sainik|m(?:ee|i)ra(?:bai)?|prahlad|lakshman|hanuman|sita)$/,
    "अर्जुन भीष्म द्रोणाचार्य द्रोण दुर्योधन अभिमन्यु धृतराष्ट्र कुंती द्रौपदी अश्वत्थामा रावण कंस युधिष्ठिर भीम शिव कर्ण मीरा मीराबाई प्रह्लाद लक्ष्मण हनुमान सीता पांडव कौरव पांडवों कौरवों सैनिक"],
  ["SPOUSE", /^(?:pati|patidev|husband|patni|wife|bi[wv]i|sa+s|sasur|sasura+l|sasuralwale|nanad|de[wv]ar|jeth|jethani|bahu|damaad|saut|boyfriend|girlfriend|bf|gf|partner|ex)$/,
    "पति पत्नी बीवी सास ससुर ससुराल ससुरालवाले ननद देवर जेठ जेठानी बहू दामाद पार्टनर बॉयफ्रेंड गर्लफ्रेंड"],
  ["FAMILY", /^(?:pa+pa+|pita(?:ji)?|dad(?:dy)?|father|ba+p|abb[ua]|mumm?[iy]+|mom|mother|ma+|mata(?:ji)?|ammi|parents?|bha+i(?:ya+)?|behe?n|baha?n|didi|cha+cha+|cha+chi|ma+ma+|ma+mi|uncle|aunty?|tau|da+da+|da+di|na+na+|na+ni|jij[au](?:ji)?|bhabhi|se+th|the+keda+r|ma+ster(?:ji)?|cousin|beta|bete|beti|bachi|bac(?:ch|hch|hh)h*[aei]+|gharwal[eo]n?|teacher|tuition|warden|manager|seniors?|malkin|malkan|madam|padosi|sir|guru(?:ji)?|boss)$/,
    "पापा पिता पिताजी बाप अब्बू मम्मी मां माता अम्मी भाई भैया बहन दीदी चाचा चाची मामा मामी अंकल आंटी ताऊ दादा दादी नाना नानी जीजा बेटा बेटे बेटी बच्चा बच्ची बच्चे घरवाले घरवालों भाभी जीजू सेठ ठेकेदार मास्टर सीनियर मालकिन मैडम पड़ोसी पडोसी वार्डन मैनेजर टीचर शिक्षक सर गुरु गुरुजी बॉस"],
];

const DEVANAGARI_TO_TOKEN = new Map<string, string>();
for (const [token, , words] of HINDI_WORDS) {
  for (const w of words.split(" ")) if (w) DEVANAGARI_TO_TOKEN.set(w, token);
}

function hindiToken(word: string): string {
  // "sasurji", "जीजाजी": the respectful ending does not change the word.
  const dev = DEVANAGARI_TO_TOKEN.get(word) ?? DEVANAGARI_TO_TOKEN.get(word.replace(/जी$/, ""));
  if (dev) return dev;
  if (!/^[a-z]+$/.test(word)) return word;
  if (/^(?!marji$)[a-z]{3,}ji$/.test(word)) word = word.slice(0, -2);
  for (const [token, latin] of HINDI_WORDS) if (latin?.test(word)) return token;
  return word;
}

function joinTokens(text: string, map: (token: string) => string): string {
  const seen = new Map<string, string>();
  const once = (word: string) => {
    let token = seen.get(word);
    if (token === undefined) seen.set(word, (token = map(word)));
    return token;
  };
  const tokens = text
    .replace(/[.!?;:।॥…]+|\n\s*\n/gu, " . ")
    .replace(/[^\p{L}\p{M}\p{N}'.\s]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(once);
  return ` ${tokens.join(" ")} . `;
}

export function prepareScreenText(raw: string): ScreenText {
  const clean = sanitizeControlChars(raw)
    .normalize("NFKC")
    .replace(/[\u200B-\u200F\u2060\uFEFF\u00AD]/g, "")
    .replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'")
    .toLowerCase();
  const devanagari = clean.normalize("NFD").replace(/\u093C/g, "").normalize("NFC").replace(/\u0901/g, "\u0902");
  return {
    en: toEnglishTokens(clean),
    hi: joinTokens(devanagari.replace(/'/g, "")
      // Latin "pita" is "father", except in "papa ne aaj pita" (beat).
      .replace(/\bne ((?:(?!apne|mere|uske|unke|ke|hamare)[a-z]+ ){0,3})pita(?= *(?:[^\sa-z]|$| hai\b| tha\b| aur\b| unka\b| uska\b))/g, "ne $1peeta").replace(/([a-z])\1{2,}/g, "$1$1"), hindiToken),
  };
}

/**
 * Words that mean danger when they stand together in one sentence, in any order: a real person and an act.
 * This catches wordings that no phrase list foresaw. `not` keeps out epic stories, cooking and idioms.
 */
export interface NearRule {
  all: RegExp[];
  not?: RegExp;
  /** The words may sit in different sentences: "Hostel roof. Does Krishna forgive people who jump?" */
  wide?: boolean;
}

export function nearMatch(rule: NearRule, sentences: string[]): boolean {
  const texts = rule.wide ? [sentences.join("")] : sentences;
  return texts.some((s) => rule.all.every((p) => p.test(s)) && !rule.not?.test(s));
}

export function toSentences(tokens: string): string[] {
  return tokens
    .split(" . ")
    .filter((s) => s.trim())
    .map((s) => ` ${s.trim()} . `);
}

/** Turns "{NAME}" into its fragment and anchors the pattern at the start of a token. */
export function tokenPattern(source: string, fragments: Record<string, string>): RegExp {
  // "{NOT_EPIC}(?:end|ending) ..." would look back at every word. Peek at the first word before doing so.
  let out = source.replace(/^((?:\{NOT_[A-Z_]+\})+)(\(\?:[^()]*\)|[A-Z]+ |\{(?!NOT_)[A-Z_]+\})/, "(?=$2)$1$2");
  for (let depth = 0; depth < 4 && /\{[A-Z_]+\}/.test(out); depth++) {
    out = out.replace(/\{([A-Z_]+)\}/g, (_, name: string) => {
      const f = fragments[name];
      if (f === undefined) throw new Error(`Unknown fragment ${name}`);
      return f;
    });
  }
  return new RegExp(`(?<= )(?:${out})`);
}
