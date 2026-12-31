// The Android app and the site have to agree: the same helplines, one address, and a link file that names only this app.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { androidFact, fingerprint, linkFile } from "../../scripts/android-link.js";
import { VERIFIED_SUPPORT_RESOURCES } from "../../src/safety/resources.js";
import { validateFeedbackRequest } from "../../src/worker/security.js";
import { openPage, settle } from "../support/page.js";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const RES = "android/app/src/main/res/";
const text = (file: string, name: string) => read(RES + file).match(new RegExp(`<string name="${name}"[^>]*>([^<]*)`))?.[1];
const FINGERPRINT = "ab".repeat(32);

afterEach(() => vi.unstubAllGlobals());

describe("The helplines inside the Android app", () => {
  const numbers = ["number_mind", "number_emergency", "number_child", "number_mind_second"].map((n) => text("values/helplines.xml", n));

  it("are the verified ones, all of them", () => {
    const verified = VERIFIED_SUPPORT_RESOURCES.filter((r) => r.tel_href).flatMap((r) => r.contact.split(" or "));
    expect([...numbers].sort()).toEqual(verified.sort());
  });

  it("are the ones on the site's helpline page", () => {
    const page = [...read("web/support.html").matchAll(/href="tel:(\d+)"/g)].map((m) => m[1]);
    expect(numbers.map((n) => n!.replace(/-/g, "")).sort()).toEqual(page.sort());
  });

  it("say the same about each number as the site does", () => {
    const page = read("web/support.html");
    for (const about of ["about_mind", "about_emergency", "about_child"]) {
      for (const line of text("values/strings.xml", about)!.split("\\n")) expect(page).toContain(line);
    }
  });
});

describe("The link between the site and the Android app", () => {
  it("holds nothing yet, or this app's id and real fingerprints", () => {
    const link = JSON.parse(read("web/public/.well-known/assetlinks.json")) as { target: { package_name: string; sha256_cert_fingerprints: string[] } }[];
    if (!link.length) return;
    expect(link).toEqual(linkFile(androidFact("appId"), link[0]!.target.sha256_cert_fingerprints));
  });

  it("is written from a fingerprint in either form the tools print", () => {
    const colons = FINGERPRINT.toUpperCase().match(/../g)!.join(":");
    expect(fingerprint(FINGERPRINT)).toBe(colons);
    expect(fingerprint(`SHA256: ${colons}`)).toBe(colons);
    expect(JSON.stringify(linkFile("a.b", [FINGERPRINT, colons]))).toBe(
      `[{"relation":["delegate_permission/common.handle_all_urls"],"target":{"namespace":"android_app","package_name":"a.b","sha256_cert_fingerprints":["${colons}"]}}]`
    );
  });

  it("refuses anything that is not a SHA-256 fingerprint", () => {
    expect(() => fingerprint("AB:CD")).toThrow("64 letters");
    expect(() => fingerprint("g".repeat(64))).toThrow("64 letters");
    expect(() => linkFile("a.b", [])).toThrow("at least one");
  });
});

describe("What Google Play asks of the site", () => {
  it("has a privacy policy that names the app and needs nothing from elsewhere", () => {
    const page = read("web/public/privacy.html");
    expect(page).toContain("<h1>Privacy policy</h1>");
    expect(page).toContain(text("values/name.xml", "app_name"));
    // The site's own security rules would block a script, and a style sheet's name changes with every build.
    expect(page).not.toMatch(/<script|stylesheet|<img/);
    expect(read("web/src/more.ts")).toContain('"/privacy"');
  });

  it("sends a report that the server takes, with none of the reader's words in it", async () => {
    const sent: Record<string, unknown>[] = [];
    let works = false;
    const page = await openPage(async (url, init) => {
      if (url === "/api/chat") return new Response('event: done\ndata: {"v":1,"seq":1,"outcome":"cards_only"}\n\n');
      if (url !== "/api/feedback") return new Response(null, { status: 204 });
      sent.push(JSON.parse(String(init?.body)));
      return new Response(null, { status: works ? 204 : 503 });
    });
    page.ask("my private question");
    await settle();
    const box = page.$("chat-feed").all("details").find((d) => d.className === "report-answer")!;
    const [hurtful, wrong, other] = box.all("button");

    hurtful!.fire("click");
    await settle();
    expect(box.textContent).toContain("That could not be sent.");
    works = true;
    for (const choice of [hurtful!, wrong!, other!]) {
      expect(choice.disabled).toBe(false);
      choice.fire("click");
      await settle();
      expect(box.textContent).toContain("Your report was counted.");
      expect(choice.disabled).toBe(true);
      for (const c of box.all("button")) c.disabled = false;
    }
    expect(sent.map((b) => b.reason)).toEqual(["tone", "tone", "wrong_verse", "other"]);
    for (const body of sent) {
      expect(validateFeedbackRequest(body).ok).toBe(true);
      expect(body.rating).toBe("not_helpful");
      expect(body.reason).not.toBe("not_relevant"); // that one is "Not really"
      expect(JSON.stringify(body)).not.toContain("private");
    }
  });
});

describe("First launch on a network that still needs sign-in", () => {
  it("requires Android to validate internet access before recording an online visit", () => {
    const launcher = read("android/app/src/main/java/geeta/android/OpenActivity.java");
    expect(launcher).toMatch(/return now != null && now\.hasCapability\(NetworkCapabilities\.NET_CAPABILITY_INTERNET\)\s*&& now\.hasCapability\(NetworkCapabilities\.NET_CAPABILITY_VALIDATED\);/);
    expect(launcher).toMatch(/if \(online\(this\)\) \{\s*kept\.edit\(\)\.putBoolean\(OPENED, true\)/);
    expect(launcher).toContain("if (kept.getBoolean(OPENED, false)) return true;");
  });
});
