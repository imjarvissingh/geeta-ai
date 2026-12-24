/** The single place where chat bytes enter the response. Enforces docs/API_CONTRACT.md "Stream rules" at run time. */
import { API_VERSION, EVENTS, type EventFields, type EventName } from "../../contracts/api.ts";
import { LIMITS } from "../../contracts/limits.ts";

const accepted = new WeakSet<object>();
export interface AcceptedSegment {
  readonly payload: EventFields<"guidance">;
}
/** Only the validation step calls this. The gate refuses any object that did not come from here. */
export function accept(payload: EventFields<"guidance">): AcceptedSegment {
  const segment = Object.freeze({ payload: Object.freeze(EVENTS.guidance.parse(payload)) });
  accepted.add(segment);
  return segment;
}

export class SseGate {
  #seq = 0;
  #ended = false;
  #cited = false;
  #support = false;
  #guidance = 0;
  readonly #requestId: string;
  readonly #write: (chunk: string) => Promise<void>;
  constructor(requestId: string, write: (chunk: string) => Promise<void>) {
    this.#requestId = requestId;
    this.#write = write;
  }
  get ended() {
    return this.#ended;
  }
  get cited() {
    return this.#cited;
  }
  get guidanceSent() {
    return this.#guidance > 0;
  }

  async send<E extends Exclude<EventName, "guidance">>(name: E, fields: EventFields<E>) {
    if ((name as string) === "guidance") throw new Error("GATE_UNVALIDATED");
    if (this.#ended) throw new Error("GATE_AFTER_TERMINAL");
    if (name === "citations" && (this.#cited || this.#support)) throw new Error("GATE_ORDER");
    if (name === "support" && (this.#support || this.#guidance)) throw new Error("GATE_ORDER");
    await this.#emit(name, fields);
    if (name === "citations") this.#cited = true;
    if (name === "support") this.#support = true;
  }
  async guidance(segment: AcceptedSegment) {
    if (!accepted.has(segment)) throw new Error("GATE_UNVALIDATED");
    if (this.#ended) throw new Error("GATE_AFTER_TERMINAL");
    if (!this.#cited || this.#support || this.#guidance >= LIMITS.segments) throw new Error("GATE_ORDER");
    this.#guidance++;
    await this.#emit("guidance", segment.payload);
  }
  async #emit(name: EventName, fields: unknown) {
    const data = EVENTS[name].parse(fields);
    if (name === "done" || name === "error") this.#ended = true;
    const seq = ++this.#seq;
    const json = JSON.stringify({ v: API_VERSION, request_id: this.#requestId, seq, ...data });
    await this.#write(`event: ${name}\nid: ${seq}\ndata: ${json}\n\n`);
  }
  async heartbeat() {
    if (!this.#ended) await this.#write(": hb\n\n");
  }
}
