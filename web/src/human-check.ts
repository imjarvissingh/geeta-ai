// The human check (Cloudflare Turnstile). Any page design can use this file as it is: it only needs the widget's
// data-*-callback names from index.html, and it draws nothing.
//
// The page sends a question at once, even when the check has not finished, because the server's phrase rules answer
// danger with helplines before they look at the check. Only when the server asks for the check does the page wait here.

/** How long the check may work by itself. */
export const CHECK_LIMIT_MS = 15_000;
/** How long a person has to tick the box, if Cloudflare shows one. */
export const TICK_LIMIT_MS = 120_000;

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

export function initHumanCheck(): void {
  document.getElementById("turnstile-container")!.hidden = isLocalDevHost;
  document.getElementById("turnstile-local-wrap")!.hidden = !isLocalDevHost;
}

export function checkToken(): string | undefined {
  if (isLocalDevHost) {
    return (document.getElementById("turnstile-mock") as HTMLInputElement).checked ? "local-dev-turnstile-ok" : undefined;
  }
  return token ?? (document.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]')?.value || undefined);
}

/** Starts a new check. Each one works once. */
export function resetCheck(): void {
  lost();
  wantsTick = false;
  if (isLocalDevHost) return;
  if (page.turnstile?.reset) {
    try {
      page.turnstile.reset();
    } catch {
      // The widget is not on the page yet. It starts by itself.
    }
    return;
  }
  // The script never arrived, for example on a weak connection. Ask for it once more.
  const old = document.querySelector<HTMLScriptElement>('script[src*="/turnstile/"]');
  if (!old) return;
  const again = document.createElement("script");
  again.src = old.src;
  again.async = true;
  old.replaceWith(again);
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
