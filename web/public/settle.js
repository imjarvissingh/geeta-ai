// Before the page is drawn: the painting for this hour or the one the reader picked, day or night, and their text size. So nothing jumps.
// It also loads the page once more if its style sheet or script did not come. For its choices it reads those and the clock, nothing else. Chat text is never kept here (PRV-04).
(function () {
  var root = document.documentElement;
  var order = ["mountain", "flute", "storm", "ocean"]; // the same lists as ORDER and STARTS in web/src/art.ts
  var starts = [5, 11, 16, 20];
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
  if ((p.mood || p.look) === "light") root.dataset.theme = "light";

  // The independent help sheet remains usable without scripts or storage.
  if (location.pathname === "/support" || location.pathname === "/support.html") {
    addEventListener("DOMContentLoaded", function () {
      var bar = document.getElementById("support-language");
      if (!bar) return;
      var tags = { hi: "hi", en: "en", hinglish: "hi-Latn" };
      function select(tag) {
        root.lang = tag;
        document.querySelectorAll("main [lang]:not(button)").forEach(function (words) {
          words.hidden = words.lang !== tag;
        });
        bar.querySelectorAll("button").forEach(function (choice) {
          choice.setAttribute("aria-pressed", String(choice.lang === tag));
        });
      }
      bar.hidden = false;
      if (Object.hasOwn(tags, p.lang)) select(tags[p.lang]);
      bar.addEventListener("click", function (event) {
        if (event.target.tagName !== "BUTTON") return;
        var tag = event.target.lang;
        select(tag);
        document.getElementById("language-status").textContent = event.target.textContent;
        try {
          p.lang = tag === "hi-Latn" ? "hinglish" : tag;
          localStorage.setItem("geeta_ai_reading_v1", JSON.stringify(p));
        } catch (e) { /* Still usable for this visit. */ }
      });
    });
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
