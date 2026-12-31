// Geeta AI — First lines and steps in Krishna's voice, written ahead (docs/KRISHNA_VOICE.md)
// An AI wrote every sentence here and no scholar has checked them. Each language was written on its own, not translated.
// A model only names the situation that fits. It never writes or changes these words.
import type { LangCode } from "../shared/types.js";

/** [first line, step]. Good news has a first line only. */
export type SaidPair = readonly [opening: string, step?: string];

export interface Situation {
  id: string;
  /** The key in counsel.ts. */
  matter: string;
  /** For the picking model. */
  fits: string;
  /** Those of the matter's verse lines that suit this situation, the best first. */
  lines: readonly string[];
  says: Record<LangCode, readonly SaidPair[]>;
}

export const SITUATIONS: readonly Situation[] = [
  {
    id: "putting_off_1",
    matter: "putting_off",
    fits: "a chore or a mess at home: laundry, dishes, a room, a small errand",
    lines: ["3.8a", "2.40a"],
    says: {
      en: [
        ["Nobody ever folded a whole pile. They folded a shirt.", "You could do the five things nearest your hand and stop there."],
        ["Starting is the long part of this one.", "You could put on one song and work until it ends."],
      ],
      hi: [
        ["पूरा ढेर किसी से एक बार में नहीं उठता।", "चाहो तो बस वह कोना निपटा दो जो दरवाज़े से दिखता है।"],
        ["यह काम सोचने में जितना बड़ा है, हाथ में उतना नहीं।", "चाहो तो एक गाना चलाओ, और गाना ख़त्म होते ही रुक जाओ।"],
      ],
      hinglish: [
        ["Poora ghar ek saath saaf karne ka plan hi rok leta hai.", "Chaho to sirf table ka ek kona khaali kar do."],
        ["Is kaam ka sabse mushkil minute pehla wala hai.", "Chaho to das minute ka timer lagao, uske baad chhutti."],
      ],
    },
  },
  {
    id: "putting_off_2",
    matter: "putting_off",
    fits: "a big piece of work, an assignment, a report or a form that is not started",
    lines: ["3.8b", "18.9a", "2.40a"],
    says: {
      en: [
        ["A rough page is further along than a perfect plan.", "You could write the worst version of the first paragraph tonight and fix it tomorrow."],
        ["The whole thing has no handle. One part of it does.", "You could begin with the part you already know how to do, even if it's the middle."],
      ],
      hi: [
        ["कच्चा पन्ना भी ख़ाली पन्ने से आगे है।", "चाहो तो पहला पैराग्राफ़ जैसा भी बने लिख दो, सुधार कल करना।"],
        ["पूरा काम एक साथ पकड़ में नहीं आता, उसका एक हिस्सा आता है।", "चाहो तो वहीं से शुरू करो जो हिस्सा तुम्हें पहले से आता है।"],
      ],
      hinglish: [
        ["Khaali file se ek kharab draft hamesha aage hota hai.", "Chaho to aaj sirf heading aur teen tooti phooti lines likh do."],
        ["Shuruaat beech se bhi ho sakti hai.", "Chaho to wo part pehle kar lo jo sabse aasaan lagta hai."],
      ],
    },
  },
  {
    id: "putting_off_3",
    matter: "putting_off",
    fits: "a call, a message, an email or a visit they keep putting off",
    lines: ["3.8a", "18.10a"],
    says: {
      en: [
        ["The call is probably shorter than the days spent not making it.", "You could write your first sentence down and read it out when they pick up."],
        ["Late is fine. A late reply still arrives.", "You could send two lines now: sorry for the delay, and the answer."],
      ],
      hi: [
        ["फ़ोन दो मिनट का है, टालना कई दिन का।", "चाहो तो पहला वाक्य काग़ज़ पर लिख लो और नंबर मिला दो।"],
        ["देर से दिया जवाब भी जवाब होता है।", "चाहो तो दो लाइन में भेज दो: देर के लिए माफ़ी, और काम की बात।"],
      ],
      hinglish: [
        ["Itne din baad bhi reply kiya ja sakta hai.", "Chaho to bas likh do ki der ho gayi, aur phir seedhe kaam ki baat."],
        ["Call se pehle wala ghanta call se lamba hota hai.", "Chaho to do points likh lo aur abhi number mila do."],
      ],
    },
  },
  {
    id: "sleep_and_mornings_1",
    matter: "sleep_and_mornings",
    fits: "alarms, snooze, waking up late",
    lines: ["6.17b"],
    says: {
      en: [
        ["The snooze button wins because it's closer than the floor.", "You could put the phone across the room, next to something you need in the morning."],
        ["This fight is easier the night before.", "You could lay out tomorrow's clothes now and set one alarm, not five."],
      ],
      hi: [
        ["पाँच अलार्म मिलकर भी एक जितना काम नहीं करते।", "चाहो तो एक ही अलार्म लगाओ, और फ़ोन बिस्तर से दूर रख दो।"],
        ["सुबह की यह लड़ाई रात को ही आसान की जा सकती है।", "चाहो तो सुबह के कपड़े और बैग अभी निकालकर रख दो।"],
      ],
      hinglish: [
        ["Snooze haath ke paas hai, isliye jeet jaata hai.", "Chaho to phone kamre ke doosre kone mein charge par laga do."],
        ["Kal ki subah aaj raat se shuru hoti hai.", "Chaho to kal ka pehla kaam aaj hi nikaal kar rakh do."],
      ],
    },
  },
  {
    id: "sleep_and_mornings_2",
    matter: "sleep_and_mornings",
    fits: "goes to bed too late, night after night",
    lines: ["6.17b"],
    says: {
      en: [
        ["Late night may be the only hour that feels like yours.", "You could take half an hour of it for yourself earlier this evening."],
        ["Bed keeps losing to one more thing.", "You could choose the last thing for tonight now, and say it out loud."],
      ],
      hi: [
        ["शायद दिन में अपने लिए वक़्त नहीं बचता, इसलिए रात खिंच जाती है।", "चाहो तो आज शाम का आधा घंटा पहले ही अपने नाम कर लो।"],
        ["एक और, एक और करते ही रात निकल जाती है।", "चाहो तो अभी तय कर लो कि आज का आख़िरी काम कौन सा है।"],
      ],
      hinglish: [
        ["Shayad din mein apna time milta hi nahi, isliye raat lambi ho jaati hai.", "Chaho to aaj shaam ka aadha ghanta pehle hi apne liye block kar lo."],
        ["Raat ko last wala kabhi last nahi hota.", "Chaho to light band karne ka ek time abhi tay kar lo."],
      ],
    },
  },
  {
    id: "wandering_mind_1",
    matter: "wandering_mind",
    fits: "can't focus on study or work, the mind drifts",
    lines: ["6.26a", "6.26b", "6.35a", "6.25a"],
    says: {
      en: [
        ["Noticing that you drifted is already half of coming back.", "You could keep a scrap of paper beside you and park each stray thought there."],
        ["Twenty good minutes count.", "You could leave the phone in another room and set a timer for twenty."],
      ],
      hi: [
        ["ध्यान भटका और पता चल गया, यानी लौटना शुरू हो गया।", "चाहो तो पास में एक पर्ची रखो, जो भी याद आए उस पर लिखकर वापस आ जाओ।"],
        ["बेमन के दो घंटों से मन के बीस मिनट भले।", "चाहो तो फ़ोन दूसरे कमरे में रखकर बीस मिनट का टाइमर लगाओ।"],
      ],
      hinglish: [
        ["Mann bhaga aur tumne pakad liya, wahi to practice hai.", "Chaho to ek parchi rakh lo, jo yaad aaye likh do aur wapas aa jao."],
        ["Bees minute dhyaan se, do ghante aadhe mann se behtar hain.", "Chaho to phone doosre kamre mein chhod kar timer laga lo."],
      ],
    },
  },
  {
    id: "wandering_mind_2",
    matter: "wandering_mind",
    fits: "overthinks, goes round in circles, can't switch off",
    lines: ["6.35a", "6.25a", "2.67a"],
    says: {
      en: [
        ["A thought that has come round ten times isn't bringing news.", "You could write it down once, with the one question it keeps asking, and close the notebook."],
        ["Some of this needs a decision. The rest is only noise.", "You could draw a line down a page: what you can act on, and what you can't."],
      ],
      hi: [
        ["जो ख़याल दस बार लौटे, वह हर बार नई बात नहीं लाता।", "चाहो तो उसे एक बार पूरा लिख दो और कॉपी बंद कर दो।"],
        ["इसमें कुछ तय करने लायक़ है, बाक़ी बस शोर है।", "चाहो तो एक पन्ने पर दो हिस्से बनाओ: जो हाथ में है, और जो नहीं।"],
      ],
      hinglish: [
        ["Wahi baat dasvi baar aayi hai to usme naya kuch nahi hai.", "Chaho to use ek line mein likh do aur notebook band kar do."],
        ["Sochna alag cheez hai, gol gol ghoomna alag.", "Chaho to khud se poocho: is par aaj kuch ho sakta hai kya?"],
      ],
    },
  },
  {
    id: "wandering_mind_3",
    matter: "wandering_mind",
    fits: "forgets or loses things: keys, names, why they came into the room",
    lines: ["6.26a", "6.19a"],
    says: {
      en: [
        ["Keys need a home, not a better memory.", "You could put a bowl by the door and drop them in it every time."],
        ["Some things are better kept on paper than in your head.", "You could stick one note where you always look, such as the mirror."],
      ],
      hi: [
        ["चीज़ की जगह पक्की हो, तो उसे याद रखने का काम ही नहीं बचता।", "चाहो तो दरवाज़े के पास एक कटोरी रख दो, चाबी हर बार उसी में।"],
        ["सब कुछ दिमाग़ में रखना दिमाग़ का काम नहीं है।", "चाहो तो आईने पर एक पर्ची चिपका दो, वहाँ नज़र रोज़ जाती है।"],
      ],
      hinglish: [
        ["Chaabi ko yaad rakhne se aasaan hai uski ek jagah banana.", "Chaho to darwaze ke paas ek hook laga do."],
        ["Jo roz bhoolta hai, use dimaag se nikaal kar kahin likh dena behtar hai.", "Chaho to lock screen par kal ki teen cheezein likh do."],
      ],
    },
  },
  {
    id: "slow_learning_1",
    matter: "slow_learning",
    fits: "practises an instrument, a sport, a language, driving or drawing and sees little progress",
    lines: ["6.36a", "2.40a", "4.38a"],
    says: {
      en: [
        ["You can catch your own mistakes now. A beginner can't.", "You could record two minutes today and listen again in a month."],
        ["Stuck usually means one small part, not all of it.", "You could find the bit that trips you and go through only that, slowly, five times."],
      ],
      hi: [
        ["अपनी ग़लती ख़ुद पकड़ लेना भी सीखने का ही हिस्सा है।", "चाहो तो आज दो मिनट रिकॉर्ड कर लो, और महीने भर बाद फिर देखो।"],
        ["अक्सर पूरा काम नहीं, उसका कोई छोटा हिस्सा अटकता है।", "चाहो तो सिर्फ़ वही हिस्सा पाँच बार धीरे-धीरे दोहरा लो।"],
      ],
      hinglish: [
        ["Galti pakad mein aane lagi hai, to nazar tez ho gayi hai.", "Chaho to aaj ka ek chhota video rakh lo, agle mahine mila kar dekhna."],
        ["Rukawat aksar ek hi jagah hoti hai.", "Chaho to bas wahi hissa dheere dheere paanch baar kar lo."],
      ],
    },
  },
  {
    id: "slow_learning_2",
    matter: "slow_learning",
    fits: "cooking, a plant, a repair or a craft that went wrong",
    lines: ["2.40a", "4.38a"],
    says: {
      en: [
        ["That's one way it doesn't work, and now you know which.", "You could note the one thing you'd change: heat, water or time."],
        ["Somebody near you has ruined this exact thing before.", "You could ask them what they do differently now."],
      ],
      hi: [
        ["बिगड़ा सही, पर वजह हाथ लग गई तो घाटा नहीं।", "चाहो तो लिख लो कि अगली बार क्या बदलना है: आँच, पानी या वक़्त।"],
        ["घर में किसी ने यही चीज़ पहले भी बिगाड़ी है।", "चाहो तो उनसे पूछ लो कि वे अब क्या अलग करते हैं।"],
      ],
      hinglish: [
        ["Ye trial tha, agla iska sudhra hua version hai.", "Chaho to ek line likh lo ki is baar gadbad kahan hui."],
        ["Jisko ye aata hai, usne bhi ise kai baar bigaada hai.", "Chaho to usse uski trick pooch lo."],
      ],
    },
  },
  {
    id: "slow_learning_3",
    matter: "slow_learning",
    fits: "learns alone, or is too shy to ask for help",
    lines: ["4.34a"],
    says: {
      en: [
        ["Alone, nobody stops the small mistake.", "You could ask someone who does it well to watch you for five minutes."],
        ["A question takes a minute. Guessing takes a week.", "You could write your question in one line and send it to one person today."],
      ],
      hi: [
        ["अकेले सीखने में छोटी ग़लती पक्की हो जाती है।", "चाहो तो किसी जानकार से कहो कि पाँच मिनट साथ बैठकर देख ले।"],
        ["पूछने में एक मिनट लगता है, अंदाज़ा लगाने में हफ़्ता।", "चाहो तो सवाल एक लाइन में लिखकर आज ही किसी को भेज दो।"],
      ],
      hinglish: [
        ["Akele seekhne mein galti bhi akele hi pakki hoti hai.", "Chaho to jise ye accha aata hai, use bolo ki ek baar dekh le."],
        ["Poochne ki jhijhak ek minute ki hai.", "Chaho to apna sawaal ek line mein likh kar bhej do."],
      ],
    },
  },
  {
    id: "result_worry_1",
    matter: "result_worry",
    fits: "waits for the result of an exam or a test",
    lines: ["2.47a", "2.48a"],
    says: {
      en: [
        ["The paper is already written. Checking won't add a mark.", "You could pick one time tomorrow to look, and tell someone at home that's the time."],
        ["Your part ended when you put the pen down.", "You could plan something for result day that happens either way."],
      ],
      hi: [
        ["पेपर जा चुका है, बार-बार देखने से नंबर नहीं बदलते।", "चाहो तो कल देखने का एक वक़्त तय कर लो, बस एक।"],
        ["कलम रखते ही तुम्हारा हिस्सा पूरा हो गया था।", "चाहो तो रिज़ल्ट वाले दिन का एक ऐसा प्लान बना लो जो हर हाल में हो।"],
      ],
      hinglish: [
        ["Paper to ho chuka, refresh karne se number nahi badalte.", "Chaho to dekhne ka ek hi time rakh lo, subah ya shaam."],
        ["Tumhara kaam pen rakhte hi poora ho gaya tha.", "Chaho to result wale din kisi dost ke saath kuch tay kar lo, number jo bhi ho."],
      ],
    },
  },
  {
    id: "result_worry_2",
    matter: "result_worry",
    fits: "waits to hear about a job, an interview, an application or a decision at work",
    lines: ["2.47a", "5.12a", "2.48a"],
    says: {
      en: [
        ["Silence from an office usually means a slow office.", "You could send one polite line after a week."],
        ["You showed them what you have. The choosing is their part.", "You could write down the question that went badly, and your better answer to it."],
      ],
      hi: [
        ["दफ़्तर की चुप्पी का मतलब अक्सर सुस्त दफ़्तर होता है।", "चाहो तो हफ़्ते भर बाद एक छोटा सा मेल भेजकर पूछ लो।"],
        ["तुमने अपनी बात रख दी, चुनना अब उनका काम है।", "चाहो तो जो सवाल अटका था, उसका बेहतर जवाब लिखकर रख लो।"],
      ],
      hinglish: [
        ["HR ki speed tumhari value nahi batati.", "Chaho to ek hafte baad ek line ka follow-up bhej do."],
        ["Jo dikhana tha dikha diya, ab decision unka hai.", "Chaho to jo sawaal atak gaya tha use likh lo, better jawab ke saath."],
      ],
    },
  },
  {
    id: "result_worry_3",
    matter: "result_worry",
    fits: "afraid that a project, a shop, a video or a long effort will come to nothing",
    lines: ["2.47b", "18.26a", "5.12a"],
    says: {
      en: [
        ["Nobody can see the end from here. The next piece of it is in plain sight.", "You could decide what one good day's work on it is, and judge only the day."],
        ["What it has taught you stays with you, however it ends.", "You could list three things you can do now that you couldn't when it began."],
      ],
      hi: [
        ["आख़िर यहाँ से किसी को नहीं दिखता, अगला हिस्सा दिखता है।", "चाहो तो तय कर लो कि आज का काम कितना है, और बस उसी को गिनो।"],
        ["इस मेहनत ने जो सिखाया, वह नतीजे से अलग तुम्हारा है।", "चाहो तो तीन चीज़ें लिख लो जो शुरू में नहीं आती थीं और अब आती हैं।"],
      ],
      hinglish: [
        ["End yahan se nahi dikhta, aaj ka kaam dikhta hai.", "Chaho to aaj ke liye ek chhota target rakho aur sirf use dekho."],
        ["Views ya sale se pehle bhi kaam ka ek matlab hota hai.", "Chaho to ise us ek insaan ko dikhao jiske ye sach mein kaam aaye."],
      ],
    },
  },
  {
    id: "losing_1",
    matter: "losing",
    fits: "failed or did badly in an exam or a course",
    lines: ["6.5a", "18.26a"],
    says: {
      en: [
        ["The marks were bad. The months of work were real.", "You could write down one thing you understand now and didn't before."],
        ["One paper measured one morning.", "You could ask to see your answer sheet, and find the two questions that cost the most."],
      ],
      hi: [
        ["नंबर ख़राब आए, मेहनत झूठी नहीं थी।", "चाहो तो एक बात लिख लो जो पहले समझ नहीं आती थी और अब आती है।"],
        ["एक पेपर ने एक सुबह को नापा है, तुम्हें नहीं।", "चाहो तो कॉपी निकलवाकर देखो कि नंबर सबसे ज़्यादा कहाँ कटे।"],
      ],
      hinglish: [
        ["Number kharab aaye, mehnat jhoothi nahi thi.", "Chaho to ek topic likh lo jo ab clear hai aur pehle nahi tha."],
        ["Ek paper ne teen ghante naape hain, tumhe nahi.", "Chaho to answer sheet nikalwa kar dekho ki kahan atka."],
      ],
    },
  },
  {
    id: "losing_2",
    matter: "losing",
    fits: "turned down for a job, a team, a part or a course",
    lines: ["6.5a", "18.26a"],
    says: {
      en: [
        ["They were filling one chair, not passing judgement on you.", "You could write back, thank them, and ask what would have made the difference."],
        ["The work you prepared for them is still yours.", "You could send it to the next place almost as it is."],
      ],
      hi: [
        ["उन्हें एक कुर्सी भरनी थी, यह तुम पर फ़ैसला नहीं था।", "चाहो तो उन्हें लिखकर पूछो कि कमी कहाँ लगी।"],
        ["एक जगह की ना, हर जगह की ना नहीं है।", "चाहो तो जो तैयारी उनके लिए की थी, वही अगली जगह भेज दो।"],
      ],
      hinglish: [
        ["Unhe ek seat bharni thi, tumhari keemat nahi lagani thi.", "Chaho to ek line ka mail bhej kar feedback maang lo."],
        ["Na ek jagah ne kaha hai, har jagah ne nahi.", "Chaho to usi taiyari ko thoda badal kar agli jagah laga do."],
      ],
    },
  },
  {
    id: "losing_3",
    matter: "losing",
    fits: "lost a match or a competition, or came second",
    lines: ["6.5a", "18.26a"],
    says: {
      en: [
        ["The scoreboard has finished talking. The practice hasn't.", "You could go to the next one with a single thing to work on."],
        ["To come that close, a lot had to go right.", "You could watch the last five minutes again and write down the one move you'd change."],
      ],
      hi: [
        ["स्कोर बोल चुका, अब अभ्यास की बारी है।", "चाहो तो अगली बार सिर्फ़ एक कमी पर काम करो।"],
        ["इतने पास पहुँचने में बहुत कुछ सही भी हुआ है।", "चाहो तो वह एक चाल लिख लो जो अगली बार बदलनी है।"],
      ],
      hinglish: [
        ["Score final hai, practice nahi.", "Chaho to agli practice ke liye bas ek cheez chun lo."],
        ["Itne paas aane mein bahut kuch sahi bhi gaya hai.", "Chaho to aakhri paanch minute ka video dobara dekh lo."],
      ],
    },
  },
  {
    id: "nerves_1",
    matter: "nerves",
    fits: "scared before a speech, an interview, an exam, a stage or a first day",
    lines: ["18.30a", "18.33a", "18.26a"],
    says: {
      en: [
        ["Shaky hands can still hold the first sentence.", "You could learn only the first line by heart, and read the rest."],
        ["The people in that room want the hour to go well too.", "You could practise the first minute out loud, standing up, in front of one person."],
      ],
      hi: [
        ["काँपते हाथ भी पहला वाक्य पकड़ सकते हैं।", "चाहो तो सिर्फ़ पहली लाइन रट लो, बाक़ी देखकर बोलना।"],
        ["सामने बैठे लोग भी चाहते हैं कि बात ठीक से हो।", "चाहो तो किसी एक के सामने खड़े होकर पहला मिनट बोलकर देखो।"],
      ],
      hinglish: [
        ["Haath kaanpein to bhi pehli line boli ja sakti hai.", "Chaho to bas pehli line yaad karo, baaki points dekh kar."],
        ["Saamne wale tumhe girane nahi, sunne baithe hain.", "Chaho to aaj kisi ek dost ko pehla minute suna do."],
      ],
    },
  },
  {
    id: "nerves_2",
    matter: "nerves",
    fits: "shy, finds it hard to talk to people or to go to a gathering",
    lines: ["18.30a", "18.33a"],
    says: {
      en: [
        ["One person is easier than a room.", "You could look for someone else standing alone, and say hello there first."],
        ["You don't have to be interesting. Being interested is plenty.", "You could go with one question in your pocket, and leave once you've asked it."],
      ],
      hi: [
        ["सबसे नहीं, किसी एक से बात करनी है।", "चाहो तो पहले उसके पास जाओ जो ख़ुद अकेला खड़ा हो।"],
        ["अच्छा बोलने वाले बहुत होते हैं, अच्छा सुनने वाले कम।", "चाहो तो एक सवाल सोचकर जाओ, बाक़ी बात वे ख़ुद कर लेते हैं।"],
      ],
      hinglish: [
        ["Poore kamre se nahi, ek insaan se baat karni hai.", "Chaho to pehle usse hello bolo jo khud akela khada ho."],
        ["Interesting lagna kaam nahi hai, ek sawaal poochna kaafi hai.", "Chaho to ghar se hi ek sawaal soch kar niklo."],
      ],
    },
  },
  {
    id: "nerves_3",
    matter: "nerves",
    fits: "keeps worrying about something that might happen",
    lines: ["18.30a", "18.33a"],
    says: {
      en: [
        ["What might happen is one list. What you'd do about it is another, and it's the useful one.", "You could write the worst case in one line, and your first step under it."],
        ["So far it's a thought. Nothing has happened yet.", "You could choose one small thing that would make you readier, and do that one."],
      ],
      hi: [
        ["अभी तक यह ख़याल है, ख़बर नहीं।", "चाहो तो एक लाइन में सबसे बुरा लिखो, और उसके नीचे अपना पहला क़दम।"],
        ["जो हुआ नहीं, उसकी तैयारी हो सकती है, पहरेदारी नहीं।", "चाहो तो एक छोटी तैयारी चुनो और आज वही कर लो।"],
      ],
      hinglish: [
        ["Abhi ye khayal hai, khabar nahi.", "Chaho to likh lo: agar aisa hua, to sabse pehla kaam kya."],
        ["Is dar mein ek khaali jagah hai, jahan plan hona chahiye.", "Chaho to wahan do line ka plan likh do."],
      ],
    },
  },
  {
    id: "own_anger_1",
    matter: "own_anger",
    fits: "shouted at family or children, loses their temper at home",
    lines: ["2.63a", "16.2a", "5.23a"],
    says: {
      en: [
        ["The shouting is over. The next hour still belongs to you.", "You could go back and say one thing: that the shouting wasn't their fault."],
        ["It gives a sign first: a tight jaw, a faster voice.", "You could agree on a word at home that means you're stepping out for two minutes."],
      ],
      hi: [
        ["आवाज़ ऊँची हो चुकी, अगला घंटा अभी तुम्हारे हाथ में है।", "चाहो तो लौटकर इतना कह दो कि चिल्लाना उनकी ग़लती से नहीं हुआ।"],
        ["ग़ुस्से से पहले जबड़ा कसता है या आवाज़ तेज़ होती है।", "चाहो तो घर में एक शब्द तय कर लो, जिसका मतलब हो: दो मिनट बाहर।"],
      ],
      hinglish: [
        ["Chillana ho gaya, par baat wahan khatam nahi hui.", "Chaho to wapas jaakar bol do ki awaaz unchi karna galat tha."],
        ["Gussa aane se pehle ek signal deta hai.", "Chaho to agli baar us signal par do minute ke liye kamre se nikal jao."],
      ],
    },
  },
  {
    id: "own_anger_2",
    matter: "own_anger",
    fits: "gets angry fast, over small things, in traffic or at work",
    lines: ["2.62b", "3.37a", "5.23a"],
    says: {
      en: [
        ["Anger over a small thing is often about an earlier one.", "You could look back tonight for what was already bothering you."],
        ["There's a gap between the spark and the words. It's short, but it's yours.", "You could fill it with one act: put down whatever is in your hand."],
      ],
      hi: [
        ["छोटी बात पर आया ग़ुस्सा अक्सर किसी और बात का होता है।", "चाहो तो रात को सोचो कि आज सबसे पहले क्या चुभा था।"],
        ["चिंगारी और शब्दों के बीच थोड़ी जगह होती है।", "चाहो तो उस पल हाथ की चीज़ नीचे रख दो, फिर बोलो।"],
      ],
      hinglish: [
        ["Choti baat par itna gussa aaye to asli baat koi aur hoti hai.", "Chaho to raat ko likh lo ki aaj pehle kya khatka tha."],
        ["Bolne se pehle ka ek second tumhara hota hai.", "Chaho to us second mein bas haath ki cheez neeche rakh do."],
      ],
    },
  },
  {
    id: "own_anger_3",
    matter: "own_anger",
    fits: "wrote or is about to send an angry message",
    lines: ["2.63a", "16.2a"],
    says: {
      en: [
        ["If it's true tonight, it's true tomorrow.", "You could write it all in your notes and not in the chat, and read it over breakfast."],
        ["Angry words travel faster than corrections.", "You could cut it down to the one sentence you'd stand by next week."],
      ],
      hi: [
        ["जो बात सही है, वह सुबह भी सही रहती है।", "चाहो तो उसे नोट्स में लिखकर रख दो, चैट में नहीं।"],
        ["भेजा हुआ मैसेज लौटकर नहीं आता।", "चाहो तो उसमें से बस वह एक वाक्य रखो जिस पर अगले हफ़्ते भी टिका जा सके।"],
      ],
      hinglish: [
        ["Jo sach hai wo subah bhi sach rehta hai.", "Chaho to abhi notes mein likh do, send ka faisla kal."],
        ["Delete karne se pehle bhi log padh lete hain.", "Chaho to poore message ko ek seedhi line bana do."],
      ],
    },
  },
  {
    id: "put_down_1",
    matter: "put_down",
    fits: "people laughed at them, or at their idea, accent, clothes or work",
    lines: ["6.5a", "18.26a"],
    says: {
      en: [
        ["Laughing took them a second. It settles nothing about you.", "You could ask one of them, alone, what they meant by it."],
        ["They saw one minute of you.", "You could tell it to the person whose opinion you'd ask for anyway."],
      ],
      hi: [
        ["हँस देना जवाब देना नहीं होता।", "चाहो तो उनमें से किसी एक से अकेले में पूछ लो कि बात क्या थी।"],
        ["उन्होंने तुम्हारा एक मिनट देखा है, पूरी बात नहीं।", "चाहो तो यह उसे बताओ जिसकी राय तुम्हारे लिए मायने रखती है।"],
      ],
      hinglish: [
        ["Hansne mein ek second lagta hai, samajhne mein zyada.", "Chaho to unme se ek se alag se pooch lo ki problem kahan lagi."],
        ["Unki hansi tumhara report card nahi hai.", "Chaho to ye us dost ko bata do jo seedha bolta hai."],
      ],
    },
  },
  {
    id: "put_down_2",
    matter: "put_down",
    fits: "criticised or corrected harshly by a boss, a teacher or a relative",
    lines: ["6.5a", "18.26a"],
    says: {
      en: [
        ["Part of it may be useful, and the tone can still be wrong.", "You could take the one point you agree with, and leave the rest in that room."],
        ["They judged a piece of work, however they put it.", "You could go back with one question: what would a good version look like?"],
      ],
      hi: [
        ["बात में कुछ काम का हो सकता है, लहजा फिर भी ग़लत था।", "चाहो तो एक काम की बात रख लो, बाक़ी वहीं छोड़ दो।"],
        ["उन्होंने एक काम पर कहा है, पूरे इंसान पर नहीं।", "चाहो तो जाकर पूछो कि सही किया हुआ कैसा दिखता।"],
      ],
      hinglish: [
        ["Point sahi ho sakta hai aur tone phir bhi galat.", "Chaho to ek kaam ki baat rakh lo, baaki us kamre mein hi chhod do."],
        ["Comment kaam par tha, tum par nahi.", "Chaho to unse pooch lo ki accha version kaisa hota."],
      ],
    },
  },
  {
    id: "put_down_3",
    matter: "put_down",
    fits: "passed over for a promotion or a role, not taken seriously, not listened to",
    lines: ["6.5a", "18.26a"],
    says: {
      en: [
        ["Being overlooked isn't the same as being weighed.", "You could ask the person who decided what they'd need to see next time."],
        ["They may not know what you're after.", "You could ask for ten minutes, and name the role or the work you'd like."],
      ],
      hi: [
        ["नज़र न पड़ना और परखा जाना, दो अलग बातें हैं।", "चाहो तो जिसने तय किया, उनसे पूछो कि अगली बार क्या देखना है।"],
        ["हो सकता है उन्हें पता ही न हो कि तुम्हें क्या चाहिए।", "चाहो तो दस मिनट माँगो और साफ़ कह दो कि कौन सा काम चाहिए।"],
      ],
      hinglish: [
        ["Unki nazar nahi padi, aur wo faisla nahi hota.", "Chaho to decide karne wale se seedha pooch lo ki unhe kya dekhna tha."],
        ["Shayad unhe pata hi nahi ki tumhe kya chahiye.", "Chaho to ek chhoti meeting maango aur saaf bol do."],
      ],
    },
  },
  {
    id: "embarrassed_1",
    matter: "embarrassed",
    fits: "said or did something silly or awkward in front of people",
    lines: ["6.5a", "12.18a"],
    says: {
      en: [
        ["You remember it in close-up. They saw it in the middle of a busy day.", "You could tell it yourself, as a funny story, before the week is out."],
        ["Try to recall an awkward thing someone else did last week. It takes a while.", "You could message one person who was there, about something else entirely."],
      ],
      hi: [
        ["तुम्हें वह पल पास से दिखता है, उन्हें भीड़ में से दिखा था।", "चाहो तो यह क़िस्सा किसी दोस्त को हँसी की तरह सुना दो।"],
        ["पिछले हफ़्ते किसी और ने क्या गड़बड़ की थी, याद है?", "चाहो तो वहाँ मौजूद किसी एक को किसी और ही बात पर मैसेज कर दो।"],
      ],
      hinglish: [
        ["Tumhe wo scene zoom karke dikhta hai, baaki log scroll kar gaye.", "Chaho to ye kissa khud hi kisi ko suna do, hansi ke saath."],
        ["Doosron ki aisi galtiyan kitni yaad hain? Unhe bhi bas utni hi.", "Chaho to group mein kisi aur baat ka message daal do."],
      ],
    },
  },
  {
    id: "embarrassed_2",
    matter: "embarrassed",
    fits: "froze, forgot the words or made a mistake on stage, in class or in a meeting",
    lines: ["6.5a", "12.18a"],
    says: {
      en: [
        ["That pause was long only from the inside.", "You could send the point you lost, in two lines, to the people who were there."],
        ["Forgetting the words isn't forgetting the subject.", "You could keep three words on a card next time, just three."],
      ],
      hi: [
        ["वह चुप्पी अंदर से लंबी थी, बाहर से कुछ सेकंड की।", "चाहो तो जो बात छूट गई, वह दो लाइन में लिखकर भेज दो।"],
        ["शब्द भूलना और बात न जानना अलग हैं।", "चाहो तो अगली बार हथेली जितनी पर्ची पर तीन शब्द लिख लो।"],
      ],
      hinglish: [
        ["Andar se wo pause lamba tha, bahar se do second ka.", "Chaho to jo point chhoot gaya, wo mail mein bhej do."],
        ["Line bhooli thi, topic nahi.", "Chaho to agli baar ek card par bas teen words rakh lo."],
      ],
    },
  },
  {
    id: "embarrassed_3",
    matter: "embarrassed",
    fits: "keeps replaying an old embarrassing moment",
    lines: ["6.26a", "6.26b"],
    says: {
      en: [
        ["It has been replayed far more often than it happened.", "You could write it down once, right to the end, and put today's date on it."],
        ["The person in that memory had only that day's knowledge to work with.", "You could say to them what you'd say to a friend."],
      ],
      hi: [
        ["वह पल एक बार हुआ, चला सौ बार है।", "चाहो तो उसे एक बार पूरा लिख दो, तारीख़ के साथ।"],
        ["उस दिन जितना पता था, उतने में ही किया था।", "चाहो तो ख़ुद से वही कहो जो किसी दोस्त से कहा जाता।"],
      ],
      hinglish: [
        ["Hua ek baar tha, replay roz hota hai.", "Chaho to use ek baar likh kar us par aaj ki date daal do."],
        ["Us din tumhare paas aaj wali samajh nahi thi.", "Chaho to khud ko wahi bolo jo kisi dost ko bola jaata."],
      ],
    },
  },
  {
    id: "wronged_1",
    matter: "wronged",
    fits: "someone took credit for their work or idea",
    lines: ["16.1a", "16.1b", "17.15a"],
    says: {
      en: [
        ["Your name belongs on it, and that's worth saying out loud.", "You could send the file round yourself next time, with your name and the date on it."],
        ["Tell them once, directly, before you take it higher.", "You could say it plainly: I made this, and it should carry my name."],
      ],
      hi: [
        ["काम तुम्हारा है, यह बात नाम लेकर कहने लायक़ है।", "चाहो तो अगली बार फ़ाइल ख़ुद भेजो, नाम और तारीख़ के साथ।"],
        ["पहले उसी से सीधे बात, फिर ऊपर।", "चाहो तो बस इतना कहो: यह मेरा काम है, इस पर नाम भी मेरा हो।"],
      ],
      hinglish: [
        ["Kaam tumhara hai to naam bhi bolna banta hai.", "Chaho to agli file khud mail karo, sabko CC mein rakh kar."],
        ["Ye baat pehle usi se akele mein karne wali hai.", "Chaho to seedha bolo: ye mera kaam hai, agli baar mera naam bhi likhna."],
      ],
    },
  },
  {
    id: "wronged_2",
    matter: "wronged",
    fits: "lied to or cheated by a friend, a partner, a seller or a colleague",
    lines: ["17.15a", "16.1a", "18.30b"],
    says: {
      en: [
        ["Start with what you know for sure, and say only that.", "You could ask them one plain question about it, and wait for the whole answer."],
        ["Write down what was said and when, while it's fresh.", "You could show it to someone fair before you choose what comes next."],
      ],
      hi: [
        ["पहले उतना ही कहो जितना पक्का पता है।", "चाहो तो एक सीधा सवाल पूछो और जवाब पूरा सुन लो।"],
        ["क्या कहा गया और कब, यह अभी लिख लेना काम आता है।", "चाहो तो आगे कुछ करने से पहले किसी निष्पक्ष इंसान को दिखा लो।"],
      ],
      hinglish: [
        ["Jo pakka pata hai, baat wahin se shuru hoti hai.", "Chaho to ek seedha sawaal poocho, aur jawab poora sun lo."],
        ["Kya bola gaya aur kab, ye aaj hi likh lena kaam aata hai.", "Chaho to kisi fair insaan ko dikha kar agla step socho."],
      ],
    },
  },
  {
    id: "wronged_3",
    matter: "wronged",
    fits: "someone told their secret, read their diary or phone, or crossed a line",
    lines: ["16.1a", "17.15a", "18.30b"],
    says: {
      en: [
        ["This one is worth telling them to their face: that was private.", "You could say what you want from now on, such as asking before they touch your phone."],
        ["Ask them who else knows. It's a fair question.", "You could write to those people yourself, in your own words."],
      ],
      hi: [
        ["यह बात उनसे सीधे कहने की है कि वह निजी था।", "चाहो तो साफ़ बता दो कि आगे से क्या नहीं चलेगा।"],
        ["उनसे पूछ लेना ठीक है कि और किस-किस को पता है।", "चाहो तो उन लोगों को अपनी बात ख़ुद बता दो।"],
      ],
      hinglish: [
        ["Unhe bolna banta hai ki ye private tha.", "Chaho to ek baat saaf rakh do: bina pooche phone nahi chhoona."],
        ["Pehle ye pooch lo ki baat kahan tak gayi.", "Chaho to un logon ko khud bata do, apne shabdon mein."],
      ],
    },
  },
  {
    id: "wronged_4",
    matter: "wronged",
    fits: "only remembered when others need something: favours, lifts, errands",
    lines: ["16.1b", "18.30b"],
    says: {
      en: [
        ["Tell them before the next time, not in the middle of it.", "You could say which days work for you, and that the other days need a question first."],
        ["It's fair to say it: a favour is something people ask for.", "You could answer the next one with a day of your own choosing."],
      ],
      hi: [
        ["यह बात अगली बार से पहले कहने की है, उसी वक़्त नहीं।", "चाहो तो बता दो कि कौन से दिन ठीक हैं, बाक़ी दिन पहले पूछ लिया जाए।"],
        ["मदद माँगी जाती है, मान नहीं ली जाती। यह कहा जा सकता है।", "चाहो तो अगली बार जवाब उसी वक़्त मत दो, शाम को दो।"],
      ],
      hinglish: [
        ["Ye baat agli baar se pehle bolne ki hai, us waqt nahi.", "Chaho to do din bata do jo tumhe suit karte hain, baaki din pehle pooch kar."],
        ["Favour poocha jaata hai, assume nahi kiya jaata. Itna bolna theek hai.", "Chaho to agli call par bas itna bolo: dekh kar shaam ko batana theek rahega?"],
      ],
    },
  },
  {
    id: "treated_unfairly_1",
    matter: "treated_unfairly",
    fits: "a boss, a teacher or a senior shouts at them or humiliates them",
    lines: ["16.1a", "16.1b", "18.30b"],
    says: {
      en: [
        ["Write down the day, the words and who was there.", "You could take that note to HR, or to a senior you trust, before you speak to the person."],
        ["Work can be corrected without shouting, and it's fair to say so.", "You could ask in writing for feedback to be given in private from now on."],
      ],
      hi: [
        ["तारीख़, शब्द और वहाँ कौन था, यह लिख लेना काम आता है।", "चाहो तो उसे लेकर किसी भरोसेमंद सीनियर के पास जाओ।"],
        ["ग़लती चिल्लाए बिना भी बताई जा सकती है, और यह कहना जायज़ है।", "चाहो तो लिखकर कहो कि आगे से बात अकेले में हो।"],
      ],
      hinglish: [
        ["Date, shabd aur wahan kaun tha, ye likh lena kaam aata hai.", "Chaho to wo note HR ya kisi bharosemand senior ko dikha do."],
        ["Feedback bina chillaye bhi diya jaata hai, ye bolna galat nahi.", "Chaho to mail mein likh do ki aage se baat akele mein ho."],
      ],
    },
  },
  {
    id: "treated_unfairly_2",
    matter: "treated_unfairly",
    fits: "left with everyone's work, at home or in the office, and nobody helps",
    lines: ["16.1b", "18.30b"],
    says: {
      en: [
        ["Name the jobs out loud. Most of them can't be seen until someone says them.", "You could put the week's list on the fridge and ask each person to pick two."],
        ["Say which one you're not doing this week, before the week starts.", "You could hand it to one person by name, with a day."],
      ],
      hi: [
        ["कामों के नाम बोलकर गिनाओ, बिना कहे ये किसी को दिखते नहीं।", "चाहो तो हफ़्ते की लिस्ट दीवार पर लगा दो और सबसे कहो कि दो-दो चुन लें।"],
        ["पहले ही बता दो कि इस हफ़्ते कौन सा काम तुम्हारे हिस्से में नहीं है।", "चाहो तो वह काम किसी एक को नाम लेकर सौंप दो।"],
      ],
      hinglish: [
        ["Kaam ki list bol kar sunao, bina bole kisi ko dikhti nahi.", "Chaho to list fridge par laga do aur sabko do do kaam chunne bolo."],
        ["Pehle hi bata do ki is hafte kaunsa kaam tumhara nahi hai.", "Chaho to wo kaam kisi ek ko naam lekar de do, din ke saath."],
      ],
    },
  },
  {
    id: "treated_unfairly_3",
    matter: "treated_unfairly",
    fits: "blamed for something others did",
    lines: ["16.1a", "16.1b", "18.30b"],
    says: {
      en: [
        ["Say what happened, in order, without guessing at anyone's reasons.", "You could write it in five lines and send it to the person who blamed you."],
        ["Ask them what they were told, and by whom.", "You could bring the message or the mail that shows it."],
      ],
      hi: [
        ["जो हुआ, उसी क्रम में बता दो, किसी की नीयत पर कुछ कहे बिना।", "चाहो तो पाँच लाइन में लिखकर उन्हें भेज दो।"],
        ["उनसे पूछो कि उन्हें बताया क्या गया, और किसने बताया।", "चाहो तो वह मैसेज या मेल भी साथ दिखा दो।"],
      ],
      hinglish: [
        ["Jo hua, use time ke hisaab se bata do, bas.", "Chaho to paanch line mein likh kar bhej do."],
        ["Pehle ye poocho ki unhe bataya kisne.", "Chaho to wo chat ya mail dikha do jisme sab saaf hai."],
      ],
    },
  },
  {
    id: "treated_unfairly_4",
    matter: "treated_unfairly",
    fits: "bullied, or treated worse than the others at work, at college or in a group",
    lines: ["16.1a", "18.30b"],
    says: {
      en: [
        ["This is more than one person should sort out alone. Tell someone who can act on it.", "You could keep the messages, with dates, and show them to that person."],
        ["Talk to one person who has seen it happen.", "You could ask them to come along when you report it."],
      ],
      hi: [
        ["यह अकेले सुलझाने की बात नहीं, किसी ज़िम्मेदार को बताने की है।", "चाहो तो मैसेज और तारीख़ें सँभालकर उन्हें दिखा दो।"],
        ["जिसने यह होते देखा है, पहले उससे बात करो।", "चाहो तो शिकायत करने जाते वक़्त उन्हें साथ ले जाओ।"],
      ],
      hinglish: [
        ["Ye akele sambhalne ki baat nahi, kisi zimmedaar ko batane ki hai.", "Chaho to screenshots date ke saath rakh lo aur unhe dikha do."],
        ["Jisne ye hote dekha hai, pehle usse baat karo.", "Chaho to complaint ke time use saath le jao."],
      ],
    },
  },
  {
    id: "distant_friend_1",
    matter: "distant_friend",
    fits: "a friend doesn't reply, or replies less and less",
    lines: ["6.32a", "17.15a"],
    says: {
      en: [
        ["No answer says very little about why.", "You could send one line that needs no reply, like an old photo of the two of you."],
        ["Friendships go quiet for dull reasons too: work, exams, a broken phone.", "You could ring once, at an hour when they used to pick up."],
      ],
      hi: [
        ["जवाब न आना, अपने आप में कोई जवाब नहीं है।", "चाहो तो कोई पुरानी फ़ोटो भेज दो, जिस पर कुछ कहना न पड़े।"],
        ["कई बार वजह बस काम होती है।", "चाहो तो एक बार फ़ोन मिला लो, उसी वक़्त जब पहले बात होती थी।"],
      ],
      hinglish: [
        ["Seen ka matlab sirf seen hota hai.", "Chaho to ek purani photo bhej do, bina kisi sawaal ke."],
        ["Reply na aane ki wajah aksar boring hoti hai.", "Chaho to text chhod kar ek baar call kar lo."],
      ],
    },
  },
  {
    id: "distant_friend_2",
    matter: "distant_friend",
    fits: "friends left them out of a plan, a trip or a group",
    lines: ["6.32a", "16.1b"],
    says: {
      en: [
        ["Ask before you decide what it meant.", "You could tell one of them that you'd have liked to come."],
        ["Wanting to be asked is fair.", "You could make the next plan yourself, with the one friend you missed most."],
      ],
      hi: [
        ["मतलब निकालने से पहले एक बार पूछ लेना ठीक है।", "चाहो तो उनमें से किसी एक से कह दो कि तुम्हारा भी मन था।"],
        ["बुलाए जाने की चाह ग़लत नहीं है।", "चाहो तो अगला प्लान ख़ुद बनाओ, उस दोस्त के साथ जिसकी कमी सबसे ज़्यादा लगी।"],
      ],
      hinglish: [
        ["Plan ka baad mein pata chale, to itna bola ja sakta hai ki bura laga.", "Chaho to ek dost ko bol do ki agli baar pehle bata de."],
        ["Ho sakta hai unhone socha hi na ho, aur ye poochne se hi khulta hai.", "Chaho to agla plan tum rakho, chhota sa, do logon ka."],
      ],
    },
  },
  {
    id: "distant_friend_3",
    matter: "distant_friend",
    fits: "a friend moved away, got married or grew apart",
    lines: ["6.32a"],
    says: {
      en: [
        ["The friendship used to have a place. Now it needs a time.", "You could fix one call, the same day every month."],
        ["You both have days now that the other hasn't seen.", "You could send a voice note about something ordinary from today."],
      ],
      hi: [
        ["पहले दोस्ती की एक जगह थी, अब उसे एक वक़्त चाहिए।", "चाहो तो महीने का एक दिन पक्का कर लो, बस उस फ़ोन के लिए।"],
        ["दोनों के दिन बदल गए, यानी बताने को नई बातें भी हैं।", "चाहो तो आज की कोई मामूली बात वॉइस नोट में भेज दो।"],
      ],
      hinglish: [
        ["Pehle milne ki jagah thi, ab call ka time chahiye.", "Chaho to mahine ka ek Sunday isi ke naam rakh do."],
        ["Ab dono ke paas aisi baatein hain jo doosre ne suni nahi.", "Chaho to aaj ka ek random voice note bhej do."],
      ],
    },
  },
  {
    id: "alone_in_a_new_place_1",
    matter: "alone_in_a_new_place",
    fits: "new city or hostel, evenings alone, misses home",
    lines: ["6.32a", "18.20a"],
    says: {
      en: [
        ["A place starts to know you when you keep turning up in the same corner of it.", "You could pick one tea stall or park and go at the same hour this week."],
        ["Home took years to become home.", "You could ring someone there tonight while you walk down a street you don't know yet."],
      ],
      hi: [
        ["शहर तब अपना लगने लगता है जब कोई दुकान वाला पहचानने लगे।", "चाहो तो इस हफ़्ते रोज़ एक ही वक़्त एक ही दुकान पर जाओ।"],
        ["घर भी बरसों में घर बना था।", "चाहो तो आज शाम फ़ोन पर घर वालों को अपनी नई गली दिखाओ।"],
      ],
      hinglish: [
        ["Naya sheher tab apna lagta hai jab chai wala naam jaan jaaye.", "Chaho to is hafte ek hi tapri par roz jao."],
        ["Ghar bhi ek din mein ghar nahi bana tha.", "Chaho to aaj ghar video call karo aur unhe apna mohalla dikhao."],
      ],
    },
  },
  {
    id: "alone_in_a_new_place_2",
    matter: "alone_in_a_new_place",
    fits: "new office, class or team, knows nobody, eats alone",
    lines: ["6.32a", "18.20a"],
    says: {
      en: [
        ["You need one familiar face, not the whole floor.", "You could ask one person something small, such as where people go for lunch."],
        ["Everyone there had a first week, and most of them remember it.", "You could sit near the same person two days running."],
      ],
      hi: [
        ["सबसे नहीं, पहले एक चेहरे से पहचान चाहिए।", "चाहो तो किसी एक से छोटी सी बात पूछो, जैसे कि लंच के लिए सब कहाँ जाते हैं।"],
        ["वहाँ बैठा हर इंसान कभी नया था।", "चाहो तो दो दिन लगातार एक ही इंसान के पास बैठकर देखो।"],
      ],
      hinglish: [
        ["Ek insaan se jaan pehchaan kaafi hai, abhi ke liye.", "Chaho to ek chhota sawaal poocho, jaise lunch ke liye log kahan jaate hain."],
        ["Wahan sabka ek pehla hafta tha.", "Chaho to do din lagataar ek hi insaan ke paas baitho."],
      ],
    },
  },
  {
    id: "irritating_people_1",
    matter: "irritating_people",
    fits: "noise from neighbours, loud music, a barking dog",
    lines: ["17.15a", "16.1b"],
    says: {
      en: [
        ["They may not know how it sounds on your side. Tell them.", "You could knock in the daytime, when nobody is angry, and name the hour that matters."],
        ["Write down the hours for three days.", "You could show that to the building office if a word at the door changes nothing."],
      ],
      hi: [
        ["हो सकता है उन्हें पता ही न हो कि आवाज़ इधर कितनी आती है। बता देना ठीक है।", "चाहो तो दिन में जाकर कहो, जब कोई ग़ुस्से में न हो।"],
        ["तीन दिन तक लिख लो कि शोर कब-कब होता है।", "चाहो तो बात न बनने पर वही पर्ची सोसाइटी को दिखा दो।"],
      ],
      hinglish: [
        ["Unhe shayad pata hi nahi ki awaaz idhar kitni aati hai. Ek baar bolna banta hai.", "Chaho to din mein jaakar bolo, raat ke jhagde mein nahi."],
        ["Teen din shor ka time likh lo.", "Chaho to baat na bane to society office ko wahi dikha do."],
      ],
    },
  },
  {
    id: "irritating_people_2",
    matter: "irritating_people",
    fits: "a roommate, a sibling or a colleague takes or uses their things",
    lines: ["17.15a", "16.1b"],
    says: {
      en: [
        ["This one is worth telling them the same day.", "You could say which things are fine to borrow, and which need a question first."],
        ["Ask for it back by name and by day.", "You could put your name on it, half as a joke and half not."],
      ],
      hi: [
        ["यह बात उसी दिन कह देने लायक़ है।", "चाहो तो बता दो कि कौन सी चीज़ ले सकते हैं, और कौन सी पूछकर।"],
        ["चीज़ का नाम और दिन बताकर वापस माँगना ठीक है।", "चाहो तो उस पर अपने नाम की पर्ची लगा दो।"],
      ],
      hinglish: [
        ["Ye baat usi din bol dene wali hai.", "Chaho to bata do ki kya share ho sakta hai aur kya pooch kar."],
        ["Cheez ka naam lekar seedha bolo ki kab wapas chahiye.", "Chaho to us par apne naam ka sticker chipka do."],
      ],
    },
  },
  {
    id: "irritating_people_3",
    matter: "irritating_people",
    fits: "rude strangers, pushing in a queue, bad service",
    lines: ["17.15a", "18.30b"],
    says: {
      en: [
        ["Say it once, clearly: the line starts back there.", "You could say it to the person at the counter too. Keeping order is their job."],
        ["Tell them what you need, not what they are.", "You could ask for their name, and write it down if it comes to that."],
      ],
      hi: [
        ["एक बार साफ़ कहना काफ़ी है: लाइन पीछे से है।", "चाहो तो काउंटर वाले से भी कह दो, यह देखना उनका काम है।"],
        ["उन्हें यह बताओ कि तुम्हें क्या चाहिए, यह नहीं कि वे कैसे हैं।", "चाहो तो उनका नाम पूछकर लिख लो।"],
      ],
      hinglish: [
        ["Ek baar saaf bolna kaafi hai: line peeche se hai.", "Chaho to counter wale ko bhi bol do, ye dekhna uska kaam hai."],
        ["Unhe ye bolo ki tumhe kya chahiye, ye nahi ki wo kaise hain.", "Chaho to staff ka naam pooch kar note kar lo."],
      ],
    },
  },
  {
    id: "irritating_people_4",
    matter: "irritating_people",
    fits: "a relative or neighbour leaves children, guests or errands with them without asking",
    lines: ["16.1b", "18.30b"],
    says: {
      en: [
        ["Say it on an ordinary day, not at the door with the bags already down.", "You could say which days are fine, and ask for a call the evening before."],
        ["Helping is one thing and being assumed is another. You can say that.", "You could name one day this week when the answer is no."],
      ],
      hi: [
        ["यह बात दरवाज़े पर नहीं, किसी आम दिन फ़ोन पर कहने की है।", "चाहो तो बता दो कि कौन से दिन ठीक हैं, और एक शाम पहले फ़ोन आ जाए।"],
        ["मदद करना और मान लिया जाना अलग बातें हैं, यह कहा जा सकता है।", "चाहो तो इस हफ़्ते का एक दिन साफ़ बता दो जब यह नहीं हो पाएगा।"],
      ],
      hinglish: [
        ["Ye darwaze par nahi, ek normal din call karke bolne ki baat hai.", "Chaho to bolo ki kaunse din theek hain, aur ek din pehle phone aa jaaye."],
        ["Help karna alag hai, assume kiya jaana alag. Itna bola ja sakta hai.", "Chaho to is hafte ek din clear bol do ki us din nahi ho paayega."],
      ],
    },
  },
  {
    id: "children_1",
    matter: "children",
    fits: "a child who doesn't listen, or refuses homework or bed",
    lines: ["3.21a", "6.32a", "17.15a"],
    says: {
      en: [
        ["From across the room it's noise. At their height it's a sentence.", "You could sit down, ask for one thing, and wait."],
        ["A choice of two goes further than an order.", "You could ask which comes first, the bag or the bath."],
      ],
      hi: [
        ["दूर से कही बात शोर लगती है, पास बैठकर कही बात सुनाई देती है।", "चाहो तो उनकी ऊँचाई पर बैठकर सिर्फ़ एक बात कहो।"],
        ["हुक्म से ज़्यादा काम दो में से एक चुनने देना करता है।", "चाहो तो पूछो कि पहले बस्ता लगेगा या पहले नहाना होगा।"],
      ],
      hinglish: [
        ["Door se bola to shor hai, paas baith kar bola to baat hai.", "Chaho to neeche baith kar sirf ek cheez maango."],
        ["Order se zyada choice chalti hai.", "Chaho to poocho: pehle homework ya pehle bag?"],
      ],
    },
  },
  {
    id: "children_2",
    matter: "children",
    fits: "children who fight, scream, throw things or keep interrupting",
    lines: ["3.21a", "5.23a", "17.15a"],
    says: {
      en: [
        ["First the noise, then the lesson. They don't fit in the same minute.", "You could hear each child alone for five minutes, without the other one there."],
        ["They copy the volume before they copy the words.", "You could say the next thing more quietly than feels normal."],
      ],
      hi: [
        ["पहले शोर थमे, समझाना बाद में।", "चाहो तो दोनों को पाँच मिनट अलग बिठाकर एक-एक की सुनो।"],
        ["बच्चे शब्द से पहले आवाज़ का सुर पकड़ते हैं।", "चाहो तो अगली बात जान-बूझकर धीमे बोलो।"],
      ],
      hinglish: [
        ["Pehle shor ruke, lecture baad mein.", "Chaho to dono ko alag bitha kar ek ek ki suno."],
        ["Bacche volume pehle copy karte hain, baat baad mein.", "Chaho to agli line jaan boojh kar dheere bolo."],
      ],
    },
  },
  {
    id: "envy_1",
    matter: "envy",
    fits: "jealous of a friend's, cousin's or colleague's success, job or marriage",
    lines: ["4.22a", "6.5a"],
    says: {
      en: [
        ["Their good news took nothing away from you.", "You could congratulate them in one line today, and then pick up your own work again."],
        ["You're holding their last page beside your middle one.", "You could ask them what the hard part was."],
      ],
      hi: [
        ["उनकी ख़बर से तुम्हारा कुछ कम नहीं हुआ।", "चाहो तो आज एक लाइन में बधाई दे दो, और फिर अपने काम पर लौट आओ।"],
        ["उनका आख़िरी पन्ना तुम्हारे बीच वाले पन्ने के साथ रखा है।", "चाहो तो उनसे पूछो कि सबसे मुश्किल हिस्सा कौन सा था।"],
      ],
      hinglish: [
        ["Unki jeet tumhare khaate se nahi kati.", "Chaho to ek line ki badhai bhej do aur apne kaam par wapas aa jao."],
        ["Unki highlight dikhti hai, rehearsal nahi.", "Chaho to unse pooch lo ki sabse mushkil kya tha."],
      ],
    },
  },
  {
    id: "envy_2",
    matter: "envy",
    fits: "wants what others have: a car, a phone, a house, clothes, holidays",
    lines: ["4.22a", "2.62a", "2.70a"],
    says: {
      en: [
        ["The thing is new for a month. The wanting moves on to the next one.", "You could name what it stands for, such as comfort, respect or time."],
        ["Before you saw theirs, you weren't missing it.", "You could wait a month and see if you still remember the colour."],
      ],
      hi: [
        ["चीज़ महीने भर नई रहती है, फिर मन अगली पर चला जाता है।", "चाहो तो सोचो कि उसमें असल में क्या अच्छा लगा: आराम, इज़्ज़त या वक़्त।"],
        ["देखने से पहले तक इसकी कमी नहीं थी।", "चाहो तो एक महीना रुककर देखो कि रंग भी याद रहता है या नहीं।"],
      ],
      hinglish: [
        ["Nayi cheez ek mahine mein normal ho jaati hai, unke liye bhi.", "Chaho to socho ki usme kya pasand aaya: aaraam, izzat ya time."],
        ["Dekhne se pehle tak iski kami nahi thi.", "Chaho to apni teen cheezein likho jo badalni nahi hain."],
      ],
    },
  },
  {
    id: "envy_3",
    matter: "envy",
    fits: "compares their work, skill or pace with others",
    lines: ["6.5a", "2.70a"],
    says: {
      en: [
        ["Beside theirs, any work looks wrong. Beside your last one, it can be read.", "You could put your newest one next to your oldest."],
        ["They began on another day, from another place.", "You could pick one thing in theirs that you'd like to learn, and ask how it's done."],
      ],
      hi: [
        ["दूसरे के साथ रखो तो अपना काम हमेशा छोटा दिखता है।", "चाहो तो अपने नए काम को अपने ही पुराने काम के साथ रखकर देखो।"],
        ["उनकी शुरुआत किसी और दिन, किसी और जगह से हुई थी।", "चाहो तो उनके काम की एक बात चुनो जो सीखनी है, और पूछ लो।"],
      ],
      hinglish: [
        ["Unka start alag tha, to speed milana bhi galat hai.", "Chaho to apne pehle wale kaam se aaj wala mila kar dekho."],
        ["Kisi aur ke saath rakho to apna kaam hamesha adhoora lagta hai.", "Chaho to unka ek tareeka chuno aur seekh lo."],
      ],
    },
  },
  {
    id: "screens_1",
    matter: "screens",
    fits: "scrolling or watching videos late at night",
    lines: ["18.38a", "2.67a"],
    says: {
      en: [
        ["The feed has no last page, so you'd have to bring one.", "You could charge the phone outside the bedroom, and leave a book where it used to lie."],
        ["The next video exists so that there is always a next video.", "You could set the screen to grey from eleven o'clock."],
      ],
      hi: [
        ["इसका आख़िरी पन्ना होता नहीं, वह ख़ुद लगाना पड़ता है।", "चाहो तो फ़ोन कमरे के बाहर चार्ज करो, और उसकी जगह कोई किताब रख दो।"],
        ["अगला वीडियो बना ही इसलिए है कि रुकना न हो।", "चाहो तो ग्यारह बजे का अलार्म लगाओ, उठने का नहीं, फ़ोन रखने का।"],
      ],
      hinglish: [
        ["Ek aur, ye app ka design hai, tumhari kami nahi.", "Chaho to phone kamre ke bahar charge karo aur alarm ke liye alag ghadi rakho."],
        ["Reels ka last episode nahi hota, isliye raat pehle khatam hoti hai.", "Chaho to gyarah baje ke baad screen black and white kar do."],
      ],
    },
  },
  {
    id: "screens_2",
    matter: "screens",
    fits: "keeps checking likes, messages, last seen or notifications",
    lines: ["2.62a", "2.67a"],
    says: {
      en: [
        ["The phone hasn't rung. Your hand goes there by itself.", "You could switch off the alerts for that one app until Sunday."],
        ["Each look asks the same question and gets the same answer.", "You could choose three times a day to check, and put them on paper."],
      ],
      hi: [
        ["फ़ोन ने नहीं बुलाया, हाथ ख़ुद गया था।", "चाहो तो उस एक ऐप का नोटिफ़िकेशन इतवार तक बंद कर दो।"],
        ["हर बार वही सवाल, हर बार वही स्क्रीन।", "चाहो तो दिन में तीन वक़्त तय कर लो, बस तभी देखना।"],
      ],
      hinglish: [
        ["Phone baja nahi, haath apne aap gaya.", "Chaho to us ek app ki notification Sunday tak off kar do."],
        ["Likes dekhne se badhte nahi.", "Chaho to post karke app ko ek ghante ke liye kisi folder mein chhupa do."],
      ],
    },
  },
  {
    id: "screens_3",
    matter: "screens",
    fits: "plays games too long, or loses hours of the day to the phone",
    lines: ["18.38a", "5.22a"],
    says: {
      en: [
        ["It's a good game. It just isn't built to end.", "You could stop right after a win, for once, and see how the evening feels."],
        ["The hours go in small change: ten minutes, and ten minutes more.", "You could guess tonight's screen time first, and then look at it."],
      ],
      hi: [
        ["खेल अच्छा है, बस ख़त्म होना नहीं जानता।", "चाहो तो आज जीतते ही फ़ोन रख दो और देखो कि शाम कैसी लगती है।"],
        ["घंटे एक साथ नहीं जाते, दस-दस मिनट करके जाते हैं।", "चाहो तो रात को स्क्रीन टाइम देखने से पहले अंदाज़ा लगाओ।"],
      ],
      hinglish: [
        ["Game accha hai, bas khatam hona nahi jaanta.", "Chaho to aaj jeetne ke baad wahin rok do."],
        ["Ghante ek saath nahi jaate, das das minute karke jaate hain.", "Chaho to raat ko screen time check karo, pehle guess karke."],
      ],
    },
  },
  {
    id: "craving_1",
    matter: "craving",
    fits: "bites their nails, cracks knuckles, fidgets",
    lines: ["2.70a", "18.38a"],
    says: {
      en: [
        ["Your hands start before you know about it.", "You could tie a thread round one finger for a day, only to notice when."],
        ["It usually has an hour of its own: meetings, films, traffic.", "You could keep something small in your pocket for that hour."],
      ],
      hi: [
        ["हाथ पहले चलता है, पता बाद में चलता है।", "चाहो तो एक उँगली पर धागा बाँध लो, बस यह देखने के लिए कि कब होता है।"],
        ["इसका भी अपना एक वक़्त होता है, जैसे मीटिंग या फ़िल्म।", "चाहो तो उस वक़्त के लिए जेब में कोई छोटी चीज़ रख लो।"],
      ],
      hinglish: [
        ["Haath pehle shuru karta hai, dimaag ko baad mein pata chalta hai.", "Chaho to ek din bas note karo ki ye kis time hota hai."],
        ["Khaali haath apna kaam dhoondh leta hai.", "Chaho to meeting mein ek pen ya rubber band pakad lo."],
      ],
    },
  },
  {
    id: "craving_2",
    matter: "craving",
    fits: "keeps buying things they don't need, fills online carts",
    lines: ["2.62a", "5.22a", "18.38a"],
    says: {
      en: [
        ["The best part seems to be pressing the button, not opening the box.", "You could leave it in the cart till morning."],
        ["This sale ends tonight, and another one starts on Friday.", "You could take the shop's app off your phone for a week."],
      ],
      hi: [
        ["मज़ा बटन दबाने तक का है, डिब्बा खुलने तक कम हो जाता है।", "चाहो तो सामान रात भर कार्ट में रहने दो, सुबह फिर देखना।"],
        ["आज वाली सेल जाती है तो शुक्रवार को दूसरी आती है।", "चाहो तो उस दुकान का ऐप एक हफ़्ते के लिए हटा दो।"],
      ],
      hinglish: [
        ["Cart bharne ka mazaa alag hai, parcel kholne ka kam.", "Chaho to raat bhar cart mein rehne do, subah dekhna."],
        ["Sale har hafte aakhri hoti hai.", "Chaho to app ek hafte ke liye hata do, website to hai hi."],
      ],
    },
  },
  {
    id: "thankless_1",
    matter: "thankless",
    fits: "does a lot for the family and gets no thanks",
    lines: ["18.30b", "17.20b", "6.5a"],
    says: {
      en: [
        ["Work at home turns into furniture: used every day, looked at never.", "You could leave one small thing undone this week and see who notices."],
        ["You can love them and still want it noticed.", "You could say it at dinner, in one line: this took all morning."],
      ],
      hi: [
        ["घर का काम पंखे जैसा है, रुकता है तभी नज़र जाती है।", "चाहो तो इस हफ़्ते एक काम छोड़कर देखो।"],
        ["प्यार अपनी जगह है, शुक्रिया अपनी जगह।", "चाहो तो रात को एक लाइन में कह दो कि आज इसमें पूरी सुबह लगी।"],
      ],
      hinglish: [
        ["Ghar ka kaam WiFi jaisa hai, band ho tabhi sab poochte hain.", "Chaho to is hafte ek kaam ko chhutti de do."],
        ["Pyaar apni jagah hai, thank you apni jagah.", "Chaho to seedha bol do ki is mein do ghante lage."],
      ],
    },
  },
  {
    id: "thankless_2",
    matter: "thankless",
    fits: "always the one who helps or listens to friends, and never gets it back",
    lines: ["18.30b", "17.20b"],
    says: {
      en: [
        ["Nobody knocks on a door that is always open.", "You could let the next call ring, and answer it tomorrow."],
        ["Perhaps they think you never need anything. You make it look easy.", "You could ask one of them for something small, and see who turns up."],
      ],
      hi: [
        ["जो दरवाज़ा हमेशा खुला हो, उस पर कोई दस्तक नहीं देता।", "चाहो तो अगला फ़ोन कल उठाना।"],
        ["शायद उन्हें लगता है कि तुम्हें कभी कुछ चाहिए ही नहीं।", "चाहो तो किसी एक दोस्त से कोई छोटी मदद माँगकर देखो।"],
      ],
      hinglish: [
        ["Sabka charger tum ho, par battery tumhari bhi hai.", "Chaho to aaj kisi ek se chhoti si help maang kar dekho."],
        ["Shayad unhe lagta hai tumhe kuch chahiye hi nahi.", "Chaho to ek baar bol do ki is hafte tumhari baari hai."],
      ],
    },
  },
  {
    id: "unnoticed_work_1",
    matter: "unnoticed_work",
    fits: "good work at the job that nobody notices",
    lines: ["16.1b", "18.30b"],
    says: {
      en: [
        ["Say what you did, because the work won't introduce itself.", "You could send three lines on Friday: what's done, what it fixed, what's next."],
        ["Tell the one person who decides, not the whole office.", "You could bring one number to the next meeting, such as the hours it saved."],
      ],
      hi: [
        ["काम अपना नाम ख़ुद नहीं बताता, बताना पड़ता है।", "चाहो तो शुक्रवार को तीन लाइन भेज दो: क्या हुआ, किस काम आया, आगे क्या।"],
        ["सबको नहीं, उस एक को बताओ जो तय करता है।", "चाहो तो अगली मीटिंग में एक आँकड़ा साथ ले जाओ।"],
      ],
      hinglish: [
        ["Kaam khud apna naam nahi bolta, bolna padta hai.", "Chaho to har Friday teen line ka update bhejo."],
        ["Poore office ko nahi, us ek insaan ko batao jo decide karta hai.", "Chaho to agli meeting mein ek number le jao, jaise kitna time bacha."],
      ],
    },
  },
  {
    id: "unnoticed_work_2",
    matter: "unnoticed_work",
    fits: "someone else presents their work, or gets the praise for it",
    lines: ["16.1b", "17.15a"],
    says: {
      en: [
        ["Ask to present the next one yourself.", "You could share the draft with the whole group, so that everyone sees where it started."],
        ["It's worth telling your manager who made it, as a fact and not a complaint.", "You could keep the drafts with their dates, in case someone asks."],
      ],
      hi: [
        ["अगली बार ख़ुद पेश करने की बात रखना जायज़ है।", "चाहो तो ड्राफ़्ट पूरे ग्रुप को भेजो, ताकि दिखे कि शुरू कहाँ से हुआ।"],
        ["किसने बनाया, यह मैनेजर को बता देना शिकायत नहीं, जानकारी है।", "चाहो तो ड्राफ़्ट तारीख़ के साथ सँभालकर रख लो।"],
      ],
      hinglish: [
        ["Agli baar khud present karne ki baat rakhna banta hai.", "Chaho to draft sabko CC karke bhejo, taaki naam saath chale."],
        ["Manager ko batana ki kisne banaya, complaint nahi hai, information hai.", "Chaho to meeting mein us part ke sawaal khud uthao."],
      ],
    },
  },
  {
    id: "unnoticed_work_3",
    matter: "unnoticed_work",
    fits: "housework or care at home that nobody notices",
    lines: ["16.1b", "18.30b"],
    says: {
      en: [
        ["Tell them what a day of it looks like, hour by hour.", "You could hand over one morning of it, start to finish, and go out."],
        ["Ask for one particular thing, not for help in general.", "You could begin with the dishes after dinner."],
      ],
      hi: [
        ["एक दिन का पूरा हिसाब बोलकर बताओ, घंटे के साथ।", "चाहो तो एक सुबह का सारा काम किसी और को सौंप दो।"],
        ["यह कहो कि क्या चाहिए, सिर्फ़ यह नहीं कि क्या बुरा लगा।", "चाहो तो एक पक्का काम माँगो, जैसे रात के बर्तन।"],
      ],
      hinglish: [
        ["Ek din ka hisaab ghante ke saath bol kar batao.", "Chaho to ek subah ka poora kaam kisi aur ko de do aur bahar nikal jao."],
        ["Seedha bolo ki kya chahiye, hint se kaam nahi chalta.", "Chaho to ek kaam fix kar do, jaise raat ke bartan kisi aur ke."],
      ],
    },
  },
  {
    id: "pleasing_everyone_1",
    matter: "pleasing_everyone",
    fits: "can't say no, agrees to everything",
    lines: ["18.30a", "18.30b", "6.5a"],
    says: {
      en: [
        ["A slow yes is easier to live with than a fast one.", "You could answer the next request with: tomorrow, once the diary has been checked."],
        ["Every yes is paid for by something else you'd planned.", "You could look at this week and name what the last yes cost."],
      ],
      hi: [
        ["फ़ौरन हाँ कहने का कोई नियम नहीं है।", "चाहो तो अगली बार बस इतना कहो: सोचने के लिए कल तक का वक़्त चाहिए।"],
        ["हर हाँ की क़ीमत किसी और चीज़ से जाती है।", "चाहो तो लिखो कि पिछली हाँ में क्या छूटा।"],
      ],
      hinglish: [
        ["Haan bolne ki itni jaldi kisi ko nahi hai.", "Chaho to agli request par bolo: calendar dekh kar batana hoga."],
        ["Har haan kisi aur cheez ki na hoti hai.", "Chaho to is hafte ek chhoti si na bol kar dekho."],
      ],
    },
  },
  {
    id: "pleasing_everyone_2",
    matter: "pleasing_everyone",
    fits: "says sorry too often, for things that aren't their fault",
    lines: ["6.5a", "17.15b"],
    says: {
      en: [
        ["Sorry is for harm. Most days there wasn't any.", "You could say thanks for waiting, where you'd usually say sorry."],
        ["You were standing there. That isn't an offence.", "You could count the sorries tomorrow, and change nothing yet."],
      ],
      hi: [
        ["माफ़ी ग़लती की होती है, मौजूद होने की नहीं।", "चाहो तो सॉरी की जगह शुक्रिया कहकर देखो, जैसे रुकने के लिए शुक्रिया।"],
        ["हर बात में ग़लती तुम्हारी नहीं होती।", "चाहो तो कल बस गिनो कि सॉरी कितनी बार निकला।"],
      ],
      hinglish: [
        ["Sorry galti ke liye hota hai, hone ke liye nahi.", "Chaho to sorry ki jagah bolo: wait karne ke liye thanks."],
        ["Har sorry ke peeche galti thi kya?", "Chaho to kal sirf count karo, badalna baad mein."],
      ],
    },
  },
  {
    id: "pleasing_everyone_3",
    matter: "pleasing_everyone",
    fits: "hides what they think, agrees to keep the peace",
    lines: ["17.15b", "16.1b", "18.30a"],
    says: {
      en: [
        ["Agreeing with everyone leaves one person out.", "You could start with something small, such as which film to watch."],
        ["They can't respect an opinion they've never heard.", "You could say it once this week: I see this one differently."],
      ],
      hi: [
        ["सबकी हाँ में हाँ मिलाने से एक इंसान छूट जाता है, तुम।", "चाहो तो छोटी बात से शुरू करो, जैसे कौन सी फ़िल्म देखनी है।"],
        ["जो राय किसी ने सुनी ही नहीं, उसकी क़द्र कैसे हो?", "चाहो तो इस हफ़्ते एक बार कहो: इस पर राय थोड़ी अलग है।"],
      ],
      hinglish: [
        ["Sabko khush rakhne mein ek insaan chhoot jaata hai, tum.", "Chaho to choti cheez se shuru karo, jaise kaunsi movie."],
        ["Jo bola hi nahi, wo kisi ko pata kaise chale?", "Chaho to is hafte ek baar bolo: is par thoda alag lagta hai."],
      ],
    },
  },
  {
    id: "hurt_someone_1",
    matter: "hurt_someone",
    fits: "said something hurtful, or shouted at someone they care about",
    lines: ["12.13b", "17.15a", "16.3a"],
    says: {
      en: [
        ["The words can't be unsaid. They can be followed.", "You could say sorry for that one sentence, and stop before the word but."],
        ["They're still holding the last thing you said.", "You could go to them today, while it's one conversation and not two."],
      ],
      hi: [
        ["कहा हुआ लौटता नहीं, पर उसके आगे कुछ कहा जा सकता है।", "चाहो तो उसी एक बात की माफ़ी माँगो, बिना लेकिन लगाए।"],
        ["उनके पास अभी तुम्हारी आख़िरी बात रखी है।", "चाहो तो आज ही उनसे मिल लो, बात पुरानी होने से पहले।"],
      ],
      hinglish: [
        ["Bola hua wapas nahi aata, par uske baad ki line tumhari hai.", "Chaho to sorry bolo, aur uske baad lekin mat lagao."],
        ["Unke paas abhi wahi aakhri baat hai.", "Chaho to aaj hi call kar lo, kal par mat chhodo."],
      ],
    },
  },
  {
    id: "hurt_someone_2",
    matter: "hurt_someone",
    fits: "broke a promise, forgot a date, let someone down",
    lines: ["12.13b", "17.15a"],
    says: {
      en: [
        ["Say it before they have to bring it up.", "You could offer a new day in the same message as the apology."],
        ["An excuse is about you. An apology is about them.", "You could leave the reasons out, unless they ask."],
      ],
      hi: [
        ["उनके याद दिलाने से पहले ख़ुद कह देना अच्छा है।", "चाहो तो माफ़ी के साथ एक नया दिन भी तय कर दो।"],
        ["बहाना अपने बारे में होता है, माफ़ी उनके बारे में।", "चाहो तो वजह तभी बताओ जब वे पूछें।"],
      ],
      hinglish: [
        ["Unke bolne se pehle tum bol do, isse fark padta hai.", "Chaho to sorry ke saath nayi date bhi likh do."],
        ["Reason apne liye hota hai, sorry unke liye.", "Chaho to message mein se reason wali line hata do."],
      ],
    },
  },
  {
    id: "hurt_someone_3",
    matter: "hurt_someone",
    fits: "feels guilty about something from long ago",
    lines: ["16.3a", "12.13b"],
    says: {
      en: [
        ["To be sorry for this long, it must have mattered to you.", "You could write the letter, even if you never send it."],
        ["If it still stings, you'd do it differently today.", "You could do for someone else what you didn't do then."],
      ],
      hi: [
        ["इतने दिन बाद भी याद है, यानी तुम्हारे लिए वह छोटी बात नहीं थी।", "चाहो तो एक चिट्ठी लिखो, भेजना या न भेजना बाद की बात है।"],
        ["अब भी चुभती है, यानी आज वह बात अलग तरह से होती।", "चाहो तो जो तब नहीं हुआ, वह आज किसी और के लिए कर दो।"],
      ],
      hinglish: [
        ["Itne time baad bhi yaad hai, matlab wo tumhare liye chhoti baat nahi thi.", "Chaho to unke naam ek letter likho, bhejna baad ki baat hai."],
        ["Ab bhi chubhta hai, matlab aaj wo baat alag tarah se hoti.", "Chaho to jo tab nahi hua, wo aaj kisi aur ke liye kar do."],
      ],
    },
  },
  {
    id: "dull_routine_1",
    matter: "dull_routine",
    fits: "housework or chores, again and again",
    lines: ["18.9a", "18.10a"],
    says: {
      en: [
        ["It has no finish line, so it needs a stopping point.", "You could decide where today's ends before you begin."],
        ["The dishes come back tomorrow. Tonight's kitchen is still tonight's.", "You could do them to an album you haven't heard before."],
      ],
      hi: [
        ["इस काम का अंत नहीं होता, इसलिए रुकने की जगह ख़ुद बनानी पड़ती है।", "चाहो तो शुरू करने से पहले तय कर लो कि आज कहाँ तक।"],
        ["बर्तन कल फिर होंगे, पर आज की रसोई आज साफ़ है।", "चाहो तो आज वाले किसी नए गाने के साथ निपटा दो।"],
      ],
      hinglish: [
        ["Kapde kal phir honge, ye subscription cancel nahi hota.", "Chaho to aaj ka batch ek naye podcast ke saath kar lo."],
        ["Is kaam ki finish line khud kheenchni padti hai.", "Chaho to aaj ki limit pehle hi tay kar lo."],
      ],
    },
  },
  {
    id: "dull_routine_2",
    matter: "dull_routine",
    fits: "the same work every day at the job, it feels pointless",
    lines: ["18.23a", "3.19a", "18.10a"],
    says: {
      en: [
        ["Somebody is at the other end of it, even if you never meet them.", "You could find out who uses what you make, and ask them one question."],
        ["The task is the same. The way through it doesn't have to be.", "You could change one step this week, just to see."],
      ],
      hi: [
        ["इस काम के दूसरे सिरे पर कोई बैठा है, चाहे दिखे नहीं।", "चाहो तो पता करो कि यह किसके काम आता है, और उनसे एक सवाल पूछ लो।"],
        ["काम वही है, करने का तरीक़ा बदला जा सकता है।", "चाहो तो इस हफ़्ते एक क़दम अलग करके देखो।"],
      ],
      hinglish: [
        ["Is kaam ke doosre end par koi insaan hai.", "Chaho to pata karo ki wo kaun hai aur use kya kaam aata hai."],
        ["Kaam same hai, order badla ja sakta hai.", "Chaho to kal sabse boring wala sabse pehle nipta do."],
      ],
    },
  },
  {
    id: "making_peace_1",
    matter: "making_peace",
    fits: "wants to make up after a fight with a friend, a partner or a sibling",
    lines: ["12.13b", "17.15a", "16.3a"],
    says: {
      en: [
        ["Someone has to go first, and it sounds like you're willing.", "You could begin with your own part in it, one sentence, and then listen."],
        ["You can sit in the same room before you settle who was right.", "You could ask them out for something ordinary, like tea."],
      ],
      hi: [
        ["पहल किसी एक को करनी होती है, और तुम्हारा मन है।", "चाहो तो अपने हिस्से की एक बात से शुरू करो, फिर उनकी सुनो।"],
        ["कौन सही था, यह तय किए बिना भी साथ बैठा जा सकता है।", "चाहो तो उन्हें बस चाय के लिए बुला लो।"],
      ],
      hinglish: [
        ["Pehla message chhota bhi chalta hai.", "Chaho to bas itna likho: mil sakte hain?"],
        ["Kaun sahi tha, ye baad mein bhi ho sakta hai.", "Chaho to unhe chai par bula lo, topic baad mein."],
      ],
    },
  },
  {
    id: "making_peace_2",
    matter: "making_peace",
    fits: "hasn't spoken to someone for months or years",
    lines: ["12.13b", "17.15b"],
    says: {
      en: [
        ["You don't owe an explanation for the gap to say hello.", "You could name it in your first line: it's been too long."],
        ["You won't be starting from nothing with this one.", "You could write about one thing you both remember, and ask for no reply."],
      ],
      hi: [
        ["इतने दिन की चुप्पी का हिसाब दिए बिना भी नमस्ते हो सकती है।", "चाहो तो पहली ही लाइन में लिख दो कि बहुत दिन हो गए।"],
        ["पुरानी पहचान में शुरू से शुरू नहीं करना पड़ता।", "चाहो तो कोई एक पुरानी बात याद दिला दो।"],
      ],
      hinglish: [
        ["Itne gap ke baad explanation nahi, hello kaafi hai.", "Chaho to seedha likho: bahut time ho gaya, kya chal raha hai?"],
        ["Purane dost ke saath zero se start nahi hota.", "Chaho to ek purana joke bhej do, bas."],
      ],
    },
  },
  {
    id: "passing_discomfort_1",
    matter: "passing_discomfort",
    fits: "heat, cold, rain, traffic, a queue, a power cut",
    lines: ["2.14a", "5.20a"],
    says: {
      en: [
        ["This one ends by itself, which can't be said of most things.", "You could use the wait for the one message you've been meaning to send."],
        ["The weather takes no requests. The plan does.", "You could move the outdoor part of today to the evening."],
      ],
      hi: [
        ["यह अपने आप ख़त्म होने वाली चीज़ों में से है।", "चाहो तो इतनी देर में वह एक मैसेज भेज दो जो रह गया था।"],
        ["मौसम नहीं मानता, प्लान मान जाता है।", "चाहो तो आज का बाहर का काम शाम पर डाल दो।"],
      ],
      hinglish: [
        ["Ye wait bhi khatam hone wali list mein hai.", "Chaho to itne mein ek pending message nipta do."],
        ["Mausam ko reply nahi kar sakte, plan ko kar sakte hain.", "Chaho to bahar wala kaam shaam par shift kar do."],
      ],
    },
  },
  {
    id: "passing_discomfort_2",
    matter: "passing_discomfort",
    fits: "one tired evening, or a day when small things went wrong",
    lines: ["2.14a", "5.20a"],
    says: {
      en: [
        ["Today is allowed to end early.", "You could do the one thing that can't wait, and leave the rest for tomorrow."],
        ["A bad day is one square on the calendar.", "You could write down the one thing that went right, even a small one."],
      ],
      hi: [
        ["आज का दिन जल्दी बंद किया जा सकता है।", "चाहो तो बस वह एक काम कर लो जो रुक नहीं सकता, बाक़ी कल।"],
        ["कैलेंडर में यह एक ख़ाना है, पूरा महीना नहीं।", "चाहो तो एक चीज़ लिखो जो आज ठीक रही, छोटी ही सही।"],
      ],
      hinglish: [
        ["Aaj ka din yahin close kiya ja sakta hai.", "Chaho to sirf ek zaroori kaam karo, baaki kal ki list mein."],
        ["Kharab din calendar ka ek box hai, bas.", "Chaho to ek cheez likho jo aaj sahi gayi."],
      ],
    },
  },
  {
    id: "good_news_1",
    matter: "good_news",
    fits: "a parent, a child or someone close did something for the first time, or learned something",
    lines: ["2.40a", "18.37a"],
    says: {
      en: [
        ["Now ask them to show you how it's done. They've earned the teacher's chair."],
        ["That one should be told at dinner, by them and not by you."],
      ],
      hi: [
        ["अब उनसे कहो कि एक बार तुम्हें भी सिखाएँ, उस्ताद वही हैं।"],
        ["यह क़िस्सा आज उन्हीं के मुँह से सुनने लायक़ है।"],
      ],
      hinglish: [
        ["Ab agla wala bhi unhi se karwao, tum bas taali bajao."],
        ["Family group mein ye khabar aaj unhe khud daalni chahiye."],
      ],
    },
  },
  {
    id: "good_news_2",
    matter: "good_news",
    fits: "they passed, won, got the job or finished something hard",
    lines: ["18.37a", "2.40a"],
    says: {
      en: [
        ["Before the next goal turns up, let this one have the evening."],
        ["The person who saw you in the middle of it, when it was hard, should hear this first."],
      ],
      hi: [
        ["अगला लक्ष्य आने से पहले, यह शाम इसी के नाम।"],
        ["पहला फ़ोन उसे, जिसने बीच का मुश्किल वक़्त देखा था।"],
      ],
      hinglish: [
        ["Agla target kal, aaj ki shaam isi ke naam."],
        ["Pehla call usko, jisne ye mehnat paas se dekhi."],
      ],
    },
  },
  {
    id: "good_news_3",
    matter: "good_news",
    fits: "a small pleasure: a good day, rain, a kind stranger, a plant in flower",
    lines: ["2.40a"],
    says: {
      en: [
        ["Write it on a scrap of paper and leave it in a book. Someone will be glad to find it, probably you."],
        ["Nobody planned this one, which is half of what makes it good."],
      ],
      hi: [
        ["इसे एक पर्ची पर लिखकर किसी किताब में रख दो, किसी आम दिन के लिए।"],
        ["ऐसी ख़ुशी बिना बुलाए आती है, यही इसकी ख़ूबी है।"],
      ],
      hinglish: [
        ["Ise phone ke notes mein daal do, kisi boring Monday ke liye."],
        ["Iska koi plan nahi tha, isliye aur mazedaar hai."],
      ],
    },
  },
  {
    id: "purpose_1",
    matter: "purpose",
    fits: "the job or the routine is fine, but they wonder what it is all for",
    lines: ["3.25a", "3.19a", "17.3a"],
    says: {
      en: [
        ["Fine is an answer about a job. You're asking about a life.", "You could write down the last time an hour went by unnoticed, and what you were doing."],
        ["Perhaps the work isn't empty. It may only be missing a face.", "You could spend one hour this month with someone it is for."],
      ],
      hi: [
        ["नौकरी का ठीक होना एक बात है, मन का लगना दूसरी।", "चाहो तो लिखो कि पिछली बार घंटा कब बिना पता चले निकल गया था, और किस काम में।"],
        ["शायद काम ख़ाली नहीं है, बस यह नहीं दिखता कि किसके लिए है।", "चाहो तो इस महीने एक घंटा उनके साथ बिताओ जिनके काम यह आता है।"],
      ],
      hinglish: [
        ["Theek hona naukri ka jawab hai, sawaal zindagi ka hai.", "Chaho to likho ki aakhri baar kis kaam mein time ka pata nahi chala."],
        ["Kis liye, ye aksar kiske liye se khulta hai.", "Chaho to teen logon ke naam likho jinka din tumhare kaam se aasaan hota hai."],
      ],
    },
  },
  {
    id: "purpose_2",
    matter: "purpose",
    fits: "a new stage of life: retired, children gone, turning forty, fifty or sixty, studies over",
    lines: ["18.63a", "2.41a", "17.3a"],
    says: {
      en: [
        ["The next part doesn't have to be a bigger version of the last one.", "You could ask someone ten years ahead of you what they're glad they started."],
        ["Others set much of the timetable until now. Some of it is yours to fill.", "You could give one free afternoon a week to something you once dropped."],
      ],
      hi: [
        ["आगे का हिस्सा पिछले जैसा ही हो, यह किसी ने तय नहीं किया।", "चाहो तो अपने से दस साल बड़े किसी इंसान से पूछो कि उन्हें क्या शुरू करने की ख़ुशी है।"],
        ["अब तक घड़ी काफ़ी हद तक दूसरों के हिसाब से चली।", "चाहो तो हफ़्ते की एक दोपहर उस चीज़ को दो जो कभी छूट गई थी।"],
      ],
      hinglish: [
        ["Agla chapter pichle ka part two ho, ye kahin likha nahi hai.", "Chaho to das saal bade kisi insaan se poocho ki unhe kya shuru karke accha laga."],
        ["Ab tak ka schedule zyadatar doosron ne banaya tha.", "Chaho to hafte ki ek shaam us cheez ko do jo saalon pehle chhoot gayi thi."],
      ],
    },
  },
  {
    id: "purpose_3",
    matter: "purpose",
    fits: "an open question about how to live, how to change, how to be better",
    lines: ["18.63a", "17.3a", "3.25a", "4.34b"],
    says: {
      en: [
        ["A question that size gets answered in small places.", "You could choose one person you see every day, and be a little kinder to them this week."],
        ["Look at an ordinary Tuesday. How you live is already written there.", "You could mark the one hour in it that you'd be glad to repeat."],
      ],
      hi: [
        ["इतने बड़े सवाल का जवाब छोटी जगहों में मिलता है।", "चाहो तो रोज़ मिलने वाले किसी एक इंसान के साथ इस हफ़्ते थोड़ा और नरमी से पेश आओ।"],
        ["कैसे जीना है, यह बड़े फ़ैसलों से ज़्यादा आम मंगलवार में दिखता है।", "चाहो तो पिछले हफ़्ते का वह घंटा ढूँढो जिसे दोबारा जीने का मन हो।"],
      ],
      hinglish: [
        ["Itna bada sawaal chhote kaamon mein khulta hai.", "Chaho to is hafte ek roz wale insaan ke saath thodi aur narmi se pesh aao."],
        ["Jawab soch se zyada calendar mein milta hai.", "Chaho to pichle hafte ka wo ghanta dhoondo jo dobara jeene layak tha."],
      ],
    },
  },
];

/** For questions about the Gita. They are answered by the verse itself, so there is no first line, only a place to try it. */
export const QUESTION_STEPS: Record<string, Record<LangCode, readonly string[]>> = {
  ask_anger: {
    en: [
      "You could try this in a queue, when someone cuts in front of you.",
      "You could try this when the same old argument starts at home.",
    ],
    hi: [
      "यह बात तब आज़माई जा सकती है जब कोई लाइन तोड़कर आगे आ जाए।",
      "चाहो तो इसे तब याद करना जब घर में वही पुरानी बहस शुरू हो।",
    ],
    hinglish: [
      "Traffic mein koi bina wajah horn bajaye, tab ye baat aazmayi ja sakti hai.",
      "Chaho to ise tab yaad karna jab koi tumhari baat beech mein kaat de.",
    ],
  },
  ask_fear: {
    en: [
      "You could try this the evening before an interview.",
      "You could try this the next time you know the answer and don't raise your hand.",
    ],
    hi: [
      "चाहो तो इसे इंटरव्यू से एक शाम पहले याद करना।",
      "यह बात तब आज़माई जा सकती है जब जवाब आता हो और हाथ उठाने में झिझक हो।",
    ],
    hinglish: [
      "Chaho to ise tab try karna jab koi mushkil call karni ho.",
      "Ye baat stage par jaane se pehle wale minute mein aazmayi ja sakti hai.",
    ],
  },
  ask_friendship: {
    en: [
      "You could try this when a friend gets the news you were hoping for.",
      "You could try this with the colleague you find hardest to like.",
    ],
    hi: [
      "यह बात तब आज़माई जा सकती है जब कोई दोस्त घंटे भर देर से आए।",
      "चाहो तो इसे उस पड़ोसी के साथ आज़माओ जिससे बात कम होती है।",
    ],
    hinglish: [
      "Ye baat tab aazmayi ja sakti hai jab dost ko wo mile jo tumhe chahiye tha.",
      "Chaho to ise us colleague par aazmao jo sabse kam pasand hai.",
    ],
  },
  ask_desire: {
    en: [
      "You could try this in front of a shop window you pass every day.",
      "You could try this when something you wanted for months finally arrives.",
    ],
    hi: [
      "यह बात तब आज़माई जा सकती है जब सेल का मैसेज आए।",
      "चाहो तो इसे तब याद करना जब मनचाही चीज़ मिले और मन अगली पर चला जाए।",
    ],
    hinglish: [
      "Sale ka notification aaye, tab ye baat aazmayi ja sakti hai.",
      "Chaho to ise tab yaad karna jab koi dost apna naya phone dikhaye.",
    ],
  },
  ask_work: {
    en: [
      "You could try this on a Monday, with the task you like least.",
      "You could try this when someone else's work gets the applause.",
    ],
    hi: [
      "यह बात सोमवार की सुबह उस काम पर आज़माई जा सकती है जो सबसे कम पसंद है।",
      "चाहो तो इसे तब याद करना जब मेहनत पूरी हो और नतीजा अभी दूर।",
    ],
    hinglish: [
      "Chaho to ise Monday ke sabse boring kaam par aazmao.",
      "Ye baat tab aazmayi ja sakti hai jab file submit ho chuki ho aur reply na aaya ho.",
    ],
  },
  ask_mind: {
    en: [
      "You could try this in a meeting where your mind has already left.",
      "You could try this at night, when tomorrow's list starts by itself.",
    ],
    hi: [
      "यह बात तब आज़माई जा सकती है जब किताब खुली हो और मन कहीं और।",
      "चाहो तो इसे रात को आज़माओ, जब कल के काम अपने आप गिने जाने लगें।",
    ],
    hinglish: [
      "Ye baat us meeting mein aazmayi ja sakti hai jahan mann pehle hi nikal chuka ho.",
      "Chaho to ise tab aazmao jab padhte padhte haath phone par chala jaaye.",
    ],
  },
  ask_giving: {
    en: [
      "You could try this with an hour of your time, not only with things.",
      "You could try this when you're about to mention what you gave.",
    ],
    hi: [
      "यह बात चीज़ों के साथ ही नहीं, अपने एक घंटे के साथ भी आज़माई जा सकती है।",
      "चाहो तो इसे तब याद करना जब दी हुई चीज़ गिनाने का मन करे।",
    ],
    hinglish: [
      "Chaho to ise kisi junior ko kaam sikhate waqt aazmao.",
      "Ye baat tab aazmayi ja sakti hai jab kisi ki help karke post daalne ka mann ho.",
    ],
  },
  ask_peace: {
    en: [
      "You could try this on an evening with nothing planned.",
      "You could try this the next time good news and bad news come on the same day.",
    ],
    hi: [
      "यह बात उस शाम आज़माई जा सकती है जब करने को कुछ न हो।",
      "चाहो तो इसे तब याद करना जब ट्रेन दो घंटे देर से हो।",
    ],
    hinglish: [
      "Chaho to ise us shaam aazmao jab koi plan na ho.",
      "Ye baat tab aazmayi ja sakti hai jab acchi aur buri khabar ek hi din aaye.",
    ],
  },
  ask_patience: {
    en: [
      "You could try this while a child ties a shoelace for the first time.",
      "You could try this in week three of anything new, when the first excitement is gone.",
    ],
    hi: [
      "यह बात तब आज़माई जा सकती है जब कोई बच्चा पहली बार जूते का फ़ीता बाँधे।",
      "चाहो तो इसे किसी नई चीज़ के तीसरे हफ़्ते में याद करना, जब पहला जोश उतर चुका हो।",
    ],
    hinglish: [
      "Ye baat tab aazmayi ja sakti hai jab mummy ya papa phone par ek hi cheez teesri baar poochein.",
      "Chaho to ise gym ya kisi bhi nayi cheez ke teesre hafte mein yaad karna.",
    ],
  },
  ask_speech: {
    en: [
      "You could try this when you have to give someone bad news about their work.",
      "You could try this when a story about someone else reaches you.",
    ],
    hi: [
      "यह बात तब आज़माई जा सकती है जब किसी को उसके काम की कमी बतानी हो।",
      "चाहो तो इसे तब याद करना जब किसी और की बात तुम तक पहुँचे।",
    ],
    hinglish: [
      "Ye baat tab aazmayi ja sakti hai jab group mein kisi ki burai shuru ho.",
      "Chaho to ise tab yaad karna jab kisi ko feedback dena ho.",
    ],
  },
  ask_doubt: {
    en: [
      "You could try this when you've asked five people and have five answers.",
      "You could try this the night before a choice you've already half made.",
    ],
    hi: [
      "यह बात तब आज़माई जा सकती है जब पाँच लोगों से पूछा हो और पाँच जवाब मिले हों।",
      "चाहो तो इसे तब याद करना जब फ़ैसला आधा हो चुका हो और मन बाक़ी आधे पर अटका हो।",
    ],
    hinglish: [
      "Paanch logon se poocha aur paanch jawab mile, tab ye baat aazmayi ja sakti hai.",
      "Chaho to ise tab yaad karna jab ek hi cheez ke liye das tab khule hon.",
    ],
  },
  ask_knowing: {
    en: [
      "You could try this the next time someone younger knows more than you.",
      "You could try this when you've read about a thing and not yet done it.",
    ],
    hi: [
      "यह बात तब आज़माई जा सकती है जब कोई छोटा तुमसे ज़्यादा जानता हो।",
      "चाहो तो इसे तब याद करना जब पढ़ तो लिया हो, पर करके न देखा हो।",
    ],
    hinglish: [
      "Chaho to ise tab aazmao jab video dekh li ho par khud karke na dekha ho.",
      "Ye baat class ya meeting mein aazmayi ja sakti hai, jab sab chup hon aur samajh kisi ko na aaya ho.",
    ],
  },
  ask_balance: {
    en: [
      "You could try this on a holiday that has turned into a list of jobs.",
      "You could try this on a day when praise and blame both reach you.",
    ],
    hi: [
      "यह बात उस छुट्टी पर आज़माई जा सकती है जो कामों की लिस्ट बन चुकी हो।",
      "चाहो तो इसे उस दिन याद करना जब तारीफ़ और डाँट दोनों मिलें।",
    ],
    hinglish: [
      "Chaho to ise us Sunday aazmao jo to-do list ban gaya ho.",
      "Ye baat us din aazmayi ja sakti hai jab lunch teen baje ho aur laptop raat gyarah tak khula ho.",
    ],
  },
};
