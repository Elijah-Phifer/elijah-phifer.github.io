/* Picks light or dark before the page paints. Light from 7 AM to 7 PM in the visitor's own time, dark otherwise.
   A visitor's choice (the sun/moon button) holds until the next 7 AM or 7 PM. Loaded in <head> without defer. */
(function (w) {
  "use strict";
  var KEY = "ep-theme-override";
  function auto(d) { var h = d.getHours(); return h >= 7 && h < 19 ? "day" : "night"; }
  function nextSwitch(d) {
    var n = new Date(d.getTime()), h = d.getHours();
    if (h < 7) n.setHours(7, 0, 0, 0);
    else if (h < 19) n.setHours(19, 0, 0, 0);
    else { n.setDate(n.getDate() + 1); n.setHours(7, 0, 0, 0); }
    return n.getTime();
  }
  // Falls back to memory when storage is blocked (private mode, sandboxed frames), so the button still works.
  var mem = {};
  var memStore = { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } };
  function store() { try { var ls = w.localStorage; ls.getItem(KEY); return ls; } catch (e) { return memStore; } }
  var api = {
    auto: auto,
    nextSwitch: nextSwitch,
    current: function (now) {
      var d = now || new Date(), ls = store();
      try {
        var o = ls && JSON.parse(ls.getItem(KEY) || "null");
        if (o && o.until > d.getTime() && (o.theme === "day" || o.theme === "night")) return o.theme;
      } catch (e) {}
      return auto(d);
    },
    override: function (theme, now) {
      var d = now || new Date(), ls = store();
      if (theme === auto(d)) ls.removeItem(KEY);
      else ls.setItem(KEY, JSON.stringify({ theme: theme, until: nextSwitch(d) }));
    },
  };
  w.EPTheme = api;
  if (w.document) {
    var root = w.document.documentElement;
    root.dataset.theme = api.current();
    var booted = false;
    try { booted = !!w.sessionStorage.getItem("ep-booted"); } catch (e) {}
    if (root.dataset.page === "home" && !booted && w.location.hash.length < 2) {
      root.classList.add("booting");
      // If the page script never arrives, don't leave the boot screen up.
      w.setTimeout(function () { if (!w.EPSiteReady) root.classList.remove("booting"); }, 5000);
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
