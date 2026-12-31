// Plain-text sharing for WhatsApp, SMS, and messaging apps: carries only the Gita's own verse and meaning, never AI text.
export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

export async function shareVerseText(title: string, text: string): Promise<ShareOutcome> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return "cancelled";
      // Fall through to clipboard if Web Share failed for another reason.
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      return "failed";
    }
  }
  return "failed";
}
