// Geeta AI — What the deployed Worker needs before it may answer questions (SEC-08, CST-04).
// Nothing here falls back to a development value. The local server has its own setup in src/server/local-server.ts.
import { livePricingConfig, type ModelPricingConfig, type ReasoningBillingMode } from "../ai/pricing.js";
import type { TurnstileVerifier } from "./chat-orchestrator.js";
import { hmacSign } from "./security.js";

export interface LiveChatEnv {
  AI?: Ai;
  PRODUCTION_ACTIVATION_ENABLED?: string;
  PROVIDER_MODE?: string;
  MODEL_VERSION?: string;
  MODEL_REASONING_BILLING?: ReasoningBillingMode;
  SESSION_SIGNING_SECRET?: string;
  SESSION_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  ADDRESS_LIMITER?: RateLimit;
}

export interface LiveChatConfig {
  ai: Ai;
  sessionSecret: string;
  turnstileSecret: string;
  pricing: ModelPricingConfig;
}

/** Null means chat is not set up. Verses, search and the support page still work. */
export function liveChatConfig(env: LiveChatEnv): LiveChatConfig | null {
  const sessionSecret = env.SESSION_SIGNING_SECRET || env.SESSION_SECRET;
  const pricing = env.MODEL_VERSION
    ? livePricingConfig(env.MODEL_VERSION, env.MODEL_REASONING_BILLING ?? "unknown")
    : null;
  if (env.PRODUCTION_ACTIVATION_ENABLED !== "true" || env.PROVIDER_MODE !== "cloudflare") return null;
  if (!env.AI || !env.TURNSTILE_SECRET_KEY || !sessionSecret || !pricing) return null;
  return { ai: env.AI, sessionSecret, turnstileSecret: env.TURNSTILE_SECRET_KEY, pricing };
}

const SITEVERIFY_TIMEOUT_MS = 5_000;
/** Cloudflare's own limit for a token. A longer one is not a token, so it is not worth a call. */
const TOKEN_MAX_CHARS = 2_048;

/** Throws when Cloudflare cannot be reached, so an outage is not reported as a failed check. */
export class CloudflareTurnstileVerifier implements TurnstileVerifier {
  constructor(
    private readonly secret: string,
    private readonly hostname: string,
    private readonly timeoutMs = SITEVERIFY_TIMEOUT_MS
  ) {}

  async verify(token: string): Promise<boolean> {
    if (token.length > TOKEN_MAX_CHARS) return false;
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: this.secret, response: token }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!res.ok) throw new Error("SITEVERIFY_UNAVAILABLE");
    const data = (await res.json()) as { success?: boolean; hostname?: string };
    return data.success === true && data.hostname === this.hostname;
  }
}

/** One home or phone usually holds a whole IPv6 /64, so count that and not the single address. */
export function addressKey(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head = "", tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const gap = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  return [...left, ...new Array<string>(gap).fill("0"), ...right]
    .slice(0, 4)
    .map((h) => h.replace(/^0+(?=.)/, ""))
    .join(":");
}

/**
 * A code that stands for this address on this day only (ADR-029). It is made with a key that never leaves the Worker, so
 * the stored code cannot be turned back into an address without that key, and tomorrow's code for the same address is
 * unrelated. The key comes from the session signing secret, under a purpose of its own.
 */
export async function dailyAddressCode(request: Request, secret: string, dayUtc: string): Promise<string | null> {
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip) return null;
  const dayKey = await hmacSign(`daily-address-code:${dayUtc}`, secret);
  return (await hmacSign(addressKey(ip), dayKey)).slice(0, 32);
}

/** True when this address may go on. If the limiter is missing or fails, the session limits still hold. */
export async function withinAddressLimit(request: Request, limiter?: RateLimit, purpose?: string): Promise<boolean> {
  const ip = request.headers.get("CF-Connecting-IP");
  if (!limiter || !ip) return true;
  try {
    const key = addressKey(ip);
    return (await limiter.limit({ key: purpose ? `${purpose}:${key}` : key })).success;
  } catch {
    return true;
  }
}
