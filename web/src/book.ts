// Geeta AI — reading the Gita: chapters, one verse at a time, topics and search.
import { limitedConnection } from "./connection.js";
import type { ConceptNode, VerseBundle } from "../../src/shared/types.js";
import { CHAPTERS, DAILY_REFS, TOPICS } from "./copy.js";
import { add, button, el, reading, t, tag } from "./dom.js";
import { keepPlace, keptPlace } from "./keep.js";
import { calm } from "./motion.js";
import { stir } from "./place.js";
import { placeNo, renderVerse, sanskritLines, verseWaits } from "./verse.js";

export interface BookActions {
  go: (place: string) => void;
  /** Turns a page in the same place, so that Back leaves the book and does not walk through every verse read. */
  turn: (place: string) => void;
  card: (ref: string) => void;
  ask: (ref: string) => void;
  /** Opens the guided screen at a place in the book, as "chapter-number". */
  understand?: (place: string) => void;
}

const guided = (act: BookActions, v: VerseBundle) =>
  act.understand && { understand: () => act.understand!(`${v.chapter}-${placeNo(v)}`) };

const chapters = new Map<number, Promise<VerseBundle[]>>();
let wholeBook: Promise<VerseBundle[]> | null = null;
let topics: Promise<ConceptNode[]> | null = null;
const topicName = (c: ConceptNode) => TOPICS[c.id]?.[reading.lang] ?? ((reading.lang === "hi" && c.label_hi) || c.label_en);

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

/** Chapter 13 has two verses that answer to 13.1. A number means the one the server gives for it: Krishna's (ch13-34). */
const byRef = (all: VerseBundle[], ref: string): VerseBundle | undefined =>
  all.find((v) => v.ref === ref && v.scheme === "ch13-34") ?? all.find((v) => v.ref === ref);

export function chapterVerses(chapter: number): Promise<VerseBundle[]> {
  let verses = chapters.get(chapter);
  if (!verses) {
    verses = getJson<{ verses: VerseBundle[] }>(`/api/browse/chapters/${chapter}`)
      .then((d) => d.verses)
      .catch(async () => (await savedBook()).filter((v) => v.chapter === chapter));
    // A chapter already contains the full bundles used by cards and saved verses.
    verses = verses.then((all) => {
      for (const bundle of all) {
        if (!single.has(bundle.ref)) single.set(bundle.ref, Promise.resolve(byRef(all, bundle.ref)!));
      }
      return all;
    });
    chapters.set(chapter, verses);
    verses.catch(() => chapters.delete(chapter));
  }
  return verses;
}

const single = new Map<string, Promise<VerseBundle>>();

/** One verse. It is asked for once in a visit. */
export function verseByRef(ref: string): Promise<VerseBundle> {
  let verse = single.get(ref);
  if (!verse) {
    verse = fetchVerse(ref);
    single.set(ref, verse);
    verse.catch(() => single.delete(ref));
  }
  return verse;
}

async function fetchVerse(ref: string): Promise<VerseBundle> {
  const [chapter, verse] = ref.split(".");
  try {
    return (await getJson<{ primary: VerseBundle }>(`/api/verses/${chapter}/${verse}`)).primary;
  } catch {
    const saved = byRef(await savedBook(), ref);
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

/** Today's verse before anyone asks for it, so that its screen opens with the words already there. Not for someone who saves data. */
export async function fetchToday(): Promise<void> {
  if (limitedConnection()) return;
  await verseByRef(dailyRef(new Date(), further)).catch(() => undefined);
}

let further = 0;
let todayRequest = 0;

/** Each reading screen that opens gets a number. A slow answer for an earlier one is dropped. */
let opened = 0;

export async function showToday(home: HTMLElement, act: BookActions, step = 0): Promise<void> {
  const request = ++todayRequest;
  further += step;
  const ref = dailyRef(new Date(), further);
  // A verse that is here already needs no waiting shape.
  const late = setTimeout(() => {
    if (request !== todayRequest) return;
    if (step || !home.hasChildNodes()) {
      home.textContent = "";
      home.appendChild(verseWaits());
    }
  }, 120);
  try {
    const bundle = await verseByRef(ref);
    clearTimeout(late);
    if (request !== todayRequest) return;
    const page = renderVerse(bundle, { ask: () => act.ask(ref), card: () => act.card(ref), ...guided(act, bundle) });
    page.classList.add("arrive", "unroll");
    const another = button("btn btn-main", t("another"), () => {
      stir();
      void showToday(home, act, 1);
    });
    page.appendChild(another);
    home.textContent = "";
    home.appendChild(page);
    if (step) window.scrollTo(0, 0);
  } catch {
    clearTimeout(late);
    if (request !== todayRequest) return;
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

/** The verse where they stopped, with its first words. */
export function carryOn(act: BookActions): HTMLElement | null {
  const ref = keptPlace();
  if (!ref) return null;
  const [chapter, verse] = ref.split(".").map(Number) as [number, number];
  const place = `read-${chapter}-${verse}`;
  const words = el("span", "chap-name");
  const first = el("span", "", t("carryOn"));
  const where = el("span", "", `${t("chapter")} ${chapter}, ${t("verse")} ${verse}`);
  add(words, first, where);
  const line = row([words], () => act.go(place));
  line.className = "row carry-on";
  void verseByRef(ref)
    .then((b) => {
      const start = b.sanskrit && sanskritLines(b.sanskrit.text).find((l) => !l.speaker);
      if (start) words.appendChild(el("span", "sa", start.text)).lang = "sa";
    })
    .catch(() => undefined);
  return line;
}

/** Their saved verses, the newest first. */
export function savedList(refs: string[], act: BookActions): HTMLElement {
  const list = el("div", "saved-list");
  // For a few, their own small answers. For many, the whole book, which the phone keeps for reading offline anyway.
  const find = (ref: string) => (refs.length > 6 ? savedBook().then((all) => all.find((v) => v.ref === ref) ?? verseByRef(ref)) : verseByRef(ref));
  for (const ref of refs) {
    const [chapter, verse] = ref.split(".");
    const words = el("span", "chap-name");
    const sanskrit = el("span", "sa");
    sanskrit.lang = "sa";
    add(words, sanskrit, el("span", "", `${t("gita")} ${ref}`));
    list.appendChild(row([words], () => act.go(`read-${chapter}-${verse}`)));
    void find(ref)
      .then((b) => (sanskrit.textContent = (b.sanskrit && sanskritLines(b.sanskrit.text).find((l) => !l.speaker)?.text) ?? ""))
      .catch(() => sanskrit.remove());
  }
  return list;
}

/** The front of the book: search, the 18 chapters, then topics. */
export function showContents(home: HTMLElement, act: BookActions, again = false): void {
  opened++;
  // The same page in another language keeps what was written and found there.
  const typed = again ? (document.getElementById("search-input") as HTMLInputElement | null)?.value : undefined;
  if (!again) lastFound = null;
  home.textContent = "";
  home.appendChild(el("p", "", t("readSub")));
  const on = carryOn(act);
  if (on) home.appendChild(on);

  const form = el("form", "find");
  form.noValidate = true;
  const label = el("label", "", t("find"));
  label.htmlFor = "search-input";
  const input = el("input");
  input.id = "search-input";
  input.type = "text";
  input.maxLength = 200;
  input.placeholder = t("findHint");
  input.value = typed ?? "";
  input.setAttribute("aria-describedby", "search-note");
  const line = el("div", "find-line");
  const go = el("button", "btn", t("findGo"));
  go.type = "submit";
  add(line, input, go);
  const note = el("p", "small", t("findNote"));
  note.id = "search-note";
  const results = el("div");
  results.id = "search-results";
  // Announce a short update without reading every verse and control aloud.
  const status = el("div");
  status.setAttribute("role", "status");
  status.setAttribute("aria-atomic", "true");
  const cards = el("div");
  add(results, status, cards);
  add(form, label, line, note);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return input.focus();
    // The keyboard goes, and the page moves to where the verses will be. On a phone they are below the first screen.
    input.blur();
    void search(q, status, cards, act);
    results.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  });
  add(home, form, results);

  CHAPTERS.forEach((ch, i) => {
    const name = el("span", "chap-name");
    const first = el("span", "", reading.lang === "hi" ? ch.name : ch.about[reading.lang]);
    const second = el("span", "", reading.lang === "hi" ? ch.about.hi : ch.name);
    first.lang = tag(reading.lang);
    second.lang = "hi";
    first.dataset.to = `read-${i + 1}`;
    add(name, first, second);
    const line = row([el("span", "chap-num", String(i + 1)), name], () => act.go(`read-${i + 1}`));
    // The finger is down before the tap is over. That is time enough to fetch most of a chapter.
    line.addEventListener("pointerdown", () => void chapterVerses(i + 1).catch(() => undefined));
    home.appendChild(line);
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
        const name = el("span", "", topicName(c));
        name.dataset.to = `topic-${i}`;
        list.appendChild(row([name], () => act.go(`topic-${i}`)));
      })
    )
    // Topics are an extra way in. Without them the chapters still work, so the heading just goes.
    .catch(() => title.remove());
  if (lastFound) showFound(lastFound, status, cards, act);
}

/** What the search on this page found. */
let lastFound: VerseBundle[] | null = null;
function showFound(found: VerseBundle[], status: HTMLElement, cards: HTMLElement, act: BookActions): void {
  lastFound = found;
  cards.textContent = "";
  status.textContent = "";
  status.appendChild(el("p", "note", found.length ? `${found.length} ${t("found")}` : t("notFound")));
  for (const b of found) cards.appendChild(renderVerse(b, { ask: () => act.ask(b.ref), card: () => act.card(b.ref), ...guided(act, b) }));
}

async function search(q: string, status: HTMLElement, cards: HTMLElement, act: BookActions): Promise<void> {
  // A verse number goes straight to the verse.
  // Accept the digits printed in the Sanskrit text. Keep ordinary word searches intact.
  const reference = q.replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - "०".charCodeAt(0)));
  const ref = reference.match(/^\D{0,12}(\d{1,2})\s*[.:\- ]\s*(\d{1,2})$/);
  if (ref) return act.go(`read-${Number(ref[1])}-${Number(ref[2])}`);
  lastFound = null;
  cards.textContent = "";
  status.textContent = t("finding");
  try {
    const res = await fetch("/api/verses/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ v: 1, q, limit: 10 }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const hits = ((await res.json()) as { results?: { ref: string }[] }).results ?? [];
    showFound(await Promise.all(hits.map((h) => verseByRef(h.ref))), status, cards, act);
  } catch {
    status.textContent = "";
    status.appendChild(el("p", "note", t("loadFailed")));
    cards.appendChild(button("btn", t("tryAgain"), () => void search(q, status, cards, act)));
  }
}

export async function showTopic(home: HTMLElement, index: number, act: BookActions): Promise<void> {
  const mine = ++opened;
  home.textContent = "";
  home.appendChild(verseWaits());
  try {
    topics ??= getJson<{ concepts: ConceptNode[] }>("/api/browse/concepts").then((d) => d.concepts);
    const topic = (await topics)[index];
    if (!topic) return act.go("read");
    const verses = await Promise.all(topic.verses.map((v) => verseByRef(v.ref)));
    if (mine !== opened) return;
    home.textContent = "";
    const title = el("h2", "section-title", topicName(topic));
    title.dataset.land = "";
    home.appendChild(title);
    for (const b of verses) home.appendChild(renderVerse(b, { ask: () => act.ask(b.ref), card: () => act.card(b.ref), ...guided(act, b) }));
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
  if (!home.querySelector(".where")) {
    home.textContent = "";
    home.appendChild(verseWaits());
  }
  try {
    const verses = await chapterVerses(chapter);
    if (mine !== opened) return;
    const at = Math.max(0, verses.findIndex((v) => placeNo(v) === verse));
    const bundle = verses[at];
    if (!bundle) throw new Error("Empty chapter");
    home.textContent = "";

    const where = el("div", "where");
    const names = el("p");
    // The same words as in the list of chapters, because they travel from there to here.
    const own = el("strong", "", reading.lang === "hi" ? info.name : info.about[reading.lang]);
    own.dataset.land = "";
    add(names, el("span", "", `${t("chapter")} ${chapter}`), own);
    const pick = el("select");
    pick.id = "verse-pick";
    pick.setAttribute("aria-label", t("goTo"));
    for (const v of verses) {
      const o = el("option", "", `${t("verse")} ${v.verse_no} ${t("of")} ${verses.length}`);
      o.value = String(placeNo(v));
      o.selected = v === bundle;
      pick.appendChild(o);
    }
    pick.addEventListener("change", () => act.turn(`read-${chapter}-${pick.value}`));
    // How far into the chapter this is, as a line: it fills as the verses go by.
    const far = el("i", "far");
    far.style.transform = `scaleX(${(at + 1) / verses.length})`;
    add(where, names, pick, far);

    const page = renderVerse(bundle, { card: () => act.card(bundle.ref), ask: () => act.ask(bundle.ref), ...guided(act, bundle) });
    page.classList.add("unroll");
    const pager = el("div", "pager");
    const before = verses[at - 1];
    const after = verses[at + 1];
    add(
      pager,
      before ? button("btn", `← ${t("prev")}`, () => act.turn(`read-${chapter}-${placeNo(before)}`)) : el("span"),
      after
        ? button("btn btn-main", `${t("next")} →`, () => act.turn(`read-${chapter}-${placeNo(after)}`))
        : chapter < 18
        ? button("btn btn-main", `${t("chapter")} ${chapter + 1} →`, () => act.turn(`read-${chapter + 1}`))
        : el("span")
    );
    add(home, where, page, pager);
    keepPlace(bundle.ref);
    turnBySwipe(
      page,
      before && (() => act.turn(`read-${chapter}-${placeNo(before)}`)),
      after && (() => act.turn(`read-${chapter}-${placeNo(after)}`))
    );
  } catch {
    if (mine === opened) failed(home, () => void showChapter(home, chapter, verse, act));
  }
}

const SWIPE_PX = 80;

/** A verse can be turned like a page. It follows the finger, and the words Previous and Next do the same. */
export function turnBySwipe(page: HTMLElement, back?: () => void, on?: () => void): void {
  let from: { x: number; y: number } | null = null;
  let across = 0;
  const rest = () => {
    from = null;
    across = 0;
    page.style.transform = "";
  };
  page.addEventListener("touchstart", (e) => {
    const [one, two] = [e.touches[0], e.touches[1]];
    rest();
    // The phone's own Back gesture starts at the edge, and two fingers are a zoom.
    from = one && !two && one.clientX > 28 && one.clientX < innerWidth - 28 ? { x: one.clientX, y: one.clientY } : null;
  }, { passive: true });
  page.addEventListener("touchmove", (e) => {
    const one = e.touches[0];
    if (!from || !one) return;
    const x = one.clientX - from.x;
    if (!across && Math.abs(one.clientY - from.y) > 12) return rest();
    if (Math.abs(x) < 24 || !(x > 0 ? back : on)) {
      across = 0;
      page.style.transform = "";
      return;
    }
    across = x;
    page.style.transform = calm() ? "" : `translateX(${(x - Math.sign(x) * 24) * 0.6}px)`;
  }, { passive: true });
  page.addEventListener("touchend", () => {
    const turn = Math.abs(across) > SWIPE_PX && !String(getSelection() ?? "") ? (across > 0 ? back : on) : undefined;
    if (!turn) return rest();
    from = null;
    turn();
  });
  page.addEventListener("touchcancel", rest);
}
