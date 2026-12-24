/** One deadline for the whole request. docs/API_CONTRACT.md "Shared deadline". */
import type { CallContext, Clock, Result } from "../ports.ts";

export const TIMING = {
  whole: 40_000,
  keep: 1000, // for the final event and settlement
  safety: 4000,
  embedding: 2000,
  vector: 1000,
  generation: 20_000,
  validation: 8000,
  needForGeneration: 12_000,
  heartbeat: 2000, // provisional, FEAF-009
};
export type Timing = typeof TIMING;

export class Deadline {
  readonly #end: number;
  readonly #clock: Clock;
  readonly #keep: number;
  readonly #stop = new AbortController();
  readonly #timer: ReturnType<typeof setTimeout>;
  constructor(clock: Clock, timing: Timing) {
    this.#clock = clock;
    this.#keep = timing.keep;
    this.#end = clock.now() + timing.whole;
    this.#timer = setTimeout(() => this.#stop.abort(), timing.whole - timing.keep);
  }
  /** Fires on client disconnect or when only the kept time is left. */
  get signal() {
    return this.#stop.signal;
  }
  abort() {
    this.#stop.abort();
  }
  dispose() {
    clearTimeout(this.#timer);
  }
  remaining() {
    return Math.max(0, this.#end - this.#clock.now());
  }

  /**
   * Runs one provider call for at most `ceiling` ms. Returns when time is up even if the provider ignores the signal.
   * `late` receives a result that arrives after that, because its usage still has to be recorded.
   */
  async call<T>(
    requestId: string,
    ceiling: number,
    run: (ctx: CallContext) => Promise<Result<T>>,
    late?: (r: Result<T>) => void,
  ): Promise<Result<T>> {
    const timeoutMs = Math.min(ceiling, this.remaining() - this.#keep);
    // Neither case starts the call, so neither can cost anything.
    if (this.signal.aborted) return { ok: false, code: "CANCELLED", usage: null };
    if (timeoutMs <= 0) return { ok: false, code: "TIMEOUT", usage: null };
    const stage = new AbortController();
    const { promise, resolve } = Promise.withResolvers<Result<T>>();
    const end = (code: "TIMEOUT" | "CANCELLED") => {
      stage.abort();
      resolve({ ok: false, code, usage: null });
    };
    const cancel = () => end("CANCELLED");
    this.signal.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(() => end("TIMEOUT"), timeoutMs);
    const work = Promise.resolve()
      .then(() => run({ requestId, signal: stage.signal, timeoutMs }))
      .catch((): Result<T> => ({ ok: false, code: "UNAVAILABLE", usage: null }));
    work.then((r) => (stage.signal.aborted ? late?.(r) : resolve(r)));
    try {
      return await promise;
    } finally {
      clearTimeout(timer);
      this.signal.removeEventListener("abort", cancel);
    }
  }
}
