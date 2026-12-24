import * as z from "zod";
import { Lang } from "../../contracts/api.ts";

/** Anonymous session: a random ID and an expiry, signed. It identifies no person and holds no profile. */
export const COOKIE = "__Host-geeta_session";
const TTL_S = 3600;
const RECEIPT_TTL_S = 3600;

const enc = new TextEncoder();
const b64url = (b: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const importKey = (secret: string) =>
  crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const fromB64url = (s: string) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
/** Every signed text starts with its purpose, so a signature made for one use is worthless for another. */
const sign = async (secret: string, text: string) =>
  b64url(await crypto.subtle.sign("HMAC", await importKey(secret), enc.encode(text)));

const verify = async (secret: string, signature: string, text: string) =>
  crypto.subtle.verify("HMAC", await importKey(secret), fromB64url(signature), enc.encode(text));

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
  return (await verify(secret, m[3], `cookie:${m[1]}.${m[2]}`)) ? m[1] : null;
}

/** Keyed, so a counter row cannot be linked to a cookie without the secret. */
export const sessionHash = (secret: string, id: string) => sign(secret, `counter:${id}`);

const label = z.string().regex(/^[a-z0-9.-]{1,32}$/);
const Receipt = z.strictObject({
  id: z.uuid(),
  model: label,
  corpus: label,
  lang: Lang,
  iat: z.int(),
  exp: z.int(),
});
export type Receipt = z.infer<typeof Receipt>;
const RECEIPT_VERSION = "1";
/** The session is part of what is signed but not of what is sent, so the receipt itself names no session. */
const receiptText = (sessionHash: string, payload: string) => `feedback:${RECEIPT_VERSION}:${sessionHash}:${payload}`;

/** ADR-022. Says which model and corpus wrote an answer. Holds no text and nothing about the visitor. */
export async function issueReceipt(
  secret: string,
  sessionHash: string,
  about: Pick<Receipt, "model" | "corpus" | "lang">,
  nowMs: number,
): Promise<string> {
  const iat = Math.floor(nowMs / 1000);
  const receipt = Receipt.parse({ ...about, id: crypto.randomUUID(), iat, exp: iat + RECEIPT_TTL_S });
  const payload = b64url(enc.encode(JSON.stringify(receipt)).buffer);
  return `${RECEIPT_VERSION}.${payload}.${await sign(secret, receiptText(sessionHash, payload))}`;
}

export async function readReceipt(
  secret: string,
  sessionHash: string,
  token: string,
  nowMs: number,
): Promise<Receipt | null> {
  const m = token.match(/^([^.]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43})$/);
  if (m?.[1] !== RECEIPT_VERSION || !m[2] || !m[3]) return null;
  if (!(await verify(secret, m[3], receiptText(sessionHash, m[2])))) return null;
  // Signed by us, so it parses. The check stays, in case a later version changes the fields.
  const parsed = Receipt.safeParse(JSON.parse(new TextDecoder().decode(fromB64url(m[2]))));
  return parsed.success && parsed.data.exp * 1000 > nowMs ? parsed.data : null;
}
