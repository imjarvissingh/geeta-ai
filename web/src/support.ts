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
  "Support, if you want it": "supportSoft",
  "Message not assessed": "notChecked",
};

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
    const li = el("li");
    const a = el("a", "call");
    a.href = r.tel_href;
    const name = PLAIN_NAMES[r.id];
    const number = r.tel_href.replace("tel:", "");
    const about = el("span", "", name ? t(name) : r.name);
    for (const other of r.contact.split(" or ").filter((n) => n !== number)) add(about, " · ", el("span", "whole", other));
    add(a, el("b", "", number), about, el("i", "", t("call")));
    li.appendChild(a);
    calls.appendChild(li);
  }
  panel.appendChild(calls);
  if (view.numbersFirst) panel.appendChild(words);
  if (elsewhere) panel.appendChild(el("p", "outside", t("outside")));
  if (cause) panel.appendChild(el("p", "small", cause));
  if (view.takesFocus) queueMicrotask(() => heading.focus({ preventScroll: true }));
  return panel;
}
