// Test copy only. Shows the real app in phone-sized frames: #w=390x780,360x640&p=today&lang=hi&art=ocean&look=dark&size=m&ask=answer|distress|danger|wait|busy|cards
// "ask" sends a question whose reply is a sample made here, so no AI is called.
// &open shows the first moment again. &to=today goes there from p. &hold=60,200,400 stops the movement at that many ms, one for each frame.
// &trace writes the course of the move to &to in words.
// &idle counts the drawing work: five seconds on p, then the way to "to" (ask by default), then five seconds there without a touch.
// &saved=2.47,6.5&place=2-14 keeps those first. &measure walks through the screens and writes how long the frames took.
(function () {
  var q = new URLSearchParams(location.hash.slice(1)), g = function (k, d) { return q.get(k) || d; };
  addEventListener("hashchange", function () { location.reload(); });
  if (g("lang")) localStorage.setItem("geeta_ai_reading_v1", JSON.stringify({ lang: g("lang", "hi"), art: g("art", "auto"), look: g("look", "dark"), mood: g("mood", "own"), size: g("size", "m") }));
  if (q.has("open")) sessionStorage.removeItem("geeta_ai_opened"); else sessionStorage.setItem("geeta_ai_opened", "1");
  if (q.has("saved")) localStorage.setItem("geeta_ai_saved_v1", JSON.stringify(g("saved").split(",").filter(Boolean)));
  if (q.has("place")) localStorage.setItem("geeta_ai_place_v1", JSON.stringify(g("place").replace("-", ".")));
  var holds = q.has("hold") ? g("hold").split(",").map(Number) : null;
  /** Stops everything that moves in a frame at one moment, so that a still picture can show it. */
  function hold(w, at, when) {
    var until = 0;
    (function look() {
      try {
        var d = w.document;
        if (when(d)) {
          until = until || performance.now() + 900;
          d.getAnimations().forEach(function (a) { if (a.effect && a.effect.getComputedTiming().iterations === Infinity) return; a.pause(); a.currentTime = at; });
          if (performance.now() > until) return;
        }
      } catch (e) { /* not there yet */ }
      requestAnimationFrame(look);
    })();
  }
  /** Writes where the parts of a move are, every few frames, because a picture cannot be taken while a move runs. */
  function trace(w, out) {
    var rows = [], root = w.document.documentElement, t0 = 0, n = 0;
    var css = function (part) { return w.getComputedStyle(root, "::view-transition-" + part); };
    (function look(now) {
      if (root.dataset.way) {
        t0 = t0 || now;
        if (n++ % 3 === 0) {
          var sheet = css("group(sheet)"), img = w.document.querySelector("#hang picture"), c = css("group(carried)");
          rows.push([Math.round(now - t0) + " ms", root.dataset.way, "sheet " + sheet.transform + " " + sheet.width + " x " + sheet.height, "old page " + (+css("old(page)").opacity).toFixed(2), "new page " + (+css("new(page)").opacity).toFixed(2) + " " + css("new(page)").transform, "painting " + (img ? w.getComputedStyle(img).transform : ""), c.transform !== "none" ? "carried " + c.transform : ""].join(" | "));
        }
      } else if (t0) { out.textContent = rows.join("\n"); return; }
      w.requestAnimationFrame(look);
    })(0);
  }
  function measure(w, out) {
    var heavy = [], began = performance.now();
    try { new w.PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { heavy.push(Math.round(e.duration)); }); }).observe({ type: "longtask", buffered: false }); } catch (e) { heavy = null; }
    var steps = ["today", "read", "read-2", "read-2-2", "read-2-3", "read", "more", "ask", "today", "ask"], times = [], last = 0, on = true, marks = [];
    (function tick(now) { if (last) times.push(now - last); last = now; if (on) w.requestAnimationFrame(tick); })(0);
    var i = 0;
    (function next() {
      if (i < steps.length) { marks.push(steps[i]); w.location.hash = steps[i++]; return setTimeout(next, 1500); }
      on = false;
      times = times.slice(1).sort(function (a, b) { return a - b; });
      var at = function (p) { return Math.round(times[Math.floor((times.length - 1) * p)] * 10) / 10; };
      out.textContent = marks.length + " moves, " + times.length + " frames. Middle " + at(0.5) + " ms, 95% under " + at(0.95) + " ms, 99% under " + at(0.99) + " ms, longest " + at(1) + " ms. Over 34 ms: " + times.filter(function (t) { return t > 34; }).length + ". Over 50 ms: " + times.filter(function (t) { return t > 50; }).length + (heavy ? ". Work longer than 50 ms: " + (heavy.length ? heavy.join(", ") + " ms" : "none") : "");
    })();
  }
  /** Counts what a page draws while nobody touches it. */
  function idle(w, out) {
    var P = w.CanvasRenderingContext2D.prototype, ops = 0, frames = 0, script = 0, heavy = [], step = null, first = 0, ready = 0, drawn = 0, made = [];
    var raf = w.requestAnimationFrame.bind(w), make = w.document.createElement.bind(w.document), draw = P.drawImage;
    ["fillRect", "stroke", "fill", "clearRect", "arc"].forEach(function (k) { var was = P[k]; P[k] = function () { ops++; return was.apply(this, arguments); }; });
    P.drawImage = function () {
      ops++;
      var r = draw.apply(this, arguments);
      // The second picture laid down is the flower. Reading one dot makes the browser finish everything before it.
      if (this.canvas.id === "lotus" && first && !ready && ++drawn === 2) { var script0 = performance.now(); this.getImageData(0, 0, 1, 1); ready = performance.now(); made.push("script " + Math.round(script0 - first) + " ms, and " + Math.round(ready - script0) + " ms more to finish the picture"); }
      return r;
    };
    // The same for a canvas drawn by the graphics chip: how many calls, how many corners, and how often it starts a new picture.
    var G = w.WebGL2RenderingContext && w.WebGL2RenderingContext.prototype, corners = 0;
    if (G) [["drawArrays", 2, 0], ["drawElements", 1, 0], ["drawArraysInstanced", 2, 3], ["drawElementsInstanced", 1, 4]].forEach(function (d) { var was = G[d[0]]; G[d[0]] = function () { ops++; corners += arguments[d[1]] * (d[2] ? arguments[d[2]] : 1); return was.apply(this, arguments); }; });
    w.document.createElement = function (t) { var el = make.apply(null, arguments); if (t === "canvas") { first = first || performance.now(); ops++; } return el; };
    w.requestAnimationFrame = function (f) { return raf(function (now) { var a = performance.now(); f(now); script += performance.now() - a; frames++; step = f; }); };
    try { new w.PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { heavy.push(Math.round(e.duration)); }); }).observe({ type: "longtask", buffered: false }); } catch (e) { heavy = null; }
    var row = function (name, then) {
      ops = corners = frames = script = 0; if (heavy) heavy.length = 0;
      var from = performance.now();
      setTimeout(function () {
        var s = (performance.now() - from) / 1000, forever = w.document.getAnimations().filter(function (a) { return a.playState === "running" && a.effect.getComputedTiming().iterations === Infinity; }).length;
        var big = [].map.call(w.document.querySelectorAll("canvas"), function (c) { return c.id + " " + c.width + "x" + c.height + (c.dataset.pace ? ", its own count " + c.dataset.pace + " a second" : "") + (c.dataset.sharp ? ", sharpness " + c.dataset.sharp : ""); }).join(", ") + (corners ? ". " + Math.round(corners / s) + " corners a second" : "");
        out.textContent += "\n" + name + ": " + Math.round(frames / s) + " screen steps a second, " + Math.round(ops / s) + " canvas calls a second, script " + (script / s).toFixed(1) + " ms of each second. Endless style movements: " + forever + ". Canvas: " + (big || "none") + ". Work over 50 ms: " + (heavy ? heavy.join(", ") || "none" : "not known");
        then();
      }, 5000);
    };
    out.style.whiteSpace = "pre-wrap"; out.textContent = innerWidth + " wide, dots " + w.devicePixelRatio;
    row("Still on " + g("p", "ask"), function () {
      w.location.hash = g("to", "ask");
      setTimeout(function () {
        if (made.length) out.textContent += "\nFirst drawing: " + made[0];
        row("Still on " + g("to", "ask"), function () {
          var c = w.document.getElementById("lotus"), n = 0, sum = 0;
          // How long one step takes when the picture has to be finished each time.
          (function one() {
            if (!c || !step || corners || w.WebGL2RenderingContext && c.dataset.pace || n === 30) { if (n) out.textContent += "\nOne whole step, picture finished: " + (sum / n).toFixed(1) + " ms"; out.textContent += "\nDone."; return; }
            var a = performance.now(); step(a + 40 * (n + 1)); c.getContext("2d").getImageData(0, 0, 1, 1); sum += performance.now() - a; n++;
            setTimeout(one, 60);
          })();
        });
      }, 3000);
    });
  }
  /** &pace writes, twice a second, what the page's canvas says about itself. */
  function pace(w, out) {
    var from = performance.now(), seen = "";
    setInterval(function () {
      var c = w.document.getElementById("lotus"), now = c ? "pace " + (c.dataset.pace || "none") + ", sharp " + (c.dataset.sharp || "full") + ", " + c.width + "x" + c.height + ", " + w.document.body.dataset.view + " " + w.document.body.dataset.stage : "no canvas";
      if (now !== seen) { seen = now; out.textContent += ((performance.now() - from) / 1000).toFixed(1) + " s: " + now + "\n"; }
    }, 500);
  }
  if (q.has("first")) localStorage.removeItem("geeta_ai_reading_v1");
  var lang = g("lang", "hi"), hi = lang === "hi", hg = lang === "hinglish", ask = q.get("ask");
  function sse(list) { return list.map(function (e, i) { e[1].v = 1; e[1].seq = i + 1; return "event: " + e[0] + "\ndata: " + JSON.stringify(e[1]) + "\n\n"; }).join(""); }
  function reply(win, real) {
    if (ask === "wait") return new Promise(function () {});
    if (ask === "busy") return Promise.resolve(new win.Response(JSON.stringify({ error: { code: "RATE_LIMITED", message: "x", retry_after_s: 1500 }, safety: "SAFETY_UNAVAILABLE" }), { status: 429 }));
    if (ask === "danger") return Promise.resolve(new win.Response(sse([["support", { message: hi ? "यह एक नमूना है। आप अकेले नहीं हैं। अभी किसी से बात कीजिए।" : hg ? "Ye ek namoona hai. Aap akele nahi hain. Abhi kisi se baat kijiye." : "This is a sample. You are not alone. Please talk to someone now." }], ["done", { outcome: "support" }]])));
    // Three real verses; the sample answer rests on the last one, so that one must stand in full.
    return Promise.all(["18/77", "6/14", "2/47"].map(function (v) { return real("/api/verses/" + v).then(function (r) { return r.json(); }); })).then(function (found) {
      var b = found.map(function (d) { return d.primary; }), label = hi ? "AI का लिखा हुआ (नमूना)" : hg ? "AI ka likha hua (namoona)" : "Written by AI (sample)";
      var say = function (text, ids) { return ["guidance", { label: label, lang: lang, text: text, passage_ids: ids || [] }]; };
      var low = ask === "distress" ? [["warning", { code: "SUPPORT_AVAILABLE", message: "sample" }]] : [], start = low.concat([["citations", { bundles: b, corpus_version: "x" }], ["status", { stage: "reflecting" }]]);
      if (ask === "cards") return new win.Response(sse(start.concat([["done", { outcome: "cards_only" }]])));
      var rest = [
        say(hi ? "लगता है यह चिंता काफ़ी समय से साथ है। इससे थकान होना स्वाभाविक है।" : hg ? "Lagta hai ye chinta kaafi samay se saath hai. Isse thakaan hona swabhavik hai." : "It sounds as if this worry has been with you for a while. Feeling tired of it is natural."),
        say(hi ? "यह श्लोक कहता है कि आपका अधिकार काम पर है, नतीजे पर नहीं। नतीजा कई लोगों और हालात से मिलकर बनता है। आपके हाथ में आज का काम है।" : hg ? "Ye shlok kehta hai ki aapka adhikaar kaam par hai, nateeje par nahi. Nateeja kai logon aur haalaat se milkar banta hai. Aapke haath me aaj ka kaam hai." : "This verse says that your part is the work, not its result. A result is made by many people and many things. What is yours is today’s work.", [b[2].translations[0].id]),
        say(hi ? "आज का कौन सा एक छोटा काम आप आधे घंटे में पूरा कर सकते हैं?" : hg ? "Aaj ka kaun sa ek chhota kaam aap aadhe ghante me poora kar sakte hain?" : "Which one small thing could you finish in the next half hour?"), ["done", { outcome: "complete" }]];
      if (!q.has("slow")) return new win.Response(sse(start.concat(rest)));
      // &slow keeps the reply at the waiting line, with the helpline above it.
      return new win.Response(new win.ReadableStream({ start: function (c) { c.enqueue(new TextEncoder().encode(sse(start))); } }));
    });
  }
  g("w", "390x780").split(",").forEach(function (size, n) {
    var f = document.createElement("iframe"), s = size.split("x");
    f.width = s[0]; f.height = s[1]; f.src = g("url", "/") + "#" + g("p", q.has("first") ? "" : "ask");
    var at = holds && (holds[n] === undefined ? holds[0] : holds[n]);
    if (holds && q.has("open")) setTimeout(function () { hold(f.contentWindow, at, function (d) { return d.documentElement.dataset.opening === "going"; }); }, 0);
    f.onload = function () {
      var w = f.contentWindow;
      if (q.has("pace")) { var said = document.createElement("p"); said.className = "measured"; said.style.whiteSpace = "pre-wrap"; document.body.appendChild(said); pace(w, said); }
      if (q.has("idle")) { var counts = document.createElement("p"); counts.className = "measured"; document.body.appendChild(counts); setTimeout(function () { idle(w, counts); }, 1500); return; }
      if (g("to")) setTimeout(function () {
        if (q.has("trace")) { var log = document.createElement("pre"); log.className = "measured"; log.style.whiteSpace = "pre-wrap"; document.body.appendChild(log); trace(w, log); }
        if (holds) hold(w, at, function (d) { return !!d.documentElement.dataset.way; });
        w.location.hash = g("to");
      }, 2500);
      if (q.has("measure")) { var out = document.createElement("p"); out.className = "measured"; out.textContent = "Measuring…"; document.body.appendChild(out); setTimeout(function () { measure(w, out); }, 2500); }
      // &y=120 scrolls each frame that far, a moment after it opens.
      if (g("y")) setTimeout(function () { w.scrollTo(0, Number(g("y"))); }, 1500);
      if (!ask) return;
      var real = w.fetch.bind(w);
      w.fetch = function (u, o) { return String(u) === "/api/chat" ? reply(w, real) : real(u, o); };
      setTimeout(function () { var d = w.document; d.getElementById("chat-input").value = hi ? "नतीजे की चिंता लगी रहती है" : hg ? "Nateeje ki chinta lagi rehti hai" : "I keep worrying about results"; d.getElementById("chat-form").requestSubmit(); }, 800);
    };
    document.body.appendChild(f);
  });
})();
