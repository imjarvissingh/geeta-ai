// The line about a doctor under an answer about an addiction: said once, with the warning wherever it may matter.
import { describe, expect, it } from "vitest";
import { doctorLine, namesADoctor, warnOfStoppingAtOnce } from "../../src/ai/doctor-line.js";
import { FIXED_REPLIES } from "../../src/shared/notices.js";

describe("The line about a doctor", () => {
  it.each(["gutka nahi chhoot raha", "Gutkha chhodna hai", "gutke ki lat", "tambaku ka nasha nahi chhoot raha", "I can't quit smoking", "cigarette kaise chhodu", "गुटखा नहीं छूट रहा", "सिगरेट की लत है", "बीड़ी छोड़नी है", "Mere bhai ko jue ki lat hai", "I can't stop betting on cricket", "satta khelna band nahi hota", "जुए की लत"])(
    "leaves the warning out where only tobacco or gambling is meant: %s", (m) => expect(warnOfStoppingAtOnce(m)).toBe(false));

  it.each(["sharab nahi chhoot rahi", "daaru aur gutka dono", "cigarette aur daru", "I smoke and drink every night", "smoking weed daily", "शराब छूट नहीं रही", "शराब और सिगरेट", "नशा नहीं छूटता", "nasha nahi chhoot raha", "ganja", "afeem ki lat", "neend ki goli ke bina nahi reh pata, cigarette bhi", "I am addicted to painkillers", "ye aadat nahi chhoot rahi", "drugs", "drinking and gambling", "गुटखा और भांग"])(
    "keeps it for alcohol, drugs, and whenever it is not clear: %s", (m) => expect(warnOfStoppingAtOnce(m)).toBe(true));

  it("remembers alcohol from earlier in the talk", () => {
    expect(warnOfStoppingAtOnce("aur gutka bhi", ["sharab nahi chhoot rahi"])).toBe(true);
    expect(warnOfStoppingAtOnce("gutka nahi chhoot raha", ["exam me fail ho gaya"])).toBe(false);
  });

  it("counts only a sentence that sends the reader to a doctor", () => {
    for (const yes of ["A doctor can help you with this.", "डॉक्टर से बात कीजिए।", "Ek doctor ya de-addiction centre madad de sakta hai.", "नशा मुक्ति केंद्र मदद कर सकता है।"]) expect([yes, namesADoctor([yes])]).toEqual([yes, true]);
    for (const no of ["Have you thought of a doctor?", "You don't need a doctor.", "You don’t need a doctor.", "Doctor ki zaroorat nahi hai.", "डॉक्टर की ज़रूरत नहीं है।", "Many people struggle with this."]) expect([no, namesADoctor([no])]).toEqual([no, false]);
  });

  it("says each part only where it is missing", () => {
    const [ask, warn] = [FIXED_REPLIES.ask_a_doctor.en, FIXED_REPLIES.not_all_at_once.en];
    const named = ["A doctor can help you with this."];
    expect(doctorLine("en", "I can't stop drinking", [], [])).toBe(`${ask} ${warn}`);
    expect(doctorLine("en", "I can't stop drinking", [], named)).toBe(warn);
    expect(doctorLine("en", "I can't quit smoking", [], [])).toBe(ask);
    expect(doctorLine("en", "I can't quit smoking", [], named)).toBeNull();
  });
});
