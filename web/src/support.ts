// Geeta AI — the helplines, shown at once when someone may be in danger (UXR-05). No verse goes in here.
import type { SupportPanel } from "../../src/shared/support-view.js";
import type { CopyKey } from "./copy.js";
import { add, el, t } from "./dom.js";

const PLAIN_NAMES: Record<string, CopyKey> = {
  "in-tele-manas": "telemanas",
  "in-erss-112": "erss",
  "in-child-1098": "child",
};

const HEADINGS: Record<string, CopyKey> = {
  "Who is answering you": "whoIsThis",
  "Message not assessed": "notChecked",
};

/** One number to tap, whole, and what it is for. */
function call(href: string, number: string, about: HTMLElement): HTMLElement {
  const li = el("li");
  const a = el("a", "call");
  a.href = href;
  add(a, el("b", "", number), about, el("i", "", t("call")));
  li.appendChild(a);
  return li;
}

/** "To talk to someone, call 14416", with the number to tap. */
function talkTo(number: string): HTMLElement {
  const [before, after] = t("softHelp").split("{n}") as [string, string];
  const line = el("p");
  const a = el("a", "", number);
  a.href = `tel:${number}`;
  add(line, before, a, after);
  return line;
}

/** After a failed exam, or a frightened wait for a result: the same words, small, under the answer. */
export function quietHelp(): HTMLElement {
  const line = talkTo("14416");
  line.className = "quiet-help";
  return line;
}

/**
 * When someone sounds low but not in danger: one calm line above the answer, with one number to call. The others are a
 * tap away. The answer is what they came for, so this never fills the screen.
 */
export function renderSoftHelp(view: SupportPanel): HTMLElement {
  const box = el("section", "soft-help");
  box.setAttribute("aria-label", t("supportSoft"));
  const first = view.resources.find((r) => r.id === "in-tele-manas") ?? view.resources.find((r) => r.tel_href);
  const main = first?.tel_href?.replace("tel:", "") ?? "";
  const line = talkTo(main);

  // Second, for someone who wrote about drinking or drugs.
  const quit = view.resources.find((r) => r.id === "in-de-addiction-14446");
  const second = el("p");
  if (quit?.tel_href) {
    const [ahead, behind] = t("softQuit").split("{n}") as [string, string];
    const its = el("a", "", quit.contact);
    its.href = quit.tel_href;
    add(second, ahead, its, behind);
  }

  const more = el("details");
  const calls = el("ul", "calls");
  for (const other of first?.contact.split(" or ").filter((n) => n !== main) ?? []) {
    calls.appendChild(call(`tel:${other.replace(/\D/g, "")}`, other, el("span", "", t("telemanasSecond"))));
  }
  for (const r of view.resources) {
    if (r === first || r === quit || !r.tel_href) continue;
    const name = PLAIN_NAMES[r.id];
    calls.appendChild(call(r.tel_href, r.tel_href.replace("tel:", ""), el("span", "", name ? t(name) : r.name)));
  }
  add(more, el("summary", "", t("moreNumbers")), calls, el("p", "outside", t("outside")));
  add(box, line, ...(quit ? [second] : []), more);
  return box;
}

/** The room that line takes, with nothing in it to see, hear or tap. */
export function helpRoom(): HTMLElement {
  const room = el("div", "soft-help help-room");
  room.setAttribute("aria-hidden", "true");
  const [before, after] = t("softHelp").split("{n}") as [string, string];
  const line = el("p");
  add(line, before, el("a", "", "14416"), after);
  add(room, line, el("i"));
  return room;
}

export function renderSupport(view: SupportPanel, cause?: string): HTMLElement {
  const panel = el("section", "support");
  const heading = el("h2", "", t(HEADINGS[view.heading] ?? "supportHeading"));
  heading.tabIndex = -1;
  panel.setAttribute("aria-label", heading.textContent ?? "");
  panel.appendChild(heading);
  // In danger the numbers come before any other words. When the message could not be read, the reason comes first.
  const words = el("p", "", view.message);
  if (!view.numbersFirst) panel.appendChild(words);

  const calls = el("ul", "calls");
  let elsewhere = false;
  for (const r of view.resources) {
    if (!r.tel_href) {
      elsewhere = true;
      continue;
    }
    const name = PLAIN_NAMES[r.id];
    const number = r.tel_href.replace("tel:", "");
    const about = el("span", "", name ? t(name) : r.name);
    for (const other of r.contact.split(" or ").filter((n) => n !== number)) add(about, " · ", el("span", "whole", other));
    calls.appendChild(call(r.tel_href, number, about));
  }
  panel.appendChild(calls);
  if (view.numbersFirst) panel.appendChild(words);
  if (elsewhere) panel.appendChild(el("p", "outside", t("outside")));
  if (cause) panel.appendChild(el("p", "small", cause));
  if (view.takesFocus) queueMicrotask(() => heading.focus({ preventScroll: true }));
  return panel;
}
