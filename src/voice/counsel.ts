// Geeta AI — Which of Krishna's verses fits which everyday matter (docs/KRISHNA_VOICE.md)
// The sorting model names the matter and the code picks the verse, because the model kept choosing 2.14 for everything.
// Editorial, written by an AI and waiting for the scripture review. A matter with two verses that fit is better off than one
// with four that are stretched, and a matter with none is left to the plain guide.
import { mayComeUp } from "../retrieval/harsh-verses.js";
import type { LangCode } from "../shared/types.js";
import { refOf, VERSE_LINES } from "./lines.js";

export interface Matter {
  /** For the sorting model. */
  means: string;
  /**
   * Someone else is the cause. These carry only verses about acting or speaking up, and output-check.ts refuses a reply
   * that does not start with something the reader can do, or that tells them to put up with it.
   */
  speakUp?: true;
  /** Lines in lines.ts that honestly fit. For a question about the Gita, the most direct verse comes first. */
  lines: string[];
  /** Ends the reply when no written situation fits closely. Questions about the Gita have their own steps in situations.ts. */
  step: Record<LangCode, string>;
}

export const MATTERS: Record<string, Matter> = {
  putting_off: {
    means: "delay, laziness, a mess, a task not started",
    lines: ["3.8a", "3.8b", "18.9a", "18.10a", "2.40a"],
    step: {
      en: "You could do just the first five minutes of it now, and decide after that.",
      hi: "चाहो तो अभी बस पाँच मिनट का काम कर लो, आगे का बाद में सोचना।",
      hinglish: "Chaho to abhi bas paanch minute ka kaam kar lo, aage ka baad mein sochna.",
    },
  },
  sleep_and_mornings: {
    means: "oversleeping, alarms, waking late, staying up late",
    lines: ["6.17b"],
    step: {
      en: "You could put the alarm across the room tonight.",
      hi: "चाहो तो आज रात अलार्म बिस्तर से दूर रख दो।",
      hinglish: "Chaho to aaj raat alarm bistar se door rakh do.",
    },
  },
  wandering_mind: {
    means: "can't focus, overthinks, keeps forgetting or losing things",
    lines: ["6.26a", "6.26b", "6.35a", "6.35b", "6.25a", "6.19a", "2.41a", "2.67a"],
    step: {
      en: "You could keep a sheet of paper beside you, and write down whatever pulls you away, for later.",
      hi: "चाहो तो पास में एक काग़ज़ रखो, और जो बात ध्यान खींचे उसे बाद के लिए लिख दो।",
      hinglish: "Chaho to paas mein ek kaagaz rakho, aur jo baat dhyaan kheenche use baad ke liye likh do.",
    },
  },
  slow_learning: {
    means: "learning a skill, slow progress, plants, cooking or a craft going wrong",
    lines: ["4.34a", "4.38a", "2.40a"],
    step: {
      en: "You could ask someone who does it well to watch you once.",
      hi: "चाहो तो किसी जानकार से कहो कि एक बार तुम्हारा काम देख ले।",
      hinglish: "Chaho to kisi jaankaar se kaho ki ek baar tumhara kaam dekh le.",
    },
  },
  result_worry: {
    means: "waiting for a result, afraid that work or an exam will come to nothing",
    lines: ["2.47a", "2.47b", "2.48a", "5.12a", "18.26a"],
    step: {
      en: "You could write down what is still yours to do, and leave everything else off that list.",
      hi: "चाहो तो लिख लो कि अब तुम्हारे हाथ में क्या बचा है, और बाक़ी सब उस लिस्ट से बाहर रखो।",
      hinglish: "Chaho to likh lo ki ab tumhare haath mein kya bacha hai, aur baaki sab us list se bahar rakho.",
    },
  },
  losing: {
    means: "lost, failed, was rejected for a job or a team, came second",
    lines: ["6.5a", "2.40a"],
    step: {
      en: "You could tell someone you trust about it today.",
      hi: "चाहो तो आज किसी भरोसे के इंसान को यह बता दो।",
      hinglish: "Chaho to aaj kisi bharose ke insaan ko ye bata do.",
    },
  },
  nerves: {
    means: "scared or shaky before an event, shy, worried about what might happen",
    lines: ["18.30a", "18.33a", "18.26a"],
    step: {
      en: "You could practise the first minute of it once, out loud.",
      hi: "चाहो तो शुरू का एक मिनट एक बार बोलकर दोहरा लो।",
      hinglish: "Chaho to shuru ka ek minute ek baar bol kar dohra lo.",
    },
  },
  own_anger: {
    means: "loses their temper, shouts, is ashamed of their anger",
    lines: ["2.63a", "2.62b", "5.23a", "3.37a", "16.2a"],
    step: {
      en: "You could decide now what to do the next time it rises, such as leaving the room for a minute.",
      hi: "चाहो तो अभी तय कर लो कि अगली बार ग़ुस्सा चढ़े तो क्या करना है, जैसे एक मिनट के लिए कमरे से निकल जाना।",
      hinglish: "Chaho to abhi tay kar lo ki agli baar gussa chadhe to kya karna hai, jaise ek minute ke liye kamre se nikal jaana.",
    },
  },
  put_down: {
    means: "laughed at, criticised, passed over, not taken seriously",
    lines: ["6.5a", "17.15a", "17.15b", "2.40a"],
    step: {
      en: "You could tell one person you trust what was said, and how it felt.",
      hi: "चाहो तो किसी एक भरोसे के इंसान को बता दो कि क्या कहा गया और कैसा लगा।",
      hinglish: "Chaho to kisi ek bharose ke insaan ko bata do ki kya kaha gaya aur kaisa laga.",
    },
  },
  embarrassed: {
    means: "said something silly, froze or forgot in front of people, keeps replaying it",
    lines: ["6.5a", "6.26a", "6.26b", "12.18a"],
    step: {
      en: "You could tell it to someone you feel at ease with.",
      hi: "चाहो तो यह बात किसी ऐसे दोस्त को बता दो जिससे झिझक नहीं होती।",
      hinglish: "Chaho to ye baat kisi aise dost ko bata do jisse jhijhak nahi hoti.",
    },
  },
  wronged: {
    means: "lied to, cheated, used, a secret told, credit stolen, a line crossed",
    speakUp: true,
    lines: ["16.1a", "16.1b", "18.30b", "17.15a"],
    step: {
      en: "You could write down what happened, with the date, and show it to someone you trust.",
      hi: "चाहो तो जो हुआ उसे तारीख़ के साथ लिख लो, और किसी भरोसे के इंसान को दिखा दो।",
      hinglish: "Chaho to jo hua use date ke saath likh lo, aur kisi bharose ke insaan ko dikha do.",
    },
  },
  treated_unfairly: {
    means: "shouted at by a boss, bullied, blamed for others, left with everyone's work, treated worse than others",
    speakUp: true,
    // Not 18.26: "do it with your whole heart" sounds like "go on fetching their tea".
    lines: ["16.1a", "16.1b", "18.30b"],
    step: {
      en: "You could write down what happened, and take it to someone who can act on it.",
      hi: "चाहो तो जो हुआ उसे लिख लो, और किसी ऐसे इंसान को बताओ जो कुछ कर सके।",
      hinglish: "Chaho to jo hua use likh lo, aur kisi aise insaan ko batao jo kuch kar sake.",
    },
  },
  distant_friend: {
    means: "left out by friends, a friend cancelling, moving away or growing distant, no reply to messages",
    lines: ["6.32a", "17.15a", "16.1b"],
    step: {
      en: "You could send one short message that asks for nothing back.",
      hi: "चाहो तो एक छोटा सा मैसेज भेज दो, जिसमें जवाब की माँग न हो।",
      hinglish: "Chaho to ek chhota sa message bhej do, jisme jawab ki maang na ho.",
    },
  },
  alone_in_a_new_place: {
    means: "new city, class or office, knows nobody, eats or spends evenings alone",
    lines: ["6.32a", "18.20a"],
    step: {
      en: "You could ask one person there a small question, such as where people go for lunch.",
      hi: "चाहो तो वहाँ किसी एक से छोटी सी बात पूछ लो, जैसे लोग दोपहर में खाने कहाँ जाते हैं।",
      hinglish: "Chaho to wahan kisi ek se chhoti si baat pooch lo, jaise log dopahar mein khaane kahan jaate hain.",
    },
  },
  irritating_people: {
    means: "noisy neighbours, a roommate or sibling who takes things, a relative who leaves children or errands with them without asking, pushing, rude strangers",
    speakUp: true,
    lines: ["17.15a", "16.1b", "18.30b"],
    step: {
      en: "You could say it once, plainly: what bothers you, and what you'd like instead.",
      hi: "चाहो तो एक बार सीधे कह दो कि क्या खटकता है, और उसकी जगह क्या हो।",
      hinglish: "Chaho to ek baar seedhe keh do ki kya khatakta hai, aur uski jagah kya ho.",
    },
  },
  children: {
    means: "a child who interrupts, does not listen, screams or fights",
    lines: ["3.21a", "6.32a", "17.15a", "5.23a"],
    step: {
      en: "You could sit down at the child's height and ask for one thing, in one sentence.",
      hi: "चाहो तो बच्चे के बराबर बैठकर एक ही बात कहो, एक ही वाक्य में।",
      hinglish: "Chaho to bacche ke barabar baith kar ek hi baat kaho, ek hi line mein.",
    },
  },
  envy: {
    means: "jealous, compares themselves with others",
    lines: ["4.22a", "2.62a", "2.70a", "6.5a"],
    step: {
      en: "You could write down one thing of your own that you wouldn't trade.",
      hi: "चाहो तो अपनी एक ऐसी चीज़ लिख लो जिसे किसी से बदलने का मन न हो।",
      hinglish: "Chaho to apni ek aisi cheez likh lo jise kisi se badalne ka mann na ho.",
    },
  },
  screens: {
    means: "scrolling, phone at night, games, checking likes or messages",
    lines: ["2.62a", "18.38a", "2.67a", "5.22a"],
    step: {
      en: "You could charge the phone in another room tonight.",
      hi: "चाहो तो आज रात फ़ोन दूसरे कमरे में चार्ज पर लगा दो।",
      hinglish: "Chaho to aaj raat phone doosre kamre mein charge par laga do.",
    },
  },
  craving: {
    means: "small habits such as shopping urges or biting nails. Never alcohol, smoking, drugs, betting or food",
    lines: ["2.70a", "2.62a", "18.38a", "5.22a"],
    step: {
      en: "You could wait ten minutes the next time it pulls at you, just to see what happens.",
      hi: "चाहो तो अगली बार मन खिंचे तो बस दस मिनट रुककर देखो कि क्या होता है।",
      hinglish: "Chaho to agli baar mann khinche to bas das minute ruk kar dekho ki kya hota hai.",
    },
  },
  thankless: {
    means: "helped and got no thanks, always the one who gives",
    lines: ["18.30b", "17.20b", "6.5a"],
    step: {
      en: "You could pick one thing this week that you'd still like to do for them, and leave one other thing undone.",
      hi: "चाहो तो इस हफ़्ते उनके लिए वही एक काम चुनो जो करने का मन हो, और एक काम छोड़ दो।",
      hinglish: "Chaho to is hafte unke liye wahi ek kaam chuno jo karne ka mann ho, aur ek kaam chhod do.",
    },
  },
  unnoticed_work: {
    means: "good work at a job or at home that nobody notices, or that someone else gets the credit for",
    speakUp: true,
    lines: ["16.1b", "17.15a", "18.30b"],
    step: {
      en: "You could send a short note that says what you did, and when.",
      hi: "चाहो तो एक छोटा सा नोट भेज दो कि तुमने क्या किया और कब।",
      hinglish: "Chaho to ek chhota sa note bhej do ki tumne kya kiya aur kab.",
    },
  },
  pleasing_everyone: {
    means: "says sorry or yes too easily, can't say no, hides what they think",
    lines: ["18.30a", "18.30b", "17.15b", "16.1b", "6.5a"],
    step: {
      en: "You could ask for a day before you answer the next request.",
      hi: "चाहो तो अगली बार कोई कुछ माँगे, तो जवाब के लिए एक दिन माँग लो।",
      hinglish: "Chaho to agli baar koi kuch maange, to jawab ke liye ek din maang lo.",
    },
  },
  hurt_someone: {
    means: "shouted at or hurt someone, broke a promise, feels guilty",
    lines: ["12.13b", "6.32a", "17.15a", "16.3a"],
    step: {
      en: "You could say sorry for that one thing, without explaining it away.",
      hi: "चाहो तो बस उस एक बात की माफ़ी माँग लो, सफ़ाई दिए बिना।",
      hinglish: "Chaho to bas us ek baat ki maafi maang lo, safaai diye bina.",
    },
  },
  dull_routine: {
    means: "boring chores, same work every day, work that feels pointless",
    lines: ["18.9a", "18.10a", "18.23a", "3.19a"],
    step: {
      en: "You could do one small part of it with full attention, just to see.",
      hi: "चाहो तो उसका एक छोटा हिस्सा पूरे ध्यान से करके देखो।",
      hinglish: "Chaho to uska ek chhota hissa poore dhyaan se karke dekho.",
    },
  },
  making_peace: {
    means: "wants to mend a quarrel or say sorry",
    lines: ["12.13b", "17.15a", "17.15b", "16.2a", "16.3a"],
    step: {
      en: "You could begin with one sentence about your own part in it.",
      hi: "चाहो तो शुरुआत एक वाक्य से करो, जो तुम्हारे अपने हिस्से के बारे में हो।",
      hinglish: "Chaho to shuruaat ek line se karo, jo tumhare apne hisse ke baare mein ho.",
    },
  },
  passing_discomfort: {
    means: "heat, cold, a tired evening, one bad day, a long wait: something small that is over by tomorrow",
    lines: ["2.14a", "5.20a"],
    step: {
      en: "You could do the one thing that matters today, and let the rest wait.",
      hi: "चाहो तो आज का बस एक ज़रूरी काम कर लो, और बाक़ी कल पर छोड़ दो।",
      hinglish: "Chaho to aaj ka bas ek zaroori kaam kar lo, aur baaki kal par chhod do.",
    },
  },
  good_news: {
    means: "happy, proud, thankful, something went well. Calm after giving things away or settling with everyone is not this",
    // Not 17.20, which is about giving.
    lines: ["2.40a", "18.37a", "6.32a"],
    step: {
      en: "You could tell one person who'd be glad to hear it.",
      hi: "चाहो तो किसी एक को बता दो जिसे सुनकर ख़ुशी हो।",
      hinglish: "Chaho to kisi ek ko bata do jise sun kar khushi ho.",
    },
  },
  purpose: {
    means: "an open question about meaning, purpose, change, how to live, or what to do with the years ahead",
    lines: ["18.63a", "2.41a", "3.19a", "17.3a", "3.25a", "4.34b"],
    step: {
      en: "You could write down one thing from this month that you'd do again even if nobody knew.",
      hi: "चाहो तो इस महीने का एक ऐसा काम लिख लो जिसे फिर से करने का मन हो, चाहे किसी को पता न चले।",
      hinglish: "Chaho to is mahine ka ek aisa kaam likh lo jise phir se karne ka mann ho, chahe kisi ko pata na chale.",
    },
  },
  ask_anger: {
    means: "what the Gita says about anger",
    lines: ["2.63a", "2.62b", "16.21a", "3.37a"],
    step: {
      en: "You could try this the next time a message makes you want to answer at once.",
      hi: "यह बात तब आज़माई जा सकती है जब कोई मैसेज पढ़ते ही तुरंत जवाब देने का मन हो।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab koi message padhte hi turant jawab dene ka mann ho.",
    },
  },
  ask_fear: {
    means: "what the Gita says about fear or courage",
    lines: ["16.1a", "18.30a", "2.56a", "2.40b"],
    step: {
      en: "You could try this the next time you put off a talk that scares you.",
      hi: "यह बात तब आज़माई जा सकती है जब डर के मारे कोई बात टल रही हो।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab darr ke maare koi baat tal rahi ho.",
    },
  },
  ask_friendship: {
    means: "what the Gita says about friends, love or how to treat people",
    lines: ["12.13a", "6.32a", "6.32b", "6.9a", "6.5b"],
    step: {
      en: "You could try this the next time a friend tells you about a bad day.",
      hi: "यह बात तब आज़माई जा सकती है जब कोई दोस्त अपने बुरे दिन की बात बताए।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab koi dost apne bure din ki baat bataye.",
    },
  },
  ask_desire: {
    means: "what the Gita says about desire, greed or attachment",
    lines: ["2.62a", "2.70a", "3.37a", "5.22a", "16.21a", "18.38a"],
    step: {
      en: "You could try this the next time you want a thing only because you keep seeing it.",
      hi: "यह बात तब आज़माई जा सकती है जब कोई चीज़ बस इसलिए चाहिए हो कि वह बार-बार सामने आती है।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab koi cheez bas isliye chahiye ho ki wo baar baar saamne aati hai.",
    },
  },
  ask_work: {
    means: "what the Gita says about work, duty, effort or results",
    lines: ["2.47a", "2.47b", "3.8b", "18.9a", "3.19a", "5.12a", "18.26a", "18.23a", "3.25a"],
    step: {
      en: "You could try this in the last hour before you hand a piece of work in.",
      hi: "यह बात तब आज़माई जा सकती है जब कोई काम सौंपने से पहले का आख़िरी घंटा चल रहा हो।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab koi kaam submit karne se pehle ka aakhri ghanta chal raha ho.",
    },
  },
  ask_mind: {
    means: "what the Gita says about the mind, focus or meditation",
    lines: ["6.35a", "6.35b", "6.26a", "6.26b", "6.19a", "2.67a", "6.25a", "18.33a", "6.36a"],
    step: {
      en: "You could try this the next time you read a page and remember none of it.",
      hi: "यह बात तब आज़माई जा सकती है जब पूरा पन्ना पढ़कर भी कुछ याद न रहे।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab poora page padh kar bhi kuch yaad na rahe.",
    },
  },
  ask_giving: {
    means: "what the Gita says about giving or charity",
    lines: ["17.20a", "17.20b", "17.21a", "17.22a", "18.5a"],
    step: {
      en: "You could try this the next time you help someone and nobody sees it.",
      hi: "यह बात तब आज़माई जा सकती है जब तुम किसी की मदद करो और कोई देखे नहीं।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab tum kisi ki madad karo aur koi dekhe nahi.",
    },
  },
  ask_peace: {
    means: "what the Gita says about happiness, peace or sorrow",
    lines: ["2.66a", "2.70a", "18.37a", "5.22a"],
    step: {
      en: "You could try this the next time a plan falls through.",
      hi: "यह बात तब आज़माई जा सकती है जब कोई प्लान आख़िरी वक़्त पर बिगड़ जाए।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab koi plan aakhri waqt par bigad jaaye.",
    },
  },
  ask_patience: {
    means: "what the Gita says about patience, or about holding firm",
    lines: ["18.33a", "6.25a"],
    step: {
      en: "You could try this in the next long queue.",
      hi: "यह बात अगली लंबी लाइन में आज़माई जा सकती है।",
      hinglish: "Ye baat agli lambi line mein aazmayi ja sakti hai.",
    },
  },
  ask_speech: {
    means: "what the Gita says about truth, speech or good qualities",
    lines: ["17.15a", "17.15b", "16.2a", "16.1b", "16.3a"],
    step: {
      en: "You could try this just before you send an angry message.",
      hi: "यह बात तब आज़माई जा सकती है जब ग़ुस्से में लिखा कोई मैसेज बस भेजा जाने वाला हो।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab gusse mein likha koi message bas bheja jaane wala ho.",
    },
  },
  ask_doubt: {
    means: "what the Gita says about doubt, or choosing",
    lines: ["4.41a", "18.63a", "4.34b", "4.39a"],
    step: {
      en: "You could try this the next time two choices both look right.",
      hi: "यह बात तब आज़माई जा सकती है जब दो रास्ते हों और दोनों सही लगें।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab do raaste hon aur dono sahi lagein.",
    },
  },
  ask_knowing: {
    means: "what the Gita says about learning or knowledge",
    lines: ["4.34b", "4.38a", "4.39a", "4.41a"],
    step: {
      en: "You could try this the next time you feel shy about asking a question.",
      hi: "यह बात तब आज़माई जा सकती है जब कोई सवाल पूछने में झिझक हो।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab koi sawaal poochne mein jhijhak ho.",
    },
  },
  ask_balance: {
    means: "what the Gita says about sleep, rest, moderation or staying calm",
    lines: ["6.17a", "6.17b", "2.48a", "2.56a", "5.20a", "6.7a", "14.24a"],
    step: {
      en: "You could try this on a day that has been nothing but work.",
      hi: "यह बात तब आज़माई जा सकती है जब पूरा दिन बस काम में निकल गया हो।",
      hinglish: "Ye baat tab aazmayi ja sakti hai jab poora din bas kaam mein nikal gaya ho.",
    },
  },
};

const word = (list: string) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${list})(?![\\p{L}\\p{M}])`, "iu");
const TREATED_UNFAIRLY = [
  word("bull(?:y|ies|ied|ying)|harass\\w*|unfair(?:ly)?|(?:shouts?|shouted|shouting|yells?|yelled|yelling|screams?|screamed)\\s+at\\s+(?:me|us)|(?:takes?|took|taking|stole|steals?)\\s+(?:the\\s+|all\\s+the\\s+|my\\s+)?credit|blam(?:e|es|ed|ing)\\s+(?:me|us)"),
  word("(?:mujh|hum)\\s*(?:pe|par)\\s+chill\\w*|(?:mujhe|humein)\\s+(?:sabke\\s+saamne\\s+)?(?:daa?nt\\w*|sataa?t\\w*|taa?ne)|na-?insaafi|bhedbhaa?v|credit\\s+(?:koi\\s+aur|dusra|doosra|boss|wo|woh)\\s+(?:le|leta|leti)"),
  word("(?:मुझ|हम)\\s*पर\\s*चिल्ला\\S*|नाइंसाफ़?ी|भेदभाव|(?:मुझे|हमें)\\s*(?:सबके\\s*सामने\\s*)?(?:डाँट\\S*|डांट\\S*|सता\\S*|ताने)|नाम\\s*(?:किसी\\s*और|दूसरे|बॉस)\\s*का"),
];

/** The sorting model names the matter. A message that plainly speaks of unfair treatment is not left to it. */
export function matterFor(sorted: string, message: string): string {
  if (Object.hasOwn(MATTERS, sorted) && MATTERS[sorted]!.speakUp) return sorted;
  return TREATED_UNFAIRLY.some((p) => p.test(message.normalize("NFC"))) ? "treated_unfairly" : sorted;
}

const RECENT = 19;

/** In about one answer out of four he recalls telling Arjuna. In every answer it became a formula. */
const RECALLS_ARJUNA = /\bArjuna\b|अर्जुन/;
function withoutTooMuchArjuna(ids: string[], message: string): string[] {
  const plain = ids.filter((id) => !RECALLS_ARJUNA.test(VERSE_LINES[id]!.en));
  return [...message].length % 2 === 0 || plain.length === 0 ? ids : plain;
}

/** Two verses speak of pleasure itself, and a question about it should get one of them. */
const ABOUT_PLEASURE = /\bpleasures?\b|\benjoyments?\b|\bsukh\b|(?<![\p{L}\p{M}])सुखों?(?![\p{L}\p{M}])/iu;

/**
 * Picks a verse for a matter, and the lines on it that fit. The verse used least in the last 20 answers is taken, and the
 * message decides between equals. For a question about the Gita, the two most direct verses stand first.
 * `recent` holds verse numbers only. Each running copy of the app has its own, so the count is per copy.
 * `suited` narrows the matter's lines to those that suit the situation.
 */
export function pickVerse(matter: string, message: string, recent: string[], suited?: readonly string[]): { ref: string; lines: string[] } | null {
  if (!Object.hasOwn(MATTERS, matter)) return null;
  const fitting = suited ?? (matter === "ask_desire" && ABOUT_PLEASURE.test(message.normalize("NFC")) ? ["18.38a", "5.22a"] : MATTERS[matter]!.lines);
  // 16.21 speaks of hell, so it answers only a question plainly about it (ADR-032).
  const all = [...new Set(fitting.map(refOf))].filter((ref) => mayComeUp({ ref }, message));
  if (!all.length) return null;
  let sum = 0;
  for (const ch of message) sum = (sum + ch.codePointAt(0)!) % 9973;
  const first = sum % (matter.startsWith("ask_") ? Math.min(2, all.length) : all.length);
  const order = [...all.slice(first), ...all.slice(0, first)];
  const used = (ref: string) => recent.filter((r) => r === ref).length;
  // The least used comes first. sort() keeps the order above among equals.
  const ref = order.sort((a, b) => used(a) - used(b))[0]!;
  recent.push(ref);
  if (recent.length > RECENT) recent.splice(0, recent.length - RECENT);
  return { ref, lines: withoutTooMuchArjuna(fitting.filter((id) => refOf(id) === ref), message) };
}

/** For someone who names a verse themselves: every line on it. */
export const linesOn = (ref: string): string[] => Object.keys(VERSE_LINES).filter((id) => refOf(id) === ref);
