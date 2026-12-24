import type { Lang } from "../contracts/api.ts";

/** docs/DATA_MODEL.md "Normalisation". For search and matching only; display text is never normalised. */
export const normalise = (s: string) =>
  s
    .normalize("NFC")
    .replace(/[\u200b-\u200d\u2060\ufeff]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** The search index's own token classes. NUL, punctuation and full-text operators are separators. */
export const words = (s: string) =>
  (normalise(s).match(/[\p{L}\p{N}\p{Co}\p{Mn}\p{Mc}]+/gu) ?? []).filter((w) => /[\p{L}\p{N}]/u.test(w));

const HINGLISH = new Set(
  "hai hain hoon hun kya kaise kyu kyon mujhe mera meri mere nahi nahin aur ko ka ki ke se mein batao dikhao karu karna raha rahi lagta gussa matlab".split(
    " ",
  ),
);
// ponytail: script plus a word count. Replace with a reviewed detector if FEA-05 shows wrong languages.
export function detectLang(message: string): Lang {
  if (/\p{Script=Devanagari}/u.test(message)) return "hi";
  return words(message).filter((w) => HINGLISH.has(w)).length >= 2 ? "hinglish" : "en";
}
