/** docs/COST_MODEL.md. All amounts are integer milli-Neurons. */
import { byteLength } from "../../contracts/limits.ts";
import type { CostProfile, CostProfiles, Purpose, Usage, VerifiedProfiles } from "../ports.ts";

export const CAPS = { guided: 8_000_000, safety: 1_000_000 };

/** null when any field is unknown or impossible, which keeps chat disabled. */
export function verifyProfiles(profiles: CostProfiles | null): VerifiedProfiles | null {
  if (!profiles) return null;
  const complete = Object.values(profiles).every(
    (p) =>
      Object.values(p).every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0) &&
      (p.inputRate ?? 0) > 0 &&
      (p.safetyMargin ?? 0) >= 1,
  );
  return complete ? (profiles as VerifiedProfiles) : null;
}

/** Upper estimate for one call: one token per byte (provisional), full output, minimum charge, margin. */
export function callBound(profile: CostProfile, inputBytes: number): number {
  const raw =
    ((inputBytes + profile.overheadTokens) * profile.inputRate + profile.maxBillableOutputTokens * profile.outputRate) /
    1000;
  return Math.max(1, Math.ceil(Math.max(raw, profile.minimumMilliNeurons) * profile.safetyMargin));
}
export const requestBound = (profiles: VerifiedProfiles, purpose: Purpose, body: string) =>
  callBound(profiles[purpose], byteLength(body));

/** Adds up one turn's provider reports. A started call without a usable report makes the total unknown. */
export class Tally {
  #known = 0;
  #missing = 0;
  started() {
    this.#missing++;
  }
  /** Zero is not a usable report. */
  reported(usage: Usage | null) {
    if (!usage || !Number.isFinite(usage.milliNeurons) || usage.milliNeurons <= 0) return;
    this.#missing--;
    this.#known += Math.ceil(usage.milliNeurons);
  }
  /** Cumulative total, or null. A known part already above the reservation is reported, so an overage is seen. */
  total(reserved: number): number | null {
    return (this.#missing === 0 && this.#known > 0) || this.#known > reserved ? this.#known : null;
  }
}
