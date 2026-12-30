import type { CorpusRepository } from "./corpus-repo.js";

// Editorial questions, never presented as verse text. Pending scholar review.
const steps = [
  { ref: "6.34", prompt: {
    en: "Why does Arjuna compare the mind to the wind?",
    hi: "अर्जुन मन की तुलना हवा से क्यों करते हैं?",
    hinglish: "Arjun mann ko hawa jaisa kyun kehte hain?",
  } },
  { ref: "6.35", prompt: {
    en: "What difficulty does Krishna acknowledge? What two things does he suggest?",
    hi: "कृष्ण किस कठिनाई को मानते हैं? वे कौन से दो उपाय बताते हैं?",
    hinglish: "Krishna kis mushkil ko maante hain? Woh kaun se do upay batate hain?",
  } },
  { ref: "6.26", prompt: {
    en: "What does practice look like each time attention wanders?",
    hi: "हर बार मन भटकने पर अभ्यास कैसे करें?",
    hinglish: "Har baar mann bhatke toh practice kaise karein?",
  } },
  { ref: "6.17", prompt: {
    en: "Which part of your daily routine could be more regular?",
    hi: "आप अपनी दिनचर्या में किस चीज़ को और नियमित कर सकते हैं?",
    hinglish: "Apne routine mein kya aur regular kar sakte hain?",
  } },
];

export async function restlessMind(corpus: CorpusRepository) {
  const chapter = await corpus.listChapterVerses(6);
  return steps.map(({ ref, prompt }) => {
    const verse = chapter.find(v => v.ref === ref);
    if (!verse?.translations[0]?.attribution) throw new Error("INCOMPLETE_READING");
    return { prompt, verse };
  });
}
