/* Another language makes the words above longer or shorter. What was being read stays under the reader's eyes. */

type Box = { top: number; height: number };
const boxOf = (el: Element): Box => el.getBoundingClientRect();

/** Remembers what stands a third of the way down the screen. Once `view` is drawn again, the answer says how far to scroll to bring it back. */
export function keepPlace(view: Element, line = window.innerHeight / 3): () => number {
  const path: { child: number; of: number; share: number }[] = [];
  let el = view;
  for (;;) {
    const kids = [...el.children];
    const child = kids.findIndex((kid) => boxOf(kid).height > 0 && boxOf(kid).top + boxOf(kid).height > line);
    if (child < 0) break;
    el = kids[child]!;
    const { top, height } = boxOf(el);
    path.push({ child, of: kids.length, share: Math.max(0, (line - top) / height) });
    // The line stands in a gap above this one: near enough.
    if (top > line) break;
  }
  return () => {
    let now = view;
    let share: number | null = null;
    for (const step of path) {
      const next = now.children[step.child];
      // A verse has its parts in another order in Hindi. The verse itself is then the place.
      if (!next || now.children.length !== step.of || !boxOf(next).height) break;
      [now, share] = [next, step.share];
    }
    if (share === null) return 0;
    const { top, height } = boxOf(now);
    return top + share * height - line;
  };
}
