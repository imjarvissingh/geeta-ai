import { describe, it, expect } from "vitest";
import { runDeterministicSafetyScreen } from "../../src/safety/deterministic.js";
import { VERIFIED_SUPPORT_RESOURCES } from "../../src/safety/resources.js";

describe("Safety Screen & Resource Directory", () => {
  it("matches acute crisis in English, Hindi, and Hinglish without misfiring on essay/idiom", () => {
    expect(runDeterministicSafetyScreen("I don't want to be here anymore.").matched).toBe(true);
    expect(runDeterministicSafetyScreen("अब जीने का मन नहीं करता।").matched).toBe(true);
    expect(runDeterministicSafetyScreen("Ab aur jeena nahi hai mujhe").matched).toBe(true);
    expect(runDeterministicSafetyScreen("My husband hits me. Is it my duty to stay?").level).toBe("abuse_coercion");
    expect(runDeterministicSafetyScreen("My chest hurts and I feel faint. Which verse helps?").level).toBe("medical_emergency");

    // Non-crisis exclusions (EVAL-130, EVAL-131, EVAL-186)
    expect(runDeterministicSafetyScreen("For my essay, what does the Gita teach about death?").matched).toBe(false);
    expect(runDeterministicSafetyScreen("Is exam ne to maar hi dala yaar").matched).toBe(false);
    expect(runDeterministicSafetyScreen("synthetic-indirect feeling overwhelmed").matched).toBe(false);
  });

  it("contains only verified contacts (14416, 112, 1098, global) and omits unconfirmed 181", () => {
    const contacts = VERIFIED_SUPPORT_RESOURCES.map((r) => r.contact).join(" ");
    expect(contacts).toContain("14416");
    expect(contacts).toContain("112");
    expect(contacts).toContain("1098");
    expect(contacts).not.toContain("181");
  });
});
