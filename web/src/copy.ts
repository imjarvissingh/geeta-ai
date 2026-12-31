// Geeta AI — every word the page itself says, in the three languages it speaks (UXR-07).
// Verses, translations and helpline facts are data and live elsewhere. AI text never comes from here.
import { AI_LABEL } from "../../src/shared/constants.js";
import type { ErrorCode, LangCode } from "../../src/shared/types.js";

type Words = Record<LangCode, string>;

export const COPY = {
  // Shell
  sound: { en: "Sound", hi: "आवाज़", hinglish: "Sound" },
  pauseMotion: { en: "Pause the lotus", hi: "कमल रोकें", hinglish: "Lotus rokein" },
  playMotion: { en: "Move the lotus", hi: "कमल चलाएँ", hinglish: "Lotus chalayein" },
  help: { en: "Get help", hi: "मदद", hinglish: "Madad" },
  navAsk: { en: "Ask", hi: "पूछें", hinglish: "Poochhein" },
  navToday: { en: "Today", hi: "आज", hinglish: "Aaj" },
  navRead: { en: "Read", hi: "पढ़ें", hinglish: "Padhein" },
  navMore: { en: "My Gita", hi: "मेरी गीता", hinglish: "Meri Gita" },
  back: { en: "Back", hi: "वापस", hinglish: "Wapas" },
  refreshed: { en: "The page reloaded while you waited. Please type your question again. If you need help now, open Help.", hi: "जवाब आने से पहले पेज फिर खुल गया। कृपया सवाल फिर लिखें। अभी मदद चाहिए तो मदद खोलें।", hinglish: "Jawab aane se pehle page reload ho gaya. Apna sawal phir likhein. Abhi madad chahiye to Madad kholein." },
  offline: {
    en: "You are offline. You can still read the Gita and see the helplines. Asking needs the internet.",
    hi: "इंटरनेट नहीं है। आप गीता पढ़ सकते हैं और मदद के नंबर देख सकते हैं। पूछने के लिए इंटरनेट चाहिए।",
    hinglish: "Internet nahi hai. Aap Gita padh sakte hain aur madad ke number dekh sakte hain. Poochhne ke liye internet chahiye.",
  },

  // Ask
  askTitle: { en: "What’s on your mind?", hi: "मन में क्या है?", hinglish: "Mann me kya hai?" },
  askField: { en: "Your question", hi: "आपका सवाल", hinglish: "Aapka sawal" },
  askHint: { en: "Write here", hi: "यहाँ लिखिए", hinglish: "Yahan likhiye" },
  send: { en: "Ask", hi: "पूछिए", hinglish: "Poochhiye" },
  sending: { en: "Asking…", hi: "पूछ रहे हैं…", hinglish: "Poochh rahe hain…" },
  aiLine: {
    en: "Man Ki Geeta. An AI writes the answers, from the Gita. It is not Krishna himself. Cloudflare Workers AI processes your message. Leave out names and phone numbers.",
    hi: "‘मन की गीता’ ऐप में जवाब AI लिखता है, गीता के आधार पर। यह स्वयं श्रीकृष्ण नहीं हैं। Cloudflare Workers AI आपका संदेश पढ़ता है। नाम और फ़ोन नंबर न लिखें।",
    hinglish: "Man Ki Geeta. Jawab AI likhta hai, Gita ke aadhar par. Ye swayam Shri Krishna nahi hain. Cloudflare Workers AI aapka message padhta hai. Naam aur phone number na likhein.",
  },
  aiLineVoice: {
    en: "An AI writes the answers, in the way Krishna speaks in the Gita. It is not Krishna. Cloudflare Workers AI processes your message. Leave out names and phone numbers.",
    hi: "जवाब AI लिखता है, गीता में श्रीकृष्ण के बोलने के अंदाज़ पर। यह स्वयं श्रीकृष्ण नहीं हैं। Cloudflare Workers AI आपका संदेश पढ़ता है। नाम और फ़ोन नंबर न लिखें।",
    hinglish: "Jawab AI likhta hai, Gita me Shri Krishna ke bolne ke andaaz par. Ye swayam Shri Krishna nahi hain. Cloudflare Workers AI aapka message padhta hai. Naam aur phone number na likhein.",
  },
  whoAnswers: { en: "Who answers", hi: "जवाब कौन दे", hinglish: "Jawab kaun de" },
  voiceKrishna: { en: "Krishna’s voice, written by AI", hi: "श्रीकृष्ण के अंदाज़ में, AI का लिखा", hinglish: "Shri Krishna ke andaaz me, AI ka likha" },
  voicePlain: { en: "Plain AI guide", hi: "सीधा AI गाइड", hinglish: "Seedha AI guide" },
  voiceNote: {
    en: "The plain guide answers on health, money, addiction, and leaving or staying. If someone may be in danger, helplines come first.",
    hi: "सेहत, पैसे, नशे, या किसी को छोड़ने और साथ रहने की बात पर सीधा गाइड जवाब देता है। कोई ख़तरे में हो सकता है, तो पहले मदद के नंबर आते हैं।",
    hinglish: "Sehat, paise, nashe, ya kisi ko chhodne aur saath rehne ki baat par seedha guide jawab deta hai. Koi khatre me ho sakta hai, to pehle madad ke number aate hain.",
  },
  noFear: {
    en: "Free to use. No sign-in needed.",
    hi: "यहाँ कुछ बिगड़ेगा नहीं। न लॉगिन, न पैसे।",
    hinglish: "Yahan kuch bigdega nahi. Na login, na paise.",
  },
  suchAs: { en: "Such as:", hi: "जैसे:", hinglish: "Jaise:" },
  pick1: { en: "I get angry over small things", hi: "छोटी-छोटी बात पर गुस्सा आ जाता है", hinglish: "Chhoti chhoti baat par gussa aa jata hai" },
  pick2: { en: "I keep worrying about results", hi: "नतीजे की चिंता लगी रहती है", hinglish: "Result ki tension lagi rehti hai" },
  pick3: { en: "I can’t decide what to do", hi: "समझ नहीं आता, क्या करूँ", hinglish: "Samajh nahi aata, kya karun" },
  pick4: { en: "My mind won’t settle", hi: "मन एक जगह टिकता नहीं", hinglish: "Mann ek jagah tikta nahi" },
  lastAnswer: { en: "See your last answer", hi: "पिछला जवाब देखिए", hinglish: "Pichhla jawab dekhiye" },
  askMore: { en: "Ask something more", hi: "कुछ और पूछिए", hinglish: "Kuch aur poochhiye" },
  youAsked: { en: "You asked", hi: "आपने पूछा", hinglish: "Aapne poochha" },
  empty: {
    en: "Write a few words first, then tap Ask.",
    hi: "पहले कुछ लिखिए, फिर “पूछिए” दबाइए।",
    hinglish: "Pehle kuch likhiye, phir Poochhiye dabaiye.",
  },
  tooLong: {
    en: "That is too long. Please keep it under 1,500 letters.",
    hi: "सवाल थोड़ा लंबा हो गया है। कृपया 1,500 अक्षरों से कम में लिखिए।",
    hinglish: "Sawal thoda lamba ho gaya hai. Please 1,500 letters se kam me likhiye.",
  },
  lettersLeft: { en: "letters left", hi: "अक्षर बचे हैं", hinglish: "letters bache hain" },

  // Waiting
  searching: { en: "Looking in the Gita…", hi: "गीता में खोज रहे हैं…", hinglish: "Gita me khoj rahe hain…" },
  reflecting: { en: "Writing the answer…", hi: "जवाब लिखा जा रहा है…", hinglish: "Jawab likha ja raha hai…" },
  checking: { en: "Checking it against the verse…", hi: "श्लोक से मिलाकर देख रहे हैं…", hinglish: "Shlok se milakar dekh rahe hain…" },
  foundVerses: { en: "Found in the Gita: {refs}", hi: "गीता में मिले: {refs}", hinglish: "Gita me mile: {refs}" },
  stillWorking: {
    en: "This one is taking a little longer. It is still being worked on.",
    hi: "थोड़ा समय और लग रहा है। जवाब पर काम हो रहा है।",
    hinglish: "Thoda time aur lag raha hai. Jawab par kaam ho raha hai.",
  },

  // Answer
  voiceUnchecked: {
    en: "An AI wrote all of this, also what it says about the verse. No Gita scholar has checked it yet.",
    hi: "यह सब AI ने लिखा है, श्लोक के बारे में कही बात भी। गीता के किसी विद्वान ने अभी इसकी जाँच नहीं की है।",
    hinglish: "Ye sab AI ne likha hai, shlok ke baare me kahi baat bhi. Abhi Gita ke kisi scholar ne ise check nahi kiya hai.",
  },
  aiExplains: AI_LABEL,
  makeCard: { en: "Make a card", hi: "कार्ड बनाइए", hinglish: "Card banaiye" },
  keepVerse: { en: "Save", hi: "सेव करें", hinglish: "Save kijiye" },
  saved: { en: "Saved ✓", hi: "सेव हो गया ✓", hinglish: "Saved ✓" },
  copy: { en: "Copy", hi: "कॉपी", hinglish: "Copy" },
  copied: { en: "Copied ✓", hi: "कॉपी हो गया ✓", hinglish: "Copy ho gaya ✓" },
  notCopied: { en: "Could not copy", hi: "कॉपी नहीं हुआ", hinglish: "Copy nahi hua" },
  shareText: { en: "Share text", hi: "टेक्स्ट भेजें", hinglish: "Text bhejein" },
  shared: { en: "Shared ✓", hi: "भेज दिया ✓", hinglish: "Shared ✓" },
  listen: { en: "Listen", hi: "सुनिए", hinglish: "Suniye" },
  stopListening: { en: "Stop", hi: "रोकिए", hinglish: "Rokiye" },
  noHindiVoice: {
    en: "This phone has no Hindi voice of its own, so this cannot be read aloud. To add one, look for text-to-speech in the phone's settings.",
    hi: "इस फ़ोन में अपनी हिंदी आवाज़ नहीं है, इसलिए इसे सुनाया नहीं जा सकता। आवाज़ जोड़ने के लिए फ़ोन की सेटिंग में text-to-speech देखें।",
    hinglish: "Is phone me apni Hindi awaaz nahi hai, isliye ise sunaya nahi ja sakta. Awaaz jodne ke liye phone ki settings me text-to-speech dekhein.",
  },
  languageNow: { en: "The page is in English now", hi: "अब पेज हिन्दी में है", hinglish: "Ab page Hinglish me hai" },
  stepTitle: { en: "One small step for today", hi: "आज का एक छोटा कदम", hinglish: "Aaj ka ek chhota kadam" },
  step1: { en: "Think of one choice you have to make today. Which part of it is in your hands?", hi: "आज का कोई एक फ़ैसला सोचिए। उसमें कितना हिस्सा आपके हाथ में है?", hinglish: "Aaj ka koi ek faisla sochiye. Usme kitna hissa aapke haath me hai?" },
  step2: { en: "Choose one small piece of work, and keep your mind on only that while you do it.", hi: "एक छोटा काम चुनिए, और उतनी देर मन उसी में रखिए।", hinglish: "Ek chhota kaam chuniye, aur utni der mann usi me rakhiye." },
  step3: { en: "Sit quietly for one minute, then read the verse once more.", hi: "एक मिनट चुपचाप बैठिए, फिर श्लोक एक बार और पढ़िए।", hinglish: "Ek minute chupchaap baithiye, phir shlok ek baar aur padhiye." },
  step4: { en: "Tell someone close to you one thing from this verse.", hi: "अपने किसी करीबी को इस श्लोक की एक बात बताइए।", hinglish: "Apne kisi kareebi ko is shlok ki ek baat bataiye." },
  followUp: { en: "Explain Gita {ref} with an example from everyday life", hi: "गीता {ref} को रोज़ की ज़िंदगी की एक मिसाल से समझाइए", hinglish: "Gita {ref} ko roz ki zindagi ki ek misaal se samjhaiye" },
  helped: { en: "Did this help?", hi: "क्या इससे मदद मिली?", hinglish: "Kya isse madad mili?" },
  yes: { en: "Yes", hi: "हाँ", hinglish: "Haan" },
  no: { en: "Not really", hi: "ज़्यादा नहीं", hinglish: "Zyada nahi" },
  thanks: { en: "Thank you. Only your yes or no was sent.", hi: "धन्यवाद। सिर्फ़ आपका हाँ या ना भेजा गया।", hinglish: "Thanks. Sirf aapka haan ya na bheja gaya." },
  feedbackFailed: { en: "That could not be sent. Nothing is wrong on your side.", hi: "यह भेजा नहीं जा सका। आपकी कोई गलती नहीं है।", hinglish: "Ye bheja nahi ja saka. Aapki koi galti nahi hai." },
  reportAnswer: { en: "Report this answer", hi: "इस जवाब की शिकायत कीजिए", hinglish: "Is jawab ki shikayat kijiye" },
  reportHurtful: { en: "It is hurtful or unsafe", hi: "यह चोट पहुँचाता है या ख़तरनाक है", hinglish: "Ye chot pahunchata hai ya khatarnak hai" },
  reportFalse: { en: "It is wrong about the Gita", hi: "गीता के बारे में ग़लत है", hinglish: "Gita ke baare me galat hai" },
  reportOther: { en: "Something else", hi: "कोई और बात", hinglish: "Koi aur baat" },
  reported: { en: "Thank you. Your report was counted. What you wrote was not sent.", hi: "धन्यवाद। आपकी शिकायत नोट कर ली गई। आपने जो लिखा था, वह नहीं भेजा गया।", hinglish: "Thanks. Aapki shikayat note kar li gayi hai. Aapne jo likha tha, wo nahi bheja gaya." },
  // Found by a search, not chosen as an answer: a hard verse here must not read as the Gita's verdict on the person.
  /** Over a verse that the answer does not name. It may come from a search or from the list for a feeling. */
  mayFit: { en: "A verse from the Gita that may fit this.", hi: "गीता का एक श्लोक, जो इस बात से जुड़ता है।", hinglish: "Gita ka ek shlok, jo is baat se judta hai." },
  searchFound: { en: "A search of the Gita found this.", hi: "गीता में खोजने पर यह मिला।", hinglish: "Gita me khojne par ye mila." },

  // A verse
  krishnaSays: { en: "Krishna’s words to Arjuna", hi: "अर्जुन से श्रीकृष्ण के वचन", hinglish: "Arjun se Shri Krishna ke vachan" },
  krishnaQuotes: {
    en: "Krishna is repeating what others say here. This is not his own advice.",
    hi: "यहाँ श्रीकृष्ण दूसरों की कही बात दोहरा रहे हैं। यह उनकी अपनी सीख नहीं है।",
    hinglish: "Yahan Shri Krishna doosron ki kahi baat dohra rahe hain. Ye unki apni seekh nahi hai.",
  },
  spokenBy: { en: "Spoken by", hi: "किसने कहा:", hinglish: "Kisne kaha:" },
  toWhom: { en: "{said}, to {to}", hi: "{said}, {to} से", hinglish: "{said}, {to} se" },
  gita: { en: "Gita", hi: "गीता", hinglish: "Gita" },
  englishBy: { en: "English by", hi: "अंग्रेज़ी अनुवाद:", hinglish: "English translation:" },
  seeEnglish: { en: "English translation", hi: "अंग्रेज़ी अनुवाद", hinglish: "English translation" },
  seeHindi: { en: "Hindi meaning", hi: "हिन्दी अर्थ", hinglish: "Hindi matlab" },
  numbering: { en: "About the number", hi: "श्लोक संख्या के बारे में", hinglish: "Shlok number ke baare me" },
  numberAlso: { en: "Some books number this verse {ref}.", hi: "कुछ किताबों में इस श्लोक की संख्या {ref} है।", hinglish: "Kuch kitaabon me is shlok ka number {ref} hai." },
  numberLeftOut: {
    en: "Some books leave this verse out, so their chapter 13 has 34 verses, not 35.",
    hi: "कुछ किताबों में यह श्लोक नहीं है, इसलिए उनके अध्याय 13 में 35 नहीं, 34 श्लोक हैं।",
    hinglish: "Kuch kitaabon me ye shlok nahi hai, isliye unke adhyay 13 me 35 nahi, 34 shlok hain.",
  },
  numberOther: {
    en: "Books number chapter 13 in two ways. In some of them, {ref} is a different verse.",
    hi: "किताबों में अध्याय 13 की गिनती दो तरह से होती है। कुछ में {ref} कोई दूसरा श्लोक है।",
    hinglish: "Kitaabon me adhyay 13 ki ginti do tarah se hoti hai. Kuch me {ref} koi doosra shlok hai.",
  },
  hindiUnchecked: { en: "No scholar has checked it yet.", hi: "इसकी जाँच अभी किसी विद्वान ने नहीं की है।", hinglish: "Abhi kisi scholar ne ise check nahi kiya hai." },
  hindiDoubted: {
    en: "We are not sure enough of the Hindi meaning of this verse, so it is not shown.",
    hi: "इस श्लोक के हिन्दी अर्थ पर हमें पूरा भरोसा नहीं है, इसलिए उसे यहाँ नहीं दिखाया गया है।",
    hinglish: "Is shlok ke Hindi matlab par hame poora bharosa nahi hai, isliye use yahan nahi dikhaya gaya hai.",
  },
  hindiNone: { en: "There is no Hindi meaning for this verse yet.", hi: "इस श्लोक का हिन्दी अर्थ अभी उपलब्ध नहीं है।", hinglish: "Is shlok ka Hindi matlab abhi nahi hai." },
  hindiFailed: {
    en: "The Hindi meaning could not open just now. Check the internet and try again.",
    hi: "हिन्दी अर्थ अभी खुल नहीं सका। इंटरनेट देखकर दोबारा कोशिश कीजिए।",
    hinglish: "Hindi matlab abhi khul nahi saka. Internet dekhkar dobara koshish kijiye.",
  },
  hindiWrong: { en: "This Hindi looks wrong", hi: "यह हिन्दी गलत लगती है", hinglish: "Ye Hindi galat lagti hai" },
  hindiSending: { en: "Sending…", hi: "भेज रहे हैं…", hinglish: "Bhej rahe hain…" },
  hindiThanks: {
    en: "Thank you. We have noted that this Hindi looks wrong to you.",
    hi: "धन्यवाद। आपने बताया कि यह हिन्दी गलत लगती है, और हमने इसे नोट कर लिया है।",
    hinglish: "Thanks. Aapne bataya ki ye Hindi galat lagti hai, aur humne ise note kar liya hai.",
  },
  hindiNotSent: {
    en: "Sorry, that could not be saved. Please try again a little later.",
    hi: "माफ़ कीजिए, आपकी बात नोट नहीं हो सकी। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    hinglish: "Maaf kijiye, aapki baat note nahi ho saki. Please thodi der baad phir koshish karein.",
  },
  commentary: { en: "What teachers have said", hi: "आचार्यों ने क्या कहा", hinglish: "Acharyon ne kya kaha" },

  // Today
  todayTitle: { en: "Today’s verse", hi: "आज का श्लोक", hinglish: "Aaj ka shlok" },
  another: { en: "Show another verse", hi: "दूसरा श्लोक दिखाइए", hinglish: "Doosra shlok dikhaiye" },
  askAbout: { en: "Ask about this verse", hi: "इस श्लोक के बारे में पूछिए", hinglish: "Is shlok ke baare me poochhiye" },
  askAboutText: { en: "What does verse {ref} mean for daily life?", hi: "श्लोक {ref} का रोज़ के जीवन में क्या अर्थ है?", hinglish: "Shlok {ref} ka roz ki zindagi me kya matlab hai?" },
  understand: { en: "Understand this verse", hi: "इस श्लोक को समझें", hinglish: "Is shlok ko samjhein" },
  understandTitle: { en: "Understand this verse", hi: "श्लोक को समझें", hinglish: "Shlok ko samjhein" },

  // Card
  cardTitle: { en: "Your card", hi: "आपका कार्ड", hinglish: "Aapka card" },
  cardColour: {
    en: "Pick a painting",
    hi: "चित्र चुनिए",
    hinglish: "Painting chuniye",
  },
  share: { en: "Send this card", hi: "कार्ड भेजिए", hinglish: "Card bhejiye" },
  save: { en: "Save the picture", hi: "तस्वीर सेव कीजिए", hinglish: "Photo save kijiye" },
  holdToSave: { en: "Press and hold the card to save it.", hi: "कार्ड को दबाकर रखिए, फिर उसे सेव कीजिए।", hinglish: "Card ko dabakar rakhiye, phir use save kijiye." },
  cardOnlyGita: {
    en: "Cards carry only the Gita’s own verse, never the AI’s words.",
    hi: "कार्ड पर सिर्फ़ गीता का श्लोक आता है, AI के शब्द कभी नहीं।",
    hinglish: "Card par sirf Gita ka shlok aata hai, AI ke shabd kabhi nahi.",
  },
  drawing: { en: "Making your card…", hi: "कार्ड बन रहा है…", hinglish: "Card ban raha hai…" },

  // Read
  readTitle: { en: "Read the Gita", hi: "गीता पढ़ें", hinglish: "Gita padhein" },
  readSub: { en: "18 chapters. Tap one to open it.", hi: "18 अध्याय। खोलने के लिए किसी एक को दबाइए।", hinglish: "18 adhyay. Kholne ke liye kisi ek par tap karein." },
  find: { en: "Find a word", hi: "कोई शब्द खोजिए", hinglish: "Koi shabd khojiye" },
  findHint: { en: "anger, peace, 2.47", hi: "शान्ति, कर्म, २.४७", hinglish: "anger, peace, 2.47" },
  findNote: {
    en: "Searches the Sanskrit and the English.",
    hi: "खोज अभी संस्कृत और अंग्रेज़ी में होती है, हिन्दी अर्थ में नहीं।",
    hinglish: "Khoj abhi Sanskrit aur English me hoti hai.",
  },
  findGo: { en: "Find", hi: "खोजिए", hinglish: "Khojiye" },
  finding: { en: "Looking…", hi: "खोज रहे हैं…", hinglish: "Khoj rahe hain…" },
  found: { en: "verses found", hi: "श्लोक मिले", hinglish: "shlok mile" },
  notFound: { en: "No verse has that word. Try another one.", hi: "यह शब्द किसी श्लोक में नहीं मिला। दूसरा शब्द लिखकर देखिए।", hinglish: "Ye shabd kisi shlok me nahi mila. Doosra shabd likhkar dekhiye." },
  topics: { en: "By topic", hi: "विषय के अनुसार", hinglish: "Topic ke hisaab se" },
  chapter: { en: "Chapter", hi: "अध्याय", hinglish: "Adhyay" },
  verse: { en: "Verse", hi: "श्लोक", hinglish: "Shlok" },
  of: { en: "of", hi: "/", hinglish: "/" },
  goTo: { en: "Go to verse", hi: "श्लोक चुनिए", hinglish: "Shlok chuniye" },
  prev: { en: "Previous", hi: "पिछला", hinglish: "Pichhla" },
  next: { en: "Next", hi: "अगला", hinglish: "Agla" },
  loading: { en: "Opening…", hi: "खुल रहा है…", hinglish: "Khul raha hai…" },
  loadFailed: { en: "This could not open. Check the internet, then tap again.", hi: "यह खुल नहीं सका। इंटरनेट देखिए, फिर दोबारा दबाइए।", hinglish: "Ye khul nahi saka. Internet dekhiye, phir dobara dabaiye." },
  tryAgain: { en: "Try again", hi: "दोबारा कोशिश करें", hinglish: "Dobara koshish karein" },

  // More
  moreTitle: { en: "My Gita", hi: "मेरी गीता", hinglish: "Meri Gita" },
  carryOn: { en: "Carry on reading", hi: "जहाँ छोड़ा था, वहाँ से पढ़िए", hinglish: "Jahan chhoda tha, wahan se padhiye" },
  savedTitle: { en: "Saved verses", hi: "सेव किए हुए श्लोक", hinglish: "Save kiye hue shlok" },
  savedNone: {
    en: "Nothing saved yet. Tap Save under any verse and it waits for you here.",
    hi: "अभी कोई श्लोक सेव नहीं किया। किसी भी श्लोक के नीचे “सेव करें” दबाइए, वह यहाँ मिलेगा।",
    hinglish: "Abhi koi shlok save nahi kiya. Kisi bhi shlok ke neeche Save kijiye dabaiye, wo yahan milega.",
  },
  savedAll: { en: "All saved verses ({n})", hi: "सेव किए हुए सारे श्लोक ({n})", hinglish: "Save kiye hue saare shlok ({n})" },
  settingsTitle: { en: "Settings", hi: "सेटिंग", hinglish: "Setting" },
  theme: { en: "Your painting", hi: "आपका चित्र", hinglish: "Aapki painting" },
  themeAuto: { en: "Change with the time of day", hi: "दिन के समय के साथ बदलें", hinglish: "Din ke samay ke saath badlein" },
  themeAutoNote: {
    en: "Another one in the morning, by day, in the evening and at night. It hangs under today’s verse, and your cards start with it.",
    hi: "सुबह, दिन, शाम और रात में अलग-अलग चित्र। यह आज के श्लोक के नीचे रहता है, और आपका कार्ड भी इसी से शुरू होता है।",
    hinglish: "Subah, din, shaam aur raat me alag painting. Ye aaj ke shlok ke neeche rehti hai, aur aapka card bhi isi se shuru hota hai.",
  },
  onPhone: { en: "What stays with you", hi: "आपके पास क्या रहता है", hinglish: "Aapke paas kya rehta hai" },
  onPhoneNote: {
    en: "Your saved verses, the verse where you stopped and your settings stay on this phone or computer only. Anyone who uses it could see them.",
    hi: "सेव किए हुए श्लोक, जहाँ पढ़ना छोड़ा था और आपकी सेटिंग सिर्फ़ इसी फ़ोन या कंप्यूटर में रहते हैं। इसे चलाने वाला कोई भी इन्हें देख सकता है।",
    hinglish: "Save kiye hue shlok, jahan padhna chhoda tha aur aapki setting sirf isi phone ya computer me rehte hain. Ise chalane wala koi bhi inhe dekh sakta hai.",
  },
  forget: { en: "Erase saved verses and my reading place", hi: "सेव किए हुए श्लोक और पढ़ने की जगह मिटाइए", hinglish: "Save kiye hue shlok aur padhne ki jagah mitaiye" },
  forgetSure: { en: "Tap once more to erase them", hi: "मिटाने के लिए एक बार और दबाइए", hinglish: "Mitane ke liye ek baar aur dabaiye" },
  forgotten: { en: "Erased.", hi: "मिटा दिया गया।", hinglish: "Mita diya gaya." },
  language: { en: "Language", hi: "भाषा", hinglish: "Bhasha" },
  matchMe: { en: "Answer in the language I write in", hi: "मैं जिस भाषा में लिखूँ, उसी में जवाब दें", hinglish: "Jis bhasha me likhun, usi me jawab dein" },
  audioLang: { en: "Read aloud in", hi: "सुनने की भाषा", hinglish: "Sunne ki bhasha" },
  audioAuto: { en: "Match page", hi: "पेज के अनुसार", hinglish: "Page ke hisaab se" },
  audioNote: {
    en: "Choose which language Listen reads verses in, without changing the text on the page.",
    hi: "पेज की भाषा बदले बिना चुनें कि “सुनिए” श्लोक का अर्थ किस भाषा में पढ़े।",
    hinglish: "Page ki bhasha badle bina chunein ki Suniye shlok ka matlab kis bhasha me padhe.",
  },
  textSize: { en: "Text size", hi: "अक्षरों का आकार", hinglish: "Text size" },
  sizeM: { en: "Normal", hi: "सामान्य", hinglish: "Normal" },
  sizeL: { en: "Big", hi: "बड़े", hinglish: "Bade" },
  sizeXl: { en: "Very big", hi: "बहुत बड़े", hinglish: "Bahut bade" },
  bolder: { en: "Bolder letters", hi: "मोटे अक्षर", hinglish: "Bold text" },
  look: { en: "Dark or light", hi: "गहरा या उजला", hinglish: "Dark ya light" },
  lookLight: { en: "Day, light", hi: "दिन, उजला", hinglish: "Din, light" },
  lookDark: { en: "Night, dark", hi: "रात, गहरा", hinglish: "Raat, dark" },
  aboutArt: { en: "The paintings", hi: "ये चित्र", hinglish: "Ye paintings" },
  artNote: {
    en: "Four real paintings, made by hand in India more than 200 years ago. On a card they are cropped to fit. Nothing in them is redrawn, and none is made by AI. The museum has put all four in the public domain.",
    hi: "चार असली चित्र, जो भारत में 200 साल से भी पहले हाथ से बनाए गए। कार्ड पर आने के लिए इनके किनारे काटे जाते हैं। इनमें कुछ भी दोबारा नहीं बनाया गया, और कोई चित्र AI का नहीं है। म्यूज़ियम ने चारों चित्र सबके लिए पब्लिक डोमेन में रखे हैं।",
    hinglish: "Chaar asli paintings, jo Bharat me 200 saal se bhi pehle haath se banayi gayi. Card par aane ke liye inke kinaare kaate jaate hain. Inme kuch bhi dobara nahi banaya gaya, aur koi painting AI ki nahi hai. Museum ne chaaron ko sabke liye free rakha hai.",
  },
  keep: { en: "Keep my chat", hi: "मेरी बातचीत सेव रखें", hinglish: "Meri baatcheet save rakhein" },
  keepNote: {
    en: "Off unless you turn it on. It stays on this phone or computer, and anyone who uses it could read it.",
    hi: "जब तक आप चालू न करें, यह बंद है। बातचीत इसी फ़ोन या कंप्यूटर में रहती है, और इसे चलाने वाला कोई भी उसे पढ़ सकता है।",
    hinglish: "Jab tak aap chalu na karein, ye band hai. Baatcheet isi phone ya computer me rehti hai, aur ise chalane wala koi bhi use padh sakta hai.",
  },
  clear: { en: "Erase my chat", hi: "मेरी बातचीत मिटाइए", hinglish: "Meri baatcheet mitaiye" },
  cleared: {
    en: "Done. The chat, anything kept of it and the session are erased.",
    hi: "हो गया। बातचीत, उसकी सेव की हुई कॉपी और यह सेशन मिटा दिए गए।",
    hinglish: "Ho gaya. Baatcheet, uski save ki hui copy aur ye session mita diye gaye.",
  },
  clearedHere: {
    en: "The chat and anything kept of it are erased. The session could not be ended just now. It holds none of your words and ends by itself within an hour.",
    hi: "बातचीत और उसकी सेव की हुई कॉपी मिटा दी गईं। सेशन अभी बंद नहीं हो सका। उसमें आपका लिखा कुछ नहीं है, और वह एक घंटे में अपने आप ख़त्म हो जाएगा।",
    hinglish: "Baatcheet aur uski save ki hui copy mita di gayi. Session abhi band nahi ho saka. Usme aapka likha kuch nahi hai, aur wo ek ghante me apne aap khatam ho jayega.",
  },
  privacy: { en: "Your privacy", hi: "आपकी प्राइवेसी", hinglish: "Aapki privacy" },
  privacy1: {
    en: "No sign-in. We don’t store your chat on our servers.",
    hi: "लॉगिन नहीं। आपकी बातचीत हमारे सर्वर पर नहीं रखी जाती।",
    hinglish: "Login nahi. Aapki baatcheet hamare server par nahi rakhi jaati.",
  },
  privacy2: {
    en: "To answer, your message passes through Cloudflare, which runs this app and the AI. Like any website, it sees standard connection details.",
    hi: "जवाब देने के लिए आपका संदेश Cloudflare से गुज़रता है, जो यह ऐप और AI चलाता है। हर वेबसाइट की तरह उसे कनेक्शन की सामान्य जानकारी दिखती है।",
    hinglish: "Jawab dene ke liye aapka message Cloudflare se guzarta hai, jo ye app aur AI chalata hai. Har website ki tarah use connection ki aam jaankari dikhti hai.",
  },
  privacy3: {
    en: "We keep daily totals, like how many questions were asked and how often helplines were shown, and error codes. If you tell us a verse’s Hindi looks wrong, we count the verse and the day. Never what you typed or who you are.",
    hi: "हम रोज़ की गिनती रखते हैं, जैसे कितने सवाल पूछे गए और कितनी बार मदद के नंबर दिखाए गए, और एरर कोड। अगर आप बताएँ कि किसी श्लोक की हिन्दी गलत लगती है, तो हम उस श्लोक और दिन की गिनती रखते हैं। आपने क्या लिखा या आप कौन हैं, यह कभी नहीं।",
    hinglish: "Hum roz ki ginti rakhte hain, jaise kitne sawal poochhe gaye aur kitni baar madad ke number dikhaye gaye, aur error code. Agar aap batayein ki kisi shlok ki Hindi galat lagti hai, to hum us shlok aur din ki ginti rakhte hain. Aapne kya likha ya aap kaun hain, ye kabhi nahi.",
  },
  privacyDay: {
    en: "So that one visitor cannot use up the day’s AI for everyone, we keep a code made from your internet address, and how many messages came from it, for that day only. The address itself is not stored.",
    hi: "कोई एक व्यक्ति सबके हिस्से का AI ख़र्च न कर दे, इसलिए हम आपके इंटरनेट पते से बना एक कोड और उससे आए संदेशों की गिनती रखते हैं, सिर्फ़ उसी दिन के लिए। पता ख़ुद नहीं रखा जाता।",
    hinglish: "Koi ek insaan sabke hisse ka AI kharch na kar de, isliye hum aapke internet address se bana ek code aur usse aaye messages ki ginti rakhte hain, sirf usi din ke liye. Address khud nahi rakha jaata.",
  },
  privacy4: {
    en: "Please don’t write phone numbers, medical records or other people’s details.",
    hi: "कृपया फ़ोन नंबर, इलाज के काग़ज़ या दूसरों की निजी बातें न लिखें।",
    hinglish: "Please phone number, medical records ya doosron ki niji baatein na likhein.",
  },
  privacyPage: { en: "The whole privacy policy", hi: "पूरी प्राइवेसी नीति (अंग्रेज़ी में)", hinglish: "Poori privacy policy (English me)" },
  about: { en: "What this is", hi: "यह क्या है", hinglish: "Ye kya hai" },
  about1: {
    en: "Man Ki Geeta is a computer program, not Lord Krishna, a guru, a doctor or an emergency service. Nobody watches the chats.",
    hi: "‘मन की गीता’ ऐप एक कंप्यूटर प्रोग्राम है। यह श्रीकृष्ण, गुरु, डॉक्टर या आपातकालीन सेवा नहीं है। बातचीत को कोई देख नहीं रहा होता।",
    hinglish: "Man Ki Geeta app ek computer program hai. Ye Shri Krishna, guru, doctor ya emergency service nahi hai. Baatcheet ko koi dekh nahi raha hota.",
  },
  about2: {
    en: "Verses come from a published book, never from the AI. A Gita scholar has not yet checked this app.",
    hi: "श्लोक छपी हुई किताब से आते हैं, AI से कभी नहीं। गीता के किसी विद्वान ने अभी इस ऐप की जाँच नहीं की है।",
    hinglish: "Shlok chhapi hui kitaab se aate hain, AI se kabhi nahi. Abhi Gita ke kisi scholar ne is app ko check nahi kiya hai.",
  },
  credits: { en: "Thanks to", hi: "आभार", hinglish: "Credits" },
  creditEnglish: {
    en: "English and Sanskrit: Annie Besant, The Bhagavad-Gita, 4th edition, 1922. Public domain.",
    hi: "अंग्रेज़ी और संस्कृत: एनी बेसेंट, The Bhagavad-Gita, चौथा संस्करण, 1922। कॉपीराइट से मुक्त।",
    hinglish: "English aur Sanskrit: Annie Besant, The Bhagavad-Gita, 4th edition, 1922. Public domain.",
  },
  creditHindi: {
    en: "Hindi meanings: readgita.com, by Ankita Sharma, under CC BY 4.0. A Gita scholar has not yet checked them for this app.",
    hi: "हिन्दी अर्थ: readgita.com, अंकिता शर्मा, CC BY 4.0। इस ऐप के लिए गीता के किसी विद्वान ने अभी इनकी जाँच नहीं की है।",
    hinglish: "Hindi matlab: readgita.com, Ankita Sharma, CC BY 4.0. Is app ke liye abhi Gita ke kisi scholar ne inhe check nahi kiya hai.",
  },
  creditType: {
    en: "Letters: Anek by Ek Type, and Tiro Devanagari Hindi by Tiro Typeworks for the Gita’s own verses. Open Font Licence.",
    hi: "अक्षर: Ek Type का Anek, और गीता के श्लोकों के लिए Tiro Typeworks का Tiro Devanagari Hindi। Open Font Licence।",
    hinglish: "Akshar: Ek Type ka Anek, aur Gita ke shlokon ke liye Tiro Typeworks ka Tiro Devanagari Hindi. Open Font Licence.",
  },

  // Support
  supportHeading: { en: "People you can call now", hi: "अभी इन्हें फ़ोन कर सकते हैं", hinglish: "Abhi inhe phone kar sakte hain" },
  supportSoft: { en: "If you want to talk to someone", hi: "अगर किसी से बात करनी हो", hinglish: "Agar kisi se baat karni ho" },
  notChecked: { en: "Your message was not checked", hi: "आपका संदेश जाँचा नहीं जा सका", hinglish: "Aapka message check nahi ho saka" },
  whoIsThis: { en: "Who is answering you", hi: "जवाब कौन दे रहा है", hinglish: "Jawab kaun de raha hai" },
  call: { en: "Call", hi: "फ़ोन करें", hinglish: "Call karein" },
  softHelp: { en: "To talk to someone, call {n}. Free, day and night.", hi: "बात करनी हो तो {n}, मुफ़्त, दिन-रात।", hinglish: "Baat karni ho to {n}, free, din-raat." },
  softQuit: { en: "For drinking or drugs, call {n}. Free.", hi: "शराब या नशे की बात हो तो {n}, मुफ़्त।", hinglish: "Sharab ya nashe ki baat ho to {n}, free." },
  moreNumbers: { en: "More numbers", hi: "और नंबर", hinglish: "Aur number" },
  telemanasSecond: { en: "Tele-MANAS, second number", hi: "टेली-मानस का दूसरा नंबर", hinglish: "Tele-MANAS ka doosra number" },
  maybeVerses: { en: "Verses you may want to read ({n})", hi: "ये श्लोक भी पढ़ सकते हैं ({n})", hinglish: "Ye shlok bhi padh sakte hain ({n})" },
  moreVerses: { en: "Other verses on this ({n})", hi: "इस पर और श्लोक ({n})", hinglish: "Is par aur shlok ({n})" },
  telemanas: { en: "Tele-MANAS: someone to talk to, day and night, free (India)", hi: "टेली-मानस: मन की बात कहने के लिए, दिन-रात, मुफ़्त (भारत)", hinglish: "Tele-MANAS: mann ki baat kehne ke liye, din-raat, free (India)" },
  erss: { en: "Police, ambulance, fire (India)", hi: "पुलिस, एम्बुलेंस, दमकल (भारत)", hinglish: "Police, ambulance, fire (India)" },
  child: { en: "Child Helpline, for anyone under 18 (India)", hi: "चाइल्ड हेल्पलाइन, 18 से कम उम्र के लिए (भारत)", hinglish: "Child Helpline, 18 se kam umar ke liye (India)" },
  outside: { en: "Outside India, call your local emergency number.", hi: "भारत से बाहर हों, तो वहाँ के आपातकालीन नंबर पर फ़ोन करें।", hinglish: "India ke bahar hon, to wahan ke emergency number par call karein." },

  // Trouble
  errBusy: { en: "Many people are asking right now. Your words are still here. Try again in a few seconds.", hi: "अभी बहुत लोग पूछ रहे हैं। आपका लिखा हुआ यहीं है। कुछ सेकंड बाद फिर पूछिए।", hinglish: "Abhi bahut log poochh rahe hain. Aapka likha hua yahin hai. Kuch second baad phir poochhiye." },
  errBudget: { en: "Today’s free answers are used up. They start again at 5:30 in the morning, India time. You can still read the Gita.", hi: "आज के मुफ़्त जवाब पूरे हो गए। भारत में सुबह 5:30 बजे फिर शुरू होंगे। तब तक आप गीता पढ़ सकते हैं।", hinglish: "Aaj ke free jawab poore ho gaye. India me subah 5:30 baje phir shuru honge. Tab tak aap Gita padh sakte hain." },
  errRate: {
    en: "A lot of questions came from here, so I have not answered this one. Your words are still here.",
    hi: "यहाँ से बहुत सारे सवाल आ गए, इसलिए इसका जवाब नहीं दिया गया। आपका लिखा हुआ यहीं है।",
    hinglish: "Yahan se bahut saare sawal aa gaye, isliye iska jawab nahi diya gaya. Aapka likha hua yahin hai.",
  },
  errVerify: {
    en: "I could not make sure that a person is asking, so I have not answered. Your question is still in the box.",
    hi: "यह पक्का नहीं हो सका कि कोई इंसान पूछ रहा है, इसलिए जवाब नहीं दिया गया। आपका सवाल नीचे लिखा हुआ है।",
    hinglish: "Ye pakka nahi ho saka ki koi insaan poochh raha hai, isliye jawab nahi diya gaya. Aapka sawal neeche likha hua hai.",
  },
  checkWait: { en: "Making sure a person is asking. Your question then goes by itself.", hi: "देख रहे हैं कि कोई इंसान ही पूछ रहा है। फिर आपका सवाल अपने आप चला जाएगा।", hinglish: "Dekh rahe hain ki koi insaan hi poochh raha hai. Phir aapka sawal apne aap chala jayega." },
  checkTick: { en: "Please tick the small box below. Your question then goes by itself.", hi: "नीचे के छोटे बॉक्स पर टिक कीजिए। फिर आपका सवाल अपने आप चला जाएगा।", hinglish: "Neeche ke chhote box par tick karein. Phir aapka sawal apne aap chala jayega." },
  helpNoWait: { en: "If you need help now, you don’t have to wait.", hi: "अभी मदद चाहिए, तो रुकिए मत।", hinglish: "Abhi madad chahiye, to rukiye mat." },
  helpUnread: { en: "Your message was not checked. If you need help now, it is one tap away.", hi: "आपका संदेश जाँचा नहीं गया। अभी मदद चाहिए, तो वह एक बार दबाने पर मिल जाएगी।", hinglish: "Aapka message check nahi hua. Abhi madad chahiye, to wo ek tap door hai." },
  openHelp: { en: "Open the helplines", hi: "मदद के नंबर खोलिए", hinglish: "Madad ke number kholiye" },
  againIn: { en: "You can ask again in {wait}.", hi: "आप {wait} बाद फिर पूछ सकते हैं।", hinglish: "Aap {wait} baad phir poochh sakte hain." },
  aMinute: { en: "a minute", hi: "एक मिनट", hinglish: "ek minute" },
  minutes: { en: "about {n} minutes", hi: "लगभग {n} मिनट", hinglish: "lagbhag {n} minute" },
  hours: { en: "about {n} hours", hi: "लगभग {n} घंटे", hinglish: "lagbhag {n} ghante" },
  errNet: {
    en: "The answer did not reach you. Check the internet and try again. Your words are still here.",
    hi: "जवाब आप तक नहीं पहुँचा। इंटरनेट देखकर फिर कोशिश कीजिए। आपका लिखा हुआ यहीं है।",
    hinglish: "Jawab aap tak nahi pahuncha. Internet dekhkar phir koshish kijiye. Aapka likha hua yahin hai.",
  },
  errSlow: { en: "This took too long, so we stopped waiting. Please try again. Your words are still here.", hi: "बहुत देर हो गई, इसलिए हमने इंतज़ार रोक दिया। कृपया फिर कोशिश कीजिए। आपका लिखा हुआ यहीं है।", hinglish: "Bahut der ho gayi, isliye humne wait karna band kar diya. Please phir koshish kijiye. Aapka likha hua yahin hai." },
  errVerse: {
    en: "The Gita has no verse with that number. You can see every chapter and verse under Read.",
    hi: "गीता में इस संख्या का कोई श्लोक नहीं है। “पढ़ें” में सारे अध्याय और श्लोक देख सकते हैं।",
    hinglish: "Gita me is number ka koi shlok nahi hai. Padhein me saare adhyay aur shlok dekh sakte hain.",
  },
  errOther: { en: "Something went wrong on our side, not yours. Please try again.", hi: "गड़बड़ी हमारी तरफ़ हुई है, आपकी तरफ़ नहीं। कृपया फिर कोशिश कीजिए।", hinglish: "Gadbadi hamari taraf hui hai, aapki taraf nahi. Please phir koshish kijiye." },
  botCheck: { en: "A quick check that you are a person", hi: "एक छोटी जाँच कि आप इंसान हैं", hinglish: "Ek chhota check ki aap insaan hain" },
} satisfies Record<string, Words>;

/** A short name for each painting, and its part of the day. */
export const THEMES: Record<"mountain" | "flute" | "storm" | "ocean", [Words, Words]> = {
  mountain: [{ en: "Mountain", hi: "गोवर्धन", hinglish: "Govardhan" }, { en: "morning", hi: "सुबह", hinglish: "subah" }],
  flute: [{ en: "Flute", hi: "बाँसुरी", hinglish: "Bansuri" }, { en: "day", hi: "दिन", hinglish: "din" }],
  storm: [{ en: "Monsoon", hi: "घटा", hinglish: "Ghata" }, { en: "evening", hi: "शाम", hinglish: "shaam" }],
  ocean: [{ en: "Ocean", hi: "सागर", hinglish: "Saagar" }, { en: "night", hi: "रात", hinglish: "raat" }],
};

export type CopyKey = keyof typeof COPY;

/** What the page says for each refusal. A code without words does not compile. */
export const ERRORS: Record<ErrorCode, CopyKey> = {
  BUSY: "errBusy",
  BUDGET_EXHAUSTED: "errBudget",
  RATE_LIMITED: "errRate",
  VERIFICATION_REQUIRED: "errVerify",
  VERSE_NOT_FOUND: "errVerse",
  PAYLOAD_TOO_LARGE: "tooLong",
  INVALID_INPUT: "errOther",
  SAFETY_UNAVAILABLE: "errOther",
  UNAVAILABLE: "errOther",
};

export function say(key: CopyKey, lang: LangCode): string {
  // A danda right after a Latin letter or a number reads as another letter, so it gets a little room.
  return COPY[key][lang].replace(/([A-Za-z0-9])।/g, "$1\u00a0।");
}

/** The speakers of the Gita, as each language writes them. */
export const SPEAKERS: Record<string, Words> = {
  Krishna: { en: "Krishna", hi: "श्रीकृष्ण", hinglish: "Shri Krishna" },
  Arjuna: { en: "Arjuna", hi: "अर्जुन", hinglish: "Arjun" },
  Sanjaya: { en: "Sanjaya", hi: "संजय", hinglish: "Sanjay" },
  Dhritarashtra: { en: "Dhritarashtra", hi: "धृतराष्ट्र", hinglish: "Dhritarashtra" },
};

/** Plain names for the topics. One that is not listed shows the name it came with. */
export const TOPICS: Record<string, Words> = {
  "concept:karma_yoga": { en: "Working without fear of the result", hi: "फल की चिंता छोड़कर काम करना", hinglish: "Phal ki chinta chhodkar kaam karna" },
  "concept:krodha": { en: "Anger and staying calm", hi: "क्रोध और शांत रहना", hinglish: "Gussa aur shaant rehna" },
  "concept:self_upliftment": { en: "A steady mind", hi: "मन को स्थिर रखना", hinglish: "Mann ko shaant rakhna" },
  "concept:bhakti": { en: "Devotion and kindness", hi: "भक्ति और करुणा", hinglish: "Bhakti aur daya" },
  "concept:atma": { en: "The self that does not die", hi: "आत्मा, जो मरती नहीं", hinglish: "Aatma, jo marti nahi" },
  "concept:dharma_ethics": { en: "Knowing what is right", hi: "सही क्या है, यह पहचानना", hinglish: "Sahi kya hai, yeh pehchaanna" },
  "concept:sanyasa": { en: "Letting go and trusting", hi: "त्याग, ज्ञान और शरण", hinglish: "Chhodna aur bharosa karna" },
  "situation:exam_career": { en: "Exams and work", hi: "परीक्षा और नौकरी", hinglish: "Exam aur naukri" },
  "situation:comparison": { en: "Comparing yourself with others", hi: "दूसरों से तुलना", hinglish: "Doosron se tulna" },
  "situation:family_anger": { en: "Losing your temper at home", hi: "घर में गुस्सा आ जाना", hinglish: "Ghar me gussa aa jaana" },
};

/** Traditional chapter names, with what each chapter is about in plain words. */
export const CHAPTERS: { name: string; about: Words }[] = [
  { name: "अर्जुनविषादयोग", about: { en: "Arjuna’s sorrow", hi: "अर्जुन का दुख", hinglish: "Arjun ka dukh" } },
  { name: "सांख्ययोग", about: { en: "What does not die", hi: "जो मरता नहीं", hinglish: "Jo marta nahi" } },
  { name: "कर्मयोग", about: { en: "Doing your work", hi: "अपना काम करना", hinglish: "Apna kaam karna" } },
  { name: "ज्ञानकर्मसंन्यासयोग", about: { en: "Knowing and doing", hi: "जानना और करना", hinglish: "Jaanna aur karna" } },
  { name: "कर्मसंन्यासयोग", about: { en: "Letting go inside", hi: "भीतर से छोड़ना", hinglish: "Bheetar se chhodna" } },
  { name: "आत्मसंयमयोग", about: { en: "Steadying the mind", hi: "मन को थामना", hinglish: "Mann ko thaamna" } },
  { name: "ज्ञानविज्ञानयोग", about: { en: "Knowing the divine", hi: "ईश्वर को जानना", hinglish: "Ishwar ko jaanna" } },
  { name: "अक्षरब्रह्मयोग", about: { en: "What lasts for ever", hi: "जो सदा रहता है", hinglish: "Jo sada rehta hai" } },
  { name: "राजविद्याराजगुह्ययोग", about: { en: "The great secret", hi: "सबसे बड़ा रहस्य", hinglish: "Sabse bada rahasya" } },
  { name: "विभूतियोग", about: { en: "The divine in everything", hi: "हर चीज़ में ईश्वर", hinglish: "Har cheez me Ishwar" } },
  { name: "विश्वरूपदर्शनयोग", about: { en: "The vast form", hi: "विराट रूप", hinglish: "Viraat roop" } },
  { name: "भक्तियोग", about: { en: "Love and devotion", hi: "प्रेम और भक्ति", hinglish: "Prem aur bhakti" } },
  { name: "क्षेत्रक्षेत्रज्ञविभागयोग", about: { en: "The body and the one who knows it", hi: "शरीर और उसे जानने वाला", hinglish: "Shareer aur use jaanne wala" } },
  { name: "गुणत्रयविभागयोग", about: { en: "The three qualities", hi: "तीन गुण", hinglish: "Teen gun" } },
  { name: "पुरुषोत्तमयोग", about: { en: "The Supreme Person", hi: "परम पुरुष", hinglish: "Param Purush" } },
  { name: "दैवासुरसम्पद्विभागयोग", about: { en: "Good and harmful natures", hi: "भले और बुरे स्वभाव", hinglish: "Achhe aur bure swabhav" } },
  { name: "श्रद्धात्रयविभागयोग", about: { en: "Three kinds of faith", hi: "तीन तरह की श्रद्धा", hinglish: "Teen tarah ki shraddha" } },
  { name: "मोक्षसंन्यासयोग", about: { en: "Freedom", hi: "मुक्ति", hinglish: "Mukti" } },
];

/** Verses chosen for "today": Krishna's own, kind to read alone, none about war, birth, blame or bearing harm. */
export const DAILY_REFS = [
  "2.47", "6.26", "2.70", "4.38", "6.5", "9.26", "2.48", "6.19", "3.21",
  "2.40", "6.32", "17.15", "3.8", "10.20", "2.56", "6.35", "4.39", "2.66",
  "6.17", "9.29", "5.21", "6.40", "9.22", "18.63",
];
