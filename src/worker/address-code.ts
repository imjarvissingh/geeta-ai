// Geeta AI — The code that stands for a visitor's address for one day (ADR-029).
import { addressKey } from "./live-config.js";
import { hmacSign } from "./security.js";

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
