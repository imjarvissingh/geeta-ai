import { add, button, byId, el, reading } from "./dom.js";

// UXR-06. These words are part of the interface, separate from the answer.
// The reader can edit the question or leave it here. Only Submit sends it.
const ideas = {
  en: ["One step for today", "Think of one choice you face today. What part is in your hands?", "Can you give me an everyday example of this verse?"],
  hi: ["आज का एक कदम", "आज के किसी एक फ़ैसले के बारे में सोचिए। उसमें क्या आपके हाथ में है?", "इस श्लोक को रोज़मर्रा की किसी मिसाल से समझाएँगे?"],
  hinglish: ["Aaj ka ek kadam", "Aaj ke kisi ek faisle ke baare mein sochiye. Usmein kya aapke haath mein hai?", "Is shlok ko roz ki zindagi ki kisi misaal se samjhayenge?"],
} as const;

export function reflection(): HTMLElement {
  const box = el("aside", "reflection");
  const [title, step, question] = ideas[reading.lang];
  const follow = button("btn", question, () => {
    const draft = byId<HTMLTextAreaElement>("chat-input");
    if (!draft.value.trim()) {
      draft.value = question;
      draft.dispatchEvent?.(new Event("input", { bubbles: true }));
    }
    draft.focus();
  });
  add(box, el("h3", "", title), el("p", "", step), follow);
  return box;
}
