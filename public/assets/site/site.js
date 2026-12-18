/* elijahphifer.com: day/night theme by the clock, music and click sounds, Tandem clips, nav highlight, boot screen. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var S = window.EPSound;
  var root = document.documentElement, body = document.body;
  window.EPSiteReady = true;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Theme: light from 7 AM to 7 PM local time, dark otherwise. --------------------------------
  // The sun/moon button overrides it until the next 7 AM or 7 PM, then the clock takes over again.
  var T = window.EPTheme;
  function paintTheme() {
    var t = T.current();
    root.dataset.theme = t;
    var b = $("#theme-btn");
    if (b) {
      b.innerHTML = t === "night" ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
      b.title = t === "night" ? "Dark mode (switch to light)" : "Light mode (switch to dark)";
      b.setAttribute("aria-label", b.title);
    }
    var m = $('meta[name="theme-color"]'); if (m) m.setAttribute("content", t === "night" ? "#0d1d48" : "#5ab8f5");
  }
  paintTheme();
  setInterval(paintTheme, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) paintTheme(); });
  var themeBtn = $("#theme-btn");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    T.override(T.current() === "night" ? "day" : "night"); paintTheme(); S && S.sfx.press();
  });

  if (!S) return; // the CV page loads only the theme part

  // ---- Music and clicks ------------------------------------------------------------------------
  var musicBtn = $("#music-btn");
  function soundUi(st) {
    musicBtn.setAttribute("aria-pressed", String(st.music));
    musicBtn.title = st.music ? "Music on (M to turn off)" : "Music off (M to turn on)";
    body.classList.toggle("music-on", st.playing);
  }
  S.onChange(soundUi); soundUi(S.state());
  function toggleMusic() { S.setMusic(!S.state().music); S.sfx.press(); }
  musicBtn.addEventListener("click", toggleMusic);
  ["pointerdown", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, function () { if (!booting) S.unlock(); }, { passive: true });
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.matches && e.target.matches("input, textarea, select")) return;
    if (booting) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); finishBoot(true); } else if (e.key === "Escape") finishBoot(false); return; }
    if ((e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey) toggleMusic();
  });
  $$(".nav a, .aqua-btn, .icon-btn, .pill").forEach(function (el) { el.addEventListener("click", function () { S.sfx.press(); }); });
  $$(".nav a").forEach(function (el) { el.addEventListener("mouseenter", function () { S.sfx.tick(); }); });

  // ---- Tandem clips: crossfading GIF loops that play only while on screen -----------------------
  $$("[data-clips]").forEach(function (box) {
    var imgs = $$(".clip", box), dots = $$("[data-dots] button", box), cap = $("[data-caption]", box);
    var caps = (box.dataset.captions || "").split("|"), i = 0, timer = null, loaded = false;
    function show(n) {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach(function (im, k) { im.classList.toggle("on", k === i); });
      dots.forEach(function (d, k) { d.classList.toggle("on", k === i); });
      if (cap && caps[i]) cap.textContent = caps[i];
    }
    function play() {
      if (timer || reduced) return;
      if (!loaded) { loaded = true; imgs.forEach(function (im) { im.src = im.dataset.src; }); }
      timer = setInterval(function () { show(i + 1); }, 5200);
    }
    function pause() { clearInterval(timer); timer = null; }
    dots.forEach(function (d, k) { d.addEventListener("click", function () { show(k); pause(); play(); S.sfx.tick(); }); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? play() : pause(); }); }, { threshold: 0.3 }).observe(box);
    } else play();
  });

  // ---- Highlight the section in view ----------------------------------------------------------
  var links = {};
  $$(".nav a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
  var visible = {};
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { visible[e.target.id] = e.isIntersecting ? e.intersectionRatio : 0; });
      var best = null, bestR = 0;
      Object.keys(visible).forEach(function (k) { if (visible[k] > bestR) { bestR = visible[k]; best = k; } });
      Object.keys(links).forEach(function (k) { links[k].classList.toggle("active", k === best); });
      var a = best && links[best];
      if (a && a.scrollIntoView && a.parentNode.scrollWidth > a.parentNode.clientWidth) a.parentNode.scrollTo({ left: a.offsetLeft - 40, behavior: "smooth" });
    }, { rootMargin: "-80px 0px -45% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    Object.keys(links).forEach(function (k) { var s = document.getElementById(k); if (s) io.observe(s); });
  }

  // Old addresses from the pendant site (#home, #feed, #tandem) still land in the right place.
  var ALIAS = { home: "about", feed: "posts", prog: "about" };
  function route() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (ALIAS[h]) { history.replaceState(null, "", "#" + ALIAS[h]); var t = document.getElementById(ALIAS[h]); if (t) t.scrollIntoView(); }
  }
  window.addEventListener("hashchange", route);
  route();

  // ---- NEW badge for posts and media from the last two weeks ------------------------------------
  $$("[data-new]").forEach(function (el) {
    var t = Date.parse(el.dataset.new + "T12:00:00");
    if (t && Date.now() - t < 14 * 864e5) el.hidden = false;
  });

  // ---- Boot screen (once per browser session) ------------------------------------------------
  var booting = false, bootTimers = [];
  var boot = $("#boot");
  function finishBoot(withSound) {
    if (!booting) return;
    booting = false;
    bootTimers.forEach(clearTimeout);
    try { sessionStorage.setItem("ep-booted", "1"); } catch (e) {}
    if (withSound) { S.unlock(); setTimeout(S.sfx.start, 60); }
    boot.classList.add("out");
    setTimeout(function () { root.classList.remove("booting"); }, 520);
  }
  function runBoot() {
    booting = true;
    var lines = $$("#boot-log li"), step = reduced ? 60 : 300;
    lines.forEach(function (li, i) {
      bootTimers.push(setTimeout(function () { li.classList.add("show"); }, 200 + i * step));
      bootTimers.push(setTimeout(function () { li.classList.add("done"); $("#boot-bar").style.width = ((i + 1) / lines.length) * 100 + "%"; }, 200 + i * step + step * 0.8));
    });
    bootTimers.push(setTimeout(function () {
      $("#boot-start").hidden = false; $("#boot-hint").hidden = !S.state().music;
      $("#boot-start").focus({ preventScroll: true });
    }, 300 + lines.length * step));
    // Nobody waits forever: carry on quietly after a while.
    bootTimers.push(setTimeout(function () { finishBoot(false); }, 9000 + lines.length * step));
  }
  $("#boot-start").addEventListener("click", function () { finishBoot(true); });
  $("#boot-skip").addEventListener("click", function () { finishBoot(false); });
  boot.addEventListener("click", function (e) { if (!$("#boot-start").hidden && e.target === boot) finishBoot(true); });
  // theme.js decided in <head> whether this visit boots, so the page never flashes first.
  if (root.classList.contains("booting")) runBoot();
})();
