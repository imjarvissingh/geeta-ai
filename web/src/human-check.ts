// The human check (Cloudflare Turnstile). Any page design can use this file as it is: it only needs the widget's
// data-*-callback names from index.html, and it draws nothing.
//
// The page sends a question at once, even when the check has not finished, because the server's phrase rules answer
// danger with helplines before they look at the check. Only when the server asks for the check does the page wait here.

/** How long the check may work by itself. */
export const CHECK_LIMIT_MS = 15_000;
/** How long a person has to tick the box, if Cloudflare shows one. */
export const TICK_LIMIT_MS = 120_000;

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js";

const page = window as unknown as Record<string, unknown> & { turnstile?: { reset?: () => void } };
const isLocalDevHost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

let token: string | undefined;
let wantsTick = false;
let waiting: { passed: (token: string) => void; failed: () => void; tick: () => void } | undefined;

const lost = () => {
  token = undefined;
};
const failed = () => {
  lost();
  wantsTick = false;
  waiting?.failed();
};
page.onGeetaTurnstileSuccess = (t: string) => {
  token = t;
  wantsTick = false;
  waiting?.passed(t);
};
page.onGeetaTurnstileExpired = lost;
page.onGeetaTurnstileFailed = failed;
page.onGeetaTurnstileTick = () => {
  wantsTick = true;
  waiting?.tick();
};

/** Cloudflare looks the callbacks up by name when it draws the widget, so its script may only come after them. */
function loadWidget(): void {
  if (isLocalDevHost || page.turnstile || document.getElementById("turnstile-script")) return;
  const script = document.createElement("script");
  script.id = "turnstile-script";
  script.src = SCRIPT;
  script.async = true;
  script.onerror = () => script.remove();
  document.body.appendChild(script);
}

export function initHumanCheck(): void {
  document.getElementById("turnstile-container")!.hidden = isLocalDevHost;
  document.getElementById("turnstile-local-wrap")!.hidden = !isLocalDevHost;
  loadWidget();
}

export function checkToken(): string | undefined {
  if (isLocalDevHost) {
    return (document.getElementById("turnstile-mock") as HTMLInputElement).checked ? "local-dev-turnstile-ok" : undefined;
  }
  return token;
}

/** Starts a new check. Each one works once. */
export function resetCheck(): void {
  lost();
  wantsTick = false;
  try {
    // Without a widget yet, for example on a weak connection, ask for its script once more.
    if (page.turnstile?.reset) page.turnstile.reset();
    else loadWidget();
  } catch {
    // Not drawn yet. It starts by itself.
  }
}

/** True when the server wants the check before it goes on. */
export async function asksForCheck(res: Response): Promise<boolean> {
  if (res.status !== 403) return false;
  const body = (await res.clone().json().catch(() => null)) as { error?: { code?: string } } | null;
  return body?.error?.code === "VERIFICATION_REQUIRED";
}

/**
 * Waits for a check that has not been used yet and gives its token, or nothing if it fails, takes too long or the
 * question is dropped. `spent` is the token the server has just refused, if one was sent.
 */
export function passCheck(spent: string | undefined, signal: AbortSignal, onTick: () => void): Promise<string | undefined> {
  // A check that is still running must not be started over, or it never ends.
  if (spent) resetCheck();
  const ready = checkToken();
  if (ready && ready !== spent) return Promise.resolve(ready);
  if (isLocalDevHost || signal.aborted) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    let limit: ReturnType<typeof setTimeout>;
    const end = (t?: string) => {
      clearTimeout(limit);
      signal.removeEventListener("abort", stop);
      waiting = undefined;
      resolve(t);
    };
    const stop = () => end();
    const allow = (ms: number) => {
      clearTimeout(limit);
      limit = setTimeout(stop, ms);
    };
    const tick = () => {
      allow(TICK_LIMIT_MS);
      onTick();
    };
    signal.addEventListener("abort", stop);
    waiting = { passed: end, failed: stop, tick };
    allow(CHECK_LIMIT_MS);
    if (wantsTick) tick();
  });
}
