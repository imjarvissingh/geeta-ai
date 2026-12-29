// Before the page is drawn: the painting for today, and the reader's saved text size and dark or light panel, so nothing jumps.
// It also loads the page once more if its style sheet or script did not come. For its choices it reads those and the date, nothing else. Chat text is never kept here (PRV-04).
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

  // Just after an update, the page can be the new one while its style sheet is still asked of a place that has the old one.
  // Once in a visit, a few seconds later, it is asked for again. Never twice, so a page that cannot load does not go round and round.
  addEventListener(
    "error",
    function (e) {
      var from = (e.target && (e.target.href || e.target.src)) || "";
      if (String(from).indexOf(location.origin + "/assets/") !== 0) return;
      try {
        if (sessionStorage.getItem("geeta_ai_reloaded")) return;
        sessionStorage.setItem("geeta_ai_reloaded", "1");
      } catch (e) {
        return;
      }
      setTimeout(function () { location.reload(); }, 3000);
    },
    true
  );
})();
