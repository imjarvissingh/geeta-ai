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
  "BG-16-13": ARROGANT_PERSON,
  "BG-16-14": ARROGANT_PERSON,
  "BG-16-15": ARROGANT_PERSON,
};
for (let verse = 3; verse <= 11; verse++) NOTES[`BG-01-${String(verse).padStart(2, "0")}`] = DURYODHANA;

export function quoteNoteFor(verseId: string): QuoteNote | null {
  return NOTES[verseId] ?? null;
}
