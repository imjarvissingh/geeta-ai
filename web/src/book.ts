// Geeta AI — reading the Gita: chapters, one verse at a time, topics and search.
import type { ConceptNode, VerseBundle } from "../../src/shared/types.js";
import { CHAPTERS, DAILY_REFS } from "./copy.js";
import { add, button, el, reading, t, tag } from "./dom.js";
import { renderVerse } from "./verse.js";

export interface BookActions {
  go: (place: string) => void;
  /** Turns a page in the same place, so that Back leaves the book and does not walk through every verse read. */
  turn: (place: string) => void;
  card: (ref: string) => void;
  ask: (ref: string) => void;
}

const chapters = new Map<number, Promise<VerseBundle[]>>();
let wholeBook: Promise<VerseBundle[]> | null = null;
let topics: Promise<ConceptNode[]> | null = null;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** The copy the service worker keeps, for reading with no connection. */
function savedBook(): Promise<VerseBundle[]> {
  wholeBook ??= getJson<{ verses: VerseBundle[] }>("/data/chapters.json").then((d) => d.verses);
  wholeBook.catch(() => (wholeBook = null));
  return wholeBook;
}

function chapterVerses(chapter: number): Promise<VerseBundle[]> {
  let verses = chapters.get(chapter);
  if (!verses) {
    verses = getJson<{ verses: VerseBundle[] }>(`/api/browse/chapters/${chapter}`)
      .then((d) => d.verses)
      .catch(async () => (await savedBook()).filter((v) => v.chapter === chapter));
    chapters.set(chapter, verses);
    verses.catch(() => chapters.delete(chapter));
  }
  return verses;
}

export async function verseByRef(ref: string): Promise<VerseBundle> {
  const [chapter, verse] = ref.split(".");
  try {
    return (await getJson<{ primary: VerseBundle }>(`/api/verses/${chapter}/${verse}`)).primary;
  } catch {
    const saved = (await savedBook()).find((v) => v.ref === ref);
    if (!saved) throw new Error(`No verse ${ref}`);
    return saved;
  }
}

/** The same verse for everyone all day, by the date on the reader's own phone. */
export function dailyRef(now: Date, further = 0): string {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  return DAILY_REFS[(day + further) % DAILY_REFS.length]!;
}

function failed(home: HTMLElement, again: () => void): void {
  home.textContent = "";
  add(home, el("p", "note", t("loadFailed")), button("btn", t("tryAgain"), again));
}

let further = 0;

/** Each reading screen that opens gets a number. A slow answer for an earlier one is dropped. */
let opened = 0;

export async function showToday(home: HTMLElement, act: BookActions, step = 0): Promise<void> {
  further += step;
  const ref = dailyRef(new Date(), further);
  if (!home.hasChildNodes()) home.appendChild(el("p", "", t("loading")));
  try {
    const bundle = await verseByRef(ref);
    const page = renderVerse(bundle, { ask: () => act.ask(ref) });
    page.classList.add("arrive");
    const more = el("div", "links");
    add(
      more,
      button("btn btn-main", t("makeCard"), () => act.card(ref)),
      button("btn", t("another"), () => void showToday(home, act, 1).then(() => window.scrollTo(0, 0)))
    );
    page.appendChild(more);
    home.textContent = "";
    home.appendChild(page);
  } catch {
    failed(home, () => void showToday(home, act));
  }
}

function row(words: HTMLElement[], onPress: () => void): HTMLButtonElement {
  const b = el("button", "row");
  b.type = "button";
  add(b, ...words);
  b.addEventListener("click", onPress);
  return b;
}

/** The front of the book: search, the 18 chapters, then topics. */
export function showContents(home: HTMLElement, act: BookActions): void {
  opened++;
  home.textContent = "";
  home.appendChild(el("p", "", t("readSub")));

  const form = el("form", "find");
  form.noValidate = true;
  const label = el("label", "", t("find"));
  label.htmlFor = "search-input";
  const input = el("input");
  input.id = "search-input";
  input.type = "text";
  input.maxLength = 200;
  input.placeholder = t("findHint");
  input.setAttribute("aria-describedby", "search-note");
  const line = el("div", "find-line");
  const go = el("button", "btn", t("findGo"));
  go.type = "submit";
  add(line, input, go);
  const note = el("p", "small", t("findNote"));
  note.id = "search-note";
  const results = el("div");
  results.id = "search-results";
  results.setAttribute("aria-live", "polite");
  add(form, label, line, note);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (input.value.trim()) void search(input.value.trim(), results, act);
    else input.focus();
  });
  add(home, form, results);

  CHAPTERS.forEach((ch, i) => {
    const name = el("span", "chap-name");
    const first = el("span", "", reading.lang === "hi" ? ch.name : ch.about[reading.lang]);
    const second = el("span", "", reading.lang === "hi" ? ch.about.hi : ch.name);
    first.lang = tag(reading.lang);
    second.lang = "hi";
    add(name, first, second);
    home.appendChild(row([el("span", "chap-num", String(i + 1)), name], () => act.go(`read-${i + 1}`)));
  });

  const title = el("h2", "section-title", t("topics"));
  const list = el("div");
  add(home, title, list);
  topics ??= getJson<{ concepts: ConceptNode[] }>("/api/browse/concepts").then((d) => d.concepts);
  topics.catch(() => (topics = null));
  topics
    .then((all) =>
      all.forEach((c, i) => {
        if (c.verses.length === 0) return;
        const words = el("span", "", (reading.lang === "hi" && c.label_hi) || c.label_en);
        words.lang = reading.lang === "hi" && c.label_hi ? "hi" : "en";
        list.appendChild(row([words], () => act.go(`topic-${i}`)));
      })
    )
    // Topics are an extra way in. Without them the chapters still work, so the heading just goes.
    .catch(() => title.remove());
}

async function search(q: string, results: HTMLElement, act: BookActions): Promise<void> {
  // A verse number goes straight to the verse.
  const ref = q.match(/^\D{0,12}(\d{1,2})\s*[.:\- ]\s*(\d{1,2})$/);
  if (ref) return act.go(`read-${Number(ref[1])}-${Number(ref[2])}`);
  results.textContent = t("finding");
  try {
    const res = await fetch("/api/verses/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ v: 1, q, limit: 10 }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const hits = ((await res.json()) as { results?: { ref: string }[] }).results ?? [];
    const found = await Promise.all(hits.map((h) => verseByRef(h.ref)));
    results.textContent = "";
    results.appendChild(el("p", "note", found.length ? `${found.length} ${t("found")}` : t("notFound")));
    for (const b of found) results.appendChild(renderVerse(b, { card: () => act.card(b.ref) }));
  } catch {
    results.textContent = t("loadFailed");
  }
}

export async function showTopic(home: HTMLElement, index: number, act: BookActions): Promise<void> {
  const mine = ++opened;
  home.textContent = t("loading");
  try {
    topics ??= getJson<{ concepts: ConceptNode[] }>("/api/browse/concepts").then((d) => d.concepts);
    const topic = (await topics)[index];
    if (!topic) return act.go("read");
    const verses = await Promise.all(topic.verses.map((v) => verseByRef(v.ref)));
    if (mine !== opened) return;
    home.textContent = "";
    const title = el("h2", "section-title", (reading.lang === "hi" && topic.label_hi) || topic.label_en);
    home.appendChild(title);
    for (const b of verses) home.appendChild(renderVerse(b, { card: () => act.card(b.ref) }));
  } catch {
    topics = null;
    if (mine === opened) failed(home, () => void showTopic(home, index, act));
  }
}

/** One verse to a screen, with the way on and the way back in words. */
export async function showChapter(home: HTMLElement, chapter: number, verse: number, act: BookActions): Promise<void> {
  const info = CHAPTERS[chapter - 1];
  if (!info) return act.go("read");
  const mine = ++opened;
  if (!home.querySelector(".where")) home.textContent = t("loading");
  try {
    const verses = await chapterVerses(chapter);
    if (mine !== opened) return;
    const at = Math.max(0, verses.findIndex((v) => v.verse_no === verse));
    const bundle = verses[at];
    if (!bundle) throw new Error("Empty chapter");
    home.textContent = "";

    const where = el("div", "where");
    const names = el("p");
    const own = el("strong", "", `${t("chapter")} ${chapter}: ${info.about[reading.lang]}`);
    names.appendChild(own);
    const pick = el("select");
    pick.id = "verse-pick";
    pick.setAttribute("aria-label", t("goTo"));
    for (const v of verses) {
      const o = el("option", "", `${t("verse")} ${v.verse_no} ${t("of")} ${verses.length}`);
      o.value = String(v.verse_no);
      o.selected = v === bundle;
      pick.appendChild(o);
    }
    pick.addEventListener("change", () => act.turn(`read-${chapter}-${pick.value}`));
    add(where, names, pick);

    const page = renderVerse(bundle, { card: () => act.card(bundle.ref), ask: () => act.ask(bundle.ref) });
    page.classList.add("arrive");
    const pager = el("div", "pager");
    const before = verses[at - 1];
    const after = verses[at + 1];
    add(
      pager,
      before ? button("btn", `← ${t("prev")}`, () => act.turn(`read-${chapter}-${before.verse_no}`)) : el("span"),
      after
        ? button("btn btn-main", `${t("next")} →`, () => act.turn(`read-${chapter}-${after.verse_no}`))
        : chapter < 18
        ? button("btn btn-main", `${t("chapter")} ${chapter + 1} →`, () => act.turn(`read-${chapter + 1}`))
        : el("span")
    );
    add(home, where, page, pager);
  } catch {
    if (mine === opened) failed(home, () => void showChapter(home, chapter, verse, act));
  }
}
