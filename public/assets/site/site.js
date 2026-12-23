/* elijahphifer.com: tabs, day/night theme by the clock, music and click sounds, Tandem player. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var S = window.EPSound;
  var root = document.documentElement;
  window.EPSiteReady = true;
  root.classList.add("js");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function icon(btn, name) { $("img", btn).src = "/assets/site/icons/" + name + ".png"; }

  // ---- Theme: light from 7 AM to 7 PM local time, dark otherwise. --------------------------------
  // The button overrides it until the next 7 AM or 7 PM, then the clock takes over again.
  var T = window.EPTheme, themeBtn = $("#theme-btn");
  function paintTheme() {
    var night = T.current() === "night";
    root.dataset.theme = night ? "night" : "day";
    icon(themeBtn, night ? "weather-clear-night" : "weather-clear");
    $("span", themeBtn).textContent = night ? "Night" : "Day";
    themeBtn.title = night ? "Switch to day" : "Switch to night";
    themeBtn.setAttribute("aria-label", themeBtn.title);
    $('meta[name="theme-color"]').setAttribute("content", night ? "#05242c" : "#3aa0e8");
  }
  paintTheme();
  setInterval(paintTheme, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) paintTheme(); });
  themeBtn.addEventListener("click", function () { T.override(T.current() === "night" ? "day" : "night"); paintTheme(); });

  $$("[data-print]").forEach(function (b) { b.addEventListener("click", function () { window.print(); }); });

  // ---- Tabs: each section is a tab, and the address (#projects) says which one is open. ----------
  // An address can also point at something inside a tab, such as one paper: that tab opens and scrolls to it.
  var sections = $$(".section"), tabs = $$(".tabs a"), siteTitle = document.title;
  var ALIAS = { home: "about", feed: "posts", prog: "about" }; // addresses from the older site
  function open(id) {
    sections.forEach(function (s) { s.classList.toggle("on", s.id === id); });
    tabs.forEach(function (a) { if (a.dataset.tab === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    var name = (tabs.filter(function (a) { return a.dataset.tab === id; })[0] || {}).textContent || "";
    document.title = id === "about" ? siteTitle : name.trim() + " · " + siteTitle;
    root.dataset.tab = id;
  }
  function target() {
    var h = ""; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    var el = h && document.getElementById(ALIAS[h] || h);
    var sec = el && el.closest(".section");
    return sec ? { section: sec, el: el } : { section: sections[0], el: sections[0] };
  }
  function toTop() {
    // Keep the tab bar in view when it already is; otherwise bring it back to the top of the screen.
    var bar = $(".tabs"), top = bar.getBoundingClientRect().top;
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 8, behavior: "instant" });
  }
  function route(first) {
    if (location.hash === "#main") return;
    var t = target();
    open(t.section.id);
    if (t.el !== t.section) t.el.scrollIntoView({ block: "start" });
    else if (first) window.scrollTo(0, 0);
    else toTop();
  }
  if (sections.length) {
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.getAttribute("href") === "#main") return;
      e.preventDefault();
      if (location.hash !== a.getAttribute("href")) history.pushState(null, "", a.getAttribute("href"));
      route();
    });
    window.addEventListener("popstate", function () { route(); });
    window.addEventListener("hashchange", function () { route(); });
    route(true);
  }

  // ---- "New" badge for posts and media from the last two weeks -----------------------------------
  $$("[data-new]").forEach(function (el) {
    var t = Date.parse(el.dataset.new + "T12:00:00");
    if (t && Date.now() - t < 14 * 864e5) el.hidden = false;
  });

  // ---- Tandem player: crossfading GIF loops that play only while on screen -----------------------
  $$("[data-clips]").forEach(function (box) {
    var imgs = $$(".clip", box), cap = $("[data-caption]", box), count = $("[data-count]", box), playBtn = $("[data-play]", box);
    var caps = box.dataset.captions.split("|"), i = 0, timer = null, wanted = !reduced, onScreen = false;
    function paint() {
      var running = wanted && onScreen;
      imgs.forEach(function (im, k) {
        im.classList.toggle("on", k === i);
        // Only the clip being watched moves; the rest hold their still picture.
        var src = running && k === i ? im.dataset.src : im.dataset.src.replace(".gif", ".jpg");
        if (im.getAttribute("src") !== src) im.src = src;
      });
      cap.textContent = caps[i]; count.textContent = (i + 1) + " of " + imgs.length;
      playBtn.setAttribute("aria-label", wanted ? "Pause" : "Play");
      $("i", playBtn).className = wanted ? "fas fa-pause" : "fas fa-play";
      clearInterval(timer);
      if (running) timer = setInterval(function () { go(1); }, 5200);
    }
    function go(d) { i = (i + d + imgs.length) % imgs.length; paint(); }
    $("[data-prev]", box).addEventListener("click", function () { go(-1); });
    $("[data-next]", box).addEventListener("click", function () { go(1); });
    playBtn.addEventListener("click", function () { wanted = !wanted; paint(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { onScreen = es[es.length - 1].isIntersecting; paint(); }, { threshold: 0.3 }).observe(box);
    } else onScreen = true;
    paint();
  });

  // ---- Music and clicks: music starts at the visitor's first click unless they turned it off. -----
  if (!S) return; // only the home page has sound
  var musicBtn = $("#music-btn");
  S.onChange(soundUi); soundUi(S.state());
  function soundUi(st) {
    // The button shows what you hear: "on" only while music is really playing.
    musicBtn.setAttribute("aria-pressed", String(st.playing));
    icon(musicBtn, st.playing ? "audio-volume-high" : "audio-volume-muted");
    musicBtn.title = st.playing ? "Turn music off (M)" : "Turn music on (M)";
  }
  function toggleMusic() { S.setMusic(!S.state().playing); }
  musicBtn.addEventListener("click", toggleMusic);
  // The music button and M key decide for themselves; any other first click or key starts the music.
  window.addEventListener("pointerdown", function (e) { if (!musicBtn.contains(e.target)) S.unlock(); }, { passive: true });
  window.addEventListener("keydown", function (e) {
    var plain = !e.metaKey && !e.ctrlKey && !e.altKey;
    if ((e.key === "m" || e.key === "M") && plain) { if (!e.repeat) toggleMusic(); return; }
    if (!musicBtn.contains(document.activeElement)) S.unlock();
  });
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a, button, summary")) S.sfx.press(); });
  tabs.forEach(function (a) { a.addEventListener("mouseenter", function () { S.sfx.tick(); }); });
})();
