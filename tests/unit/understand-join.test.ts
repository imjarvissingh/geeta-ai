// Joining the guided verse screen: the cases found while checking it.
import { afterEach, expect, it, vi } from "vitest";
import { openPage, type FakeElement } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

const verse = (verse_id: string, chapter: number, verse_no: number, scheme: string, speaker: string, english: string) => ({
  verse_id, chapter, verse_no, scheme, speaker, ref: `${chapter}.${verse_no}`, variant_note: chapter === 13 ? "ch13" : null,
  translations: [{ lang: "en", text: english, author: "Annie Besant", published_year: 1922 }], commentaries: [],
  sanskrit: { text: `संस्कृत-${verse_id} ॥ ${verse_no} ॥` },
});

const THIRTEEN = [
  verse("BG-13-01", 13, 1, "ch13-35", "Arjuna", "arjuna-asks"),
  verse("BG-13-02", 13, 1, "ch13-34", "Krishna", "krishna-replies"),
  verse("BG-13-03", 13, 2, "ch13-34", "Krishna", "the-third"),
];

const TWO = [
  verse("BG-02-30", 2, 30, "ch13-34", "Krishna", "thirtieth-in-english"),
  verse("BG-02-31", 2, 31, "ch13-34", "Krishna", "thirty-first-in-english"),
];

const HINDI = {
  review_status: "pending", attribution: "verses from readgita.com", licence: "CC BY 4.0", licence_url: "https://example.org",
  unmatched: [], withheld: [{ verse_id: "BG-02-31", source_ref: "2.31", reason: "doubted" }],
  meanings: [{ verse_id: "BG-02-30", source_ref: "2.30", text: "तीसवाँ हिन्दी में" }],
};

const open = (saved?: Record<string, string>) =>
  openPage(async (url) => {
    if (url === "/api/browse/chapters/13") return Response.json({ verses: THIRTEEN });
    if (url === "/api/browse/chapters/2") return Response.json({ verses: TWO });
    if (url === "/data/hindi-meanings.json") return Response.json(HINDI);
    throw new Error("offline");
  }, saved ? { saved } : {});

const press = (root: FakeElement, label: string) => {
  const found = root.all("button").find((b) => b.textContent.includes(label));
  if (!found) throw new Error(`No button saying ${label}`);
  found.fire("click");
};

const settle = async () => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r));
};

const meanings = (root: FakeElement) => root.all("div").filter((d) => d.className === "u-lang-box" && !d.hidden).map((d) => d.textContent).join(" ");

it("moves on from chapter 13's first verse, which shares its number with the second", async () => {
  const page = await open();
  await page.go("read-13");
  const body = page.$("read-body");
  expect(body.textContent).toContain("arjuna-asks");
  press(body, "Next");
  await settle();
  expect(body.textContent).toContain("krishna-replies");
  press(body, "Next");
  await settle();
  expect(body.textContent).toContain("the-third");
  press(body, "Previous");
  await settle();
  press(body, "Previous");
  await settle();
  expect(body.textContent).toContain("arjuna-asks");
});

it("opens the guided screen on the verse whose card was pressed, and steps on from it", async () => {
  const page = await open();
  await page.go("read-13");
  press(page.$("read-body"), "Understand this verse");
  await settle();
  const body = page.$("understand-body");
  expect(meanings(body)).toContain("arjuna-asks");
  press(body, "Understand Gita 13.1");
  await settle();
  expect(meanings(body)).toContain("krishna-replies");
  await page.go("understand-13-1");
  expect(meanings(body)).toContain("krishna-replies");
});

it.each(["hi", "hinglish"])("shows the English to a %s reader when the Hindi is held back", async (lang) => {
  const page = await open({ geeta_ai_reading_v1: JSON.stringify({ lang }) });
  await page.go("understand-2-31");
  await settle();
  expect(meanings(page.$("understand-body"))).toContain("thirty-first-in-english");
});

it("shows a Hindi reader the verse before in Sanskrit, not English", async () => {
  const page = await open({ geeta_ai_reading_v1: '{"lang":"hi"}' });
  await page.go("understand-2-31");
  await settle();
  const before = page.$("understand-body").all("div").find((d) => d.className === "u-adj")!;
  expect(before.textContent).toContain("संस्कृत-BG-02-30");
  expect(before.textContent).not.toContain("thirtieth-in-english");
});
