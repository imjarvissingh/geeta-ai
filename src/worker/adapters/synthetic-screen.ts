/**
 * LOCAL TEST SCREEN. Imported by local.ts and by tests, never by the release entry. It matches two neutral test words
 * and says nothing about real distress. A real screen needs reviewed terms (SFT-01).
 */
import type { SafetyScreen } from "../ports.ts";

export const syntheticScreen: SafetyScreen = {
  signals: (message) =>
    /synthetic-acute(?![\w-])|कृत्रिम-संकट/u.test(message.normalize("NFC").toLowerCase())
      ? { level: "acute", ruleIds: ["synthetic-1"] }
      : { level: "none", ruleIds: [] },
};
