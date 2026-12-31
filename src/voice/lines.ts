// Geeta AI: what Krishna says about each verse, written ahead of time (docs/KRISHNA_VOICE.md)
import type { LangCode } from "../shared/types.js";

/**
 * On the live model, a small writing model bent the verses it had to explain. These lines are fixed, and the app shows them
 * exactly as they stand here.
 *
 * WRITTEN BY AN AI, from the Sanskrit and from Annie Besant's English. NOT CHECKED by a scholar or by a fluent Hindi reader.
 * `note` says where a line leaves something out or goes wider than its verse. It is for the reviewer and is never shown.
 */
export interface VerseLine extends Record<LangCode, string> {
  /** Helps the model choose between two lines on one verse. */
  when?: string;
  note?: string;
}

/** The verse number and a letter: "2.47a". */
export const VERSE_LINES: Record<string, VerseLine> = {
  "2.14a": {
    en: "Cold and heat, comfort and discomfort come and go. None of them stays.",
    hi: "सर्दी-गर्मी, आराम और तकलीफ़ आते-जाते रहते हैं। इनमें से कोई टिकता नहीं।",
    hinglish: "Sardi garmi, aaraam aur takleef aate jaate rehte hain. Inme se koi tikta nahi.",
    note: "The verse goes on to say 'endure them'. Left out on purpose, because this voice tells nobody to bear pain. 'Pain' is given as 'discomfort'.",
  },
  "2.40a": {
    en: "On this path no effort is lost. Even a little of it is worth something.",
    hi: "इस राह पर कोई मेहनत बेकार नहीं जाती। थोड़ी सी भी किसी काम की है।",
    hinglish: "Is raah par koi mehnat bekaar nahi jaati. Thodi si bhi kisi kaam ki hai.",
    note: "Widened: the verse speaks of the path of yoga, and it is used here for everyday effort. It says that a little guards from great fear, not that it is worth something.",
  },
  "2.40b": {
    en: "Even a little of this path guards a person from great fear. No effort on it is lost.",
    hi: "इस राह का थोड़ा सा भी बड़े डर से बचाता है। इस पर की गई कोई मेहनत बेकार नहीं जाती।",
    hinglish: "Is raah ka thoda sa bhi bade darr se bachata hai. Is par ki gayi koi mehnat bekaar nahi jaati.",
  },
  "2.41a": {
    en: "A mind that has settled on its aim points one way. An unsettled one branches without end.",
    hi: "जिस मन ने ठान लिया, वह एक ही ओर चलता है। जो तय न कर पाए, वह कई तरफ़ भटकता रहता है।",
    hinglish: "Jis mann ne thaan liya, wo ek hi taraf chalta hai. Jo tay na kar paaye, wo kai taraf bhatakta rehta hai.",
  },
  "2.47a": {
    en: "The work is yours. What comes of it never was.",
    hi: "हक़ काम पर है, उसके फल पर नहीं।",
    hinglish: "Haq kaam par hai, uske phal par nahi.",
  },
  "2.47b": {
    en: "Don't let the reward be your reason. And don't grow fond of doing nothing.",
    hi: "फल को काम की वजह मत बनाओ। और कुछ न करने से लगाव भी मत रखो।",
    hinglish: "Phal ko kaam ki wajah mat banao. Aur kuch na karne se lagaav bhi mat rakho.",
  },
  "2.48a": {
    en: "Stay even, whether a thing works out or not. That evenness is called yoga.",
    hi: "काम बने या न बने, मन को बराबर रखो। इसी बराबरी को योग कहते हैं।",
    hinglish: "Kaam bane ya na bane, mann ko barabar rakho. Isi barabari ko yoga kehte hain.",
  },
  "2.56a": {
    en: "A steady mind isn't shaken by pain and doesn't chase pleasure. Fear and anger have no hold on it.",
    hi: "टिका हुआ मन दुख में डगमगाता नहीं, और सुख के पीछे भागता नहीं। डर और ग़ुस्से की उस पर पकड़ नहीं होती।",
    hinglish: "Tika hua mann dukh mein dagmagata nahi, aur sukh ke peeche bhaagta nahi. Darr aur gusse ki us par pakad nahi hoti.",
  },
  "2.62a": {
    en: "Keep dwelling on a thing, and you grow attached to it. From that comes wanting, and from wanting, anger.",
    hi: "किसी चीज़ के बारे में सोचते रहो, तो उससे लगाव हो जाता है। लगाव से चाह आती है, और चाह से ग़ुस्सा।",
    hinglish: "Kisi cheez ke baare mein sochte raho, to us se lagaav ho jaata hai. Lagaav se chaah aati hai, aur chaah se gussa.",
  },
  "2.62b": {
    en: "Anger has a beginning. It comes out of wanting, and the wanting out of dwelling on a thing.",
    hi: "ग़ुस्से की भी एक शुरुआत होती है। वह चाह से निकलता है, और चाह किसी चीज़ के बारे में सोचते रहने से।",
    hinglish: "Gusse ki bhi ek shuruaat hoti hai. Wo chaah se nikalta hai, aur chaah kisi cheez ke baare mein sochte rehne se.",
  },
  "2.63a": {
    en: "Anger clouds a person. Then they forget what they knew, and good judgement goes.",
    hi: "ग़ुस्सा समझ पर परदा डाल देता है। फिर जो पता था वह भी याद नहीं रहता, और सही-ग़लत की पहचान चली जाती है।",
    hinglish: "Gussa samajh par parda daal deta hai. Phir jo pata tha wo bhi yaad nahi rehta, aur sahi galat ki pehchaan chali jaati hai.",
    note: "The verse ends with 'he perishes'. Left out, so that it frightens nobody.",
  },
  "2.66a": {
    en: "Without a gathered mind there is no peace. And without peace, how can there be happiness?",
    hi: "मन टिका न हो तो शांति नहीं। और शांति न हो तो सुख कहाँ से आए?",
    hinglish: "Mann tika na ho to shaanti nahi. Aur shaanti na ho to sukh kahan se aaye?",
  },
  "2.67a": {
    en: "When the mind runs after the senses, they carry judgement away, as wind carries off a boat.",
    hi: "मन जब इंद्रियों के पीछे चल पड़ता है, तो वे समझ को बहा ले जाती हैं, जैसे हवा नाव को।",
    hinglish: "Mann jab indriyon ke peeche chal padta hai, to wo samajh ko baha le jaati hain, jaise hawa naav ko.",
  },
  "2.70a": {
    en: "Rivers keep running into the sea, and the sea stays where it is. Peace is like that: desires come in, and the mind doesn't move.",
    hi: "नदियाँ समुद्र में आती रहती हैं, और समुद्र अपनी जगह रहता है। शांति भी ऐसी ही है: चाहतें आती हैं, और मन अपनी जगह से नहीं हिलता।",
    hinglish: "Nadiyan samundar mein aati rehti hain, aur samundar apni jagah rehta hai. Shaanti bhi aisi hi hai: chaahtein aati hain, aur mann apni jagah se nahi hilta.",
  },
  "3.8a": {
    en: "Doing is better than not doing. Even keeping the body going takes some doing.",
    hi: "करना, न करने से बेहतर है। शरीर चलाने के लिए भी कुछ तो करना पड़ता है।",
    hinglish: "Karna, na karne se behtar hai. Sharir chalane ke liye bhi kuch to karna padta hai.",
    when: "a small thing that has been put off",
    note: "The Sanskrit says appointed work, niyatam karma. This line leaves that out.",
  },
  "3.8b": {
    en: "I told Arjuna to do the work that was his to do. Doing it is better than leaving it.",
    hi: "मैंने अर्जुन से कहा था कि जो काम तुम्हारे हिस्से का है, उसे करो। छोड़ देने से करना बेहतर है।",
    hinglish: "Maine Arjuna se kaha tha ki jo kaam tumhare hisse ka hai, use karo. Chhod dene se karna behtar hai.",
    when: "work that is plainly the reader's own to do",
  },
  "3.19a": {
    en: "Do the work that is there to be done, and do it without clinging.",
    hi: "जो काम करने का है, उसे करते रहो, पर उससे चिपके बिना।",
    hinglish: "Jo kaam karne ka hai, use karte raho, par us se chipke bina.",
    note: "The verse adds that a person reaches the Supreme this way. Left out. For a question about purpose it answers with duty, which the reader may find thin.",
  },
  "3.21a": {
    en: "What a person others look up to does, they do too. They go by the measure that person sets.",
    hi: "जिसे लोग मानते हैं, वह जो करता है, बाक़ी भी वही करते हैं। वह जो पैमाना रखता है, सब उसी पर चलते हैं।",
    hinglish: "Jise log maante hain, wo jo karta hai, baaki bhi wahi karte hain. Wo jo paimaana rakhta hai, sab usi par chalte hain.",
    note: "Widened: the verse speaks of a great man and the people, and it is used here for a parent and a child.",
  },
  "3.25a": {
    en: "The wise work too, just as others do. They do it without clinging, for the good of the world.",
    hi: "समझदार भी काम करते हैं, जैसे बाक़ी सब करते हैं। पर वे बिना चिपके करते हैं, दुनिया के भले के लिए।",
    hinglish: "Samajhdaar bhi kaam karte hain, jaise baaki sab karte hain. Par wo bina chipke karte hain, duniya ke bhale ke liye.",
    note: "The verse calls the others ignorant. Left out.",
  },
  "3.37a": {
    en: "It is wanting, it is anger, and they are never full. Know them as the enemy here.",
    hi: "यह चाह है, यह ग़ुस्सा है, और इनका पेट कभी नहीं भरता। यहाँ दुश्मन इन्हीं को जानो।",
    hinglish: "Ye chaah hai, ye gussa hai, aur inka pet kabhi nahi bharta. Yahan dushman inhi ko jaano.",
    note: "The verse also calls them all-polluting. Left out.",
  },
  "4.22a": {
    en: "Be content with what comes, and free of envy. Stay the same whether a thing works out or not.",
    hi: "जो मिले उसमें संतोष रखो, और जलन से दूर रहो। काम बने या न बने, मन एक सा रहे।",
    hinglish: "Jo mile usme santosh rakho, aur jalan se door raho. Kaam bane ya na bane, mann ek sa rahe.",
  },
  "4.34a": {
    en: "Go to those who know. Go with respect, ask your questions, and serve them.",
    hi: "जो जानते हैं, उनके पास जाओ। आदर से जाओ, अपने सवाल पूछो, और उनकी सेवा करो।",
    hinglish: "Jo jaante hain, unke paas jao. Aadar se jao, apne sawaal poocho, aur unki seva karo.",
    note: "Widened: the verse is about spiritual wisdom from those who have seen the truth, and it is used here for a skill. Bowing down is given as going with respect. It also says that they will teach. Left out, because that would be a promise.",
  },
  "4.34b": {
    en: "Asking is part of learning. I told Arjuna to take his questions to those who see things as they are.",
    hi: "पूछना भी सीखने का हिस्सा है। मैंने अर्जुन से कहा था कि अपने सवाल उनके पास ले जाओ जो सच को देख चुके हैं।",
    hinglish: "Poochna bhi seekhne ka hissa hai. Maine Arjuna se kaha tha ki apne sawaal unke paas le jao jo sach ko dekh chuke hain.",
  },
  "4.38a": {
    en: "Nothing makes a person clear like understanding. With practice it is found within, in its own time.",
    hi: "समझ जैसा साफ़ करने वाला और कुछ नहीं। अभ्यास से वह अपने भीतर ही मिलती है, अपने समय पर।",
    hinglish: "Samajh jaisa saaf karne wala aur kuch nahi. Abhyaas se wo apne andar hi milti hai, apne samay par.",
    note: "'Perfected in yoga' is given as 'with practice'. Widened when used for a skill: the verse is about wisdom.",
  },
  "4.39a": {
    en: "Someone who trusts, keeps at it and holds their senses steady comes to understanding. And understanding brings peace.",
    hi: "जिसमें श्रद्धा है, जो लगा रहता है और ख़ुद को थामे रखता है, उसे समझ मिलती है। और समझ से शांति आती है।",
    hinglish: "Jisme shraddha hai, jo laga rehta hai aur khud ko thaame rakhta hai, use samajh milti hai. Aur samajh se shaanti aati hai.",
  },
  "4.41a": {
    en: "Someone who has let go of action through yoga, whose doubt is cut by understanding, and who is steady within, is not bound by what they do.",
    hi: "जिसने योग से कर्म को छोड़ दिया, जिसकी दुविधा समझ ने काट दी, और जो अपने में टिका है, उसे उसके कर्म बाँधते नहीं।",
    hinglish: "Jisne yoga se karm ko chhod diya, jiski duvidha samajh ne kaat di, aur jo apne mein tika hai, use uske karm baandhte nahi.",
    note: "Teachers differ on what it means to let go of action here: the work itself, or the hold on it.",
  },
  "5.12a": {
    en: "Let go of the fruit of the work, and there is peace. Hold on to it, and it holds you.",
    hi: "काम के फल को छोड़ दो, तो शांति है। उसे पकड़े रहो, तो वह तुम्हें बाँध लेता है।",
    hinglish: "Kaam ke phal ko chhod do, to shaanti hai. Use pakde raho, to wo tumhe baandh leta hai.",
  },
  "5.20a": {
    en: "A steady mind isn't carried off by a good turn, and isn't thrown by a bad one.",
    hi: "टिका हुआ मन अच्छी बात पर बह नहीं जाता, और बुरी बात पर घबरा नहीं जाता।",
    hinglish: "Tika hua mann acchi baat par beh nahi jaata, aur buri baat par ghabra nahi jaata.",
    note: "The verse describes someone established in the Eternal. Used here for a bad day, which is much smaller.",
  },
  "5.22a": {
    en: "Pleasures that come through the senses begin, and they end. So they bring pain too, and the wise don't rest their joy on them.",
    hi: "इंद्रियों से मिलने वाले सुख शुरू होते हैं, और ख़त्म भी। इसलिए वे दुख भी लाते हैं, और समझदार अपनी ख़ुशी उन पर नहीं टिकाता।",
    hinglish: "Indriyon se milne wale sukh shuru hote hain, aur khatam bhi. Isliye wo dukh bhi laate hain, aur samajhdaar apni khushi un par nahi tikaata.",
  },
  "5.23a": {
    en: "The push of wanting and anger can be withstood, here, in this life. Whoever can do that is steady, and happy.",
    hi: "चाह और ग़ुस्से का ज़ोर इसी जीवन में थामा जा सकता है। जो थाम ले, वह टिका हुआ है और सुखी है।",
    hinglish: "Chaah aur gusse ka zor isi jeevan mein thaama ja sakta hai. Jo thaam le, wo tika hua hai aur sukhi hai.",
  },
  "6.5a": {
    en: "Lift yourself up, and don't push yourself down. A person can be their own friend.",
    hi: "ख़ुद को उठाओ, ख़ुद को गिराओ मत। इंसान अपना दोस्त ख़ुद हो सकता है।",
    hinglish: "Khud ko uthao, khud ko girao mat. Insaan apna dost khud ho sakta hai.",
    note: "The verse also says that one can be one's own enemy. Left out here, because this line goes to people who are hurting.",
  },
  "6.5b": {
    en: "Anyone can be a friend to themselves, or an enemy. What I told Arjuna was to lift himself up.",
    hi: "इंसान अपना दोस्त भी हो सकता है और अपना दुश्मन भी। मैंने अर्जुन से कहा था कि ख़ुद को ऊपर उठाओ।",
    hinglish: "Insaan apna dost bhi ho sakta hai aur apna dushman bhi. Maine Arjuna se kaha tha ki khud ko upar uthao.",
    note: "Only for a question about the Gita. Never for someone tired or ashamed.",
  },
  "6.7a": {
    en: "In someone who has mastered themselves and is at peace, the higher Self stays steady in cold and heat, in joy and pain, in honour and disgrace.",
    hi: "जिसने ख़ुद को जीत लिया और जो शांत है, उसमें परमात्मा सर्दी-गर्मी, सुख-दुख और मान-अपमान में एक सा बना रहता है।",
    hinglish: "Jisne khud ko jeet liya aur jo shaant hai, usme Paramatma sardi garmi, sukh dukh aur maan apmaan mein ek sa bana rehta hai.",
    note: "Besant writes 'the higher Self'. The Sanskrit word is paramatma, and the Hindi keeps it. Teachers read this verse in more than one way.",
  },
  "6.9a": {
    en: "Look with the same fair mind on friend and foe, on strangers and family, on the good and the bad.",
    hi: "दोस्त हो या दुश्मन, अजनबी हो या अपना, अच्छा हो या बुरा, सबको एक ही नज़र से देखो।",
    hinglish: "Dost ho ya dushman, ajnabi ho ya apna, accha ho ya bura, sabko ek hi nazar se dekho.",
  },
  "6.17a": {
    en: "Work and play, sleep and waking all have their measure. The yoga that keeps to it takes sorrow away.",
    hi: "काम और मन बहलाना, सोना और जागना, सबका एक नाप होता है। जो योग यह नाप रखे, वह दुख दूर करता है।",
    hinglish: "Kaam aur mann behlana, sona aur jaagna, sabka ek naap hota hai. Jo yoga ye naap rakhe, wo dukh door karta hai.",
    note: "The verse names eating first. Left out on purpose, because this voice gives no rule about food. Used only when someone asks what the Gita says: 'takes sorrow away' would be a promise to a person who is worn out.",
  },
  "6.17b": {
    en: "I told Arjuna that sleep has its measure, and so does being awake. Work has one too.",
    hi: "मैंने अर्जुन से कहा था कि सोने का एक नाप है, और जागने का भी। काम का भी है।",
    hinglish: "Maine Arjuna se kaha tha ki sone ka ek naap hai, aur jaagne ka bhi. Kaam ka bhi hai.",
    note: "Eating is left out on purpose, as in 6.17a.",
  },
  "6.19a": {
    en: "Where no wind blows, a lamp burns without a flicker. A gathered mind is like that.",
    hi: "जहाँ हवा न हो, वहाँ दीये की लौ हिलती नहीं। टिका हुआ मन भी वैसा ही होता है।",
    hinglish: "Jahan hawa na ho, wahan diye ki lau hilti nahi. Tika hua mann bhi waisa hi hota hai.",
  },
  "6.25a": {
    en: "Let the mind grow quiet little by little. Hold it with steady good sense.",
    hi: "मन को धीरे-धीरे शांत होने दो। समझ और धीरज से उसे थामे रखो।",
    hinglish: "Mann ko dheere dheere shaant hone do. Samajh aur dheeraj se use thaame rakho.",
  },
  "6.26a": {
    en: "The mind wanders off, again and again. Each time, bring it back.",
    hi: "मन बार-बार भाग जाता है। जितनी बार जाए, उतनी बार उसे वापस ले आओ।",
    hinglish: "Mann baar baar bhaag jaata hai. Jitni baar jaaye, utni baar use wapas le aao.",
  },
  "6.26b": {
    en: "The mind is restless and unsteady. I told Arjuna to bring it back from wherever it goes.",
    hi: "मन चंचल है, टिकता नहीं। मैंने अर्जुन से कहा था कि वह जहाँ भी जाए, उसे वहीं से लौटा लाओ।",
    hinglish: "Mann chanchal hai, tikta nahi. Maine Arjuna se kaha tha ki wo jahan bhi jaaye, use wahin se lauta laao.",
  },
  "6.32a": {
    en: "See others by the measure of yourself. Joy is joy for them too, and pain is pain.",
    hi: "दूसरों को अपने जैसा जानकर देखो। सुख उनके लिए भी सुख है, और दुख भी दुख।",
    hinglish: "Doosron ko apne jaisa jaan kar dekho. Sukh unke liye bhi sukh hai, aur dukh bhi dukh.",
  },
  "6.32b": {
    en: "I told Arjuna who the best of yogis is: the one who sees another's joy and pain as their own.",
    hi: "मैंने अर्जुन को बताया था कि सबसे अच्छा योगी कौन है: जो दूसरे के सुख-दुख को अपने सुख-दुख जैसा देखे।",
    hinglish: "Maine Arjuna ko bataya tha ki sabse accha yogi kaun hai: jo doosre ke sukh dukh ko apne sukh dukh jaisa dekhe.",
  },
  "6.35a": {
    en: "The mind is restless and hard to hold, no doubt. It can be held, by practice and by wanting less.",
    hi: "मन चंचल है और मुश्किल से थमता है, इसमें शक नहीं। पर अभ्यास से और चाह कम करने से वह थमता है।",
    hinglish: "Mann chanchal hai aur mushkil se thamta hai, isme shak nahi. Par abhyaas se aur chaah kam karne se wo thamta hai.",
  },
  "6.35b": {
    en: "I told Arjuna that the mind is hard to hold, without a doubt. Then I told him what holds it: practice, and wanting less.",
    hi: "मैंने अर्जुन से कहा था कि मन को थामना मुश्किल है, इसमें शक नहीं। फिर यह भी कहा कि वह किससे थमता है: अभ्यास से, और चाह कम करने से।",
    hinglish: "Maine Arjuna se kaha tha ki mann ko thaamna mushkil hai, isme shak nahi. Phir ye bhi kaha ki wo kis se thamta hai: abhyaas se, aur chaah kam karne se.",
  },
  "6.36a": {
    en: "Yoga is hard to reach while the mind runs loose. With the mind held, and effort put in the right way, it can be reached.",
    hi: "मन बेलगाम हो, तो योग तक पहुँचना मुश्किल है। मन को थामकर सही ढंग से मेहनत की जाए, तो पहुँचा जा सकता है।",
    hinglish: "Mann belagaam ho, to yoga tak pahunchna mushkil hai. Mann ko thaam kar sahi dhang se mehnat ki jaaye, to pahuncha ja sakta hai.",
    note: "Used only for a question about the mind. To someone who practises a skill and sees no progress, 'the mind runs loose' would be blame.",
  },
  "12.13a": {
    en: "Hold no ill will toward anyone. Be a friend, and be kind.",
    hi: "किसी से बैर मत रखो। दोस्त बनो, और दिल में दया रखो।",
    hinglish: "Kisi se bair mat rakho. Dost bano, aur dil mein daya rakho.",
    note: "The verse also names forgiving. Left out, because this voice does not press anyone to forgive.",
  },
  "12.13b": {
    en: "Come as a friend, without ill will and without pride.",
    hi: "दोस्त की तरह आओ, बिना बैर के और बिना घमंड के।",
    hinglish: "Dost ki tarah aao, bina bair ke aur bina ghamand ke.",
  },
  "12.18a": {
    en: "Honour comes, and so does disgrace. A mind that clings to neither stays the same in both.",
    hi: "मान भी मिलता है, और अपमान भी। जो मन किसी से चिपकता नहीं, वह दोनों में एक सा रहता है।",
    hinglish: "Maan bhi milta hai, aur apmaan bhi. Jo mann kisi se chipakta nahi, wo dono mein ek sa rehta hai.",
    note: "Used for an embarrassing moment, which is smaller than the disgrace in the verse.",
  },
  "14.24a": {
    en: "Someone who stands on their own ground is the same when they are blamed and when they are praised.",
    hi: "जो अपने में टिका है, वह निंदा में भी वही है और तारीफ़ में भी।",
    hinglish: "Jo apne mein tika hai, wo ninda mein bhi wahi hai aur taareef mein bhi.",
    note: "Used only when someone asks what the Gita says. To a person who was laughed at it would sound like 'don't mind it'.",
  },
  "16.1a": {
    en: "When I named the good qualities to Arjuna, fearlessness came first. Being straightforward was among them too.",
    hi: "जब मैंने अर्जुन को अच्छे गुण गिनाए, तो सबसे पहले निडर होना कहा। सीधा और सच्चा होना भी उन्हीं में था।",
    hinglish: "Jab maine Arjuna ko acche gun ginaaye, to sabse pehle nidar hona kaha. Seedha aur saccha hona bhi unhi mein tha.",
  },
  "16.1b": {
    en: "Being straightforward is one of the good qualities. It stands in the same list as giving and self-control.",
    hi: "सीधा और सच्चा होना अच्छे गुणों में से एक है। देना और ख़ुद पर क़ाबू रखना भी उन्हीं में हैं।",
    hinglish: "Seedha aur saccha hona acche gunon mein se ek hai. Dena aur khud par kaabu rakhna bhi unhi mein hain.",
  },
  "16.2a": {
    en: "Truth, gentleness and being free of anger stand in one list of good qualities. Kindness to all that lives is there too.",
    hi: "सच, नरमी और ग़ुस्से से दूर रहना, ये सब अच्छे गुणों की एक ही सूची में हैं। हर जीव पर दया भी उसी में है।",
    hinglish: "Sach, narmi aur gusse se door rehna, ye sab acche gunon ki ek hi list mein hain. Har jeev par daya bhi usi mein hai.",
  },
  "16.3a": {
    en: "Forgiveness, steadiness and a clean heart belong to a good nature. So does being free of ill will and pride.",
    hi: "क्षमा, धीरज और साफ़ मन अच्छे स्वभाव की बातें हैं। बैर और घमंड से दूर रहना भी।",
    hinglish: "Kshama, dheeraj aur saaf mann acche swabhaav ki baatein hain. Bair aur ghamand se door rehna bhi.",
    note: "Besant writes 'absence of envy'. The Sanskrit, adroha, is nearer to ill will, so this line is not used for envy.",
  },
  "16.21a": {
    en: "Three gates lead a person to ruin: lust, anger and greed. Let go of all three.",
    hi: "इंसान को बरबादी तक ले जाने वाले तीन दरवाज़े हैं: वासना, ग़ुस्सा और लालच। तीनों को छोड़ दो।",
    hinglish: "Insaan ko barbaadi tak le jaane wale teen darwaze hain: vaasna, gussa aur laalach. Teeno ko chhod do.",
    note: "The verse says gates of hell. Given as ruin, so that nobody is threatened.",
  },
  "17.3a": {
    en: "A person is made of what they trust. What that trust is, they are.",
    hi: "इंसान अपनी श्रद्धा से बना है। जैसी उसकी श्रद्धा, वैसा ही वह।",
    hinglish: "Insaan apni shraddha se bana hai. Jaisi uski shraddha, waisa hi wo.",
  },
  "17.15a": {
    en: "Speech has a discipline of its own: true, kind, useful, and not out to hurt.",
    hi: "बोलने की भी एक साधना है: बात सच्ची हो, प्यार से हो, काम की हो, और चुभाने के लिए न हो।",
    hinglish: "Bolne ki bhi ek sadhana hai: baat sacchi ho, pyaar se ho, kaam ki ho, aur chubhane ke liye na ho.",
    note: "The verse also names study of the scriptures. Left out.",
  },
  "17.15b": {
    en: "A kind word that isn't true falls short. So does a true one meant to wound.",
    hi: "जो बात मीठी है पर सच्ची नहीं, वह अधूरी है। जो सच्ची है पर चुभाने के लिए कही जाए, वह भी।",
    hinglish: "Jo baat meethi hai par sacchi nahi, wo adhoori hai. Jo sacchi hai par chubhane ke liye kahi jaaye, wo bhi.",
    note: "Drawn from the verse, which asks for all of these at once. It does not say this in so many words.",
  },
  "17.20a": {
    en: "The purest gift is given because giving is right, to someone who gives nothing back.",
    hi: "सबसे साफ़ देना वह है जो इसलिए हो कि देना सही है, और उसे दिया जाए जो बदले में कुछ न दे।",
    hinglish: "Sabse saaf dena wo hai jo isliye ho ki dena sahi hai, aur use diya jaaye jo badle mein kuch na de.",
    note: "Not for thankless help, where it could sound like 'expect no thanks'.",
  },
  "17.20b": {
    en: "Giving has its right time, its right place and its right person. Giving well means minding all three.",
    hi: "देने का भी सही समय, सही जगह और सही इंसान होता है। अच्छा देना वह है जो इन तीनों को देखकर हो।",
    hinglish: "Dene ka bhi sahi samay, sahi jagah aur sahi insaan hota hai. Accha dena wo hai jo in teeno ko dekh kar ho.",
    note: "For thankless help this leans on 'the right person' and leaves out that the verse praises giving to someone who does nothing in return.",
  },
  "17.21a": {
    en: "When a gift is given to get something back, or given grudgingly, there is craving behind it.",
    hi: "जो बदले में कुछ पाने के लिए दिया जाए, या मन मारकर दिया जाए, उस देने के पीछे अपनी चाह होती है।",
    hinglish: "Jo badle mein kuch paane ke liye diya jaaye, ya mann maar kar diya jaaye, us dene ke peeche apni chaah hoti hai.",
    note: "The verse calls such a gift rajasa. That is given here as craving.",
  },
  "17.22a": {
    en: "A gift given without respect or with contempt, or at the wrong place and time, is given without understanding.",
    hi: "जो बिना आदर के या नीचा दिखाकर दिया जाए, या ग़लत जगह और ग़लत समय पर, वह नासमझी का देना है।",
    hinglish: "Jo bina aadar ke ya neecha dikha kar diya jaaye, ya galat jagah aur galat samay par, wo naasamjhi ka dena hai.",
    note: "The verse calls such a gift tamasa. That is given here as a lack of understanding. It also names unworthy receivers. Left out, because this voice ranks nobody.",
  },
  "18.5a": {
    en: "Giving is not to be dropped, and neither are sacrifice and self-discipline. They purify the minds of the wise.",
    hi: "देना छोड़ने की चीज़ नहीं है, और यज्ञ और तप भी नहीं। ये समझदार इंसान के मन को पवित्र करते हैं।",
    hinglish: "Dena chhodne ki cheez nahi hai, aur yagya aur tap bhi nahi. Ye samajhdaar insaan ke mann ko pavitra karte hain.",
    note: "The verse says that they purify the wise. 'Mind' is added.",
  },
  "18.9a": {
    en: "Do a thing because it ought to be done. Let go of clinging to it, and of what it brings.",
    hi: "काम इसलिए करो कि वह करने का है। उससे चिपकना छोड़ दो, और उसके फल को भी।",
    hinglish: "Kaam isliye karo ki wo karne ka hai. Us se chipakna chhod do, aur uske phal ko bhi.",
  },
  "18.10a": {
    en: "The wise don't hate the work that is unpleasant, and don't cling to the work they like.",
    hi: "समझदार उस काम से नफ़रत नहीं करते जो अच्छा न लगे, और उससे चिपकते नहीं जो अच्छा लगे।",
    hinglish: "Samajhdaar us kaam se nafrat nahi karte jo accha na lage, aur us se chipakte nahi jo accha lage.",
  },
  "18.20a": {
    en: "There is one life in all beings, undivided, though each looks separate. To see that is the clearest knowledge.",
    hi: "सब में एक ही जीवन है, बँटा हुआ नहीं, चाहे सब अलग दिखें। यह देख पाना ही सबसे साफ़ ज्ञान है।",
    hinglish: "Sab mein ek hi jeevan hai, banta hua nahi, chahe sab alag dikhein. Ye dekh paana hi sabse saaf gyaan hai.",
    note: "Widened: the verse is about knowledge of the one Being, and it is used here for someone alone among strangers.",
  },
  "18.23a": {
    en: "Work is clean when it is done without liking or hating it, and not for what it brings.",
    hi: "काम तब साफ़ होता है जब उसमें न पसंद हो न नफ़रत, और वह फल के लिए न किया जाए।",
    hinglish: "Kaam tab saaf hota hai jab usme na pasand ho na nafrat, aur wo phal ke liye na kiya jaaye.",
  },
  "18.26a": {
    en: "Act firmly and with heart, and without pride. Let neither success nor failure change you.",
    hi: "मज़बूती से और पूरे मन से करो, बिना घमंड के। न जीत तुम्हें बदले, न हार।",
    hinglish: "Mazbooti se aur poore mann se karo, bina ghamand ke. Na jeet tumhe badle, na haar.",
    note: "Besant writes 'confidence'. The Sanskrit, utsaha, is nearer to energy or zeal. Not for unfair treatment, where it can sound like 'go on doing what they make you do'.",
  },
  "18.30a": {
    en: "Clear judgement knows when to act and when to hold back. It knows what to fear, and what not to.",
    hi: "साफ़ समझ जानती है कि कब आगे बढ़ना है और कब रुकना है। यह भी कि किससे डरना है और किससे नहीं।",
    hinglish: "Saaf samajh jaanti hai ki kab aage badhna hai aur kab rukna hai. Ye bhi ki kis se darna hai aur kis se nahi.",
  },
  "18.30b": {
    en: "Some things ought to be done, and some ought not. Clear judgement can tell one from the other.",
    hi: "कुछ काम करने के होते हैं, कुछ न करने के। साफ़ समझ दोनों का फ़र्क़ पहचानती है।",
    hinglish: "Kuch kaam karne ke hote hain, kuch na karne ke. Saaf samajh dono ka fark pehchaanti hai.",
  },
  "18.33a": {
    en: "Firmness that doesn't waver holds the mind steady, and the breath and the senses with it.",
    hi: "जो धीरज डगमगाए नहीं, वह मन को थामे रखता है, और साथ में साँस और इंद्रियों को भी।",
    hinglish: "Jo dheeraj dagmagaye nahi, wo mann ko thaame rakhta hai, aur saath mein saans aur indriyon ko bhi.",
    note: "The verse says this firmness comes through yoga. Left out.",
  },
  "18.37a": {
    en: "Some joy is like poison at first and like nectar in the end. That is the clean kind.",
    hi: "कुछ सुख शुरू में ज़हर जैसा लगता है और आख़िर में अमृत जैसा। वही साफ़ सुख है।",
    hinglish: "Kuch sukh shuru mein zeher jaisa lagta hai aur aakhir mein amrit jaisa. Wahi saaf sukh hai.",
    note: "Widened when used for good news: the verse is about joy that comes from knowing the Self.",
  },
  "18.38a": {
    en: "Pleasure that comes from the pull of the senses is like nectar at first and like poison in the end. There is craving behind it.",
    hi: "जो सुख इंद्रियों के खिंचाव से आता है, वह शुरू में अमृत जैसा लगता है और आख़िर में ज़हर जैसा। उसके पीछे चाह होती है।",
    hinglish: "Jo sukh indriyon ke khinchaav se aata hai, wo shuru mein amrit jaisa lagta hai aur aakhir mein zeher jaisa. Uske peeche chaah hoti hai.",
    note: "The verse speaks of the senses meeting their objects, and calls the pleasure rajasa. That is given here as craving.",
  },
  "18.63a": {
    en: "Think it over fully, and then do as you choose. That is how I left it with Arjuna.",
    hi: "इस पर पूरी तरह सोचो, फिर जैसा चाहो वैसा करो। मैंने अर्जुन पर भी बात यहीं छोड़ी थी।",
    hinglish: "Is par poori tarah socho, phir jaisa chaho waisa karo. Maine Arjuna par bhi baat yahin chhodi thi.",
  },
};

export const refOf = (lineId: string): string => lineId.replace(/[a-z]$/, "");
