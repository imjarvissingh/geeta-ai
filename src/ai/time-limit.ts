// Geeta AI — Makes the stage time limits real (TRD-04, API_CONTRACT.md: Shared deadline).
// Workers AI may ignore an abort signal. This stops our waiting when the signal fires, and starts no call after it.
// The provider may still finish and bill the call, so the caller must treat its cost as unknown.
import type { AIProviderPort } from "./provider-port.js";

export function untilAborted<T>(start: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  if (signal?.aborted) return Promise.reject(new Error("ABORTED"));
  if (!signal) return start();
  return new Promise<T>((resolve, reject) => {
    const stop = () => reject(new Error("ABORTED"));
    signal.addEventListener("abort", stop, { once: true });
    start()
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", stop));
  });
}

export function withTimeLimits(ai: AIProviderPort): AIProviderPort {
  return {
    modelVersion: ai.modelVersion,
    assessSafety: (p) => untilAborted(() => ai.assessSafety(p), p.signal),
    readMatter: (message, signal) => untilAborted(() => ai.readMatter(message, signal), signal),
    embed: (text, signal) => untilAborted(() => ai.embed(text, signal), signal),
    sortForVoice: (p) => untilAborted(() => ai.sortForVoice(p), p.signal),
    pickForVoice: (p) => untilAborted(() => ai.pickForVoice(p), p.signal),
    generateGuidance: (p) => untilAborted(() => ai.generateGuidance(p), p.signal),
    validateSemantics: (p) => untilAborted(() => ai.validateSemantics(p), p.signal),
  };
}
