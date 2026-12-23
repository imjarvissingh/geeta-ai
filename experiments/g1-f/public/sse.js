// DISPOSABLE G1-F experiment code. Client side of the API_CONTRACT stream rules. Used by the browser and by Node tests.
const NAMES = new Set(["status", "citations", "guidance", "support", "warning", "error", "done"]);

/** Reads a byte stream and returns what a client may show. onEvent fires once per accepted event. */
export async function readStream(body, onEvent = () => {}) {
  const state = { events: [], state: "open", ignored: [] };
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const reader = body.getReader();
  let buffer = "";
  let last = 0;
  const stop = (why) => {
    state.state = why;
    reader.cancel().catch(() => {});
    return state;
  };
  while (true) {
    let chunk;
    try {
      const { value, done } = await reader.read();
      chunk = done ? decoder.decode() : decoder.decode(value, { stream: true });
      buffer += chunk;
      if (done) return stop("interrupted"); // no terminal event was seen
    } catch {
      return stop("interrupted");
    }
    if (buffer.length > 262144) return stop("interrupted");
    for (let m = /\r?\n\r?\n/.exec(buffer); m; m = /\r?\n\r?\n/.exec(buffer)) {
      const block = buffer.slice(0, m.index);
      buffer = buffer.slice(m.index + m[0].length);
      const fields = block.split(/\r?\n/).filter((l) => l && !l.startsWith(":"));
      if (!fields.length) continue; // heartbeat
      const get = (k) =>
        fields.filter((l) => l.startsWith(`${k}:`)).map((l) => l.slice(k.length + 1).replace(/^ /, ""));
      const name = get("event")[0] ?? "";
      let data;
      try {
        data = JSON.parse(get("data").join("\n"));
      } catch {
        return stop("interrupted");
      }
      if (data?.v !== 1) return stop("refresh");
      if (!Number.isInteger(data.seq)) return stop("interrupted");
      if (data.seq <= last) {
        state.ignored.push(`repeat:${data.seq}`);
        continue;
      }
      if (data.seq !== last + 1) return stop("interrupted");
      last = data.seq;
      if (!NAMES.has(name)) {
        state.ignored.push(`unknown:${name}`);
        continue;
      }
      const seen = (n) => state.events.some((e) => e.name === n);
      const bad =
        (name === "guidance" &&
          (!seen("citations") || seen("support") || typeof data.text !== "string" || data.ai_generated !== true)) ||
        (name === "citations" && (seen("citations") || !Array.isArray(data.bundles)));
      if (bad) return stop("interrupted");
      const event = { name, data };
      state.events.push(event);
      onEvent(event);
      if (name === "done" || name === "error") return stop(name);
    }
  }
}
