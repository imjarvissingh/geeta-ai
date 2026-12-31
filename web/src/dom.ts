// Geeta AI — small helpers for building the page. Text only ever goes in through textContent (SEC-01).
import type { LangCode } from "../../src/shared/types.js";
import { say, type CopyKey } from "./copy.js";

export type AudioLang = "auto" | "hi" | "en";

export const reading = { lang: "hi" as LangCode, audio: "auto" as AudioLang };

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Puts nodes or plain text at the end of a node. */
export function add(home: HTMLElement, ...inside: (Node | string)[]): void {
  for (const x of inside) home.appendChild(typeof x === "string" ? document.createTextNode(x) : x);
}

/** The page's own words, in the reader's language. */
export function t(key: CopyKey): string {
  return say(key, reading.lang);
}

/** The lang attribute for a language of ours, so screen readers and line heights are right. */
export function tag(lang: LangCode): string {
  return lang === "hinglish" ? "hi-Latn" : lang;
}

export function button(className: string, words: string, onPress: () => void): HTMLButtonElement {
  const b = el("button", className);
  b.type = "button";
  b.appendChild(el("span", "", words));
  b.addEventListener("click", onPress);
  return b;
}

export function link(href: string, words: string): HTMLAnchorElement {
  const a = el("a", "", words);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

export function byId<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}
