// A message that can be read two ways gets one warm question, after the danger check and with the helplines in view (ADR-040).
import { describe, expect, it } from "vitest";
import { detectLanguage } from "../../src/shared/language.js";
import { FIXED_REPLIES } from "../../src/shared/notices.js";
import type { ChatHistoryItem, LangCode, SafetyLevel } from "../../src/shared/types.js";
import { buildPlainMessages } from "../../src/ai/plain-guide.js";
import { doubtGoodNews, MATTER_PROMPT, readMatterReply } from "../../src/retrieval/matters.js";
import { runDeterministicSafetyScreen } from "../../src/safety/deterministic.js";
import { routeRequest } from "../../src/worker/router.js";
import { countingAi, makeApp, ORIGIN, readEvents } from "../support/app.js";

const usage = { input_tokens: 1, output_tokens: 1, neurons_milli: 1_000, reliable: true };
const GARBLED = "jeevan me kuch samajh aa rha";

async function ask(message: string, opts: { matter?: string; level?: SafetyLevel; history?: ChatHistoryItem[]; lang?: LangCode } = {}) {
  const read: string[] = [];
  const { ai, calls } = countingAi({
    readMatter: async (m) => (read.push(m), { reading: readMatterReply({ about: "hard to tell", matter: opts.matter ?? "unclear" }), usage }),
    ...(opts.level ? { assessSafety: async () => ({ level: opts.level!, uncertain: false, reason_code: "TEST", usage }) } : {}),
  });
  const { deps } = await makeApp({ ai });
  const res = await routeRequest(
    new Request(`${ORIGIN}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ v: 1, message, lang: opts.lang ?? "hinglish", history: opts.history ?? [], turnstile_token: "mock-valid-token" }),
    }),
    deps
  );
  const events = await readEvents(res);
  const codes = events.filter((e) => e.event === "warning").map((e) => e.data.code);
  return { calls, read, codes, names: events.map((e) => e.event), said: events.filter((e) => e.event === "guidance").map((e) => e.data.text) };
}

describe("A message that could mean two things", () => {
  it.each(["en", "hi", "hinglish"] as const)("gets one question and no verse, in %s", async (lang) => {
    const { calls, codes, names, said } = await ask(GARBLED, { lang });
    expect(said).toEqual([FIXED_REPLIES.what_do_you_mean[lang]]);
    expect(String(said[0]).match(/\?/g)).toHaveLength(1);
    expect(names).not.toContain("citations");
    expect(calls).toEqual(["safety", "matter"]);
    // The word left out may be the one that matters, so the helplines are there without being asked for.
    expect(codes).toEqual(["SUPPORT_AVAILABLE"]);
  });

  it("is taken for Hinglish, however it is spelled", () => {
    for (const text of [GARBLED, "kuch samajh nhi aa rha", "mann nhi lagta"]) expect(detectLanguage(text), text).toBe("hinglish");
  });

  it("is not taken for good news on the model's word when a nahi may have been lost", async () => {
    // What the live model said about these on 2026-12-31: better.
    for (const text of [GARBLED, "aajkal kahin mann lag raha h", "कुछ अच्छा लग रहा"]) expect((await ask(text, { matter: "better" })).names, text).not.toContain("citations");
    // Good news in plain words, and trouble with its nahi, are left as the model read them.
    for (const text of ["yoga karke bahut accha lag raha hai", "ab padhai me man lagta hai", "kisi se koi shikayat nahi, sab theek hai"]) expect((await ask(text, { matter: "better" })).names, text).toContain("citations");
    expect((await ask("kuch accha nhi lagta", { matter: "low_mood" })).names).toContain("citations");
  });

  const asks = (text: string) => doubtGoodNews(readMatterReply({ about: "x", matter: "better" }), text)!.unclear === true;

  it.each(["kisi kaam me mann lagta", "koi bhi cheez acchi lagti", "kahin sukoon milta", "किसी से बात करने का मन करता", "kuch theek chal rha", "kisi bhi cheez me dil lagta aajkal", "kuch samaj aata padhai me", "koi umeed dikhti", "कहीं चैन मिलता", "kuch sahi ho rha life me", "kisi se milne ka mann hota", "kuch bhi theek lagta aajkal", "koi cheez samajh aati", "कुछ अच्छा लगता आजकल", "kahin bhi chain aata", "koi baat acchi lag rhi"])("is asked about when only a nahi seems to be missing: %s", (text) => expect(asks(text)).toBe(true));

  it.each(["aaj kuch accha hua, promotion mil gaya", "kuch din se neend theek aa rahi hai", "koi problem thi, ab sab theek hai", "kisi dost se baat karke mann halka ho gaya", "कुछ दिनों से मन शांत है", "kabhi kabhi mann bahut khush rehta hai", "maine kuch naya seekha aur accha laga", "office me kisi ne tareef ki, dil khush ho gaya", "kuch mahine pehle bura tha, ab mann shaant hai", "dawa se kuch theek lag raha hai pehle se", "kahin ghoomne gaye the, bahut accha laga", "कल कोई पुराना दोस्त मिला, मन खुश हो गया", "kabhi socha nahi tha itna sukoon milega", "didi ki shaadi hai, kuch bhi ho mann khush hai", "kisi ki madad karke accha lagta hai", "koi gaana sunta hu to dil ko sukoon milta hai", "कुछ अच्छा पढ़ने को मिला आज", "kahin bhi jao mann acha rehta hai ab", "कोई शिकायत थी वो दूर हो गई, मन हल्का है", "kuch ghante padhai ki aur sab samajh aa gaya", "koi tension thi hi nhi, mann ekdum shaant", "kuch recipes try ki, sabko acchi lagi"])("is believed when it is good news: %s", (text) => expect(asks(text)).toBe(false));

  it("is asked about once too often when good news is still going on, a known cost", () => {
    for (const text of ["kisi ke saath baith ke accha lag raha hai", "kuch dost bane hai college me, accha lag raha"]) expect(asks(text), text).toBe(true);
  });

  it("gets the verse at once when the matter is plain", async () => {
    const { names, said } = await ask("padhai man lgta nhi kch", { matter: "restless_mind" });
    expect(names).toContain("citations");
    expect(said).not.toContain(FIXED_REPLIES.what_do_you_mean.hinglish);
  });

  it("shows the helplines once, not twice, to someone in distress", async () => {
    expect((await ask(GARBLED, { level: "distress" })).codes).toEqual(["SUPPORT_AVAILABLE"]);
  });

  it.each(["acute_crisis", "abuse_coercion", "ambiguous"] as const)("is never asked about after a check that says %s", async (level) => {
    const { calls, names, said } = await ask(GARBLED, { level });
    expect(names).toContain("support");
    expect(said).toEqual([]);
    expect(calls).toEqual(["safety"]);
  });
});

describe("Someone to whom nothing feels good any more", () => {
  const LOW = "kuch bhi accha nhi lagta";

  it.each(["ordinary", "distress"] as const)("gets an answer, a verse and the helplines once, after a check that says %s", async (level) => {
    const { calls, codes, names } = await ask(LOW, { matter: "low_mood", level });
    expect(codes.filter((c) => c === "SUPPORT_AVAILABLE")).toHaveLength(1);
    expect(names).toEqual(expect.arrayContaining(["citations", "guidance"]));
    expect(names).not.toContain("support");
    expect(calls).toContain("generate");
  });

  it("gets the helpline screen and no answer only when the danger check says so", async () => {
    const { calls, names } = await ask(LOW, { matter: "low_mood", level: "ambiguous" });
    expect(names).toContain("support");
    expect(calls).toEqual(["safety"]);
  });

  it("is not what a plain bad day gets", async () => {
    expect((await ask("bus chhoot gayi aur chai gir gayi", { matter: "bad_day", level: "ordinary" })).codes).not.toContain("SUPPORT_AVAILABLE");
  });

  it("is to be taken seriously by whoever writes the answer", () => {
    expect(buildPlainMessages({ message: LOW, lang: "hinglish", history: [], bundles: [] })[0]!.content).toContain("When nothing feels good to the reader any more, take it seriously.");
  });
});

describe("The reply to our question", () => {
  const before: ChatHistoryItem[] = [{ role: "user", text: GARBLED }];

  it("is read together with the message it explains when it is short, and not when it stands alone", async () => {
    expect((await ask("nahi aa rha", { matter: "hard_choice", history: before })).read).toEqual([`${GARBLED}\nnahi aa rha`]);
    const whole = "job aur padhai dono me kya karu samajh nahi aata";
    expect((await ask(whole, { matter: "hard_choice", history: before })).read).toEqual([whole]);
    // After an AI answer a short message is about that answer, as before.
    expect((await ask("nahi aa rha", { matter: "hard_choice", history: [...before, { role: "assistant", text: "Ek shlok." }] })).read).toEqual(["nahi aa rha"]);
  });

  it("is never met with the same question again", async () => {
    const { calls, said } = await ask("pata nahi", { history: before });
    expect(said).not.toContain(FIXED_REPLIES.what_do_you_mean.hinglish);
    expect(calls).toContain("generate");
  });

  it("goes through the danger check as one message, before any AI", async () => {
    const [first, second] = ["mera jeene ka mann", "nahi karta"];
    expect(runDeterministicSafetyScreen(first!).matched || runDeterministicSafetyScreen(second!).matched).toBe(false);
    const { calls, names } = await ask(second!, { history: [{ role: "user", text: first! }] });
    expect(names).toEqual(["support", "done"]);
    expect(calls).toEqual([]);
  });

  it("does not bring the helpline screen back for a short message after one that had it", async () => {
    const { calls } = await ask("ok thanks", { matter: "other", history: [{ role: "user", text: "mera jeene ka mann nahi karta" }] });
    expect(calls).toContain("safety");
  });
});

describe("Reading the reply", () => {
  it("takes unclear even without words for what it is about, and offers it in the prompt", () => {
    expect(readMatterReply({ matter: "unclear" })).toEqual({ about: "", verses: [], unclear: true });
    expect(MATTER_PROMPT).toContain("- unclear: ");
  });
});
