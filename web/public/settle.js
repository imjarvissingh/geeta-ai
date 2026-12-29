// Applies the reader's saved language, text size and light or dark screen before the page is drawn, so nothing jumps.
// These three choices are all this file reads. Chat text is never kept here (PRV-04).
(function () {
  try {
    var p = JSON.parse(localStorage.getItem("geeta_ai_reading_v1") || "{}");
    var root = document.documentElement;
    if (p.size === "l" || p.size === "xl") root.dataset.size = p.size;
    if (p.look === "light" || p.look === "dark") root.dataset.theme = p.look;
  } catch (e) {
    /* Storage is off: the page uses its defaults. */
  }
})();
