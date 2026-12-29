// Before the page is drawn: the painting for today, and the reader's saved text size and dark or light panel, so nothing jumps.
// This file reads those choices and the date, and nothing else. Chat text is never kept here (PRV-04).
(function () {
  var root = document.documentElement;
  var order = ["mountain", "ocean", "flute", "storm"]; // the same list as ORDER in web/src/art.ts
  var now = new Date();
  var day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  var p = {};
  try {
    p = JSON.parse(localStorage.getItem("geeta_ai_reading_v1") || "{}") || {};
  } catch (e) {
    /* Storage is off: the page uses its defaults. */
  }
  root.dataset.art = root.dataset.hung = order.indexOf(p.art) >= 0 ? p.art : order[day % 4];
  if (p.size === "l" || p.size === "xl") root.dataset.size = p.size;
  if (p.look === "light" || (p.look === "auto" && matchMedia("(prefers-color-scheme: light)").matches)) root.dataset.theme = "light";
})();
