// Geeta AI — verses whose words belong to someone other than the named speaker.
// A verse card is often read alone, and there the frame that the chapter gives is missing.

export interface QuoteNote {
  en: string;
  hi: string;
  hinglish: string;
}

const DURYODHANA: QuoteNote = {
  en: "These are Duryodhana's words. Sanjaya is retelling them.",
  hi: "ये दुर्योधन के शब्द हैं, जिन्हें संजय सुना रहे हैं।",
  hinglish: "Ye Duryodhan ke shabd hain, jinhe Sanjay suna rahe hain.",
};
const ARROGANT_PERSON: QuoteNote = {
  en: "Krishna is quoting what an arrogant person thinks. He is not speaking about himself.",
  hi: "यहाँ श्रीकृष्ण एक घमंडी मनुष्य के विचार बता रहे हैं। वे अपने बारे में नहीं कह रहे।",
  hinglish: "Yahan Shri Krishna ek ghamandi insaan ke vichar bata rahe hain. Wo apne baare me nahi keh rahe.",
};

const NOTES: Record<string, QuoteNote> = {
  "BG-02-42": {
    en: "The words at the end belong to people Krishna disagrees with.",
    hi: "अंत के शब्द उन लोगों के हैं जिनसे श्रीकृष्ण सहमत नहीं हैं।",
    hinglish: "Ant ke shabd un logon ke hain jinse Shri Krishna sahmat nahi hain.",
  },
  "BG-03-10": {
    en: "The quoted words are those of Prajapati, the creator. Krishna is retelling them.",
    hi: "इसमें कहे गए शब्द प्रजापति के हैं, जिन्हें श्रीकृष्ण सुना रहे हैं।",
    hinglish: "Isme kahe gaye shabd Prajapati ke hain, jinhe Shri Krishna suna rahe hain.",
  },
  "BG-03-11": {
    en: "These are the words of Prajapati, the creator. Krishna is retelling them.",
    hi: "ये प्रजापति के शब्द हैं, जिन्हें श्रीकृष्ण सुना रहे हैं।",
    hinglish: "Ye Prajapati ke shabd hain, jinhe Shri Krishna suna rahe hain.",
  },
  "BG-03-12": {
    en: "The first part is the words of Prajapati, the creator, which Krishna is retelling.",
    hi: "पहला भाग प्रजापति के शब्द हैं, जिन्हें श्रीकृष्ण सुना रहे हैं।",
    hinglish: "Pehla hissa Prajapati ke shabd hain, jinhe Shri Krishna suna rahe hain.",
  },
  "BG-16-08": {
    en: "Krishna is repeating what other people say about the world. It is not his own view.",
    hi: "यहाँ श्रीकृष्ण संसार के बारे में दूसरे लोगों की बात बता रहे हैं। यह उनका अपना मत नहीं है।",
    hinglish: "Yahan Shri Krishna sansaar ke baare me doosre logon ki baat bata rahe hain. Ye unka apna mat nahi hai.",
  },
  "BG-16-13": ARROGANT_PERSON,
  "BG-16-14": ARROGANT_PERSON,
  "BG-16-15": ARROGANT_PERSON,
  "BG-18-03": {
    en: "Krishna is telling two views that others hold. His own answer comes in the next verses.",
    hi: "यहाँ श्रीकृष्ण दूसरों के दो मत बता रहे हैं। उनका अपना उत्तर अगले श्लोकों में है।",
    hinglish: "Yahan Shri Krishna doosron ke do mat bata rahe hain. Unka apna jawab agle shlokon me hai.",
  },
};
for (let verse = 3; verse <= 11; verse++) NOTES[`BG-01-${String(verse).padStart(2, "0")}`] = DURYODHANA;

export function quoteNoteFor(verseId: string): QuoteNote | null {
  return NOTES[verseId] ?? null;
}
