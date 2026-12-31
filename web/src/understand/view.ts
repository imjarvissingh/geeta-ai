import type { VerseBundle } from "../../../src/shared/types.js";
import { add, button, el, reading, t, tag } from "../dom.js";
import { fillHindi, hindiMeaning } from "../hindi.js";
import { listenButton, preferredAudioLang, type Spoken } from "../listen.js";
import { fold, placeNo, tapFelt, tidy } from "../verse.js";
import { uSay, type UCopyKey } from "./copy.js";
import { buildUnderstandModel, type UnderstandModel } from "./model.js";

export interface UnderstandActions {
  ask: (ref: string) => void;
  card: (ref: string) => void;
  readInChapter: (chapter: number, verse: number) => void;
  openVerse: (place: string) => void;
}

const STEP_KEYS: UCopyKey[] = ["stepContext", "stepSanskrit", "stepWords", "stepMeaning", "stepDepth"];

function renderEnglishBlock(bundle: VerseBundle): HTMLElement {
  const box = el("div", "u-lang-box");
  for (const tr of bundle.translations) {
    const p = el("p", "mean", tidy(tr.text));
    p.lang = tr.lang;
    const year = tr.published_year ? `, ${tr.published_year}` : "";
    add(box, p, el("p", "src", `${t("englishBy")} ${tr.translator ?? tr.author}${year}`));
  }
  return box;
}

export function renderUnderstand(
  home: HTMLElement,
  bundle: VerseBundle,
  actions: UnderstandActions,
  prev: VerseBundle | null = null,
  next: VerseBundle | null = null
): void {
  const lang = reading.lang;
  const u = (k: UCopyKey) => uSay(k, lang);
  const model: UnderstandModel = buildUnderstandModel(bundle, lang, prev, next);

  home.textContent = "";
  const root = el("article", "u-wrap");
  root.setAttribute("aria-label", `${t("gita")} ${bundle.ref}`);

  // Header: reference + chapter title
  const head = el("header", "u-head");
  add(
    head,
    el("p", "who", [`${t("gita")} ${bundle.ref}`, `${t("chapter")} ${bundle.chapter}`].join(" · ")),
    el("p", "u-ch", model.chapterAbout || model.chapterName)
  );
  root.appendChild(head);

  // 5-step tablist (accessible, >= 48px touch targets)
  const tablist = el("div", "u-steps");
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", u("stepsLabel"));

  const status = el("p", "small u-count");
  status.setAttribute("aria-live", "polite");

  const panels: HTMLElement[] = [];
  const tabs: HTMLButtonElement[] = [];
  let active = 0;

  const setStep = (idx: number, moveFocus = false) => {
    active = Math.max(0, Math.min(STEP_KEYS.length - 1, idx));
    tabs.forEach((tab, i) => {
      const on = i === active;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach((panel, i) => {
      panel.hidden = i !== active;
    });
    status.textContent = u("stepCount").replace("{n}", String(active + 1));
    prevBtn.hidden = active === 0;
    nextBtn.hidden = active === STEP_KEYS.length - 1;
    if (moveFocus) tabs[active]?.focus();
  };

  STEP_KEYS.forEach((key, i) => {
    const tab = el("button", "u-step", `${i + 1}. ${u(key)}`);
    tab.type = "button";
    tab.id = `u-tab-${i}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", `u-panel-${i}`);
    tab.addEventListener("click", () => {
      tapFelt();
      setStep(i);
    });
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setStep((i + 1) % STEP_KEYS.length, true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setStep((i - 1 + STEP_KEYS.length) % STEP_KEYS.length, true);
      }
    });
    tabs.push(tab);
    tablist.appendChild(tab);
  });

  // Panel 0: Context
  const p0 = el("section", "u-panel");
  if (model.speaker) p0.appendChild(el("p", "u-speaker", model.speaker));
  if (model.quoteNote) {
    const q = el("p", "quote", model.quoteNote);
    q.lang = tag(lang);
    p0.appendChild(q);
  }
  const chBox = el("div", "u-note");
  add(chBox, el("p", "small", u("chapterTheme")), el("p", "", `${model.chapterName} — ${model.chapterAbout}`));
  p0.appendChild(chBox);
  if (model.prev) {
    const prevRef = model.prev.ref;
    const prevBox = el("div", "u-adj");
    add(
      prevBox,
      el("p", "small", `${u("beforeThis")} (${t("gita")} ${prevRef})`),
      Object.assign(el("p", "", model.prev.preview), { lang: model.prev.previewLang }),
      button("btn", u("understandNext").replace("{ref}", `${t("gita")} ${prevRef}`), () => actions.openVerse(model.prev!.place))
    );
    p0.appendChild(prevBox);
  }
  panels.push(p0);

  // Panel 1: Sanskrit line-by-line focus
  const p1 = el("section", "u-panel");
  p1.appendChild(el("p", "small", u("tapLine")));
  const saWrap = el("div", "u-lines");
  saWrap.lang = "sa";
  let focusedLine = -1;
  const lineBtns: HTMLButtonElement[] = [];
  const lineInfo = el("p", "small u-line-info");
  const resetLinesBtn = button("btn", u("allLines"), () => updateLineFocus(-1));
  resetLinesBtn.hidden = true;

  const updateLineFocus = (idx: number) => {
    focusedLine = focusedLine === idx ? -1 : idx;
    saWrap.dataset.focus = focusedLine >= 0 ? "one" : "all";
    lineBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === focusedLine)));
    if (focusedLine >= 0) {
      lineInfo.textContent = u("lineOf").replace("{n}", String(focusedLine + 1)).replace("{total}", String(model.lines.length));
      resetLinesBtn.hidden = false;
    } else {
      lineInfo.textContent = "";
      resetLinesBtn.hidden = true;
    }
  };

  model.lines.forEach((line, i) => {
    const b = el("button", `u-line ${line.speaker ? "uvacha" : ""}`, line.text);
    b.type = "button";
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      tapFelt();
      updateLineFocus(i);
    });
    lineBtns.push(b);
    saWrap.appendChild(b);
  });
  add(p1, saWrap, lineInfo, resetLinesBtn);
  if (model.transliteration) p1.appendChild(el("p", "src", model.transliteration));

  // Listen follows the reader's "Read aloud in" choice, and reads the English where there is no Hindi to read.
  const englishSpoken: Spoken = { lang: "en", text: tidy(bundle.translations[0]?.text ?? "") };
  const audioLang = preferredAudioLang(lang, reading.audio);
  let spoken: Spoken = englishSpoken;
  const listenBtn = listenButton(audioLang, () => [spoken]);
  p1.appendChild(listenBtn);
  if (audioLang === "hi") {
    const inEnglish = () => listenBtn.replaceWith(listenButton("en", () => [englishSpoken]));
    void hindiMeaning(bundle.verse_id).then((h) => {
      if (h?.credit) spoken = { lang: "hi", text: h.text };
      else inEnglish();
    }, inEnglish);
  }
  panels.push(p1);

  // Panel 2: Words (honest stored Sanskrit tokens, >= 48px chips)
  const p2 = el("section", "u-panel");
  p2.appendChild(el("p", "small", u("tapWord")));
  const chips = el("div", "u-chips");
  const wordDetail = el("div", "u-word-detail");
  wordDetail.setAttribute("aria-live", "polite");
  const chipBtns: HTMLButtonElement[] = [];

  model.words.forEach((tok, i) => {
    const c = el("button", "u-chip", tok.word);
    c.type = "button";
    c.lang = "sa";
    c.setAttribute("aria-pressed", "false");
    c.addEventListener("click", () => {
      tapFelt();
      chipBtns.forEach((btn, j) => btn.setAttribute("aria-pressed", String(j === i)));
      wordDetail.textContent = "";
      const headLine = el("p", "u-word-head", tok.word);
      headLine.lang = "sa";
      const inLine = el("p", "small", u("wordInLine").replace("{n}", String(tok.lineIndex + 1)));
      const quoteLine = el("p", "u-word-line", tok.lineText);
      quoteLine.lang = "sa";
      add(wordDetail, headLine, inLine, quoteLine);
    });
    chipBtns.push(c);
    chips.appendChild(c);
  });
  add(p2, chips, wordDetail, el("p", "src", u("wordUnchecked")));
  panels.push(p2);

  // Panel 3: Meaning + one-tap Compare Hindi & English
  const p3 = el("section", "u-panel");
  const compareWrap = el("div", "u-compare");
  const hindiSlot = el("div", "u-lang-box");
  const englishSlot = renderEnglishBlock(bundle);
  let comparing = false;
  let noHindi = false;

  const ensureHindi = () => {
    if (hindiSlot.hasChildNodes()) return;
    hindiSlot.appendChild(el("p", "src", t("loading")));
    void fillHindi(hindiSlot, bundle.verse_id).then((found) => {
      // Many verses have their Hindi held back. The English then shows without being asked for.
      if (found) return;
      noHindi = true;
      englishSlot.hidden = false;
    });
  };

  if (lang !== "en") {
    ensureHindi();
    englishSlot.hidden = true;
    add(compareWrap, hindiSlot, englishSlot);
  } else {
    hindiSlot.hidden = true;
    add(compareWrap, englishSlot, hindiSlot);
  }

  const compareBtn = button("btn", u("compareBoth"), () => {
    tapFelt();
    comparing = !comparing;
    if (comparing) {
      ensureHindi();
      hindiSlot.hidden = false;
      englishSlot.hidden = false;
      compareWrap.dataset.both = "yes";
      (compareBtn.firstChild as HTMLElement).textContent = u("hideCompare");
    } else {
      hindiSlot.hidden = lang === "en";
      englishSlot.hidden = lang !== "en" && !noHindi;
      delete compareWrap.dataset.both;
      (compareBtn.firstChild as HTMLElement).textContent = u("compareBoth");
    }
  });
  add(p3, compareWrap, compareBtn);
  if (model.numberNote) p3.appendChild(fold(t("numbering"), el("p", "", model.numberNote)));
  panels.push(p3);

  // Panel 4: Depth & Next
  const p4 = el("section", "u-panel");
  if (bundle.commentaries.length > 0) {
    p4.appendChild(
      fold(
        `${t("commentary")} (${bundle.commentaries.length})`,
        ...bundle.commentaries.flatMap((c) => [
          el("p", "who", [c.tradition, c.author, c.translator && `tr. ${c.translator}`].filter(Boolean).join(" · ")),
          el("p", "", tidy(c.text)),
        ])
      )
    );
  } else {
    p4.appendChild(el("p", "small", u("noCommentaries")));
  }
  if (model.next) {
    const nextRef = model.next.ref;
    const nextBox = el("div", "u-adj");
    add(
      nextBox,
      el("p", "small", `${u("afterThis")} (${t("gita")} ${nextRef})`),
      Object.assign(el("p", "", model.next.preview), { lang: model.next.previewLang }),
      button("btn", u("understandNext").replace("{ref}", `${t("gita")} ${nextRef}`), () => actions.openVerse(model.next!.place))
    );
    p4.appendChild(nextBox);
  }
  const act = el("div", "links u-actions");
  add(
    act,
    button("btn", t("askAbout"), () => actions.ask(bundle.ref)),
    button("btn", t("makeCard"), () => actions.card(bundle.ref)),
    button("btn", u("openChapter"), () => actions.readInChapter(bundle.chapter, placeNo(bundle)))
  );
  p4.appendChild(act);
  panels.push(p4);

  panels.forEach((panel, i) => {
    panel.id = `u-panel-${i}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", `u-tab-${i}`);
  });

  const pager = el("div", "pager u-pager");
  const prevBtn = button("btn", u("prevStep"), () => {
    tapFelt();
    setStep(active - 1);
  });
  const nextBtn = button("btn", u("nextStep"), () => {
    tapFelt();
    setStep(active + 1);
  });
  add(pager, prevBtn, nextBtn);

  add(root, tablist, status, ...panels, pager);
  home.appendChild(root);
  setStep(0);
}
