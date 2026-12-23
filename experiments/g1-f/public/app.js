// DISPOSABLE G1-F experiment code.
import { readStream } from "/sse.js";

const $ = (id) => document.getElementById(id);
const KEY = "g1f-history";
const plan = () => new URLSearchParams(location.hash.slice(1)).get("plan") ?? "{}";
const line = (tag, text) => {
  const e = document.createElement(tag);
  e.textContent = text; // never innerHTML
  $("out").append(e);
};
let ctl;
$("f").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  ctl?.abort();
  ctl = new AbortController();
  $("out").replaceChildren();
  $("state").textContent = "Working";
  const message = $("m").value;
  if ($("keep").checked) localStorage.setItem(KEY, JSON.stringify([message]));
  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      signal: ctl.signal,
      headers: { "content-type": "application/json", "x-g1f-plan": plan() },
      body: JSON.stringify({ v: 1, message, lang: "auto", turnstile_token: `ok-${crypto.randomUUID()}` }),
    });
    if (!r.ok) {
      const { error } = await r.json();
      $("state").textContent = `Not answered: ${error.code}. Support is available.`;
      return;
    }
    const s = await readStream(r.body, ({ name, data }) => {
      if (name === "citations") line("p", `Verses: ${data.bundles.map((b) => `${b.ref} (${b.scheme})`).join(", ")}`);
      if (name === "guidance") line("p", `AI-assisted ${data.kind}: ${data.text}`);
      if (name === "support") line("p", "Support is shown first.");
      if (name === "warning") line("p", `Note: ${data.code}`);
    });
    const end = s.events.at(-1)?.data;
    $("state").textContent =
      s.state === "done"
        ? `Finished: ${end.outcome}`
        : s.state === "error"
          ? `Not answered: ${end.code}. Support is available.`
          : s.state === "refresh"
            ? "Please refresh the page."
            : "This answer was interrupted";
  } catch {
    $("state").textContent = "You appear to be offline. Verses and support still open.";
  }
});
$("clear").addEventListener("click", () => {
  localStorage.removeItem(KEY);
  $("out").replaceChildren();
  $("m").value = "";
  $("state").textContent = "Cleared";
});
$("browse").addEventListener("click", async () => {
  const { verses } = await (await fetch("/browse/1.json")).json();
  $("verses").replaceChildren(
    ...verses.map((v) => Object.assign(document.createElement("li"), { textContent: `${v.ref} ${v.text}` })),
  );
});
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").then(
    () => {
      document.documentElement.dataset.sw = "1";
    },
    () => {},
  );
