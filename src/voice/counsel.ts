// Geeta AI — Which of Krishna's verses fits which everyday matter, and what it changes there (docs/KRISHNA_VOICE.md)
// The sorting model names the matter and the code picks the verse, because the model kept choosing 2.14 for everything.
// Editorial: chosen and worded for this project from Besant's text, and waiting for the scripture review.

export interface Matter {
  /** For the sorting model. */
  means: string;
  /**
   * Someone else is the cause. These carry only verses about acting or speaking up, and output-check.ts refuses a reply
   * that does not start with something the reader can do, or that tells them to put up with it.
   */
  speakUp?: true;
  /** Nothing to fix here. The reply shares the good mood. */
  glad?: true;
  /** Verse, and what it can change for someone with this matter. The note is for the writing model and is never shown. */
  verses: Record<string, string>;
}

export const MATTERS: Record<string, Matter> = {
  putting_off: {
    means: "delay, laziness, a mess, a task not started",
    verses: {
      "3.8": "any small piece of the job beats waiting for the right moment",
      "2.40": "ten minutes on it is not wasted, so a small start counts",
      "18.10": "the dull or unpleasant part is only one part of the job, and need not decide whether they begin",
      "18.9": "they can do it simply because it needs doing, without waiting to feel like it",
      "6.25": "it can be done little by little, one part at a time",
    },
  },
  sleep_and_mornings: {
    means: "oversleeping, alarms, waking late, staying up late",
    verses: {
      "6.17": "a morning is made the night before, by when the day is allowed to end",
      "18.33": "holding to one hour for getting up is easier than arguing with it each morning",
      "3.8": "getting up is one small act, and the first foot on the floor does most of it",
      "6.36": "the hour can be moved a little at a time, with effort put where it helps, such as the evening",
    },
  },
  wandering_mind: {
    means: "can't focus, overthinks, keeps forgetting or losing things",
    verses: {
      "6.26": "noticing that the mind left and bringing it back is the practice itself, not a failure",
      "6.35": "a restless mind is how minds are, and one steady habit does more than scolding it",
      "2.41": "the mind scatters over many things, so picking the one that matters now helps",
      "2.67": "whatever pulls hardest steers, so it helps to know what is pulling",
      "6.19": "a flame stays still where there is no wind, so changing the place or removing one distraction helps",
    },
  },
  slow_learning: {
    means: "learning a skill, slow progress, plants, cooking or a craft going wrong",
    verses: {
      "2.40": "the spoiled tries are part of the learning and are not lost",
      "18.37": "a clumsy start is the bitter part of a good thing, so it is no sign that they chose wrongly",
      "4.34": "asking someone who does it well, and watching them, is a real way to learn",
      "4.38": "understanding ripens with practice, so the next try can be about noticing one thing",
      "6.36": "it is hard, and effort put in the right place counts more than more effort",
    },
  },
  result_worry: {
    means: "waiting for a result, afraid that work or an exam will come to nothing",
    verses: {
      "2.47": "their part was the work, and it is done; the result is not a task they can do tonight",
      "2.48": "whichever way it goes, the next piece of work will need the same steady person",
      "5.12": "being tied to the result is what takes the peace out of the work",
      "18.26": "they can stand by the care they put in, whatever the paper or the post says",
    },
  },
  losing: {
    means: "lost, failed, was rejected for a job or a team, came second",
    verses: {
      "2.48": "a win and a loss can both be looked at with the same level eye, to see what the attempt really was",
      "18.26": "one can go in again firm and confident, without the last result deciding it",
      "4.22": "the other person's win takes nothing away from what they did",
      "6.5": "how they talk to themselves about it now can lift them or push them down",
      "2.47": "the effort was theirs to give, and the decision was in someone else's hands",
    },
  },
  nerves: {
    means: "scared or shaky before an event, shy, worried about what might happen",
    verses: {
      "2.56": "steady does not mean feeling nothing, it means the fear does not get to steer",
      "16.1": "fearlessness stands first in a list of qualities that a person grows, so it is something to practise",
      "18.26": "confidence can rest on having prepared, not on how it will turn out",
      "18.30": "it helps to tell apart what really calls for care and what only feels frightening",
      "18.33": "holding on to one simple thing keeps the mind from running in all directions",
    },
  },
  own_anger: {
    means: "loses their temper, shouts, is ashamed of their anger",
    verses: {
      "2.63": "anger first muddles what they know, which is why words come out that they don't mean",
      "2.62": "anger starts earlier, with something they wanted, so it helps to find what it was",
      "5.23": "the skill is holding steady through the first rush, before any words",
      "3.37": "the rush of anger is what they are up against, not the person in front of them",
      "16.2": "a softer first sentence is a strength, not giving in",
    },
  },
  put_down: {
    means: "laughed at, criticised, passed over, not taken seriously",
    verses: {
      "6.5": "someone else was hard on them, and they need not join in",
      "14.24": "their own measure of what they did can stay the same whether it is praised or run down",
      "17.15": "if they answer, a true and calm sentence serves them better than a sharp one",
      "18.26": "they can bring the idea or the work again, firm and confident",
    },
  },
  embarrassed: {
    means: "said something silly, froze or forgot in front of people, keeps replaying it",
    verses: {
      "6.26": "each time the mind goes back to that moment, they can fetch it back, as often as it takes",
      "12.18": "one awkward minute in front of others does not settle who they are",
      "6.5": "they can speak to themselves about it as they would to a friend it happened to",
      "14.24": "their worth stands on its own feet, whatever the room thought",
    },
  },
  wronged: {
    means: "lied to, cheated, used, a secret told, credit stolen, a line crossed",
    speakUp: true,
    verses: {
      "17.15": "they can say plainly to that person what happened and what it did, truthfully and without cruelty",
      "16.1": "being straightforward is on their side: they can name what was done without hinting or hiding",
      "18.30": "they can work out what is theirs to do about it, and do that",
      "18.26": "they can say it once, firm and confident, whatever the answer is",
    },
  },
  treated_unfairly: {
    means: "shouted at by a boss, bullied, blamed for others, left with everyone's work, treated worse than others",
    speakUp: true,
    verses: {
      "17.15": "they can say, in a true and steady sentence, what they will and will not be spoken to like",
      "16.1": "fearlessness and being straightforward come first here: naming it to the person, or to someone who can act",
      "18.30": "good judgement knows this is something to act on, and not something to take",
      "18.26": "they can raise it firmly, with dates and facts",
      "3.8": "doing one thing about it, such as writing down what happened, is better than doing nothing",
    },
  },
  distant_friend: {
    means: "left out by friends, a friend cancelling, moving away or growing distant, no reply to messages",
    verses: {
      "17.15": "a simple true sentence, such as that they would have liked to come or that they miss the talks, says more than silence",
      "16.1": "asking the friend straight is kinder to both than guessing",
      "12.13": "a friendly word can start from their side, with no score of who wrote last",
      "18.63": "there is time to think over how much to expect from this friend, and it is theirs to decide",
      "6.32": "the friend may be missing the same thing, so one can write what one would like to receive",
    },
  },
  alone_in_a_new_place: {
    means: "new city, class or office, knows nobody, eats or spends evenings alone",
    verses: {
      "18.20": "the same life is in the strangers around them, so a first hello is not to a different kind of being",
      "6.32": "someone else nearby is probably just as alone, and would welcome what they themselves would welcome",
      "6.5": "the evening can be made good for themselves too, as they would for a guest",
      "6.9": "people who are strangers now can be looked at with the same open eye as friends",
    },
  },
  irritating_people: {
    means: "noisy neighbours, a roommate or sibling who takes things, pushing, rude strangers",
    speakUp: true,
    verses: {
      "17.15": "a request that is true, polite and clear can be made to the people themselves",
      "16.1": "being straightforward means telling the person themselves, once and plainly",
      "18.30": "this is worth a word, and they can choose a good moment for it",
      "3.8": "one short talk does more than another week of waiting",
    },
  },
  children: {
    means: "a child who interrupts, does not listen, screams or fights",
    verses: {
      "3.21": "children pick up what they see done, more than what they are told",
      "17.15": "a short, true and gentle sentence reaches a child better than a long scolding",
      "5.23": "holding steady through the first rush of anger is the whole skill here",
      "6.32": "seen from the child's side, the same moment may look quite different",
      "6.25": "patience with a child is built little by little, not in one evening",
    },
  },
  envy: {
    means: "jealous, compares themselves with others",
    verses: {
      "4.22": "what the other person has was not taken from them",
      "16.3": "being free of envy is something a person grows, starting with one honest look at what they want",
      "2.70": "the wish can come in like a river without moving them from where they stand",
      "6.5": "comparing makes them their own opponent, and they could be on their own side",
      "2.62": "looking at it again and again is what makes the wanting grow",
    },
  },
  screens: {
    means: "scrolling, phone at night, games, checking likes or messages",
    verses: {
      "2.62": "the habit begins with looking, so the first look is the easiest place to change it",
      "5.22": "the pleasure has an end built in, which is why one more never settles it",
      "18.38": "it is sweet at the start and sour by the end, and they know that hour well",
      "2.67": "when the pull does the steering, a small guard set up beforehand helps",
    },
  },
  craving: {
    means: "shopping urges, biting nails, a habit they can't stop that is not about food",
    verses: {
      "2.70": "an urge can arrive and go without being followed",
      "2.62": "the habit begins with a look or a thought, so that is the easiest place to change it",
      "5.22": "the pleasure is real and short, which is why it asks to be repeated",
      "6.36": "one small change in the routine around the habit does more than willpower alone",
    },
  },
  treats: {
    means: "wanting tea, sweets or a snack, said lightly",
    glad: true,
    verses: {
      "17.20": "a treat is a good thing to share, with nothing wanted back",
      "6.32": "someone nearby probably wants one too",
      "12.13": "being friendly can be as small as asking who else would like some",
      "12.14": "being content can start with something as small as this",
    },
  },
  thankless: {
    means: "helped and got no thanks, always the one who gives",
    verses: {
      "17.20": "the help was good when it was given, with or without thanks",
      "17.21": "help given while keeping count turns sour, so it is fair to give less and give it freely",
      "18.9": "some of it they may do because it is right, and the rest they can stop",
      "5.12": "waiting for the thanks keeps them tied to someone else's manners",
    },
  },
  unnoticed_work: {
    means: "good work at a job or at home that nobody notices, or that someone else gets the credit for",
    speakUp: true,
    verses: {
      "17.15": "they can say plainly, to the person who decides, which part was their work, and that is true and not boasting",
      "16.1": "being straightforward includes being straight about their own work, with a name and a date on it",
      "18.26": "they can stand by their work with confidence and say that it is theirs",
      "18.30": "they can tell which piece of work is worth speaking up about, and start with that one",
    },
  },
  pleasing_everyone: {
    means: "says sorry or yes too easily, can't say no, hides what they think",
    verses: {
      "6.5": "being a friend to themselves can mean one honest no, or not taking on what is not theirs",
      "17.15": "a no can be true and kind in the same sentence",
      "18.30": "it helps to tell apart what is theirs to answer for and what is not",
      "16.1": "being straightforward means saying what they think, in a normal voice",
    },
  },
  hurt_someone: {
    means: "shouted at or hurt someone, broke a promise, feels guilty",
    verses: {
      "17.15": "one short, true sentence to the other person can put it right",
      "12.13": "going back to them without pride makes the first step easier",
      "16.3": "saying sorry needs a little less pride, and no speech",
      "6.5": "they can correct themselves as a friend would, without running themselves down",
    },
  },
  dull_routine: {
    means: "boring chores, same work every day, work that feels pointless",
    verses: {
      "18.9": "a thing done because it needs doing has its own dignity, even when no one notices",
      "3.19": "doing it well without asking it to be exciting takes some of the drag out of it",
      "18.10": "the unpleasant job need not be hated, and the pleasant one need not be waited for",
      "3.25": "someone is better off because this gets done, and that is worth seeing",
      "18.23": "one round of it can be done with full care, just to see what changes",
    },
  },
  making_peace: {
    means: "wants to mend a quarrel or say sorry",
    verses: {
      "12.13": "coming without ill will or pride makes the first step easier",
      "17.15": "a true and gentle first line does most of the work",
      "16.3": "letting go of being right is what opens the door",
      "16.2": "a mild tone and no hidden blame let the other person come closer",
    },
  },
  passing_discomfort: {
    means: "heat, cold, tiredness, a bad day, a long wait",
    verses: {
      "2.14": "this kind of discomfort really does pass, like the weather",
      "6.17": "work has its measure and so has rest, and today has had its share of work",
      "5.20": "a bad day does not have to set the mood for the evening",
      "2.56": "it can be a bad day and nothing more, with nothing to be decided in it",
    },
  },
  good_news: {
    means: "happy, proud, thankful, something went well",
    glad: true,
    verses: {
      "18.26": "the care that went into it is worth as much notice as the result",
      "5.20": "joy can be enjoyed without holding on to it tightly",
      "2.48": "the same steady effort that brought this will serve on the next ordinary day",
      "17.20": "good fortune is a fine moment to give something with no return in mind",
    },
  },
  purpose: {
    means: "an open question about meaning, purpose, change or how to live",
    verses: {
      "3.19": "purpose can be found in doing the work in front of them well, before the grand answer arrives",
      "2.41": "one clear aim gathers a life that is pulled many ways",
      "17.3": "what a person trusts most shapes who they become, so it is worth naming",
      "3.25": "asking who is better off for it gives work a direction",
      "18.63": "they are meant to think it through and choose, not to be handed an answer",
    },
  },
  ask_anger: {
    means: "what the Gita says about anger",
    verses: {
      "2.63": "it describes what anger does to judgement, step by step",
      "2.62": "it says where anger starts",
      "16.21": "it names anger as one of three gates to ruin",
      "3.37": "it calls wanting and anger the enemy",
    },
  },
  ask_fear: {
    means: "what the Gita says about fear or courage",
    verses: {
      "16.1": "fearlessness is the first quality he names",
      "2.56": "it describes a person whom fear does not rule",
      "18.30": "it says that good judgement knows what to fear and what not to",
      "2.40": "it says that even a little of this path guards from great fear",
    },
  },
  ask_friendship: {
    means: "what the Gita says about friends, love or how to treat people",
    verses: {
      "6.9": "it speaks of looking on friends, strangers and foes with a fair mind",
      "12.13": "it describes someone friendly and kind to all",
      "6.32": "it speaks of feeling another's joy and pain as one's own",
      "6.5": "it says a person can be their own friend",
    },
  },
  ask_desire: {
    means: "what the Gita says about desire, greed or attachment",
    verses: {
      "2.62": "it traces how attachment and wanting begin",
      "2.70": "it compares a peaceful person to the sea that rivers flow into",
      "3.37": "it calls desire the enemy",
      "5.22": "it says why pleasures of the senses don't last",
    },
  },
  ask_work: {
    means: "what the Gita says about work, duty, effort or results",
    verses: {
      "2.47": "it is his best known word on work and its fruit",
      "3.19": "it asks for work without clinging",
      "18.9": "it describes work done because it ought to be done",
      "5.12": "it says that letting go of the fruit brings peace",
    },
  },
  ask_mind: {
    means: "what the Gita says about the mind, focus or meditation",
    verses: {
      "6.35": "it answers how a restless mind is held",
      "6.26": "it says what to do each time the mind wanders",
      "6.19": "it compares a steady mind to a lamp where no wind blows",
      "2.67": "it compares a pulled mind to a ship in the wind",
    },
  },
  ask_giving: {
    means: "what the Gita says about giving or charity",
    verses: {
      "17.20": "it describes the purest kind of giving",
      "17.21": "it describes giving with an eye on the return",
      "17.22": "it says that giving with contempt is the lowest kind",
      "18.5": "it says that giving is not to be dropped, because it purifies",
    },
  },
  ask_peace: {
    means: "what the Gita says about happiness, peace or sorrow",
    verses: {
      "2.66": "it says that without a gathered mind there is no peace, and without peace no happiness",
      "18.37": "it describes a joy that is bitter first and sweet later",
      "2.70": "it compares peace to the sea",
      "5.22": "it says which pleasures turn into pain",
    },
  },
  ask_speech: {
    means: "what the Gita says about truth, speech or good qualities",
    verses: {
      "17.15": "it describes good speech",
      "16.1": "it begins his list of good qualities",
      "16.2": "it goes on with truth, mildness and compassion",
      "16.3": "it ends the list with forgiveness and freedom from pride",
    },
  },
  ask_doubt: {
    means: "what the Gita says about doubt, or choosing",
    verses: {
      "4.41": "it says that understanding cuts through doubt, and that one then acts without being tied",
      "18.63": "it leaves the choice to the one who asked, after thinking it through",
      "4.34": "it says to take questions to those who know",
      "4.39": "it says that trust and self-control lead to understanding",
    },
  },
  ask_knowing: {
    means: "what the Gita says about learning or knowledge",
    verses: {
      "4.34": "it says how to learn from those who know",
      "4.38": "it says that nothing clears a person like understanding",
      "4.39": "it says that trust and self-control lead to understanding",
      "4.41": "it says that understanding cuts through doubt",
    },
  },
  ask_balance: {
    means: "what the Gita says about sleep, rest, moderation or staying calm",
    verses: {
      "6.17": "it speaks of measure in work, play, sleep and waking",
      "2.48": "it calls evenness yoga",
      "2.56": "it describes someone whom neither trouble nor pleasure carries away",
      "6.7": "it describes someone who is the same in cold and heat, honour and dishonour",
    },
  },
};

/** Besant's 1922 English misled the writing model: "protects from great fear" became "they feel no fear". */
export const PLAIN_MEANING: Record<string, string> = {
  "4.41": "Understanding cuts through doubt. Someone who acts from it, without clinging, is not tied down by what they do.",
  "2.14": "Pleasure and pain come and go, like cold and heat. None of it stays. Meet it with courage.",
  "2.40": "On this path no effort is lost, and even a little of it guards you from great fear.",
  "2.41": "A settled purpose points one way. An unsettled mind has endless branches.",
  "2.47": "Your part is the work, never what comes of it. Don't work only for the result, and don't stop working either.",
  "2.48": "Do the work without clinging, and stay even whether it succeeds or fails. That evenness is called yoga.",
  "2.56": "A steady person isn't shaken by pain, doesn't chase pleasure, and isn't ruled by passion, fear or anger.",
  "2.62": "Dwell on a thing and you get attached to it. From attachment comes wanting, and from wanting, anger.",
  "2.63": "Anger muddles you. Then you forget what you knew, and then you lose your judgement.",
  "2.66": "Without a gathered mind there is no concentration, without that no peace, and without peace, how can there be happiness?",
  "2.67": "When the mind follows whatever pulls at it, judgement is carried off, as wind carries off a ship.",
  "2.70": "Rivers keep flowing into the sea, and the sea stays as it is. Peace is like that: desires come in, and you aren't moved.",
  "3.8": "Doing is better than not doing. Without doing anything, you couldn't even keep your body going.",
  "3.19": "Do the work that is yours to do, without clinging to it.",
  "3.21": "What a respected person does, others do too. People follow the standard they set.",
  "3.25": "A wise person works as hard as anyone, but for the good of the world and without clinging.",
  "3.37": "It is wanting and anger that push a person off course. Know them as the enemy here.",
  "4.22": "Be content with what comes, without envy, and even in success and failure.",
  "4.34": "Learn from those who know, by going to them with respect, by asking questions, and by being of service.",
  "4.38": "Nothing clears a person like understanding. With practice it is found within, in its own time.",
  "4.39": "Someone with trust, who can hold their senses steady, comes to understanding, and through it to peace.",
  "5.12": "Letting go of the fruit of work brings peace. Being pulled by desire for it keeps a person tied.",
  "5.20": "With a firm mind, one is not carried away by what is pleasant or thrown by what is unpleasant.",
  "5.22": "Pleasures of the senses begin and end, so they bring pain. A wise person doesn't build joy on them.",
  "5.23": "Someone who can hold steady against the rush of desire and anger is at peace, and happy.",
  "12.14": "There is a kind of person who is always content, at peace, in charge of themselves and firm of mind.",
  "6.5": "Lift yourself up, and don't let yourself sink. You can be your own friend, and you can be your own enemy.",
  "6.7": "Someone calm and in charge of themselves stays the same in cold and heat, pleasure and pain, honour and dishonour.",
  "6.9": "The best of people look with a fair mind on friends, foes, strangers and relatives, on the good and the bad alike.",
  "6.17": "With measure in food, play, work, sleep and waking, this practice takes away pain.",
  "6.19": "A steady mind is like a lamp where no wind blows. It doesn't flicker.",
  "6.25": "Let the mind grow quiet little by little, with patience and steadiness.",
  "6.26": "Each time the restless mind wanders off, bring it back.",
  "6.32": "See others as you see yourself, in what pleases them and in what hurts them.",
  "6.35": "The mind is restless and hard to hold, no doubt. It can be held, by steady practice and by wanting less.",
  "6.36": "This is hard for someone who can't hold themselves back. With effort put in the right place, it can be done.",
  "12.13": "Bear no ill will to anyone. Be friendly and kind, free of clinging and pride, steady in pleasure and pain, forgiving.",
  "12.18": "Be the same to friend and foe, in honour and in disgrace.",
  "14.24": "Such a person stands on their own feet, the same in pleasure and pain, and the same in blame and praise.",
  "16.1": "Good qualities begin with fearlessness. Then come a clean heart, steadiness, giving, self-control and being straightforward.",
  "16.2": "Harming no one, truth, freedom from anger, calm, compassion, gentleness and modesty are good qualities too.",
  "16.3": "Energy, forgiveness, steadiness, a clean heart, no envy and no pride: these belong to a good nature.",
  "16.21": "Three gates lead a person to ruin: lust, anger and greed. Let go of these three.",
  "17.3": "Each person's trust follows their nature. A person is made of what they trust.",
  "17.15": "Speak so that it is true, kind and useful, and doesn't needlessly upset anyone.",
  "17.20": "A gift is pure when it is given because giving is right, at a fitting time and place, to someone who does nothing in return.",
  "17.21": "A gift given for something in return, or grudgingly, is a restless kind of giving.",
  "17.22": "A gift given with disrespect or contempt, or in the wrong place and time, is the darkest kind.",
  "18.5": "Giving, sacrifice and self-discipline are not to be dropped. They make a thoughtful person clean.",
  "18.9": "Do what should be done because it should be done, and let go of clinging and of the fruit.",
  "18.10": "A wise person doesn't hate unpleasant work and doesn't cling to pleasant work.",
  "18.20": "See one undivided life in all beings, though they look separate.",
  "18.23": "Work is pure when it is done without clinging, without like or dislike, and not for its fruit.",
  "18.26": "Act without clinging and without pride, with firmness and confidence, unchanged by success or failure.",
  "18.30": "Good judgement knows when to act and when to hold back, what should be done and what should not, what to fear and what not to.",
  "18.33": "Firmness is keeping the mind and the senses steady, without wavering.",
  "18.37": "Some joy is like poison at first and like nectar at the end. That is the pure kind.",
  "18.38": "Pleasure from the senses is like nectar at first and like poison at the end.",
  "18.63": "Think it over fully, and then do as you choose. The choice is left to the one who asked.",
};

const RECENT = 19;

/**
 * Picks a verse for a matter. Every verse on the list fits, so the one used least in the last 20 answers is taken, and the
 * message decides between equals. For a question about the Gita, the two most direct verses stand first.
 * With mixed questions no verse comes up more than twice in 20. Twenty people with one and the same matter would still share
 * its four or five verses.
 * `recent` holds verse numbers only. Each running copy of the app has its own, so the count is per copy.
 */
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

export function pickVerse(matter: string, message: string, recent: string[]): { ref: string; use: string } | null {
  if (!Object.hasOwn(MATTERS, matter)) return null;
  const all = Object.keys(MATTERS[matter]!.verses);
  let sum = 0;
  for (const ch of message) sum = (sum + ch.codePointAt(0)!) % 9973;
  const first = sum % (matter.startsWith("ask_") ? 2 : all.length);
  const order = [...all.slice(first), ...all.slice(0, first)];
  const used = (ref: string) => recent.filter((r) => r === ref).length;
  // The least used comes first. sort() keeps the order above among equals.
  const ref = order.sort((a, b) => used(a) - used(b))[0]!;
  recent.push(ref);
  if (recent.length > RECENT) recent.splice(0, recent.length - RECENT);
  return { ref, use: MATTERS[matter]!.verses[ref]! };
}
