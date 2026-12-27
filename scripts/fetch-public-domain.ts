// Geeta AI — Public-Domain Bhagavad Gita Fetcher & Parser (Wikisource: Bhagavad-Gita (Besant 4th), 1922)
// Source: https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)
// Original Sanskrit: Public Domain worldwide (ancient text).
// English translation: Annie Wood Besant (1847-1933), 4th ed. 1922 — Public Domain (US pre-1931, India >60y p.m.a., EU/UK >70y p.m.a.).

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UA = "GeetaAI-CorpusBuilder/1.0 (https://github.com/imjarvissingh/geeta-ai)";

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function cleanHtmlToText(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<sup[^>]*class="reference"[^>]*>[\s\S]*?<\/sup>/gi, "")
      .replace(/<ol[^>]*class="references"[^>]*>[\s\S]*?<\/ol>/gi, "")
      .replace(/<div[^>]*class="[^"]*(?:ws-header|ws-noexport|footnot|printfooter|catlinks|prp-pagequality)[^"]*"[^>]*>[\s\S]*?<\/div>/gi, "")
      .replace(/<table[^>]*class="[^"]*headertemplate[^"]*"[^>]*>[\s\S]*?<\/table>/gi, "")
      .replace(/<span[^>]*class="pagenum"[^>]*>[\s\S]*?<\/span>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:p|div|li|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function detectSpeaker(block: string): string | null {
  if (/श्रीभगवानुवाच|The Blessed Lord said/i.test(block)) return "Krishna";
  if (/अर्जुन\s*उवाच|Arjuna said/i.test(block)) return "Arjuna";
  if (/सञ्जय\s*उवाच|Sanjaya said/i.test(block)) return "Sanjaya";
  if (/धृतराष्ट्र\s*उवाच|Dhritar[aâ]shtra said/i.test(block)) return "Dhritarashtra";
  return null;
}

export interface ParsedPdVerse {
  chapter: number;
  verseNo: number;
  speaker: string | null;
  sanskrit: string;
  english: string;
}

const EXPECTED_CH13_35: Record<number, number> = {
  1: 47, 2: 72, 3: 43, 4: 42, 5: 29, 6: 47,
  7: 30, 8: 28, 9: 34, 10: 42, 11: 55, 12: 20,
  13: 35, 14: 27, 15: 20, 16: 24, 17: 28, 18: 78,
};

function parseDiscourse(chapter: number, html: string): ParsedPdVerse[] {
  const text = cleanHtmlToText(html);
  const startMatch = text.match(/(?:FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ELEVENTH|TWELFTH|THIRTEENTH|FOURTEENTH|FIFTEENTH|SIXTEENTH|SEVENTEENTH|EIGHTEENTH)\s+DISCOURSE\.?/i);
  const body = startMatch && startMatch.index !== undefined
    ? text.slice(startMatch.index + startMatch[0].length)
    : text;

  const expectedCount = EXPECTED_CH13_35[chapter]!;
  const verses: ParsedPdVerse[] = [];
  let cursor = 0;
  let currentSpeaker: string | null = null;

  const toDev = (n: number) => String(n).replace(/[0-9]/g, (d) => "०१२३४५६७८९"[Number(d)]!);
  for (let v = 1; v <= expectedCount; v++) {
    const slice = body.slice(cursor);
    // Match (v) with optional spaces, or fallback to next verse's Sanskrit start / danda if print omitted (v)
    const reParen = new RegExp("\\(\\s*" + v + "\\s*\\)");
    let m = slice.match(reParen);
    let endIdx: number;
    let advance: number;

    if (m && m.index !== undefined && m.index < 2400) {
      endIdx = m.index;
      advance = m.index + m[0].length;
    } else {
      // Fallback: find this verse's Sanskrit danda ॥ <dev-v> ॥ and end before next verse's Devanagari block
      const nextParen = v < expectedCount ? slice.match(new RegExp("\\(\\s*" + (v + 1) + "\\s*\\)")) : null;
      const curDanda = slice.match(new RegExp("॥\\s*" + toDev(v) + "\\s*॥"));
      const nextDanda = v < expectedCount ? slice.match(new RegExp("॥\\s*" + toDev(v + 1) + "\\s*॥")) : null;
      if (curDanda && curDanda.index !== undefined) {
        const afterCurDanda = curDanda.index + curDanda[0].length;
        // Find where the next Sanskrit verse starts (Devanagari after English translation)
        const searchEnd = nextDanda?.index ?? nextParen?.index ?? Math.min(slice.length, afterCurDanda + 1200);
        const between = slice.slice(afterCurDanda, searchEnd);
        const nextDevStart = between.search(/[\u0900-\u097F]{3,}/);
        endIdx = nextDevStart > 10 ? afterCurDanda + nextDevStart : searchEnd;
        advance = endIdx;
      } else {
        continue;
      }
    }
    const chunk = slice.slice(0, endIdx).trim();
    cursor += advance;

    const sp = detectSpeaker(chunk);
    if (sp) currentSpeaker = sp;

    const dandaRe = /॥\s*[०-९0-9]+\s*॥/;
    const dm = chunk.match(dandaRe);
    let sanskrit = "";
    let english = "";

    if (dm && dm.index !== undefined) {
      const saEnd = dm.index + dm[0].length;
      sanskrit = chunk.slice(0, saEnd).replace(/\s+/g, " ").trim();
      english = chunk.slice(saEnd).replace(/\s+/g, " ").trim();
    } else {
      const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
      const saLines = lines.filter((l) => /[\u0900-\u097F]/.test(l));
      const enLines = lines.filter((l) => !/[\u0900-\u097F]/.test(l));
      sanskrit = saLines.join(" ").trim();
      english = enLines.join(" ").trim();
    }

    english = english.replace(/^[\s.,;:—-]+/, "").trim();
    verses.push({ chapter, verseNo: v, speaker: currentSpeaker, sanskrit, english });
  }
  return verses;
}

async function main(): Promise<void> {
  const allVerses: ParsedPdVerse[] = [];
  const stats: string[] = [];

  for (let ch = 1; ch <= 18; ch++) {
    const url = "https://en.wikisource.org/w/api.php?action=parse&page=Bhagavad-Gita_(Besant_4th)/Discourse_" + ch + "&prop=text&format=json";
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error("HTTP " + res.status + " fetching Discourse " + ch);
    const data = (await res.json()) as { parse?: { text?: { "*"?: string } } };
    const html = data.parse?.text?.["*"] ?? "";
    const parsed = parseDiscourse(ch, html);
    const missingSa = parsed.filter((v) => !v.sanskrit).length;
    const missingEn = parsed.filter((v) => !v.english).length;
    stats.push("Ch " + ch + ": " + parsed.length + "/" + EXPECTED_CH13_35[ch] + " (missingSa=" + missingSa + ", missingEn=" + missingEn + ")");
    allVerses.push(...parsed);
  }

  const outDir = resolve(process.cwd(), ".local-data");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(resolve(outDir, "public-domain-gita.json"), JSON.stringify(allVerses, null, 2), "utf8");

  console.log("Parsed " + allVerses.length + "/701 total verses:");
  console.log(stats.join("\n"));
  const v247 = allVerses.find((v) => v.chapter === 2 && v.verseNo === 47);
  console.log("\nSample 2.47:", JSON.stringify(v247, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
