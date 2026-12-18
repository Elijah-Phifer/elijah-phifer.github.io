/* EP·PAD controller: programs (screens), channel zoom, jog keys, dial, E-stop, boot, clock. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var S = window.EPSound;
  var root = document.documentElement, body = document.body;
  var screen = $("#screen");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var programs = {};
  $$(".program").forEach(function (p) { programs[p.dataset.prog] = p; });
  var current = null, lastChannel = null, halted = false;

  // ---- LEDs & status -------------------------------------------------------------------------
  function led(name, on, blink) {
    var el = $('.led[data-led="' + name + '"]');
    if (!el) return;
    el.classList.toggle("on", !!on); el.classList.toggle("blink", !!blink);
  }
  led("pwr", true);
  function status() {
    $("#sb-state").textContent = halted ? "E-STOP" : "READY";
    led("run", !halted && current !== null);
    led("stop", halted, halted);
  }

  // ---- Theme (auto follows the system) -------------------------------------------------------
  var themes = ["auto", "day", "night"];
  var mq = matchMedia("(prefers-color-scheme: dark)");
  function applyTheme(pref) {
    var night = pref === "night" || (pref === "auto" && mq.matches);
    root.dataset.theme = night ? "night" : "day";
    root.dataset.themePref = pref;
    $("#theme-label").textContent = pref.toUpperCase();
    $('meta[name="theme-color"]').setAttribute("content", night ? "#0d1d48" : "#5ab8f5");
  }
  applyTheme(root.dataset.themePref || "auto");
  mq.addEventListener && mq.addEventListener("change", function () { applyTheme(root.dataset.themePref); });
  $("#key-theme").addEventListener("click", function () {
    var next = themes[(themes.indexOf(root.dataset.themePref) + 1) % 3];
    localStorage.setItem("ep-theme", next); applyTheme(next); S.sfx.press();
  });

  // ---- Sound keys ----------------------------------------------------------------------------
  function soundUi(st) {
    $("#key-music").setAttribute("aria-pressed", String(st.music));
    $("#key-sfx").setAttribute("aria-pressed", String(st.sfx));
    body.classList.toggle("music-on", st.playing);
    led("music", st.playing);
    var m = $("#sb-music"); if (m) m.innerHTML = st.music ? '<i class="fas fa-music"></i>' : '<i class="fas fa-volume-xmark"></i>';
  }
  S.onChange(soundUi); soundUi(S.state());
  function toggleMusic() { S.setMusic(!S.state().music); S.sfx.press(); }
  $("#key-music").addEventListener("click", toggleMusic);
  $("#key-sfx").addEventListener("click", function () { S.setSfx(!S.state().sfx); S.sfx.press(); });
  // Any interaction unlocks audio (browsers require a gesture) and starts music if it's on.
  ["pointerdown", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, function () { if (!booting) S.unlock(); }, { passive: true });
  });

  // Mobile: the side hardware is hidden, so put music + E-stop in the status bar.
  var sb = $(".statusbar");
  var mMusic = document.createElement("button"); mMusic.className = "sb-btn mobile-only"; mMusic.id = "sb-music"; mMusic.type = "button"; mMusic.title = "Music on/off";
  var mStop = document.createElement("button"); mStop.className = "sb-btn stop mobile-only"; mStop.type = "button"; mStop.title = "Emergency stop"; mStop.innerHTML = '<i class="fas fa-circle-stop"></i>';
  sb.insertBefore(mStop, $("#sb-clock")); sb.insertBefore(mMusic, mStop);
  mMusic.addEventListener("click", toggleMusic);
  mStop.addEventListener("click", function () { setHalt(!halted); });
  soundUi(S.state());

  // ---- Clips (crossfading GIF loops; stills while halted) ------------------------------------
  var players = [];
  $$("[data-clips]").forEach(function (box) {
    var imgs = $$(".clip", box), dots = $$("[data-dots] button", box), cap = $("[data-caption]", box);
    var caps = (box.dataset.captions || "").split("|"), i = 0, timer = null, loaded = false;
    function load() {
      if (loaded || reduced) return; loaded = true;
      imgs.forEach(function (im) { im.src = im.dataset.src; });
    }
    function show(n) {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach(function (im, k) { im.classList.toggle("on", k === i); });
      dots.forEach(function (d, k) { d.classList.toggle("on", k === i); });
      if (cap && caps[i]) cap.textContent = caps[i];
    }
    function play() { if (timer || halted || reduced) return; load(); timer = setInterval(function () { show(i + 1); }, 5200); }
    function pause() { clearInterval(timer); timer = null; }
    function still(on) { imgs.forEach(function (im) { im.src = on || !loaded ? im.dataset.still : im.dataset.src; }); }
    dots.forEach(function (d, k) { d.addEventListener("click", function (e) { e.preventDefault(); show(k); pause(); play(); S.sfx.tick(); }); });
    players.push({ box: box, play: play, pause: pause, still: still });
  });
  function syncClips() {
    players.forEach(function (p) {
      var visible = p.box.closest(".program") === programs[current];
      if (visible && !halted) { p.play(); p.still(false); } else { p.pause(); if (halted) p.still(true); }
    });
  }

  // ---- Programs & the channel zoom -----------------------------------------------------------
  function rectIn(el) {
    var a = el.getBoundingClientRect(), b = $("#programs").getBoundingClientRect();
    return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height };
  }
  function zoom(fromEl, reverse, done) {
    if (reduced || !fromEl || !fromEl.getBoundingClientRect().width || !Element.prototype.animate) return done();
    var r = rectIn(fromEl), full = rectIn($("#programs"));
    var z = document.createElement("div"); z.className = "zoomer"; $("#programs").appendChild(z);
    var small = { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: "16px", opacity: 1 };
    var big = { left: "0px", top: "0px", width: full.width + "px", height: full.height + "px", borderRadius: "0px", opacity: 1 };
    var frames = reverse ? [big, small] : [small, big];
    if (reverse) done();
    var a = z.animate(frames, { duration: 360, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "forwards" });
    a.onfinish = function () {
      if (!reverse) done();
      z.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" }).onfinish = function () { z.remove(); };
    };
  }
  function activate(name) {
    Object.keys(programs).forEach(function (k) { programs[k].classList.toggle("active", k === name); });
    var p = programs[name];
    p.classList.remove("fade-in"); void p.offsetWidth; p.classList.add("fade-in");
    $("#sb-prog").textContent = p.dataset.label || name.toUpperCase();
    $("#sb-count").textContent = p.dataset.count || "";
    $$(".softkey").forEach(function (k) { k.classList.toggle("active", k.dataset.prog === name || (name === "tandem" && k.dataset.prog === "projects")); });
    if (name === "cv") { var f = $("iframe", p); if (f && !f.src) f.src = f.dataset.src; }
    clearFocus();
    current = name; status(); syncClips();
  }
  function open(name, opts) {
    if (!programs[name]) name = "home";
    if (name === current) return;
    var prev = current;
    if (!prev || (opts && opts.instant)) return activate(name);
    if (name === "home") {
      S.sfx.back();
      var tile = lastChannel && $('.channel[href="#' + lastChannel + '"]');
      activate("home");
      if (tile) zoom(tile, true, function () {});
      return;
    }
    S.sfx.open();
    var from = prev === "home" ? $('.channel[href="#' + name + '"]') : null;
    lastChannel = name;
    zoom(from, false, function () { activate(name); });
  }
  function route() {
    var h = decodeURIComponent(location.hash.replace(/^#/, ""));
    // Deep links like #rose26-walking-packages or an event id open the program that contains them.
    var target = h && !programs[h] && document.getElementById(h);
    if (target && target.closest(".program")) {
      var prog = target.closest(".program").dataset.prog;
      open(prog);
      target = target.closest("[data-jog]") || target;
      setTimeout(function () { target.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" }); focusItem(target); }, 420);
      return;
    }
    open(h || "home");
  }
  window.addEventListener("hashchange", route);
  $$(".softkey").forEach(function (k) { k.addEventListener("click", function () { S.unlock(); S.sfx.press(); }); });
  $$(".channel").forEach(function (c) {
    c.addEventListener("mouseenter", function () { S.sfx.tick(); });
    if (c.classList.contains("ch-ext")) c.addEventListener("click", function () { S.sfx.open(); });
  });
  $("#key-back").addEventListener("click", function () { S.sfx.press(); goHome(); });
  function goHome() { if (current !== "home") location.hash = "home"; }

  // ---- Jog: spatial navigation over [data-jog] items in the active program -------------------
  var focused = null;
  function items() {
    return $$("[data-jog]", programs[current]).filter(function (el) { return el.offsetParent !== null && !el.closest("[hidden]"); });
  }
  function clearFocus() { if (focused) focused.classList.remove("jog-focus"); focused = null; }
  function focusItem(el) {
    clearFocus(); if (!el) return;
    focused = el; el.classList.add("jog-focus");
    el.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    if (el.tabIndex >= 0 || el.matches("a, button")) el.focus({ preventScroll: true });
  }
  function jog(dir) {
    var list = items();
    if (!list.length) return;
    S.sfx.tick();
    if (!focused || list.indexOf(focused) < 0) return focusItem(list[0]);
    var a = focused.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, bestScore = Infinity;
    list.forEach(function (el) {
      if (el === focused) return;
      var b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, dx = bx - ax, dy = by - ay;
      var along = dir === "left" ? -dx : dir === "right" ? dx : dir === "up" ? -dy : dy;
      var across = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
      if (along <= 4) return;
      var score = along + across * 2.2;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (best) focusItem(best);
    else if (dir === "down" || dir === "up") programs[current].scrollBy({ top: dir === "down" ? 160 : -160, behavior: reduced ? "auto" : "smooth" });
  }
  function ok() {
    if (!focused) { var l = items(); return l[0] && focusItem(l[0]); }
    S.sfx.press();
    if (focused.matches("a, button, summary")) focused.click();
    else { var inner = $("a, summary, button", focused); if (inner) inner.click(); }
  }
  $$("[data-jog]", $(".jog")).forEach(function (b) {
    b.addEventListener("click", function () { S.unlock(); b.dataset.jog === "ok" ? ok() : jog(b.dataset.jog); });
  });
  var KEYMAP = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
  document.addEventListener("keydown", function (e) {
    if (e.target.matches && e.target.matches("input, textarea, select")) return;
    if (booting) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); finishBoot(true); } else if (e.key === "Escape") finishBoot(false); return; }
    if (KEYMAP[e.key]) { e.preventDefault(); jog(KEYMAP[e.key]); press('[data-jog="' + KEYMAP[e.key] + '"]'); }
    else if (e.key === "Enter" && focused && !e.target.matches("a, button, summary")) { e.preventDefault(); ok(); press(".jog-ok"); }
    else if (e.key === "Escape") { if (!$("#help").hidden) closeHelp(); else { goHome(); press("#key-back"); } }
    else if (e.key === "m" || e.key === "M") { toggleMusic(); press("#key-music"); }
    else if (e.key === "PageDown" || e.key === "PageUp") { e.preventDefault(); spin(e.key === "PageDown" ? 300 : -300); }
  });
  function press(sel) { var k = $(sel); if (!k) return; k.classList.add("pressed"); setTimeout(function () { k.classList.remove("pressed"); }, 120); }

  // ---- Dial: drag to rotate, or scroll over it; scrolls the active program ---------------------
  var dial = $("#dial"), angle = 0;
  function spin(px) {
    angle += px * 0.6; dial.style.transform = "rotate(" + angle + "deg)";
    programs[current].scrollBy({ top: px });
    if (Math.abs(px) > 2) S.sfx.tick();
  }
  dial.addEventListener("wheel", function (e) { e.preventDefault(); spin(e.deltaY); }, { passive: false });
  var drag = null;
  dial.addEventListener("pointerdown", function (e) {
    var r = dial.getBoundingClientRect();
    drag = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, a: null, acc: 0 };
    dial.setPointerCapture(e.pointerId); dial.classList.add("grabbing");
  });
  dial.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx) * 180 / Math.PI;
    if (drag.a !== null) {
      var d = a - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
      angle += d; dial.style.transform = "rotate(" + angle + "deg)";
      programs[current].scrollBy({ top: d * 4 });
      drag.acc += Math.abs(d); if (drag.acc > 18) { drag.acc = 0; S.sfx.tick(); }
    }
    drag.a = a;
  });
  ["pointerup", "pointercancel"].forEach(function (ev) { dial.addEventListener(ev, function () { drag = null; dial.classList.remove("grabbing"); }); });
  dial.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.stopPropagation(); e.preventDefault(); spin(e.key === "ArrowDown" ? 80 : -80); }
  });

  // ---- E-stop --------------------------------------------------------------------------------
  var estop = $("#estop");
  function setHalt(on) {
    halted = on;
    body.classList.toggle("halted", on);
    estop.setAttribute("aria-pressed", String(on));
    if (on) S.sfx.stop(); else { estop.classList.remove("twist"); void estop.offsetWidth; estop.classList.add("twist"); }
    S.halt(on);
    status(); syncClips();
  }
  estop.addEventListener("click", function () { S.unlock(); setHalt(!halted); });

  // ---- Clock ---------------------------------------------------------------------------------
  function clock() {
    var d = new Date();
    var t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    $("#sb-clock").textContent = t;
    $("#menu-time").textContent = t.replace(/\s?[AP]M$/i, "");
    $("#menu-date").textContent = d.toLocaleDateString([], { weekday: "short", month: "numeric", day: "numeric" });
  }
  clock(); setInterval(clock, 15000);

  // ---- Help ----------------------------------------------------------------------------------
  function closeHelp() { $("#help").hidden = true; }
  $("#help-btn").addEventListener("click", function () { $("#help").hidden = !$("#help").hidden; S.sfx.press(); });
  $("#help-close").addEventListener("click", closeHelp);

  // ---- Boot (once per browser session) -------------------------------------------------------
  var booting = false, bootTimers = [];
  var boot = $("#boot");
  function finishBoot(withSound) {
    if (!booting) return;
    booting = false;
    bootTimers.forEach(clearTimeout);
    sessionStorage.setItem("ep-booted", "1");
    if (withSound) { S.unlock(); setTimeout(S.sfx.start, 60); }
    boot.classList.add("out");
    setTimeout(function () { boot.hidden = true; }, 520);
    led("run", true);
  }
  function runBoot() {
    booting = true; boot.hidden = false;
    led("run", true, true);
    var lines = $$("#boot-log li"), step = reduced ? 60 : 300;
    lines.forEach(function (li, i) {
      bootTimers.push(setTimeout(function () { li.classList.add("show"); }, 200 + i * step));
      bootTimers.push(setTimeout(function () { li.classList.add("done"); $("#boot-bar").style.width = ((i + 1) / lines.length) * 100 + "%"; }, 200 + i * step + step * 0.8));
    });
    bootTimers.push(setTimeout(function () {
      led("run", true, false);
      $("#boot-start").hidden = false; $("#boot-hint").hidden = !S.state().music;
      $("#boot-start").focus({ preventScroll: true });
    }, 300 + lines.length * step));
    // Don't hold anyone hostage: continue quietly after a while.
    bootTimers.push(setTimeout(function () { finishBoot(false); }, 9000 + lines.length * step));
  }
  $("#boot-start").addEventListener("click", function () { finishBoot(true); });
  $("#boot-skip").addEventListener("click", function () { finishBoot(false); });
  boot.addEventListener("click", function (e) { if (!$("#boot-start").hidden && e.target === boot) finishBoot(true); });

  // ---- LinkedIn channel: "NEW" badge for posts from the last two weeks --------------------------
  $$("[data-new]").forEach(function (el) {
    var t = Date.parse(el.dataset.new + "T12:00:00");
    if (t && Date.now() - t < 14 * 864e5) el.hidden = false;
  });

  // ---- Go ------------------------------------------------------------------------------------
  route();
  if (!sessionStorage.getItem("ep-booted")) runBoot();
  status();
})();
