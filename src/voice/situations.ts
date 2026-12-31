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
        ["It has been waiting for you, and every time you pass it you feel it again.", "You could do the five things nearest your hand and stop there."],
        ["You have carried this small thing around for longer than it would take to do.", "You could put on one song and work until it ends."],
      ],
      hi: [
        ["यह काम पड़ा हुआ है, और नज़र पड़ते ही मन फिर भारी हो जाता है।", "चाहो तो पास की पाँच चीज़ें निपटा दो, और वहीं रुक जाओ।"],
        ["काम छोटा है, पर इसका ख़याल दिन भर तुम्हारे साथ चलता है।", "चाहो तो एक गाना चलाओ, और गाना ख़त्म होते ही रुक जाओ।"],
      ],
      hinglish: [
        ["Ye kaam pada hua hai, aur nazar padte hi mann phir bhaari ho jaata hai.", "Chaho to bas paas ki paanch cheezein nipta do, phir ruk jao."],
        ["Kaam chhota hai, par iska khayal tumhare saath din bhar chalta hai.", "Chaho to das minute ka timer lagao, uske baad chhutti."],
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
        ["This work matters to you, and that is part of why it is hard to begin.", "You could do the first small part badly tonight, and fix it tomorrow."],
        ["You keep seeing the whole of it at once, and it looks like too much.", "You could begin with the part you already know how to do, even if it's the middle."],
      ],
      hi: [
        ["यह काम तुम्हारे लिए मायने रखता है, शायद इसीलिए शुरू करना कठिन लग रहा है।", "चाहो तो आज पहला छोटा हिस्सा जैसा भी बने कर लो, सुधार कल करना।"],
        ["पूरा काम एक साथ सामने आ जाता है, और हाथ वहीं रुक जाते हैं।", "चाहो तो वहीं से शुरू करो जो हिस्सा तुम्हें पहले से आता है।"],
      ],
      hinglish: [
        ["Ye kaam tumhare liye maayne rakhta hai, shayad isiliye shuru karna mushkil lag raha hai.", "Chaho to aaj pehla chhota hissa jaisa bhi bane kar lo, sudhaar kal karna."],
        ["Poora kaam ek saath saamne aa jaata hai, aur haath wahin ruk jaate hain.", "Chaho to wo part pehle kar lo jo sabse aasaan lagta hai."],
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
        ["You have been meaning to do this for days, and it keeps coming back to you.", "You could write your first sentence down, and read it out when they answer."],
        ["The longer it waits, the harder it feels to turn to it. You can still turn to it today.", "You could send two lines now: sorry for the delay, and the answer."],
      ],
      hi: [
        ["कितने दिनों से यह बात तुम्हारे मन में है, और हर दिन थोड़ी और मुश्किल लगती है।", "चाहो तो पहली लाइन काग़ज़ पर लिख लो और नंबर मिला दो।"],
        ["देर हो गई है, यह तुम्हें भी चुभता है। बात अब भी की जा सकती है।", "चाहो तो दो लाइन में भेज दो: देर के लिए माफ़ी, और काम की बात।"],
      ],
      hinglish: [
        ["Kitne din se ye tumhare mann mein hai, aur har din thoda aur mushkil lagta hai.", "Chaho to bas likh do ki der ho gayi, aur phir seedhe kaam ki baat."],
        ["Der ho gayi hai, ye tumhe bhi chubhta hai. Baat ab bhi ki ja sakti hai.", "Chaho to do points likh lo aur abhi number mila do."],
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
        ["You begin the day already behind, and that is a tiring way to begin.", "You could put the phone across the room, next to something you need in the morning."],
        ["You mean to get up. Then morning comes, and the bed holds you a little longer.", "You could lay out tomorrow's clothes now and set one alarm, not five."],
      ],
      hi: [
        ["दिन शुरू होते ही लगता है कि देर हो गई, और यह थका देता है।", "चाहो तो एक ही अलार्म लगाओ, और फ़ोन बिस्तर से दूर रख दो।"],
        ["रात को तुम्हारा इरादा पक्का होता है, और सुबह बिस्तर छोड़ना भारी लगता है।", "चाहो तो सुबह के कपड़े और बैग अभी निकालकर रख दो।"],
      ],
      hinglish: [
        ["Din shuru hote hi lagta hai ki der ho gayi, aur ye thaka deta hai.", "Chaho to phone kamre ke doosre kone mein charge par laga do."],
        ["Raat ko iraada pakka hota hai, aur subah bistar chhodna bhaari lagta hai.", "Chaho to kal subah ka zaroori saamaan aaj hi nikaal kar rakh do."],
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
        ["The day asked a lot of you, and the night feels like the only time that is yours.", "You could take half an hour for yourself earlier this evening."],
        ["It gets late again, and tomorrow you will have to carry it.", "You could choose the last thing for tonight now, and say it out loud."],
      ],
      hi: [
        ["दिन भर सबके लिए वक़्त निकला, शायद रात ही अपनी लगती है।", "चाहो तो आज शाम का आधा घंटा पहले ही अपने नाम कर लो।"],
        ["आज फिर देर हो रही है, और कल का दिन भी तुम्हें ही सँभालना है।", "चाहो तो अभी तय कर लो कि आज का आख़िरी काम कौन सा है।"],
      ],
      hinglish: [
        ["Din bhar sabke liye waqt nikla, shayad raat hi apni lagti hai.", "Chaho to aaj shaam ka aadha ghanta pehle hi apne liye block kar lo."],
        ["Aaj phir der ho rahi hai, aur kal ka din bhi tumhe hi sambhaalna hai.", "Chaho to light band karne ka ek time abhi tay kar lo."],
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
        ["You sit down to do it, and your mind walks off without asking you.", "You could keep a scrap of paper beside you and park each stray thought there."],
        ["You are trying. The mind goes, you bring it back, and it goes again. That is tiring work.", "You could leave the phone in another room and set a timer for twenty."],
      ],
      hi: [
        ["काम सामने होता है, और मन बिना पूछे कहीं और चला जाता है।", "चाहो तो पास में एक पर्ची रखो, जो भी याद आए उस पर लिखकर वापस आ जाओ।"],
        ["मन भटक जाता है, उसे वापस लाना पड़ता है, और वह फिर चला जाता है। यह भी मेहनत है।", "चाहो तो फ़ोन दूसरे कमरे में रखकर बीस मिनट का टाइमर लगाओ।"],
      ],
      hinglish: [
        ["Kaam saamne hota hai, aur mann bina pooche kahin aur chala jaata hai.", "Chaho to ek parchi rakh lo, jo yaad aaye likh do aur wapas aa jao."],
        ["Mann bhatak jaata hai, use wapas laana padta hai, aur wo phir chala jaata hai. Ye bhi mehnat hai.", "Chaho to phone doosre kamre mein chhod kar timer laga lo."],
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
        ["You have gone over this many times, and it still will not let you rest.", "You could write it down once, with the one question it keeps asking, and close the notebook."],
        ["Your mind keeps working long after the day is done, and others cannot see how tired it leaves you.", "You could draw a line down a page: what you can act on, and what you can't."],
      ],
      hi: [
        ["कितनी बार यही बात सोच ली, और मन को अब भी चैन नहीं मिलता।", "चाहो तो उसे एक बार पूरा लिख दो और कॉपी बंद कर दो।"],
        ["दिन ख़त्म हो जाता है, तुम्हारा मन चलता रहता है, और यह किसी को दिखता भी नहीं।", "चाहो तो एक पन्ने पर दो हिस्से बनाओ: जो हाथ में है, और जो नहीं।"],
      ],
      hinglish: [
        ["Kitni baar yahi baat soch li, aur mann ko ab bhi chain nahi milta.", "Chaho to use ek line mein likh do aur notebook band kar do."],
        ["Din khatam ho jaata hai, mann chalta rehta hai, aur ye kisi ko dikhta bhi nahi.", "Chaho to khud se poocho: is par aaj kuch ho sakta hai kya?"],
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
        ["It is a small thing each time, and it still shakes your trust in yourself a little.", "You could put a bowl by the door, and leave your keys in it every time."],
        ["You stop, you look, you go back over your steps. It takes something out of the day.", "You could stick one note where you always look, such as the mirror."],
      ],
      hi: [
        ["हर बार बात छोटी होती है, फिर भी अपने ऊपर भरोसा थोड़ा डगमगा जाता है।", "चाहो तो दरवाज़े के पास एक कटोरी रख दो, चाबी हर बार उसी में।"],
        ["रुकना, ढूँढना, फिर से याद करना। इसमें दिन का कितना वक़्त निकल जाता है।", "चाहो तो आईने पर एक पर्ची चिपका दो, वहाँ नज़र रोज़ जाती है।"],
      ],
      hinglish: [
        ["Har baar baat chhoti hoti hai, phir bhi apne upar bharosa thoda dagmaga jaata hai.", "Chaho to darwaze ke paas ek hook laga do."],
        ["Rukna, dhoondhna, phir se yaad karna. Isme din ka kitna waqt nikal jaata hai.", "Chaho to lock screen par kal ki teen cheezein likh do."],
      ],
    },
  },
  {
    id: "slow_learning_1",
    matter: "slow_learning",
    fits: "practises an instrument, a sport, a language, driving or drawing and sees little progress",
    lines: ["2.40a", "4.38a"],
    says: {
      en: [
        ["You keep coming back to this, even on the days when it gives you little in return.", "You could record two minutes today and listen again in a month."],
        ["You have worked at this, and it hurts a little to be still at the same place.", "You could find the bit that trips you and go through only that, slowly, five times."],
      ],
      hi: [
        ["तुमने इसे छोड़ा नहीं, उन दिनों में भी जब बदले में कुछ ख़ास नहीं मिला।", "चाहो तो आज दो मिनट रिकॉर्ड कर लो, और महीने भर बाद फिर देखो।"],
        ["तुमने मेहनत की है, और बात फिर भी वहीं अटकी है। इससे दुख होता है।", "चाहो तो सिर्फ़ वही हिस्सा पाँच बार धीरे-धीरे दोहरा लो।"],
      ],
      hinglish: [
        ["Tumne ise chhoda nahi, un dinon mein bhi jab badle mein kuch khaas nahi mila.", "Chaho to aaj ka ek chhota video rakh lo, agle mahine mila kar dekhna."],
        ["Tumne mehnat ki hai, aur baat phir bhi wahin atki hai. Isse dukh hota hai.", "Chaho to bas wahi hissa dheere dheere paanch baar kar lo."],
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
        ["You gave it your time and care, and it did not come out as you hoped.", "You could note the one thing you'd change: heat, water or time."],
        ["It is disappointing to make something with your own hands and see it go wrong.", "You could ask someone who has done this before where it usually goes wrong."],
      ],
      hi: [
        ["तुमने वक़्त और ध्यान दिया, और फिर भी वैसा नहीं बना जैसा सोचा था।", "चाहो तो लिख लो कि अगली बार क्या बदलना है: आँच, पानी या वक़्त।"],
        ["अपने हाथों से कुछ करो और वह बिगड़ जाए, तो मन थोड़ा बुझ जाता है।", "चाहो तो किसी अनुभवी से पूछ लो कि यह अक्सर कहाँ बिगड़ता है।"],
      ],
      hinglish: [
        ["Tumne waqt aur dhyaan diya, aur phir bhi waisa nahi bana jaisa socha tha.", "Chaho to ek line likh lo ki is baar gadbad kahan hui."],
        ["Apne haathon se kuch karo aur wo bigad jaaye, to mann thoda bujh jaata hai.", "Chaho to jisne ye pehle kiya ho, usse pooch lo ki ye aksar kahan bigadta hai."],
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
        ["It is lonely to learn with no one beside you. Every small doubt feels bigger.", "You could ask someone who does it well to watch you for five minutes."],
        ["It is not easy to say that you don't know something. You have said it here.", "You could write your question in one line and send it to one person today."],
      ],
      hi: [
        ["अकेले सीखने में हर छोटा सवाल बड़ा लगता है, और पास में कोई बताने वाला नहीं होता।", "चाहो तो किसी जानकार से कहो कि पाँच मिनट साथ बैठकर देख ले।"],
        ["यह कहना आसान नहीं कि कुछ समझ नहीं आ रहा। यहाँ तुमने कह दिया।", "चाहो तो सवाल एक लाइन में लिखकर आज ही किसी को भेज दो।"],
      ],
      hinglish: [
        ["Akele seekhne mein har chhota sawaal bada lagta hai, aur batane wala koi paas nahi hota.", "Chaho to jise ye accha aata hai, use bolo ki ek baar dekh le."],
        ["Ye kehna aasaan nahi ki kuch samajh nahi aa raha. Yahan tumne keh diya.", "Chaho to apna sawaal ek line mein likh kar bhej do."],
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
        ["You have done your part, and now there is only the waiting. Waiting can be harder than the work.", "You could pick one time tomorrow to look, and let someone you trust know when."],
        ["Your mind keeps going back to that paper, and the days feel long.", "You could plan something for result day that happens either way."],
      ],
      hi: [
        ["जो तुम्हारे हाथ में था, वह हो चुका। अब बस इंतज़ार है, और इंतज़ार काम से भी भारी लग सकता है।", "चाहो तो नतीजा देखने का एक वक़्त तय कर लो, और किसी भरोसे के इंसान को बता दो।"],
        ["मन बार-बार उसी पेपर पर लौटता है, और दिन लंबे लगते हैं।", "चाहो तो रिज़ल्ट वाले दिन का एक ऐसा प्लान बना लो जो हर हाल में हो।"],
      ],
      hinglish: [
        ["Jo tumhare haath mein tha, wo ho chuka. Ab bas intezaar hai, aur intezaar kaam se bhi bhaari lag sakta hai.", "Chaho to result dekhne ka ek hi time rakh lo, aur kisi bharose ke insaan ko bata do."],
        ["Mann baar baar usi paper par lautta hai, aur din lambe lagte hain.", "Chaho to result wale din kisi dost ke saath kuch tay kar lo, number jo bhi aayein."],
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
        ["You showed them what you can do, and now they keep you waiting. That is hard on anyone's heart.", "You could send one polite line after a week."],
        ["A lot of what you hope for is in someone else's hands just now.", "You could write down what you'd like to say when they call."],
      ],
      hi: [
        ["तुमसे जो हो सकता था, वह तुमने उनके सामने रख दिया। अब जवाब का न आना मुश्किल लगता है।", "चाहो तो हफ़्ते भर बाद एक छोटा सा मेल भेजकर पूछ लो।"],
        ["जिस बात की तुम्हें इतनी आस है, वह अभी किसी और के हाथ में है।", "चाहो तो लिख लो कि उनका फ़ोन आए तो क्या कहना है।"],
      ],
      hinglish: [
        ["Tumse jo ho sakta tha, wo tumne unke saamne rakh diya. Ab jawab ka na aana mushkil lagta hai.", "Chaho to ek hafte baad ek line ka follow-up bhej do."],
        ["Jis baat ki tumhe itni aas hai, wo abhi kisi aur ke haath mein hai.", "Chaho to likh lo ki unka phone aaye to kya kehna hai."],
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
        ["You have put a part of yourself into this, so of course the thought of losing it hurts.", "You could decide what one good day's work on it is, and judge only the day."],
        ["You go on working while this fear sits beside you. That takes strength.", "You could list three things you can do now that you couldn't when it began."],
      ],
      hi: [
        ["इसमें तुम्हारा कितना कुछ लगा है, इसलिए इसके डूब जाने का डर इतना गहरा है।", "चाहो तो तय कर लो कि आज का काम कितना है, और बस उसी को गिनो।"],
        ["यह डर साथ बैठा रहता है, और तुम्हारा काम फिर भी चलता रहता है। इसमें हिम्मत लगती है।", "चाहो तो तीन चीज़ें लिख लो जो शुरू में नहीं आती थीं और अब आती हैं।"],
      ],
      hinglish: [
        ["Isme tumhara kitna kuch laga hai, isliye iske khatam hone ka darr itna gehra hai.", "Chaho to aaj ke liye ek chhota target rakho aur sirf use dekho."],
        ["Ye darr saath baitha rehta hai, aur tumhara kaam phir bhi chalta rehta hai. Isme himmat lagti hai.", "Chaho to ise us ek insaan ko dikhao jiske ye sach mein kaam aaye."],
      ],
    },
  },
  {
    id: "losing_1",
    matter: "losing",
    fits: "failed or did badly in an exam or a course",
    lines: ["6.5a"],
    says: {
      en: [
        ["This has hurt you, and you don't have to be strong about it today. You matter far more than any result.", "You could tell someone you trust today, just as you have told it here."],
        ["It is painful to see it end this way. You are the same dear person you were before it.", "You could ask someone you trust to sit with you this evening. The marks can wait for another day."],
      ],
      hi: [
        ["इस बात ने बहुत दुख दिया है, और आज मज़बूत दिखने की कोई ज़रूरत नहीं। तुम किसी भी नतीजे से कहीं ज़्यादा हो।", "चाहो तो आज किसी भरोसे के इंसान को यह बता दो, जैसे यहाँ बताया।"],
        ["यह नतीजा देखना बहुत कठिन रहा होगा। एक नतीजे से यह नहीं बदलता कि तुम कौन हो।", "चाहो तो आज शाम किसी भरोसे के इंसान से कहो कि पास बैठे। नंबरों की बात बाद में हो सकती है।"],
      ],
      hinglish: [
        ["Is baat ne bahut dukh diya hai, aur aaj strong dikhne ki koi zaroorat nahi. Tum kisi bhi result se kahin zyada ho.", "Chaho to aaj kisi bharose ke insaan ko ye bata do, jaise yahan bataya."],
        ["Ye result dekhna bahut mushkil raha hoga. Ek result se ye nahi badalta ki tum kaun ho.", "Chaho to aaj shaam kisi bharose ke insaan ko paas bula lo. Number ki baat baad mein ho sakti hai."],
      ],
    },
  },
  {
    id: "losing_2",
    matter: "losing",
    fits: "turned down for a job, a team, a part or a course",
    lines: ["6.5a", "2.40a"],
    says: {
      en: [
        ["You had begun to picture yourself there, and now the door has closed. That hurts.", "You could tell someone close to you today, before you look at the next place."],
        ["You offered them something real, and they said no. It is all right to be sad about it for a while.", "You could keep what you prepared somewhere safe. It can go with you to another place when you are ready."],
      ],
      hi: [
        ["तुमने मन में ख़ुद को वहाँ देख लिया था, और अब वह दरवाज़ा बंद हो गया। यह दुख देता है।", "चाहो तो अगली जगह देखने से पहले, आज किसी अपने को यह बता दो।"],
        ["तुमने सच्चे मन से कोशिश की, और उधर से ना आई। इस पर कुछ दिन उदास रहना ठीक है।", "चाहो तो जो तैयारी की थी, उसे सँभालकर रख लो। जब मन हो, वह आगे भी साथ जा सकती है।"],
      ],
      hinglish: [
        ["Tumne mann mein khud ko wahan dekh liya tha, aur ab wo darwaza band ho gaya. Ye dukh deta hai.", "Chaho to agli jagah dekhne se pehle, aaj kisi apne ko ye bata do."],
        ["Tumne sacche mann se koshish ki, aur udhar se na aayi. Is par kuch din udaas rehna theek hai.", "Chaho to jo taiyari ki thi use sambhaal kar rakh lo. Jab mann ho, wo aage bhi saath ja sakti hai."],
      ],
    },
  },
  {
    id: "losing_3",
    matter: "losing",
    fits: "lost a match or a competition, or came second",
    lines: ["6.5a", "2.40a"],
    says: {
      en: [
        ["You gave it what you had, and you still walked away without it. That stays with a person for a while.", "You could choose one thing to practise, once you feel like going back to it."],
        ["You gave so much to this, and losing is heavy. Let it be heavy today.", "You could spend this evening with someone who was cheering for you."],
      ],
      hi: [
        ["तुमने पूरी जान लगाई, और फिर भी जीत नहीं मिली। यह बात कुछ दिन साथ रहती है।", "चाहो तो जब मन हो, अगले अभ्यास के लिए एक चीज़ चुन लो।"],
        ["इतनी मेहनत के बाद हारना भारी लगता है। आज मन भारी है, तो रहने दो।", "चाहो तो आज की शाम उनके साथ बिताओ जो तुम्हारा हौसला बढ़ा रहे थे।"],
      ],
      hinglish: [
        ["Tumne poori jaan lagayi, aur phir bhi jeet nahi mili. Ye baat kuch din saath rehti hai.", "Chaho to jab mann ho, agli practice ke liye ek cheez chun lo."],
        ["Itni mehnat ke baad haarna bhaari lagta hai. Aaj mann bhaari hai, to rehne do.", "Chaho to aaj ki shaam unke saath bitao jo tumhara hausla badha rahe the."],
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
        ["Your heart is beating fast because this means something to you.", "You could go over only the beginning once more tonight."],
        ["The hour is coming closer, and the waiting is the hardest part.", "You could tell one person who is good to you that you are nervous."],
      ],
      hi: [
        ["दिल तेज़ धड़क रहा है, क्योंकि यह तुम्हारे लिए मायने रखता है।", "चाहो तो आज सिर्फ़ शुरुआत एक बार और दोहरा लो।"],
        ["वह वक़्त पास आ रहा है, और यह इंतज़ार सबसे कठिन होता है।", "चाहो तो किसी एक अपने को बता दो कि घबराहट हो रही है।"],
      ],
      hinglish: [
        ["Dil tez dhadak raha hai, kyunki ye tumhare liye maayne rakhta hai.", "Chaho to aaj sirf shuruaat ek baar aur dohra lo."],
        ["Wo waqt paas aa raha hai, aur ye intezaar sabse mushkil hota hai.", "Chaho to kisi ek apne ko bata do ki ghabrahat ho rahi hai."],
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
        ["When there are people to face, something in you holds back at the door.", "You could look for someone else standing alone, and say hello there first."],
        ["It costs you more than others can see, just to walk in and say a word.", "You could go with one question in your pocket, and leave once you've asked it."],
      ],
      hi: [
        ["लोगों के बीच जाना हो, तो दरवाज़े पर ही भीतर कुछ रोक लेता है।", "चाहो तो पहले उसके पास जाओ जो ख़ुद अकेला खड़ा हो।"],
        ["किसी से एक बात कहने में भी तुम्हें कितना ज़ोर लगता है, यह औरों को नहीं दिखता।", "चाहो तो एक सवाल सोचकर जाओ, और उसे पूछकर लौट आओ।"],
      ],
      hinglish: [
        ["Logon ke beech jaana ho, to darwaze par hi andar kuch rok leta hai.", "Chaho to pehle usse hello bolo jo khud akela khada ho."],
        ["Kisi se ek baat kehne mein bhi tumhe kitna zor lagta hai, ye auron ko nahi dikhta.", "Chaho to ghar se hi ek sawaal soch kar niklo."],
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
        ["You are carrying something that has not come yet, and it is already heavy today.", "You could write the worst case in one line, and your first step under it."],
        ["Your mind has gone ahead to a hard day, and you are left alone with it.", "You could choose one small thing that would make you readier, and do that one."],
      ],
      hi: [
        ["जो अभी आया नहीं, उसका बोझ आज ही तुम्हारे ऊपर है।", "चाहो तो एक लाइन में सबसे बुरा लिखो, और उसके नीचे अपना पहला क़दम।"],
        ["मन आगे के किसी कठिन दिन में पहुँच गया है, और वहाँ से लौट नहीं पा रहा।", "चाहो तो एक छोटी तैयारी चुनो और आज वही कर लो।"],
      ],
      hinglish: [
        ["Jo abhi aaya nahi, uska bojh aaj hi tumhare upar hai.", "Chaho to likh lo: agar aisa hua, to sabse pehle kya karna hai."],
        ["Mann aage ke kisi mushkil din mein pahunch gaya hai, aur wahan se laut nahi pa raha.", "Chaho to ek chhoti taiyari chuno aur aaj wahi kar lo."],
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
        ["You love them, and this is not how you wanted to speak to them.", "You could go back and say one thing: that shouting at them was wrong."],
        ["The words came out louder than you meant, and now you are the one it hurts too.", "You could agree on a word at home that means you're stepping out for two minutes."],
      ],
      hi: [
        ["वे तुम्हारे अपने हैं, और उनसे इस तरह बोलना तुम्हें भी अच्छा नहीं लगा।", "चाहो तो लौटकर इतना कह दो कि आवाज़ ऊँची करना ग़लत था।"],
        ["आवाज़ ऊँची हो गई, और अब वह बात तुम्हें भी चुभ रही है।", "चाहो तो घर में एक शब्द तय कर लो, जिसका मतलब हो: दो मिनट बाहर।"],
      ],
      hinglish: [
        ["Wo tumhare apne hain, aur unse is tarah bolna tumhe bhi accha nahi laga.", "Chaho to wapas jaakar bol do ki awaaz unchi karna galat tha."],
        ["Awaaz unchi ho gayi, aur ab wo baat tumhe bhi chubh rahi hai.", "Chaho to ghar mein ek shabd tay kar lo, jiska matlab ho: do minute bahar."],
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
        ["It rises before you can stop it, and afterwards you are left with it.", "You could look back tonight for what was already bothering you."],
        ["Something small happens, and all at once you are burning. It wears you out.", "You could put down whatever is in your hand before you answer."],
      ],
      hi: [
        ["ग़ुस्सा सोचने से पहले उठ जाता है, और बाद में उसका बोझ तुम्हारे पास रह जाता है।", "चाहो तो रात को सोचो कि आज सबसे पहले क्या चुभा था।"],
        ["छोटी सी बात होती है, और भीतर आग लग जाती है। यह तुम्हें भी थकाता है।", "चाहो तो उस पल हाथ की चीज़ नीचे रख दो, फिर बोलो।"],
      ],
      hinglish: [
        ["Gussa sochne se pehle uth jaata hai, aur baad mein uska bojh tumhare paas reh jaata hai.", "Chaho to raat ko likh lo ki aaj pehle kya khatka tha."],
        ["Chhoti si baat hoti hai, aur andar aag lag jaati hai. Ye tumhe bhi thakata hai.", "Chaho to us pal haath ki cheez neeche rakh do, phir bolo."],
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
        ["You are hurt, and you want them to know it. That is a fair thing to want.", "You could write it all in your notes and not in the chat, and read it over breakfast."],
        ["There is a lot in you just now, and it wants to go out all at once.", "You could cut it down to the one sentence you'd stand by next week."],
      ],
      hi: [
        ["तुम्हें चोट लगी है, और मन चाहता है कि उन्हें पता चले। यह चाहना ग़लत नहीं है।", "चाहो तो उसे नोट्स में लिखकर रख दो, चैट में नहीं।"],
        ["भीतर बहुत कुछ भरा है, और वह सब एक साथ निकलना चाहता है।", "चाहो तो उसमें से बस वह एक बात रखो जिसे अगले हफ़्ते भी सही मान सको।"],
      ],
      hinglish: [
        ["Tumhe chot lagi hai, aur mann chahta hai ki unhe pata chale. Ye chahna galat nahi hai.", "Chaho to abhi notes mein likh do, send ka faisla kal."],
        ["Andar bahut kuch bhara hai, aur wo sab ek saath nikalna chahta hai.", "Chaho to poore message ko ek seedhi line bana do."],
      ],
    },
  },
  {
    id: "put_down_1",
    matter: "put_down",
    fits: "people laughed at them, or at their idea, accent, clothes or work",
    lines: ["6.5a", "17.15a"],
    says: {
      en: [
        ["They laughed, and you had to stand there and take it. That was unkind of them.", "You could tell someone who is always fair to you what happened, before you decide anything."],
        ["You showed them something of yourself, and they did not take care with it.", "You could keep the idea, and show it first to someone who listens well."],
      ],
      hi: [
        ["वे हँसे, और तुम्हें वहीं चुपचाप सुनना पड़ा। उन्होंने अच्छा नहीं किया।", "चाहो तो कुछ तय करने से पहले, यह बात किसी ऐसे को बता दो जो तुम्हारे साथ हमेशा सच्चा रहा है।"],
        ["तुमने अपना कुछ उनके सामने रखा, और उन्होंने उसकी क़द्र नहीं की।", "चाहो तो अगली बार पहले उसे दिखाओ जो ध्यान से सुनता है।"],
      ],
      hinglish: [
        ["Wo hanse, aur tumhe wahin chupchaap sunna pada. Unhone accha nahi kiya.", "Chaho to kuch tay karne se pehle, ye baat kisi aise ko bata do jo hamesha tumhare saath raha hai."],
        ["Tumne apna kuch unke saamne rakha, aur unhone uski kadar nahi ki.", "Chaho to agli baar pehle use dikhao jo dhyaan se sunta hai."],
      ],
    },
  },
  {
    id: "put_down_2",
    matter: "put_down",
    fits: "criticised or corrected harshly by a boss, a teacher or a relative",
    lines: ["17.15b", "6.5a"],
    says: {
      en: [
        ["Those words were hard, and they are still with you. You could have been told with respect.", "You could tell someone you trust exactly what was said, and see how it sounds outside your own head."],
        ["You were doing your work, and you were spoken to as if you were worth less. You are not.", "You could write down the one part that helps you, and let a friend read the rest with you."],
      ],
      hi: [
        ["वे शब्द कठोर थे, और अब भी तुम्हारे साथ हैं। यही बात इज़्ज़त से भी कही जा सकती थी।", "चाहो तो किसी भरोसे के इंसान को बताओ कि ठीक-ठीक क्या कहा गया।"],
        ["उनका लहजा भीतर तक उतर गया। इससे तुम्हारी क़ीमत कम नहीं होती।", "चाहो तो जो एक बात काम की लगे, उसे लिख लो, और बाक़ी किसी दोस्त को सुना दो।"],
      ],
      hinglish: [
        ["Wo shabd bahut sakht the, aur ab bhi tumhare saath hain. Yahi baat izzat se bhi kahi ja sakti thi.", "Chaho to kisi bharose ke insaan ko batao ki theek theek kya kaha gaya."],
        ["Unka lehja andar tak utar gaya. Isse tumhari keemat kam nahi hoti.", "Chaho to jo ek baat kaam ki lage use likh lo, aur baaki kisi dost ko suna do."],
      ],
    },
  },
  {
    id: "put_down_3",
    matter: "put_down",
    fits: "passed over for a promotion or a role, not taken seriously, not listened to",
    lines: ["6.5a", "2.40a"],
    says: {
      en: [
        ["You have been giving your best, and they looked past you. That hurts more than people think.", "You could ask the person who decided what they'd need to see next time."],
        ["You had something to offer, and nobody asked you for it.", "You could ask for ten minutes, and name the role or the work you'd like."],
      ],
      hi: [
        ["तुमने पूरा मन लगाया, और उन्होंने तुम्हारे काम पर ध्यान नहीं दिया। इस बात का दुख होता है।", "चाहो तो जिसने तय किया, उनसे पूछो कि अगली बार उन्हें क्या चाहिए।"],
        ["तुम्हारे पास देने को कुछ था, और किसी ने पूछा तक नहीं।", "चाहो तो दस मिनट माँगो और साफ़ कह दो कि कौन सा काम चाहिए।"],
      ],
      hinglish: [
        ["Tumne poora mann lagaya, aur unhone tumhare kaam par dhyaan nahi diya. Is baat ka dukh hota hai.", "Chaho to decide karne wale se seedha pooch lo ki agli baar unhe kya chahiye."],
        ["Tumhare paas dene ko kuch tha, aur kisi ne poocha tak nahi.", "Chaho to ek chhoti meeting maango aur saaf bol do."],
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
        ["Your face still feels warm when you think of it. You meant no harm by it.", "You could tell it to someone who is fond of you, in your own words."],
        ["You wish you could take that moment back. You did not mean it to go that way.", "You could message one person who was there, about something else entirely."],
      ],
      hi: [
        ["याद आते ही अब भी शर्म सी आती है। तुम्हारे मन में कुछ बुरा नहीं था।", "चाहो तो यह बात किसी ऐसे को बता दो जिसके सामने झिझक नहीं होती।"],
        ["मन करता है कि वह पल वापस ले लिया जाए। तुमने ऐसा नहीं चाहा था।", "चाहो तो वहाँ मौजूद किसी एक को किसी और ही बात पर मैसेज कर दो।"],
      ],
      hinglish: [
        ["Yaad aate hi ab bhi sharm si aati hai. Tumhare mann mein kuch bura nahi tha.", "Chaho to ye baat kisi aise ko bata do jiske saamne jhijhak nahi hoti."],
        ["Mann karta hai ki wo pal wapas le liya jaaye. Tumne aisa nahi chaha tha.", "Chaho to jo wahan the, unme se kisi ek ko kisi aur hi baat par message kar do."],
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
        ["It slipped away from you in front of everyone. That is a lonely moment.", "You could tell one person who was there what you had wanted to say."],
        ["It was all in you, and in that one moment it would not come.", "You could keep three words on a card next time, just three."],
      ],
      hi: [
        ["सबके सामने अचानक सब कुछ हाथ से निकल गया। उस पल में बहुत अकेलापन होता है।", "चाहो तो जो बात कहनी रह गई, वह बाद में वहाँ मौजूद किसी एक को बता दो।"],
        ["बात तुम्हारे मन में थी, और उस एक पल में बाहर नहीं आई।", "चाहो तो अगली बार हथेली जितनी पर्ची पर तीन शब्द लिख लो।"],
      ],
      hinglish: [
        ["Sabke saamne achanak sab kuch haath se nikal gaya. Us pal mein bahut akelapan hota hai.", "Chaho to jo baat kehni reh gayi, wo baad mein wahan ke kisi ek insaan ko bata do."],
        ["Baat tumhare mann mein thi, aur us ek pal mein bahar nahi aayi.", "Chaho to agli baar ek card par bas teen words rakh lo."],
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
        ["It was long ago, and it still finds you when things go quiet.", "You could write it down once, right to the end, and put today's date on it."],
        ["You have been hard on yourself over this for a long time.", "You could say to yourself what you'd say to a friend."],
      ],
      hi: [
        ["बात पुरानी है, फिर भी अकेले में लौट आती है।", "चाहो तो उसे एक बार पूरा लिख दो, तारीख़ के साथ।"],
        ["इस एक बात के लिए तुमने बहुत दिनों से ख़ुद को माफ़ नहीं किया।", "चाहो तो ख़ुद को वैसे ही समझाओ जैसे किसी दोस्त को समझाया जाता है।"],
      ],
      hinglish: [
        ["Baat purani hai, phir bhi akele mein laut aati hai.", "Chaho to use ek baar likh kar us par aaj ki date daal do."],
        ["Is ek baat ke liye tumne bahut dino se khud ko maaf nahi kiya.", "Chaho to khud ko waise hi samjhao jaise kisi dost ko samjhaya jaata hai."],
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
        ["You made this with your own effort, and someone else was thanked for it. That was not right of them.", "You could tell someone you trust at work what happened, and send the next file yourself, with your name and the date on it."],
        ["You had to watch another name go on your work. It is all right that this hurts.", "You could write down when you made it and who saw it, and show that to a senior who has been fair to you."],
      ],
      hi: [
        ["मेहनत तुम्हारी थी, और सराहना किसी और को मिली। उन्होंने यह ठीक नहीं किया।", "चाहो तो अपने भरोसे के किसी साथी को यह बता दो, और अगली फ़ाइल अपने नाम और तारीख़ के साथ ख़ुद भेजो।"],
        ["अपने काम पर किसी और का नाम देखना पड़ा, और यह बात मन में बैठ गई है।", "चाहो तो लिख लो कि तुमने इसे कब बनाया और किसने देखा, और किसी ऐसे सीनियर को दिखा दो जो दोनों तरफ़ की सुने।"],
      ],
      hinglish: [
        ["Mehnat tumhari thi, aur taareef kisi aur ko mili. Unhone ye theek nahi kiya.", "Chaho to apne bharose ke kisi saathi ko ye bata do, aur agli file apne naam aur date ke saath khud bhejo."],
        ["Apne kaam par kisi aur ka naam dekhna pada, aur ye baat mann mein baith gayi hai.", "Chaho to likh lo ki tumne ise kab banaya aur kisne dekha, aur wo kisi fair senior ko dikha do."],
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
        ["You believed them, and they did not deal honestly with you. You did nothing foolish by trusting them.", "You could tell one person you trust the whole of it first, before you say anything to the one who did this."],
        ["You gave your trust, and it was not kept. That takes time to settle in the heart.", "You could write down what was said and when, and show it to someone who is on your side."],
      ],
      hi: [
        ["तुमने भरोसा किया, और उन्होंने तुमसे सच नहीं कहा। ग़लती भरोसा करने में नहीं थी।", "चाहो तो उनसे कुछ कहने से पहले, पूरी बात किसी अपने को बता दो।"],
        ["जिस पर भरोसा था, उसी से यह मिला। यह बात मन से जल्दी नहीं जाती।", "चाहो तो क्या कहा गया और कब, यह लिख लो, और किसी ऐसे को दिखाओ जो तुम्हारे साथ है।"],
      ],
      hinglish: [
        ["Tumne bharosa kiya, aur unhone tumse sach nahi kaha. Galti bharosa karne mein nahi thi.", "Chaho to unse kuch kehne se pehle, poori baat kisi apne ko bata do."],
        ["Jis par bharosa tha, usi se ye mila. Ye baat mann se jaldi nahi jaati.", "Chaho to kya kaha gaya aur kab, ye likh lo, aur kisi aise ko dikhao jo tumhare saath hai."],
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
        ["That was yours to share or to keep, and they took the choice from you.", "You could tell someone you trust how far it has gone, and think together about what to say."],
        ["Something private of yours was not kept safe. It is no small thing.", "You could write down, just for yourself first, what you want to ask of them from now on."],
      ],
      hi: [
        ["वह बात तुम्हारी अपनी थी। किसे बतानी है, यह तुम्हें तय करना था, उन्हें नहीं।", "चाहो तो किसी भरोसे के इंसान को बताओ कि बात कहाँ तक गई, और साथ बैठकर सोचो कि क्या कहना है।"],
        ["तुम्हारी निजी बात सँभालकर नहीं रखी गई। यह छोटी बात नहीं है।", "चाहो तो पहले अपने लिए लिख लो कि आगे से उनसे क्या चाहिए।"],
      ],
      hinglish: [
        ["Wo baat tumhari apni thi. Kise batani hai, ye tumhe tay karna tha, unhe nahi.", "Chaho to kisi bharose ke insaan ko batao ki baat kahan tak gayi, aur saath baith kar socho ki kya kehna hai."],
        ["Tumhari private baat sambhaal kar nahi rakhi gayi. Ye chhoti baat nahi hai.", "Chaho to pehle apne liye likh lo ki aage se unse kya chahiye."],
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
        ["You come when they call. When the need is over, they go quiet, and you notice it each time.", "You could tell them which days work for you, and that you'd like to be asked first."],
        ["You give gladly, and it still hurts to be remembered only for what you can do.", "You could tell them, the next time they ask, which day suits you."],
      ],
      hi: [
        ["उनके काम के वक़्त तुम्हें याद किया जाता है, और काम निकलते ही फिर वही चुप्पी।", "चाहो तो बता दो कि कौन से दिन ठीक हैं, बाक़ी दिन पहले पूछ लिया जाए।"],
        ["तुमने हमेशा मन से मदद की। फिर भी दुख होता है जब याद सिर्फ़ काम के लिए किया जाए।", "चाहो तो अगली बार बस इतना कहो: मैं शाम को बता दूँ, ठीक है?"],
      ],
      hinglish: [
        ["Unke kaam ke waqt tumhe yaad kiya jaata hai, aur kaam hote hi phir wahi chuppi.", "Chaho to do din bata do jo tumhe suit karte hain, baaki din pehle pooch kar."],
        ["Tumne hamesha mann se madad ki. Phir bhi dukh hota hai jab yaad sirf kaam ke liye kiya jaaye.", "Chaho to agli baar bas itna bolo: main shaam ko bata doon, theek hai?"],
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
        ["You were spoken to in a way that hurt you. No one should speak to you like that.", "You could write down the day and the words, and show the note to HR or a senior you trust."],
        ["You went to do your work, and you came away hurt. The fault is in how they spoke.", "You could tell someone there who has been kind to you, and ask them to come along if you raise it."],
      ],
      hi: [
        ["वहाँ तुम्हारी इज़्ज़त नहीं रखी गई। तुमसे इस तरह बात करने का हक़ किसी को नहीं है।", "चाहो तो वह दिन और वे शब्द लिख लो, और अपने भरोसे के किसी सीनियर को दिखा दो।"],
        ["उनके शब्द तुम्हारे साथ घर तक चले आए। कमी उनके बोलने के ढंग में थी।", "चाहो तो वहाँ के किसी भले साथी को बताओ, और बात उठानी हो तो उसे साथ रखो।"],
      ],
      hinglish: [
        ["Wahan tumhari izzat nahi rakhi gayi. Tumse is tarah baat karne ka haq kisi ko nahi hai.", "Chaho to wo din aur wo shabd likh lo, aur apne bharose ke kisi senior ko dikha do."],
        ["Unke shabd tumhare saath ghar tak chale aaye. Kami unke bolne ke tareeke mein thi.", "Chaho to wahan ke kisi bhale saathi ko batao, aur baat uthani ho to use saath rakho."],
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
        ["You do what everyone has left undone, and by the end nothing is left of your day. This should not all be on you.", "You could write down all that has come to you this week, and show the list to the others."],
        ["You have been doing the work of many people, and nobody has asked if you are tired.", "You could tell them one job that won't fit this week, and ask who can take it."],
      ],
      hi: [
        ["सब अपना काम छोड़ देते हैं, और वह तुम्हारे हिस्से आ जाता है। यह सब सिर्फ़ तुम पर नहीं होना चाहिए।", "चाहो तो लिख लो कि इस हफ़्ते क्या-क्या तुम पर आया, और वह लिस्ट बाक़ियों को दिखा दो।"],
        ["इतने लोगों का काम तुमने उठा रखा है, और किसी ने नहीं पूछा कि तुम पर क्या बीत रही है।", "चाहो तो पहले से बता दो कि इस हफ़्ते कौन सा काम तुमसे नहीं हो पाएगा, और पूछो कि उसे कौन ले सकता है।"],
      ],
      hinglish: [
        ["Sab apna kaam chhod dete hain, aur wo tumhare hisse aa jaata hai. Ye sab sirf tum par nahi hona chahiye.", "Chaho to likh lo ki is hafte kya kya tum par aaya, aur wo list baakiyon ko dikha do."],
        ["Itne logon ka kaam tumne utha rakha hai, aur kisi ne nahi poocha ki tum par kya beet rahi hai.", "Chaho to pehle se bata do ki is hafte kaunsa kaam tumse nahi ho paayega, aur poocho ki use kaun le sakta hai."],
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
        ["You know what really happened, and still the blame was put on you. That is a lonely place to stand.", "You could write down what happened, in order, and show it first to someone fair."],
        ["You are carrying something that is not yours, and it is heavy because it is not yours.", "You could keep the message or the mail that shows it, and tell a person who can put it right."],
      ],
      hi: [
        ["सच तुम्हें पता है, और इल्ज़ाम फिर भी तुम पर आया। ऐसे में बहुत अकेलापन महसूस होता है।", "चाहो तो जो हुआ, उसकी एक-एक बात लिख लो, और पहले किसी ऐसे इंसान को दिखाओ जो दोनों तरफ़ की सुने।"],
        ["जो तुमने किया ही नहीं, उसका भार तुम पर रख दिया गया। यह तुम्हारे साथ ग़लत हुआ।", "चाहो तो वह मैसेज या मेल सँभालकर रखो, और उसे बताओ जो इसे ठीक कर सकता है।"],
      ],
      hinglish: [
        ["Sach tumhe pata hai, aur ilzaam phir bhi tum par aaya. Aise mein bahut akelapan mehsoos hota hai.", "Chaho to jo hua, use order mein likh lo, aur pehle kisi fair insaan ko dikhao."],
        ["Jo tumne kiya hi nahi, uska bojh tum par rakh diya gaya. Ye tumhare saath galat hua.", "Chaho to wo message ya mail sambhaal kar rakho, aur use batao jo ise theek kar sakta hai."],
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
        ["What they are doing to you is wrong, and you did nothing to earn it. You should not have to face it alone.", "You could tell someone you trust, today if you can, and ask them to stay with you in this."],
        ["This has been going on, and it weighs on you every time. It is good that you said it here.", "You could keep the messages and dates, and show them to someone who can step in for you."],
      ],
      hi: [
        ["तुम्हारे साथ जो हो रहा है, वह ग़लत है, और इसमें तुम्हारा कोई दोष नहीं। यह अकेले उठाने की बात नहीं है।", "चाहो तो आज ही किसी भरोसे के इंसान को बता दो, और उनसे कहो कि इसमें तुम्हारे साथ रहें।"],
        ["यह सब चलता रहता है, और हर बार इसका भार तुम पर आता है। तुमने यहाँ कह दिया, यह अच्छा किया।", "चाहो तो मैसेज और तारीख़ें सँभालकर रखो, और किसी ऐसे को दिखाओ जो बीच में आ सके।"],
      ],
      hinglish: [
        ["Tumhare saath jo ho raha hai, wo galat hai, aur isme tumhari koi galti nahi. Ye akele uthane ki baat nahi hai.", "Chaho to aaj hi kisi bharose ke insaan ko bata do, aur unse kaho ki isme tumhare saath rahein."],
        ["Ye sab chalta rehta hai, aur har baar iska bojh tum par aata hai. Tumne yahan keh diya, ye accha kiya.", "Chaho to messages aur dates sambhaal kar rakho, aur kisi aise ko dikhao jo beech mein aa sake."],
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
        ["You reach out, and no answer comes, and you are left wondering what you did.", "You could send one line that needs no reply, like an old photo of the two of you."],
        ["You miss them. The silence hurts more because it comes from someone close.", "You could ring once, at an hour when they used to pick up."],
      ],
      hi: [
        ["पहल तुम्हारी तरफ़ से होती है, उधर से जवाब नहीं आता, और मन पूछता रहता है कि क्या हुआ।", "चाहो तो कोई पुरानी फ़ोटो भेज दो, जिस पर कुछ कहना न पड़े।"],
        ["तुम्हें उनकी कमी लगती है। जो इतने पास हो, उसकी चुप्पी ज़्यादा चुभती है।", "चाहो तो एक बार फ़ोन मिला लो, उसी वक़्त जब पहले बात होती थी।"],
      ],
      hinglish: [
        ["Pehal tumhari taraf se hoti hai, udhar se jawab nahi aata, aur mann poochta rehta hai ki kya hua.", "Chaho to ek purani photo bhej do, bina kisi sawaal ke."],
        ["Tumhe unki kami lagti hai. Jo itna paas ho, uski chuppi zyada chubhti hai.", "Chaho to text chhod kar ek baar call kar lo."],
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
        ["They were together, and you were not told. It hurts to find that out afterwards.", "You could spend this evening with one person who is glad of your company, or ring them."],
        ["You thought you were one of them, and now you are not sure. That is a sad thing to carry.", "You could tell the friend you trust most among them that you would have liked to be there."],
      ],
      hi: [
        ["वे सब साथ थे, और तुम्हें किसी ने बताया नहीं। बाद में पता चलना दुख देता है।", "चाहो तो आज की शाम किसी ऐसे के साथ बिताओ जिसे तुम्हारा साथ अच्छा लगता है, या उसे फ़ोन कर लो।"],
        ["तुम्हें लगता था कि वे तुम्हारे अपने हैं, और अब मन में शक आ गया है।", "चाहो तो उनमें से जिस दोस्त पर सबसे ज़्यादा भरोसा है, उसे बता दो कि तुम्हारा भी मन था।"],
      ],
      hinglish: [
        ["Wo sab saath the, aur tumhe kisi ne bataya nahi. Baad mein pata chalna dukh deta hai.", "Chaho to aaj ki shaam kisi aise ke saath bitao jise tumhara saath accha lagta hai, ya use phone kar lo."],
        ["Tumhe lagta tha ki wo tumhare apne hain, aur ab mann mein shak aa gaya hai.", "Chaho to unme se jis dost par sabse zyada bharosa hai, use bata do ki tumhara bhi mann tha."],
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
        ["Someone who was part of your days is now far from them, and you feel the empty place.", "You could fix one call, the same day every month."],
        ["Nothing went wrong between you, and still something has changed. It is all right to miss it.", "You could send a voice note about something ordinary from today."],
      ],
      hi: [
        ["जो तुम्हारे हर दिन में था, वह अब दूर है, और उसकी जगह ख़ाली लगती है।", "चाहो तो महीने का एक दिन पक्का कर लो, बस उस फ़ोन के लिए।"],
        ["जो साथ रोज़ का था, वह अब रोज़ का नहीं रहा। उसकी याद आना ठीक है।", "चाहो तो आज की कोई मामूली बात वॉइस नोट में भेज दो।"],
      ],
      hinglish: [
        ["Jo tumhare har din mein tha, wo ab door hai, aur uski jagah khaali lagti hai.", "Chaho to mahine ka ek Sunday isi ke naam rakh do."],
        ["Jo saath roz ka tha, wo ab roz ka nahi raha. Uski yaad aana theek hai.", "Chaho to aaj ki koi chhoti si baat voice note mein bhej do."],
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
        ["The evenings are the hardest, when the day's work is over and no one is waiting for you.", "You could pick one tea stall or park and go at the same hour this week."],
        ["You are far from the people who know you, and everything here has to be learned again.", "You could ring someone you miss tonight, and tell them about one street you have found here."],
      ],
      hi: [
        ["दिन तो निकल जाता है, शाम कठिन होती है, जब कोई राह देखने वाला नहीं होता।", "चाहो तो इस हफ़्ते रोज़ एक ही वक़्त एक ही दुकान पर जाओ।"],
        ["जो तुम्हें जानते हैं वे दूर हैं, और यहाँ सब कुछ नया है।", "चाहो तो आज शाम जिसकी याद आ रही है, उसे फ़ोन पर अपनी नई गली दिखाओ।"],
      ],
      hinglish: [
        ["Din to nikal jaata hai, shaam mushkil hoti hai, jab koi raah dekhne wala nahi hota.", "Chaho to is hafte roz ek hi chai ki dukaan ya park mein jao."],
        ["Jo tumhe jaante hain wo door hain, aur yahan sab kuch naya hai.", "Chaho to aaj jiski yaad aa rahi hai, use video call par apna naya mohalla dikhao."],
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
        ["They all seem to know each other, and you sit among them with no one to turn to.", "You could ask one person something small, such as where people go for lunch."],
        ["It is tiring to be new every day, and to go home without a real word with anyone.", "You could sit near the same person two days running."],
      ],
      hi: [
        ["सब एक दूसरे को जानते हैं, और उनके बीच तुम्हारा कोई अपना नहीं है।", "चाहो तो किसी एक से छोटी सी बात पूछो, जैसे कि लंच के लिए सब कहाँ जाते हैं।"],
        ["रोज़ अनजान लोगों के बीच जाना थका देता है, और लौटते वक़्त भी मन की बात मन में रहती है।", "चाहो तो दो दिन लगातार एक ही इंसान के पास बैठकर देखो।"],
      ],
      hinglish: [
        ["Sab ek doosre ko jaante hain, aur unke beech tumhara koi apna nahi hai.", "Chaho to ek chhota sawaal poocho, jaise lunch ke liye log kahan jaate hain."],
        ["Roz anjaan logon ke beech jaana thaka deta hai, aur lautte waqt bhi mann ki baat mann mein rehti hai.", "Chaho to do din lagataar ek hi insaan ke paas baitho."],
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
        ["You need your quiet, and it is taken from you again and again in your own home.", "You could knock in the daytime, when nobody is angry, and name the hour that matters."],
        ["You have borne this for a while, and it is wearing you down.", "You could note the hours for three days, and show that to the building office if a word at the door changes nothing."],
      ],
      hi: [
        ["अपने ही घर में तुम्हें चैन नहीं मिलता, और यह रोज़ की बात हो गई है।", "चाहो तो दिन में जाकर कहो, जब कोई ग़ुस्से में न हो।"],
        ["आराम का वक़्त आता है, और शोर फिर शुरू हो जाता है। यह तुम्हें थका रहा है।", "चाहो तो तीन दिन लिख लो कि शोर कब होता है, और बात न बने तो वही सोसाइटी को दिखा दो।"],
      ],
      hinglish: [
        ["Apne hi ghar mein tumhe chain nahi milta, aur ye baar baar hota hai.", "Chaho to din mein jaakar bolo, raat ke jhagde mein nahi."],
        ["Aaraam ka waqt aata hai, aur shor phir shuru ho jaata hai. Ye tumhe thaka raha hai.", "Chaho to teen din likh lo ki shor kab hota hai, aur baat na bane to wahi society ko dikha do."],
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
        ["You take care of your things, and they are used as if you had no say in it.", "You could say which things are fine to borrow, and which need a question first."],
        ["It is more than the thing itself. You would have liked to be asked.", "You could ask for it back by name, and by day."],
      ],
      hi: [
        ["चीज़ तुम्हारी होती है, और लेते वक़्त तुमसे पूछा तक नहीं जाता।", "चाहो तो बता दो कि कौन सी चीज़ ले सकते हैं, और कौन सी पूछकर।"],
        ["बात उस चीज़ से बड़ी है। तुमसे पूछ लिया जाता तो अच्छा लगता।", "चाहो तो चीज़ का नाम और दिन बताकर उसे वापस माँग लो।"],
      ],
      hinglish: [
        ["Cheez tumhari hoti hai, aur lete waqt tumse poocha tak nahi jaata.", "Chaho to bata do ki kya share ho sakta hai aur kya pooch kar."],
        ["Baat us cheez se badi hai. Tumse pooch liya jaata to accha lagta.", "Chaho to cheez ka naam lekar bolo ki wo kab tak wapas chahiye."],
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
        ["You waited and you were polite, and you were treated without care. That was not fair to you.", "You could tell the person at the counter. Keeping order is their job."],
        ["A stranger's rudeness can stay with you for the rest of the day.", "You could ask for their name, and write it down if it comes to that."],
      ],
      hi: [
        ["तुमने अपनी बारी की राह देखी, और सामने वाले ने तुम्हारा लिहाज़ नहीं किया।", "चाहो तो काउंटर पर बैठे इंसान से कह दो, यह देखना उनका काम है।"],
        ["अनजान की बदतमीज़ी भी दिन भर मन में घूमती रहती है।", "चाहो तो उनका नाम पूछकर लिख लो।"],
      ],
      hinglish: [
        ["Tumne theek se baat ki, aur saamne wale ne tumhara lihaaz nahi kiya.", "Chaho to counter par baithe insaan se bol do, ye dekhna unka kaam hai."],
        ["Kisi anjaan ki badtameezi bhi din bhar mann mein ghoomti rehti hai.", "Chaho to staff ka naam pooch kar note kar lo."],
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
        ["You care for them, and still your own day is given away before anyone has asked you.", "You could say which days are fine, and ask for a call the evening before."],
        ["You find it hard to refuse them, and so it keeps coming to you.", "You could tell them one day this week when it won't be possible."],
      ],
      hi: [
        ["तुम्हें उनकी परवाह है, फिर भी तुमसे पूछे बिना सब तुम्हारे सिर डाल दिया जाता है।", "चाहो तो बता दो कि कौन से दिन ठीक हैं, और वे एक शाम पहले फ़ोन कर दिया करें।"],
        ["अपनों को मना करना कठिन है, और इसी में हर बार यह तुम्हारे हिस्से आ जाता है।", "चाहो तो इस हफ़्ते का एक दिन साफ़ बता दो जब यह नहीं हो पाएगा।"],
      ],
      hinglish: [
        ["Tumhe unki parwah hai, phir bhi tumse pooche bina sab tumhare sir daal diya jaata hai.", "Chaho to bolo ki kaunse din theek hain, aur wo ek din pehle phone kar diya karein."],
        ["Apnon ko mana karna mushkil hai, aur isi mein har baar ye tumhare hisse aa jaata hai.", "Chaho to is hafte ek din clear bol do ki us din nahi ho paayega."],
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
        ["You have said it so many times today, and you are tired of your own voice.", "You could sit down, ask for one thing, and wait."],
        ["You want what is good for this child, and it is hard when they turn away from you.", "You could ask which comes first, the bag or the bath."],
      ],
      hi: [
        ["एक ही बात कितनी बार कहनी पड़ती है, अब अपनी ही आवाज़ थका देती है।", "चाहो तो बच्चे के बराबर बैठकर सिर्फ़ एक बात कहो।"],
        ["तुम्हारे मन में इस बच्चे का भला है, और उसका मुँह फेर लेना तुम्हें दुख देता है।", "चाहो तो पूछो कि पहले बैग पैक करना है या पहले नहाना है।"],
      ],
      hinglish: [
        ["Ek hi baat kitni baar bolni padti hai, ab apni hi awaaz thaka deti hai.", "Chaho to neeche baith kar sirf ek baat kaho."],
        ["Tumhare mann mein is bacche ka bhala hai, aur uska munh pher lena tumhe dukh deta hai.", "Chaho to poocho: pehle homework ya pehle bag?"],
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
        ["There is so much noise around you, and everyone is looking to you to make it stop.", "You could hear each child alone for five minutes, without the other one there."],
        ["You love them, and by evening there is very little left in you.", "You could say the next thing more quietly than feels normal."],
      ],
      hi: [
        ["चारों तरफ़ शोर है, और सब तुम्हारी ओर देखते हैं कि तुम सँभालो।", "चाहो तो दोनों को पाँच मिनट अलग बिठाकर एक-एक की सुनो।"],
        ["प्यार बहुत है, फिर भी शाम तक तुम्हारे भीतर कुछ बचता नहीं।", "चाहो तो अगली बात जान-बूझकर धीमे बोलो।"],
      ],
      hinglish: [
        ["Chaaron taraf shor hai, aur sab tumhari taraf dekhte hain ki tum sambhaalo.", "Chaho to dono ko alag bitha kar ek ek ki suno."],
        ["Pyaar bahut hai, phir bhi shaam tak tumhare andar kuch bachta nahi.", "Chaho to agli line jaan boojh kar dheere bolo."],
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
        ["You wanted to be only happy for them, and something in you hurt instead. You are honest to say so.", "You could congratulate them in one line today, and then pick up your own work again."],
        ["Their news has made you look at your own life again, and that is not easy.", "You could tell someone close to you what you wish for yourself."],
      ],
      hi: [
        ["तुम्हारा मन था कि बस ख़ुशी हो, पर भीतर कहीं कुछ चुभ गया। यह मान लेना सच्चाई है।", "चाहो तो आज एक लाइन में बधाई दे दो, और फिर अपने काम पर लौट आओ।"],
        ["उनकी ख़बर सुनकर नज़र अपनी ज़िंदगी पर चली गई, और यह आसान नहीं होता।", "चाहो तो किसी अपने को बता दो कि तुम्हारा अपना मन क्या चाहता है।"],
      ],
      hinglish: [
        ["Tumhara mann tha ki bas khushi ho, par andar kahin kuch chubh gaya. Ye maan lena sacchai hai.", "Chaho to ek line ki badhai bhej do aur apne kaam par wapas aa jao."],
        ["Unki khabar sun kar nazar apni zindagi par chali gayi, aur ye aasaan nahi hota.", "Chaho to kisi apne ko bata do ki tumhara apna mann kya chahta hai."],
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
        ["You see what they have, and your own life looks bare beside it for a while.", "You could name what it stands for, such as comfort, respect or time."],
        ["You have been wanting this for some time, and it is hard to see it in another's hands.", "You could wait a month, and see if you still want it as much."],
      ],
      hi: [
        ["उनके पास देखकर कुछ देर अपना सब कुछ कम लगने लगता है।", "चाहो तो सोचो कि उसमें असल में क्या अच्छा लगा: आराम, इज़्ज़त या वक़्त।"],
        ["जो तुम्हें कब से चाहिए, वह किसी और के पास देखना आसान नहीं।", "चाहो तो एक महीना रुककर देखो कि मन तब भी उतना ही करता है या नहीं।"],
      ],
      hinglish: [
        ["Unke paas dekh kar kuch der apna sab kuch kam lagne lagta hai.", "Chaho to socho ki usme kya pasand aaya: aaraam, izzat ya time."],
        ["Jo tumhe kab se chahiye, wo kisi aur ke paas dekhna aasaan nahi.", "Chaho to apni teen cheezein likho jo badalni nahi hain."],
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
        ["You do your work honestly, and then you look at theirs and your heart sinks.", "You could put your newest work next to your oldest."],
        ["You have been measuring yourself against them, and it has taken the joy out of what you do.", "You could pick one thing in theirs that you'd like to learn, and ask how it's done."],
      ],
      hi: [
        ["तुमने मन से काम किया, और फिर उनका काम देखकर दिल बैठ गया।", "चाहो तो अपने नए काम को अपने ही पुराने काम के साथ रखकर देखो।"],
        ["उनके साथ अपने को नापते-नापते, अपने काम की ख़ुशी कहीं पीछे रह गई।", "चाहो तो उनके काम की एक बात चुनो जो सीखनी है, और पूछ लो।"],
      ],
      hinglish: [
        ["Tumne mann se kaam kiya, aur phir unka kaam dekh kar dil baith gaya.", "Chaho to apne pehle wale kaam se aaj wala mila kar dekho."],
        ["Unke saath apne ko naapte naapte, apne kaam ki khushi kahin peeche reh gayi.", "Chaho to unka ek tareeka chuno aur seekh lo."],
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
        ["The night was meant for rest, and you look up and it is almost gone.", "You could charge the phone outside the bedroom, and leave a book where it used to lie."],
        ["You are tired, and still you stay up with it. The day may not have given you enough of what you needed.", "You could set the screen to grey from eleven o'clock."],
      ],
      hi: [
        ["रात आराम के लिए थी, और पता चला कि वह लगभग निकल गई।", "चाहो तो फ़ोन कमरे के बाहर चार्ज करो, और उसकी जगह कोई किताब रख दो।"],
        ["नींद आती है, फिर भी उँगली चलती रहती है। शायद दिन में मन को कुछ मिला नहीं।", "चाहो तो ग्यारह बजे का एक अलार्म लगाओ, जो बताए कि फ़ोन रखने का वक़्त है।"],
      ],
      hinglish: [
        ["Raat aaraam ke liye thi, aur pata chala ki wo lagbhag nikal gayi.", "Chaho to phone kamre ke bahar charge karo aur alarm ke liye alag ghadi rakho."],
        ["Neend aati hai, phir bhi ungli chalti rehti hai. Shayad din mein mann ko kuch mila nahi.", "Chaho to gyarah baje ke baad screen black and white kar do."],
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
        ["Some part of you is waiting for an answer, and each time you look, you hope a little.", "You could switch off the alerts for that one app until Sunday."],
        ["Your mind keeps going back to it, and you come away with nothing in your hands.", "You could choose three times a day to check, and put them on paper."],
      ],
      hi: [
        ["मन को किसी के जवाब का इंतज़ार है, इसलिए हाथ बार-बार वहीं जाता है।", "चाहो तो उस एक ऐप का नोटिफ़िकेशन इतवार तक बंद कर दो।"],
        ["हर बार देखने पर थोड़ी आस जगती है, और फिर वही ख़ालीपन।", "चाहो तो दिन में तीन वक़्त तय कर लो, बस तभी देखना।"],
      ],
      hinglish: [
        ["Mann ko kisi ke jawab ka intezaar hai, isliye haath baar baar wahin jaata hai.", "Chaho to us ek app ki notification Sunday tak off kar do."],
        ["Har baar dekhne par thodi aas jagti hai, aur phir wahi khaalipan.", "Chaho to din mein teen waqt tay kar lo, bas tabhi dekhna."],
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
        ["You sat down with it for a little while, and then the day was gone.", "You could decide how long it will be before you pick it up, and set an alarm for then."],
        ["You feel sorry afterwards for the hours that are gone.", "You could guess tonight's screen time first, and then look at it."],
      ],
      hi: [
        ["थोड़ी देर के लिए लिया था, और दिन हाथ से निकल गया।", "चाहो तो फ़ोन उठाने से पहले तय कर लो कि कितनी देर, और उतने का अलार्म लगा लो।"],
        ["बाद में उन घंटों का दुख होता है जो निकल गए।", "चाहो तो रात को स्क्रीन टाइम देखने से पहले अंदाज़ा लगाओ।"],
      ],
      hinglish: [
        ["Thodi der ke liye liya tha, aur din haath se nikal gaya.", "Chaho to phone uthane se pehle tay kar lo ki kitni der, aur utne ka alarm laga lo."],
        ["Baad mein un ghanton ka dukh hota hai jo nikal gaye.", "Chaho to raat ko screen time check karo, pehle guess karke."],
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
        ["You have told yourself so often to leave it, and then you find your hands at it again.", "You could tie a thread round one finger for a day, only to notice when."],
        ["It is a small thing, and it still troubles you.", "You could keep something small in your pocket for your hands to hold."],
      ],
      hi: [
        ["कितनी बार सोचा कि अब नहीं, और फिर हाथ वहीं पहुँच जाता है।", "चाहो तो एक उँगली पर धागा बाँध लो, बस यह देखने के लिए कि कब होता है।"],
        ["बात छोटी है, फिर भी तुम्हें परेशान करती है।", "चाहो तो जेब में कोई छोटी चीज़ रख लो, हाथ के लिए।"],
      ],
      hinglish: [
        ["Kitni baar socha ki ab nahi, aur phir haath wahin pahunch jaata hai.", "Chaho to ek din bas note karo ki ye kis time hota hai."],
        ["Baat chhoti hai, phir bhi tumhe pareshaan karti hai.", "Chaho to us waqt haath mein ek pen rakh lo."],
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
        ["For a moment it lifts your heart, and then the feeling is gone and the thing is left.", "You could leave it in the cart till morning."],
        ["You are looking for a little gladness, and it does not stay long this way.", "You could take the shop's app off your phone for a week."],
      ],
      hi: [
        ["लेते वक़्त मन हल्का होता है, और थोड़ी देर बाद फिर वही ख़ालीपन।", "चाहो तो सामान रात भर कार्ट में रहने दो, सुबह फिर देखना।"],
        ["मन को थोड़ी ख़ुशी चाहिए, और इस रास्ते वह ज़्यादा देर टिकती नहीं।", "चाहो तो उस शॉपिंग ऐप को एक हफ़्ते के लिए हटा दो।"],
      ],
      hinglish: [
        ["Lete waqt mann halka hota hai, aur thodi der baad phir wahi khaalipan.", "Chaho to cheez raat bhar cart mein rehne do, subah dekhna."],
        ["Mann ko thodi khushi chahiye, aur is raaste wo zyada der tikti nahi.", "Chaho to us shopping app ko ek hafte ke liye hata do."],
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
        ["You have been doing this for a long time, and nobody has said so.", "You could tell one person in the family, on a quiet evening, how much of your day this takes."],
        ["You do it out of love, and still you would like to hear one kind word.", "You could ask one of them to do one part of it with you this week."],
      ],
      hi: [
        ["कितने दिनों से तुमने यह सब सँभाल रखा है, और किसी ने एक बार भी शुक्रिया नहीं कहा।", "चाहो तो किसी शांत शाम घर में किसी एक को बताओ कि इसमें तुम्हारा कितना दिन जाता है।"],
        ["इसमें तुम्हारा प्यार लगा है, फिर भी मन दो मीठे बोल सुनना चाहता है।", "चाहो तो इस हफ़्ते घर में किसी एक से कहो कि इसका एक हिस्सा तुम्हारे साथ करे।"],
      ],
      hinglish: [
        ["Kitne dino se tumne ye sab sambhaal rakha hai, aur kisi ne ek baar bhi shukriya nahi kaha.", "Chaho to kisi shaant shaam ghar mein kisi ek ko batao ki isme tumhara kitna din jaata hai."],
        ["Isme tumhara pyaar laga hai, phir bhi mann do meethe bol sunna chahta hai.", "Chaho to is hafte ghar mein kisi ek se kaho ki iska ek hissa tumhare saath kare."],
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
        ["They come to you with their troubles, and no one asks about yours.", "You could tell one of them, the next time they call, how things are with you."],
        ["You have been there for so many people, and when your turn comes, no one is there.", "You could ask one of them for something small this week."],
      ],
      hi: [
        ["सब अपना दुख लेकर तुम्हारे पास आते हैं, और तुम्हारा हाल कोई नहीं पूछता।", "चाहो तो अगली बार जब उनका फ़ोन आए, अपना हाल भी बता देना।"],
        ["तुमने कितनों को सँभाला है, और तुम्हारी बारी आती है तो पास कोई नहीं होता।", "चाहो तो किसी एक दोस्त से कोई छोटी मदद माँगकर देखो।"],
      ],
      hinglish: [
        ["Sab apna dukh lekar tumhare paas aate hain, aur tumhara haal koi nahi poochta.", "Chaho to agli baar jab unka phone aaye, apna haal bhi bata dena."],
        ["Tumne kitnon ko sambhaala hai, aur tumhari baari aati hai to paas koi nahi hota.", "Chaho to is hafte unme se kisi ek se koi chhoti madad maang kar dekho."],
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
        ["You have done this well for a long time, and no one has told you that they saw it.", "You could write three lines to them on Friday: what's done, what it fixed, what's next."],
        ["You give it your care every day, and it passes in silence.", "You could tell them in the next meeting how many hours it saved."],
      ],
      hi: [
        ["तुमने कब से यह काम अच्छे से किया है, और किसी ने ध्यान तक नहीं दिया।", "चाहो तो शुक्रवार को तीन लाइन लिखकर भेज दो: क्या हुआ, किस काम आया, आगे क्या।"],
        ["हर दिन तुम्हारा मन इसमें लगता है, और हर दिन चुपचाप निकल जाता है।", "चाहो तो अगली मीटिंग में बता दो कि इससे कितना वक़्त बचा।"],
      ],
      hinglish: [
        ["Tumne kab se ye kaam acche se kiya hai, aur kisi ne dhyaan tak nahi diya.", "Chaho to har Friday teen line likh kar bhejo: kya hua, kis kaam aaya, aage kya."],
        ["Har din tumhara mann isme lagta hai, aur har din chupchaap nikal jaata hai.", "Chaho to agli meeting mein bata do ki isse kitna time bacha."],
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
        ["Your own work was praised under another name. That hurts, and it was not fair.", "You could tell someone you trust there what your part was, and ask how they would raise it."],
        ["You put so much into it, and someone else was thanked.", "You could write to the whole group yourself with the next draft, so that they see where it began."],
      ],
      hi: [
        ["काम तुम्हारा था, और तारीफ़ किसी और के नाम हुई। यह तुम्हारे साथ ठीक नहीं हुआ।", "चाहो तो वहाँ अपने भरोसे के किसी को बताओ कि तुम्हारा हिस्सा क्या था, और पूछो कि बात कैसे उठाई जाए।"],
        ["मेहनत तुमने की, और शुक्रिया किसी और को मिला।", "चाहो तो अगला ड्राफ़्ट पूरे ग्रुप को ख़ुद भेजो, और साथ में लिखो कि यह तुमने बनाया।"],
      ],
      hinglish: [
        ["Kaam tumhara tha, aur taareef kisi aur ke naam hui. Ye tumhare saath theek nahi hua.", "Chaho to wahan apne bharose ke kisi ko batao ki tumhara hissa kya tha, aur poocho ki baat kaise uthayi jaaye."],
        ["Mehnat tumne ki, aur shukriya kisi aur ko mila.", "Chaho to agla draft poore group ko khud bhejo, aur saath mein likho ki ye tumne banaya."],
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
        ["You keep this home going, and no one seems to see that someone is doing it.", "You could ask them to take one whole morning of it, start to finish, while you go out."],
        ["You look after everyone here, and no one stops to see it.", "You could ask for one thing by name, such as the dishes after dinner."],
      ],
      hi: [
        ["यह घर तुमसे चलता है, और किसी को लगता ही नहीं कि इसमें किसी की मेहनत है।", "चाहो तो किसी एक से कहो कि एक सुबह का सारा काम वह सँभाले।"],
        ["तुमने सबका ख़याल रखा है, और किसी की नज़र इस पर नहीं जाती।", "चाहो तो एक पक्के काम के लिए कह दो, जैसे रात के बर्तन।"],
      ],
      hinglish: [
        ["Ye ghar tumse chalta hai, aur kisi ko lagta hi nahi ki isme kisi ki mehnat hai.", "Chaho to kisi ek se kaho ki ek subah ka poora kaam wo sambhaale."],
        ["Tumne sabka khayal rakha hai, aur kisi ki nazar is par nahi jaati.", "Chaho to ek pakke kaam ke liye keh do, jaise raat ke bartan."],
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
        ["You don't want to let anyone down, and so you keep letting go of your own time.", "You could tell the next person that you'll answer tomorrow."],
        ["You said yes with a heavy heart again, and now it is yours to do.", "You could choose one small thing this week, and say no to it kindly."],
      ],
      hi: [
        ["तुम्हारा मन किसी को दुखी नहीं करना चाहता, और इसी में अपना वक़्त छूट जाता है।", "चाहो तो अगली बार बस इतना कहो: सोचने के लिए कल तक का वक़्त चाहिए।"],
        ["फिर से भारी मन से हाँ निकल गई, और अब वह तुम्हारे ज़िम्मे है।", "चाहो तो इस हफ़्ते एक छोटी सी बात पर प्यार से ना कहकर देखो।"],
      ],
      hinglish: [
        ["Tumhara mann kisi ko dukhi nahi karna chahta, aur isi mein apna waqt chhoot jaata hai.", "Chaho to agli baar bas itna bolo: sochne ke liye kal tak ka waqt chahiye."],
        ["Phir se bhaari mann se haan nikal gayi, aur ab wo tumhare zimme hai.", "Chaho to is hafte kisi chhoti si baat par na bol kar dekho."],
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
        ["You are so careful not to trouble anyone, and you ask pardon even for being there.", "You could say thanks for waiting, where you'd usually say sorry."],
        ["You have a gentle heart, and you keep turning the blame toward yourself.", "You could count the sorries tomorrow, and change nothing yet."],
      ],
      hi: [
        ["तुम्हें किसी को तकलीफ़ देना अच्छा नहीं लगता, इसलिए बिना ग़लती के भी माफ़ी निकल जाती है।", "चाहो तो सॉरी की जगह शुक्रिया कहकर देखो, जैसे रुकने के लिए शुक्रिया।"],
        ["तुम्हारा मन नरम है, और दोष हर बार अपनी तरफ़ ले आता है।", "चाहो तो कल बस गिनो कि सॉरी कितनी बार निकला।"],
      ],
      hinglish: [
        ["Tumhe kisi ko takleef dena accha nahi lagta, isliye bina galti ke bhi maafi nikal jaati hai.", "Chaho to sorry ki jagah bolo: wait karne ke liye thanks."],
        ["Tumhara mann naram hai, aur dosh har baar apni taraf le aata hai.", "Chaho to kal sirf count karo, badalna baad mein."],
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
        ["You keep the peace for everyone, and what you think stays inside you.", "You could start with something small, such as which film to watch."],
        ["You have something to say, and you have been swallowing it for a while.", "You could say it once this week: I see this one differently."],
      ],
      hi: [
        ["सबके बीच शांति रहे, इसलिए तुम्हारी बात तुम्हारे भीतर ही रह जाती है।", "चाहो तो छोटी बात से शुरू करो, जैसे कौन सी फ़िल्म देखनी है।"],
        ["कहने को तुम्हारे पास बहुत कुछ है, और वह हर बार होंठों पर रुक जाता है।", "चाहो तो इस हफ़्ते एक बार कहो: इस पर राय थोड़ी अलग है।"],
      ],
      hinglish: [
        ["Sabke beech shaanti rahe, isliye tumhari baat tumhare andar hi reh jaati hai.", "Chaho to choti cheez se shuru karo, jaise kaunsi movie."],
        ["Kehne ko tumhare paas kuch hai, aur wo har baar honthon par ruk jaata hai.", "Chaho to is hafte ek baar bolo: is par thoda alag lagta hai."],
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
        ["You see their face when you think of it, and you wish you had not said it.", "You could say sorry for that one thing, and leave out the reasons."],
        ["They are dear to you, and you hurt them. You would not be troubled now if you did not care.", "You could go to them today, and say it before anything else."],
      ],
      hi: [
        ["उनका चेहरा याद आता है, और मन करता है कि वह बात मुँह से न निकली होती।", "चाहो तो उसी एक बात की माफ़ी माँगो, और सफ़ाई रहने दो।"],
        ["वे तुम्हें प्यारे हैं, और चोट तुमसे लगी। इसका दुख तुम्हें है, यह दिखता है।", "चाहो तो आज ही उनसे मिलो, और सबसे पहले यही कहो।"],
      ],
      hinglish: [
        ["Unka chehra yaad aata hai, aur mann karta hai ki wo baat munh se na nikli hoti.", "Chaho to usi ek baat ke liye sorry bolo, aur safai rehne do."],
        ["Wo tumhe pyaare hain, aur chot tumse lagi. Iska dukh tumhe hai, ye dikhta hai.", "Chaho to aaj hi unse milo ya call karo, aur sabse pehle yahi kaho."],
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
        ["They were counting on you, and you know it, and that is what weighs on you.", "You could offer a new day in the same message as the apology."],
        ["You did not mean to let them down, and still they were left waiting.", "You could leave the reasons out, unless they ask."],
      ],
      hi: [
        ["उन्हें तुम्हारा भरोसा था, और यही बात अब मन पर बैठी है।", "चाहो तो माफ़ी के साथ एक नया दिन भी तय कर दो।"],
        ["तुम्हारा इरादा ऐसा नहीं था, फिर भी वे राह देखते रह गए।", "चाहो तो वजह तभी बताओ जब वे पूछें।"],
      ],
      hinglish: [
        ["Unhe tumhara bharosa tha, aur yahi baat ab mann par baithi hai.", "Chaho to sorry ke saath nayi date bhi likh do."],
        ["Tumhara iraada aisa nahi tha, phir bhi wo raah dekhte reh gaye.", "Chaho to message mein se reason wali line hata do."],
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
        ["You have carried this quietly for a long time. You are allowed to set some of it down.", "You could write it all in a letter, one that you never have to send."],
        ["It still hurts you, after all this time. That tells how much you wanted to do right.", "You could do one kind thing for someone this week, with that day in your heart."],
      ],
      hi: [
        ["यह बात तुमने बहुत दिनों से चुपचाप उठा रखी है। अब इस बोझ को थोड़ा हल्का किया जा सकता है।", "चाहो तो सब कुछ एक चिट्ठी में लिख दो, जो किसी और को पढ़ने की ज़रूरत नहीं।"],
        ["इतने दिनों बाद भी यह चुभता है। इससे दिखता है कि तुम्हारा मन अच्छा करना चाहता था।", "चाहो तो इस हफ़्ते किसी के लिए एक भला काम कर दो, उस दिन को याद करके।"],
      ],
      hinglish: [
        ["Ye baat tumne bahut dino se chupchaap utha rakhi hai. Ab is bojh ko thoda halka kiya ja sakta hai.", "Chaho to sab kuch ek chitthi mein likh do, jo kisi aur ko padhne ki zaroorat nahi."],
        ["Itne dino baad bhi ye chubhta hai. Isse dikhta hai ki tumhara mann accha karna chahta tha.", "Chaho to is hafte kisi ke liye ek bhala kaam kar do, us din ko yaad karke."],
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
        ["You did all of this yesterday, and here it is again, asking for your hands.", "You could decide where today's ends before you begin."],
        ["Nobody sees how often you begin this same work from the start.", "You could do today's part with some music you love."],
      ],
      hi: [
        ["कल भी यही किया था, और आज फिर वही काम सामने है।", "चाहो तो शुरू करने से पहले तय कर लो कि आज कहाँ तक।"],
        ["कोई नहीं देखता कि यही काम तुम्हें कितनी बार शुरू से करना पड़ता है।", "चाहो तो आज का काम किसी पसंद के गाने के साथ कर लो।"],
      ],
      hinglish: [
        ["Kal bhi yahi kiya tha, aur aaj phir wahi kaam saamne hai.", "Chaho to aaj ka kaam kisi pasand ke gaane ke saath kar lo."],
        ["Koi nahi dekhta ki yahi kaam tumhe kitni baar shuru se karna padta hai.", "Chaho to aaj ki limit pehle hi tay kar lo."],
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
        ["You go, you do it, you come home, and nothing in it speaks to you any more.", "You could find out who uses what you make, and ask them one question."],
        ["You give this work so many of your days, and you want them to mean something.", "You could change one step this week, just to see."],
      ],
      hi: [
        ["जाना, काम करना, लौट आना। इसमें अब कुछ ऐसा नहीं जो मन को छुए।", "चाहो तो पता करो कि यह किसके काम आता है, और उनसे एक सवाल पूछ लो।"],
        ["तुम्हारे इतने दिन इस काम को जाते हैं, और तुम्हारा मन चाहता है कि उनका कुछ मतलब हो।", "चाहो तो इस हफ़्ते एक क़दम अलग करके देखो।"],
      ],
      hinglish: [
        ["Jaana, kaam karna, laut aana. Isme ab kuch aisa nahi jo mann ko chhue.", "Chaho to pata karo ki ye kiske kaam aata hai, aur unse ek sawaal pooch lo."],
        ["Tumhare itne din is kaam ko jaate hain, aur mann chahta hai ki unka kuch matlab ho.", "Chaho to kal sabse boring wala sabse pehle nipta do."],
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
        ["You miss them, and you want things to be right between you again.", "You could begin with your own part in it, one sentence, and then listen."],
        ["There was a quarrel, and still there is a place for them in your heart.", "You could ask them out for something ordinary, like tea."],
      ],
      hi: [
        ["तुम्हें उनकी कमी लगती है, और मन चाहता है कि सब पहले जैसा हो जाए।", "चाहो तो अपने हिस्से की एक बात से शुरू करो, फिर उनकी सुनो।"],
        ["झगड़ा हो गया, फिर भी तुम्हारे मन में उनके लिए जगह है।", "चाहो तो उन्हें बस चाय के लिए बुला लो।"],
      ],
      hinglish: [
        ["Tumhe unki kami lagti hai, aur mann chahta hai ki sab pehle jaisa ho jaaye.", "Chaho to bas itna likho: mil sakte hain?"],
        ["Jhagda ho gaya, phir bhi tumhare mann mein unke liye jagah hai.", "Chaho to unhe bas chai par bula lo."],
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
        ["So much time has gone by, and they are still in your thoughts.", "You could name it in your first line: it's been too long."],
        ["The silence has grown long, and it is hard to know how to break it.", "You could write about one thing you both remember, and ask for no reply."],
      ],
      hi: [
        ["इतना वक़्त बीत गया, और वे अब भी तुम्हारे ख़याल में हैं।", "चाहो तो पहली ही लाइन में लिख दो कि बहुत दिन हो गए।"],
        ["चुप्पी इतनी लंबी हो गई है कि समझ नहीं आता, बात कहाँ से शुरू हो।", "चाहो तो कोई एक पुरानी बात याद दिला दो।"],
      ],
      hinglish: [
        ["Itna waqt beet gaya, aur wo ab bhi tumhare khayal mein hain.", "Chaho to seedha likho: bahut time ho gaya, kya chal raha hai?"],
        ["Chuppi itni lambi ho gayi hai ki samajh nahi aata, baat kahan se shuru ho.", "Chaho to koi ek purani baat yaad dila do."],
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
        ["You are worn out by this, and there is nothing to do but wait. That is tiring in itself.", "You could use the wait for the one message you've been meaning to send."],
        ["It has made your whole day harder, and you had enough to do already.", "You could move the outdoor part of today to the evening."],
      ],
      hi: [
        ["ऐसे में कुछ किया भी नहीं जा सकता, बस रुकना पड़ता है। यही थका देता है।", "चाहो तो इतनी देर में वह एक मैसेज भेज दो जो रह गया था।"],
        ["इसने आज का पूरा दिन भारी कर दिया, और काम पहले से ही बहुत थे।", "चाहो तो आज का बाहर का काम शाम पर डाल दो।"],
      ],
      hinglish: [
        ["Aise mein kuch kiya bhi nahi ja sakta, bas rukna padta hai. Yahi thaka deta hai.", "Chaho to itne mein ek pending message nipta do."],
        ["Isne aaj ka poora din bhaari kar diya, aur kaam pehle se hi bahut the.", "Chaho to bahar wala kaam shaam par shift kar do."],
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
        ["It has been a long day, and it has taken a lot from you.", "You could do the one thing that can't wait, and leave the rest for tomorrow."],
        ["One thing after another went wrong today, and you got through all of it.", "You could write down the one thing that went right, even a small one."],
      ],
      hi: [
        ["दिन लंबा था, और उसने बहुत थका दिया।", "चाहो तो बस वह एक काम कर लो जो रुक नहीं सकता, बाक़ी कल।"],
        ["आज एक के बाद एक बात बिगड़ी, और तुमने सब सँभाला।", "चाहो तो एक चीज़ लिखो जो आज ठीक रही, छोटी ही सही।"],
      ],
      hinglish: [
        ["Din lamba tha, aur usne bahut thaka diya.", "Chaho to sirf ek zaroori kaam karo, baaki kal ki list mein."],
        ["Aaj ek ke baad ek baat bigdi, aur tumne sab sambhaala.", "Chaho to ek cheez likho jo aaj theek rahi."],
      ],
    },
  },
  {
    id: "good_news_1",
    matter: "good_news",
    fits: "a parent, a child or someone close did something for the first time, or learned something",
    lines: ["6.32a", "18.37a"],
    says: {
      en: [
        ["They did it, and you can be so proud of them. This day is theirs, and it is yours too."],
        ["Your heart is full, and it shows. Stay with this a while."],
      ],
      hi: [
        ["तुम्हारी ख़ुशी साफ़ दिखती है। उन्होंने कर दिखाया, और तुमने यह दिन देखा।"],
        ["मन भर आया होगा उन्हें यह करते देखकर। इस ख़ुशी में थोड़ा ठहर जाओ।"],
      ],
      hinglish: [
        ["Tumhari khushi saaf dikhti hai. Unhone kar dikhaya, aur tumne ye din dekha."],
        ["Mann bhar aaya hoga unhe ye karte dekh kar. Is khushi mein thoda thehar jao."],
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
        ["You worked for this day, and it has come. Be glad with your whole heart."],
        ["You know what it took to reach here. Let yourself enjoy it now."],
      ],
      hi: [
        ["जिस दिन के लिए मेहनत की थी, वह दिन आ गया। आज पूरे मन से ख़ुश रहो।"],
        ["यहाँ तक आने में क्या लगा, यह तुम्हें पता है। अब इसकी ख़ुशी मनाओ।"],
      ],
      hinglish: [
        ["Jis din ke liye mehnat ki thi, wo din aa gaya. Aaj poore mann se khush raho."],
        ["Yahan tak aane mein kya laga, ye tumhe pata hai. Ab iski khushi manao."],
      ],
    },
  },
  {
    id: "good_news_3",
    matter: "good_news",
    fits: "a small pleasure: a good day, rain, a kind stranger, a pet or a plant",
    lines: ["6.32a"],
    says: {
      en: [
        ["Something small made you glad, and you stopped to see it."],
        ["This gladness is yours. Keep it with you."],
      ],
      hi: [
        ["एक छोटी सी बात ने तुम्हें ख़ुश कर दिया, और तुमने उसे देखा भी।"],
        ["यह ख़ुशी तुम्हारी है। इसे अपने साथ रखना।"],
      ],
      hinglish: [
        ["Ek chhoti si baat ne tumhe khush kar diya, aur tumne use dekha bhi."],
        ["Ye khushi tumhari hai. Ise apne saath rakhna."],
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
        ["From outside all is well, and inside you there is a question that does not go away.", "You could write down the last time an hour went by unnoticed, and what you were doing."],
        ["You have what you need, and you still feel that something is missing.", "You could spend one hour this month with someone your work is for."],
      ],
      hi: [
        ["बाहर से सब ठीक है, और भीतर एक सवाल है जो जाता नहीं।", "चाहो तो लिखो कि पिछली बार किस काम में वक़्त का पता ही नहीं चला था।"],
        ["ज़रूरत का सब है, फिर भी लगता है कि कुछ छूट रहा है।", "चाहो तो इस महीने एक घंटा उनके साथ बिताओ जिनके लिए तुम्हारा काम है।"],
      ],
      hinglish: [
        ["Bahar se sab theek hai, aur andar ek sawaal hai jo jaata nahi.", "Chaho to likho ki pichli baar kis kaam mein time ka pata nahi chala."],
        ["Zaroorat ka sab hai, phir bhi lagta hai ki kuch chhoot raha hai.", "Chaho to teen logon ke naam likho jinka din tumhare kaam se aasaan hota hai."],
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
        ["A long part of your life has come to its close, and the days ahead are still quiet and open.", "You could ask someone who has been through this what they're glad they started."],
        ["So much of your time had a shape, and now that shape is gone. It can feel strange for a while.", "You could give one free afternoon a week to something you once dropped."],
      ],
      hi: [
        ["जीवन का एक लंबा हिस्सा पूरा हुआ, और आगे के दिन अभी ख़ाली से लगते हैं।", "चाहो तो जो इस मोड़ से गुज़र चुके हैं, उनसे पूछो कि उन्हें क्या शुरू करके अच्छा लगा।"],
        ["बरसों से दिन एक ढंग से चलता था, और अब वह ढंग नहीं रहा। कुछ दिन यह अजीब लग सकता है।", "चाहो तो हफ़्ते की एक दोपहर उस चीज़ को दो जो कभी छूट गई थी।"],
      ],
      hinglish: [
        ["Zindagi ka ek lamba hissa poora hua, aur aage ke din abhi khaali se lagte hain.", "Chaho to jo is mod se guzar chuke hain, unse poocho ki unhe kya shuru karke accha laga."],
        ["Barson se din ek dhang se chalta tha, aur ab wo dhang nahi raha. Kuch din ye ajeeb lag sakta hai.", "Chaho to hafte ki ek shaam us cheez ko do jo saalon pehle chhoot gayi thi."],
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
        ["You are asking this from the heart, and it deserves time. You don't have to settle it today.", "You could choose one person you see every day, and be a little kinder to them this week."],
        ["You want to live well, and that wish is already moving in you.", "You could look at last week, and mark the one hour you'd be glad to live again."],
      ],
      hi: [
        ["यह सवाल तुम्हारे मन से निकला है, और इसे वक़्त देना ठीक है। आज ही सब तय नहीं करना।", "चाहो तो रोज़ मिलने वाले किसी एक इंसान के साथ इस हफ़्ते थोड़ा और नरमी से पेश आओ।"],
        ["अच्छे से जीने की चाह तुम्हारे भीतर जाग चुकी है।", "चाहो तो पिछले हफ़्ते का वह घंटा ढूँढो जिसे दोबारा जीने का मन हो।"],
      ],
      hinglish: [
        ["Ye sawaal tumhare mann se nikla hai, aur ise waqt dena theek hai. Aaj hi sab tay nahi karna.", "Chaho to is hafte kisi aise insaan ke saath jo roz milta hai, thodi aur narmi se pesh aao."],
        ["Acche se jeene ki chaah tumhare andar jaag chuki hai.", "Chaho to pichle hafte ka wo ghanta dhoondo jo dobara jeene layak tha."],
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
      "Ye baat tab aazmayi ja sakti hai jab kisi ko ek hi baat teesri baar samjhani pade.",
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
