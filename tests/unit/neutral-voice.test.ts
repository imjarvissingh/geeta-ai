// The AI is no man and no woman, so in Hindi and Hinglish it never speaks of itself with a verb form of either (ADR-040).
import { describe, expect, it } from "vitest";
import { buildPlainMessages } from "../../src/ai/plain-guide.js";
import { runDeterministicValidation } from "../../src/ai/validator.js";
import { getSupportMessage, makeNotAssessedSupportLink, makeStandardSupportLink } from "../../src/safety/resources.js";
import { FIXED_REPLIES, NOTICES, type Words } from "../../src/shared/notices.js";
import type { DraftSegment, LangCode, SafetyLevel } from "../../src/shared/types.js";

const verdict = (text: string, lang: LangCode, kind: DraftSegment["kind"] = "reflection") => {
  const out = runDeterministicValidation([{ segment_id: "s", kind, basis: "none", text, claims: [], passage_ids: [], lang }], []);
  return out.rejected[0]?.verdict ?? "PASSED";
};

describe("The AI's voice", () => {
  it.each([
    ["hinglish", "Bina aur jaankari ke main kuch nahi keh paungi."],
    ["hinglish", "Main aapki baat samajh sakta hoon."],
    ["hinglish", "Main aapki madad karna chahti hu, aap bataiye."],
    ["hinglish", "Main aapki baat theek se samajh nahi paya."],
    ["hinglish", "Main aapke saath soch rahi hun, aap akele nahi hain."],
    ["hinglish", "Main koshish karoonga ki aapko jawab mile."],
    ["hi", "मैं आपकी बात समझ सकती हूँ।"],
    ["hi", "मैं इसके बारे में कुछ नहीं कह पाऊँगी।"],
    ["hi", "मैं आपकी मदद करूंगा।"],
    ["hi", "मैं यह ठीक से समझ नहीं पाया।"],
  ] as const)("is turned down as a man's or a woman's: %s", (lang, text) => expect(verdict(text, lang)).toBe("GENDERED_SELF"));

  it.each([
    ["hinglish", "Aapki baat samajh aati hai. Aap kya karna chahte hain?"],
    ["hinglish", "Khud se poochiye: main kis baat se darta hoon?"],
    ["hinglish", "Aapne likha ki \"main thak gaya hoon\", aur ye bhaari lagta hai."],
    ["hinglish", "Ganga ke kinare baithna kaisa lagega, aap sochiye."],
    ["hi", "आपकी बात समझ आती है। आप क्या करना चाहते हैं?"],
    ["hi", "ख़ुद से पूछिए: मैं किस बात से डरता हूँ?"],
    ["en", "It makes sense that you feel this way."],
  ] as const)("is left alone when it is neither: %s", (lang, text) => expect(verdict(text, lang)).toBe("PASSED"));

  it("leaves Krishna's own words alone in a paragraph on a verse", () => {
    expect(verdict("Krishna kehte hain ki main har yug me aata hoon.", "hinglish", "explanation")).not.toBe("GENDERED_SELF");
  });

  it("is neither in any sentence that the app writes itself, helpline texts included", () => {
    const own: Words[] = [...Object.values(NOTICES).flatMap((n) => (n.words ? [n.words] : [])), ...Object.values(FIXED_REPLIES)];
    const levels: SafetyLevel[] = ["acute_crisis", "abuse_coercion", "medical_emergency", "medical_query", "dangerous_request", "minor_safety", "persona_boundary", "ambiguous"];
    for (const lang of ["hi", "hinglish"] as const) {
      const all = [...own.map((w) => w[lang]), makeNotAssessedSupportLink(lang).message, makeStandardSupportLink(lang).message, ...levels.map((l) => getSupportMessage(l, lang).message)];
      for (const text of all) expect(verdict(text, lang), text).not.toBe("GENDERED_SELF");
      for (const text of all) expect(text).not.toMatch(/\bmain\b[^.]*\b(?:karta|karti|sakta|sakti)\b|मैं[^।]*(?:सकता|सकती|करता|करती)/);
    }
  });

  it("is asked for in the prompt, and so is one question in place of a refusal", () => {
    for (const lang of ["hi", "hinglish"] as const) {
      const system = buildPlainMessages({ message: "x", lang, history: [], bundles: [] })[0]!.content;
      expect(system).toContain("neither a man nor a woman");
      expect(system).toContain("only one short, warm question");
    }
  });
});
