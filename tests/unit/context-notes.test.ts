import { describe, expect, it } from "vitest";
import { CONTEXT_NOTES, contextNoteFor } from "../../web/src/context-notes.js";
import { COPY } from "../../web/src/copy.js";

describe("Context notes for often-misread verses", () => {
  it("provides calm context in English, Hindi, and Hinglish for key sensitive verses", () => {
    for (const id of ["BG-02-31", "BG-03-35", "BG-04-13", "BG-09-32", "BG-11-32", "BG-18-41", "BG-18-47", "BG-18-66"]) {
      expect(contextNoteFor(id, "en")).toBeTruthy();
      expect(contextNoteFor(id, "hi")).toBeTruthy();
      expect(contextNoteFor(id, "hinglish")).toBeTruthy();
    }
    expect(contextNoteFor("BG-02-47", "en")).toBeNull();
  });

  it("explicitly marks context notes as editorial and not scholar-checked", () => {
    expect(COPY.contextUnchecked.en).toContain("No Gita scholar has checked it yet");
    expect(COPY.contextUnchecked.hi).toContain("विद्वान ने अभी इसकी जाँच नहीं की है");
    expect(COPY.contextUnchecked.hinglish).toContain("scholar ne ise check nahi kiya hai");
  });

  it("never claims scholar approval inside any context note", () => {
    for (const note of Object.values(CONTEXT_NOTES)) {
      for (const text of Object.values(note)) {
        expect(text.toLowerCase()).not.toContain("scholar-verified");
        expect(text.toLowerCase()).not.toContain("verified by scholars");
      }
    }
  });
});
