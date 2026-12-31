// Writes the site's half of the link between the site and its Android app: web/public/.well-known/assetlinks.json.
// Without it, or with a wrong fingerprint, the app still works, but the browser shows the address on top.
//
//   npx tsx scripts/android-link.ts <SHA-256 fingerprint> [another one]
//
// Give the fingerprint that Google Play shows for its app signing key, and the owner's upload key's own if the signed
// APK is also handed out directly. Fingerprints are public. Never give the test APK's: anyone could sign with a test key.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "..");
export const LINK_FILE = resolve(root, "web/public/.well-known/assetlinks.json");

export function androidFact(name: string): string {
  const line = readFileSync(resolve(root, "android/gradle.properties"), "utf8").match(new RegExp(`^geeta\\.${name}=(.+)$`, "m"));
  if (!line) throw new Error(`geeta.${name} is missing in android/gradle.properties`);
  return line[1]!.trim();
}

/** Accepts both ways the tools print it: with colons, or as plain letters and digits. */
export function fingerprint(given: string): string {
  const hex = given.replace(/^SHA-?256:\s*/i, "").replace(/[:\s]/g, "").toUpperCase();
  if (!/^[0-9A-F]{64}$/.test(hex)) throw new Error("A SHA-256 fingerprint has 64 letters and digits. This is not one.");
  return hex.match(/../g)!.join(":");
}

export function linkFile(appId: string, given: string[]): object[] {
  if (!given.length) throw new Error("Give at least one SHA-256 fingerprint.");
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: appId, sha256_cert_fingerprints: [...new Set(given.map(fingerprint))] },
    },
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    writeFileSync(LINK_FILE, JSON.stringify(linkFile(androidFact("appId"), process.argv.slice(2)), null, 2) + "\n");
    console.log(`Written: ${LINK_FILE}`);
  } catch (e) {
    console.error((e as Error).message);
    process.exitCode = 1;
  }
}
