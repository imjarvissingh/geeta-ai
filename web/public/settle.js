// Before the page is drawn: the theme for this hour or the one the reader picked, their text size, and whether the page opens on its name. So nothing jumps.
// It also loads the page once more if its style sheet or script did not come. For its choices it reads those and the clock, nothing else. Chat text is never kept here (PRV-04).
(function () {
  var root = document.documentElement;
  var order = ["mountain", "flute", "storm", "ocean"]; // the same lists as ORDER, STARTS and LIGHT in web/src/art.ts
  var starts = [5, 11, 16, 20];
  var light = ["mountain", "flute"];
  var hour = new Date().getHours();
  var p = {};
  try {
    p = JSON.parse(localStorage.getItem("geeta_ai_reading_v1") || "{}") || {};
  } catch (e) {
    /* Storage is off: the page uses its defaults. */
  }
  var now = order[3];
  for (var i = 0; i < 4; i++) if (hour >= starts[i]) now = order[i];
  if (order.indexOf(p.art) >= 0) now = p.art;
  root.dataset.hung = now;
  if (p.size === "l" || p.size === "xl") root.dataset.size = p.size;
  if (p.bold === true) root.dataset.bold = "yes";
  var mood = p.mood || (p.look === "light" ? "light" : "own");
  if (mood === "light" || (mood !== "dark" && light.indexOf(now) >= 0)) root.dataset.theme = "light";
  // Once in a visit the page opens on its name. Someone who asked for less motion goes straight in.
  try {
    // The helplines page never waits for anything.
    if (location.pathname.indexOf("/support") !== 0 && !sessionStorage.getItem("geeta_ai_opened") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sessionStorage.setItem("geeta_ai_opened", "1");
      root.dataset.opening = "yes";
    }
  } catch (e) {
    /* No storage: no show. */
  }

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
