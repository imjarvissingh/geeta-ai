/** Anonymous session: a random ID and an expiry, signed. It identifies no person and holds no profile. */
export const COOKIE = "__Host-geeta_session";
const TTL_S = 3600;

const enc = new TextEncoder();
const b64url = (b: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace("=", "");
const importKey = (secret: string) =>
  crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const sign = async (secret: string, text: string) =>
  b64url(await crypto.subtle.sign("HMAC", await importKey(secret), enc.encode(text)));

export async function createSession(secret: string, nowMs: number) {
  const id = crypto.randomUUID();
  const value = `${id}.${Math.floor(nowMs / 1000) + TTL_S}`;
  const signature = await sign(secret, `cookie:${value}`);
  return {
    id,
    cookie: `${COOKIE}=${value}.${signature}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${TTL_S}`,
  };
}

export async function readSession(secret: string, header: string | undefined, nowMs: number): Promise<string | null> {
  const raw = header
    ?.split(/;\s*/)
    .find((p) => p.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const m = raw?.match(/^([0-9a-f-]{36})\.(\d{1,12})\.([A-Za-z0-9_-]{43})$/);
  if (!m?.[1] || !m[2] || !m[3] || Number(m[2]) * 1000 <= nowMs) return null;
  const given = Uint8Array.from(atob(m[3].replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
  const valid = await crypto.subtle.verify(
    "HMAC",
    await importKey(secret),
    given,
    enc.encode(`cookie:${m[1]}.${m[2]}`),
  );
  return valid ? m[1] : null;
}

/** Keyed, so a counter row cannot be linked to a cookie without the secret. */
export const sessionHash = (secret: string, id: string) => sign(secret, `counter:${id}`);
