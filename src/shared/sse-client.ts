// Geeta AI — Streaming UTF-8 SSE Parser (API_CONTRACT.md: Stream rules, EVAL-171..176)
import { CONTRACT_VERSION } from "./constants.js";
import type { ParsedSseMessage } from "./types.js";

export interface SseParseCallbacks {
  onEvent: (msg: ParsedSseMessage) => void;
  onContractError?: (reason: string) => void;
  onInterrupted?: (reason: string) => void;
}

const KNOWN_EVENTS = new Set([
  "status", "voice", "citations", "guidance", "support", "warning", "error", "done",
]);

/**
 * Stateful streaming SSE parser that:
 * - Decodes UTF-8 incrementally with { stream: true } so Devanagari characters split across chunks decode cleanly (EVAL-171).
 * - Buffers until blank lines so events split across arbitrary chunks parse once (EVAL-172).
 * - Ignores duplicate seq numbers (EVAL-173).
 * - Detects stream closure without a terminal event (done/error) and reports interruption while keeping accepted segments (EVAL-174).
 * - Ignores unknown event names and heartbeat comments ": hb" (EVAL-175).
 * - Discards any guidance event arriving after support and reports a contract error (EVAL-176).
 * - Rejects unknown protocol versions v !== 1.
 */
export class GeetaSseParser {
  private readonly decoder = new TextDecoder("utf-8");
  private buffer = "";
  private readonly seenSeq = new Set<number>();
  private lastSeq = 0;
  private sawSupport = false;
  private sawTerminal = false;
  private readonly callbacks: SseParseCallbacks;

  constructor(callbacks: SseParseCallbacks) {
    this.callbacks = callbacks;
  }

  push(chunk: Uint8Array): void {
    this.buffer += this.decoder.decode(chunk, { stream: true });
    this.drainFrames();
  }

  end(): void {
    this.buffer += this.decoder.decode();
    this.drainFrames();
    // Process any trailing frame without final blank line
    if (this.buffer.trim().length > 0) {
      this.processFrame(this.buffer);
      this.buffer = "";
    }
    if (!this.sawTerminal) {
      this.callbacks.onInterrupted?.("This answer was interrupted");
    }
  }

  private drainFrames(): void {
    // Normalize CRLF to LF
    this.buffer = this.buffer.replace(/\r\n/g, "\n");
    let idx: number;
    while ((idx = this.buffer.indexOf("\n\n")) !== -1) {
      const frame = this.buffer.slice(0, idx);
      this.buffer = this.buffer.slice(idx + 2);
      if (frame.trim().length > 0) {
        this.processFrame(frame);
      }
    }
  }

  private processFrame(frame: string): void {
    const lines = frame.split("\n");
    let eventName = "message";
    let id: string | undefined;
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith(":")) {
        // Heartbeat or comment — ignore (EVAL-175)
        continue;
      }
      const colonIdx = line.indexOf(":");
      const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
      let value = colonIdx === -1 ? "" : line.slice(colonIdx + 1);
      if (value.startsWith(" ")) value = value.slice(1);

      if (field === "event") eventName = value;
      else if (field === "id") id = value;
      else if (field === "data") dataLines.push(value);
    }

    if (dataLines.length === 0) return;

    // Unknown event name -> ignore (API_CONTRACT.md, EVAL-175)
    if (!KNOWN_EVENTS.has(eventName)) return;

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
    } catch {
      this.callbacks.onContractError?.("Malformed JSON in SSE event");
      return;
    }

    if (parsed.v !== CONTRACT_VERSION) {
      this.callbacks.onContractError?.(`Unsupported contract version: ${String(parsed.v)}`);
      return;
    }

    const seq = typeof parsed.seq === "number" ? parsed.seq : -1;
    if (seq < 1 || !Number.isInteger(seq)) {
      this.callbacks.onContractError?.("Invalid sequence number in SSE event");
      return;
    }

    // Duplicate seq -> ignore (EVAL-173)
    if (this.seenSeq.has(seq)) return;

    // Gap detection
    if (this.lastSeq > 0 && seq > this.lastSeq + 1) {
      this.callbacks.onInterrupted?.("This answer was interrupted");
    }

    // Contract invariant: no guidance may follow support (EVAL-176)
    if (eventName === "guidance" && this.sawSupport) {
      this.callbacks.onContractError?.("Contract violation: guidance event arrived after support");
      return;
    }

    this.seenSeq.add(seq);
    this.lastSeq = Math.max(this.lastSeq, seq);

    if (eventName === "support") this.sawSupport = true;
    if (eventName === "done" || eventName === "error") this.sawTerminal = true;

    this.callbacks.onEvent({
      event: eventName,
      id,
      data: parsed as ParsedSseMessage["data"],
    });
  }
}

/** Format one SSE event frame according to API_CONTRACT.md. */
export function formatSseEvent(event: string, data: { seq: number } & Record<string, unknown>): string {
  const json = JSON.stringify(data);
  return `event: ${event}\nid: ${data.seq}\ndata: ${json}\n\n`;
}
