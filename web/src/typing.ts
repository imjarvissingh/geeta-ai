/* While someone types on a phone, the places at the foot of the page stand aside. Otherwise half of them show behind the keyboard. */

/** Less than this is a browser's own bar sliding in or out. A keyboard takes far more. */
const KEYBOARD_PX = 140;

export function watchTyping(): void {
  const seen = window.visualViewport;
  if (!seen) return;
  let [width, full] = [seen.width, seen.height];
  const look = () => {
    // A phone turned on its side has another height to start from. A page someone has zoomed into has no keyboard for that.
    if (Math.abs(seen.width * seen.scale - width) > 1) [width, full] = [seen.width * seen.scale, 0];
    const height = seen.height * seen.scale;
    full = Math.max(full, height);
    const at = document.activeElement?.tagName;
    const typing = (at === "TEXTAREA" || at === "INPUT") && full - height > KEYBOARD_PX;
    if (typing) document.body.dataset.typing = "yes";
    else delete document.body.dataset.typing;
  };
  seen.addEventListener("resize", look);
  document.addEventListener("focusin", look);
  document.addEventListener("focusout", look);
}
