// Editorial context notes for verses that are often quoted out of context or read differently across traditions.
// Never claims scholar review; keeps tone plain, calm, and non-prescriptive.
import type { LangCode } from "../../src/shared/types.js";

type Words = Record<LangCode, string>;

export const CONTEXT_NOTES: Record<string, Words> = {
  "BG-02-31": {
    en: "Spoken to Arjuna as a warrior standing at the start of a civil war, where his reluctance was about fighting his own kin. Readers today differ on whether this speaks only to that battlefield role or to fulfilling civic duty without cruelty.",
    hi: "यह बात युद्ध के मैदान में खड़े क्षत्रिय अर्जुन से कही गई है, जो अपने ही परिजनों से लड़ने में हिचकिचा रहे थे। आज के पाठक इसे अलग-अलग तरह से समझते हैं—कुछ इसे केवल उस प्रसंग की बात मानते हैं, और कुछ इसे बिना क्रूरता अपना कर्तव्य निभाने के संदर्भ में देखते हैं।",
    hinglish: "Ye baat yuddh ke maidan me khade Arjun se kahi gayi hai, jo apne hi parivar se ladne me hichkicha rahe the. Aaj ke readers ise alag-alag tarah se samajhte hain—kuch ise sirf us yuddh ka context maante hain, aur kuch ise bina kroorta apni zimmedari nibhane se jodte hain.",
  },
  "BG-03-35": {
    en: "Traditions read 'svadharma' here in more than one way: some link it to one's social role in the epic's setting, while many modern teachers read it as one's own nature, conscience, and honest calling rather than imitating someone else.",
    hi: "परंपराओं में यहाँ 'स्वधर्म' के एक से अधिक अर्थ किए जाते हैं: कुछ आचार्य इसे उस काल की सामाजिक भूमिका से जोड़ते हैं, जबकि कई आधुनिक विचारक इसे दूसरों की नकल करने के बजाय अपने स्वभाव और ईमानदार कर्तव्य के रूप में पढ़ते हैं।",
    hinglish: "Traditions me yahan 'svadharma' ke ek se zyada matlab liye jaate hain: kuch ise us samay ke social role se jodte hain, jabki kai modern teachers ise doosron ki nakal karne ke bajay apne swabhav aur imandar kaam se jodte hain.",
  },
  "BG-04-13": {
    en: "This verse is one of the most debated in the Gita. It mentions qualities (guna) and actions (karma), not birth alone, yet historical commentators and modern readers disagree strongly on how it relates to caste.",
    hi: "यह गीता के सबसे अधिक चर्चित श्लोकों में से एक है। इसमें गुण और कर्म की बात की गई है, केवल जन्म की नहीं; फिर भी प्राचीन टीकाकारों और आधुनिक पाठकों में जाति व्यवस्था से इसके संबंध पर गहरे मतभेद हैं।",
    hinglish: "Ye Gita ke sabse zyada charchit shlokon me se ek hai. Isme gun aur karma ki baat hai, sirf janm ki nahi; phir bhi purane commentators aur aaj ke readers me caste ke saath iske rishte par alag-alag rai hai.",
  },
  "BG-09-32": {
    en: "This verse names social groups of its ancient setting to say that devotion is open to everyone. Many modern readers find the older phrasing uncomfortable, while traditional commentators emphasize its message of universal inclusion.",
    hi: "यह श्लोक अपने प्राचीन समय के सामाजिक वर्गों का नाम लेकर कहता है कि भक्ति का मार्ग सबके लिए खुला है। कई आधुनिक पाठकों को इसकी पुरानी शब्दावली असहज लगती है, जबकि पारंपरिक टीकाकार इसके सबको शामिल करने वाले भाव पर ज़ोर देते हैं।",
    hinglish: "Ye shlok apne purane samay ke social groups ka naam lekar kehta hai ki bhakti sabke liye khuli hai. Kai modern readers ko iski purani wording asahaj lagti hai, jabki traditional commentators iske sabko shaamil karne wale sandesh par zor dete hain.",
  },
  "BG-11-32": {
    en: "Often quoted out of context in modern history. In the Gita, this is part of Arjuna's overwhelming vision of cosmic time (Kala) during the Kurukshetra war, showing that human pride does not control the course of time.",
    hi: "आधुनिक इतिहास में यह पंक्ति अक्सर संदर्भ से हटकर उद्धृत की जाती है। गीता में यह कुरुक्षेत्र में अर्जुन को हुए विराट रूप और काल के दर्शन का हिस्सा है, जो दिखाता है कि समय की गति मनुष्य के अहंकार के वश में नहीं होती।",
    hinglish: "Modern history me ye line aksar context se hatkar quote ki jaati hai. Gita me ye Kurukshetra me Arjun ke viraat roop aur samay (Kaal) ke darshan ka hissa hai, jo dikhata hai ki waqt insaan ke ahankar ke kabu me nahi hota.",
  },
  "BG-18-41": {
    en: "Verses 18.41–48 describe four kinds of work linked to inner tendencies (svabhava). Commentators and readers differ on whether these lines describe flexible aptitudes or fixed social divisions of an earlier era.",
    hi: "अध्याय 18 के श्लोक 41 से 48 तक स्वभाव से जुड़े चार प्रकार के कर्मों का वर्णन है। टीकाकारों और पाठकों में इस बात पर मतभेद है कि यह लचीली प्रवृत्तियों का विवरण है या पुराने समय के तय सामाजिक विभाजन का।",
    hinglish: "Chapter 18 ke shlok 41 se 48 tak swabhav se jude chaar tarah ke kaam bataye gaye hain. Commentators aur readers me is par alag-alag vichar hain ki ye flexible tendencies ki baat hai ya purane samay ke fixed social roles ki.",
  },
  "BG-18-47": {
    en: "Read alongside 18.41–48, this verse encourages staying true to one's own honest work rather than forcing oneself into another's path. It is not a rule requiring anyone to stay in harmful or abusive work.",
    hi: "श्लोक 18.41–48 के साथ पढ़ने पर यह श्लोक दूसरों की नकल करने के बजाय अपने ईमानदार कर्म में टिके रहने की बात करता है। यह किसी को भी नुकसानदेह या अपमानजनक परिस्थिति में बने रहने का नियम नहीं है।",
    hinglish: "Shlok 18.41–48 ke saath padhne par ye shlok doosron ki nakal karne ke bajay apne imandar kaam me tike rehne ki baat karta hai. Ye kisi ko bhi nuksandeh ya abusive haalat me ruke rehne ka niyam nahi hai.",
  },
  "BG-18-66": {
    en: "One of the Gita's best-known closing verses. Different schools read 'letting go of all dharmas' differently—some as loving surrender in devotion, others as dropping rigid ego and anxiety after careful reflection (18.63).",
    hi: "यह गीता के सबसे प्रसिद्ध अंतिम श्लोकों में से एक है। अलग-अलग परंपराएँ 'सभी धर्मों को छोड़कर शरण में आने' के अलग अर्थ करती हैं—कुछ इसे प्रेमपूर्ण भक्ति-समर्पण मानती हैं, तो कुछ इसे विवेकपूर्ण विचार (18.63) के बाद अहंकार और चिंता छोड़ने के रूप में देखती हैं।",
    hinglish: "Ye Gita ke sabse famous aakhiri shlokon me se ek hai. Alag-alag schools ise alag tarah se padhte hain—kuch ise bhakti me samarpan maante hain, aur kuch ise soch-samajh kar (18.63) ahankar aur chinta chhodne ke roop me dekhte hain.",
  },
};

export function contextNoteFor(verseId: string, lang: LangCode): string | null {
  return CONTEXT_NOTES[verseId]?.[lang] ?? null;
}
