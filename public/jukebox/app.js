// Christmas jukebox. The TV page plays the music and holds the queue and votes.
// Phones connect straight to it over WebRTC (PeerJS); the public PeerJS server only introduces them.
"use strict";
const DEFAULT_MSG = "Welcome to Christmas!";
const MAX_WAITING = 5; // songs one guest can have in line at once
const PRE = "xmas-jukebox-";
const params = new URLSearchParams(location.search);
// ?broker=host:port uses your own PeerJS server instead of the public one
const PEER_OPTS = (() => { const b = params.get("broker"); if (!b) return { debug: 0 }; const [host, port] = b.split(":"); return { host, port: +port || 443, path: "/", secure: !/^(localhost|127\.|192\.168\.|10\.)/.test(host), debug: 0 }; })();

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem("jk-" + k)); } catch (e) { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem("jk-" + k) : localStorage.setItem("jk-" + k, JSON.stringify(v)); } catch (e) {} },
};
const rand = (n, abc) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => abc[x % abc.length]).join("");
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ", ALNUM = "abcdefghijkmnpqrstuvwxyz23456789";
const isId = (v) => typeof v === "string" && /^[\w-]{11}$/.test(v);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const videoId = (s) => (String(s).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:shorts\/|live\/|embed\/|v\/|watch\?(?:[^\s#]*&)?v=))([\w-]{11})(?![\w-])/i) || [])[1];
const unhtml = (s) => new DOMParser().parseFromString(String(s), "text/html").documentElement.textContent;

// "Sia - Snowman [Official Video]" by "Sia" becomes { t: "Snowman", a: "Sia" }
function tidy(title, author) {
  let t = clip(title, 200).replace(/\s*[([][^)\]]*\b(official|lyrics?|audio|video|visuali[sz]er|remaster(ed)?|hd|hq|4k)\b[^)\]]*[)\]]/gi, "").trim() || clip(title, 200);
  let a = clip(author, 90).replace(/ - Topic$/, "").replace(/VEVO$/i, "").trim();
  const m = t.match(/^(.{2,60}?)\s+[-–—]\s+(.+)$/);
  if (m) { a = m[1]; t = m[2]; }
  return { t: clip(t, 120), a: clip(a, 90) };
}

const UP = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10h4v11H2zM8 21V10l5-8c1.700 0 2.600 1.300 2.200 3L14 9h6.200c1.300 0 2.100 1.200 1.700 2.400l-2.600 8A2.300 2.300 0 0 1 17 21z"/></svg>';
const DOWN = UP.replace("<path", '<path transform="rotate(180 12 12)"');
// The picture: photo.jpg, or one the host uploaded (a small JPEG data URL kept in the TV's browser)
let PIC = null;
const okPic = (x) => typeof x === "string" && x.length < 700000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x);
const PHOTO_ALT = "Portrait of Melania Trump in a black suit with her arms crossed";
const arch = () => `<img class="arch${PIC ? " own" : ""}" src="${PIC || "photo.jpg"}" alt="${PIC ? "The host's picture" : PHOTO_ALT}">`;
function setPic(x) { PIC = okPic(x) ? x : null; for (const i of document.querySelectorAll("img.arch")) { i.src = PIC || "photo.jpg"; i.alt = PIC ? "The host's picture" : PHOTO_ALT; i.classList.toggle("own", !!PIC); i.classList.remove("hold"); } for (const b of document.querySelectorAll(".orig")) b.hidden = !PIC; }
const picCtl = () => `<div class="row"><label class="btn quiet">Change picture<input class="vh pick" type="file" accept="image/*"></label><button type="button" class="quiet orig"${PIC ? "" : " hidden"}>Use the original</button></div>`;
function onPic(root, save) { // save gets a data URL, or null for the original
  $(".pick", root).onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { save(await shrink(f)); } catch (x) { toast("That file didn't open as a picture. Try a JPG or PNG."); } };
  $(".orig", root).onclick = () => save(null);
}
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try {
    await img.decode();
    for (const [side, q] of [[1200, 0.84], [900, 0.75], [600, 0.7]]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext("2d"); g.fillStyle = "#fff6e9"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const d = c.toDataURL("image/jpeg", q); if (okPic(d)) return d;
    }
    throw new Error("too big");
  } finally { URL.revokeObjectURL(url); }
}
const LIGHTS = (() => { // a sagging string of bulbs across the top
  const c = ["#ffc24b", "#9fe3cf", "#fff6e9", "#2f9e6e"]; let d = "M0 4", b = "";
  for (let i = 0; i < 12; i++) { d += `q50 34 100 0`; for (const [x, y] of [[20, 15], [50, 21], [80, 15]]) { const k = c[(i * 3 + (x - 20) / 30) % 4]; b += `<path d="M${i * 100 + x - 3} ${y - 1}h6v5h-6z" fill="#3c0509"/><ellipse cx="${i * 100 + x}" cy="${y + 11}" rx="5.500" ry="8" fill="${k}"/>`; } }
  return `<svg class="lights" viewBox="0 0 1200 44" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="${d}" fill="none" stroke="#3c0509" stroke-width="2.500"/>${b}</svg>`;
})();
const strip = (s, cls = "", extra = "", lead = "") => `<li class="strip ${cls}">${lead}<div><b>${esc(s.t)}</b><span>${esc(s.a)}</span>${s.by ? `<small>Queued by ${esc(s.by)}</small>` : ""}</div>${extra}</li>`;
const put = (el, html) => { if (el && el._h !== html) { el._h = html; el.innerHTML = html; } };
let toastT;
function toast(m, ms = 3500) { const el = $("#toast"); el.textContent = m; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), ms); }
const base = () => location.origin + location.pathname + location.search;
const qr = (text) => { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 4, scalable: true }); };

// ---------------------------------------------------------------- the TV
class Jukebox {
  constructor(saved, msg) {
    this.S = Object.assign({ code: rand(4, LETTERS), key: rand(16, ALNUM), msg: DEFAULT_MSG, queue: [], now: null, votes: {}, meta: {}, played: [], bad: [], vol: 80, n: 0 }, saved); this.S.pv = PIC ? this.S.pv || rand(8, ALNUM) : "";
    if (msg != null) this.S.msg = clip(msg, 90) || DEFAULT_MSG;
    this.conns = new Map(); this.bag = []; this.fails = 0; this.loadedAt = 0; this.playing = false; this.net = "wait"; this.finds = new Map();
    for (const [v, t, a] of SONGS) this.S.meta[v] = { t, a };
    this.fill();
  }
  fill() { // keep a shuffled stretch of the party playlist ready
    if (this.bag.length > 4) return;
    const skip = new Set([...this.S.bad, ...this.bag, this.S.now?.v, ...this.S.queue.map((q) => q.v)]);
    const ok = SONGS.map((s) => s[0]).filter((v) => !skip.has(v)), fresh = ok.filter((v) => !this.S.played.includes(v));
    this.bag.push(...shuffle(fresh), ...(fresh.length > 4 ? [] : shuffle(ok.filter((v) => !fresh.includes(v)))));
  }
  song(v) { return { v, ...(this.S.meta[v] || { t: "YouTube video", a: "" }) }; }
  tally(v) { let g = 0, b = 0; for (const d of Object.values(this.S.votes[v] || {})) d > 0 ? g++ : b++; return { g, b }; }

  start() {
    $("#app").innerHTML = `<main class="tv">${LIGHTS}<div class="photo">${arch()}</div><h1></h1>
      <section class="stage"><div class="screen"><div id="yt"></div><p class="note" hidden></p></div><div class="playing"></div></section>
      <aside class="side"><div class="join"><div class="qr"></div><p>Scan to queue songs and vote<strong>${esc(this.S.code)}</strong><span id="netline"></span></p></div>
        <h2>Up next</h2><ol class="stack" id="next"></ol><div class="tops"></div></aside>
      <button id="hostbtn" class="quiet">Host controls</button></main>
      <dialog aria-labelledby="ht"><h2 id="ht">Host controls</h2><div class="cols"><div><div class="qr" id="hostqr"></div></div><div class="form">
        <form id="msgf"><label for="msg">Welcome message</label><div class="row"><input id="msg" type="text" maxlength="90" autocomplete="off"><button>Save</button></div></form>
        ${picCtl()}
        <div class="row"><button id="pp" type="button"></button><button id="sk" type="button">Skip song</button></div>
        <div><label for="vol">Volume</label><input id="vol" type="range" min="0" max="100"></div>
        <details><summary>Set up YouTube search</summary><form id="keyf" class="form"><p class="hint">Lets guests search YouTube for Christmas songs from their phones. Paste a <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Google API key</a> for "YouTube Data API v3", limited to this website. It stays in this browser and is never sent to phones.</p><div class="row"><input id="ytkey" type="password" autocomplete="off" aria-label="YouTube Data API key" placeholder="API key"><button>Save</button></div></form></details>
        <div class="row"><button id="fresh" type="button" class="quiet">Clear songs and votes</button><button id="done" type="button">Close</button></div></div></div></dialog>`;
    const link = base() + "#" + this.S.code;
    $(".join .qr").innerHTML = qr(link);
    $("#hostqr").innerHTML = qr(link + "." + this.S.key) + "<p class='hint'><b>Only you should scan this.</b> It makes your phone the host remote.</p>";
    const dlg = $("dialog"); this.dlg = dlg;
    $("#hostbtn").onclick = () => { $("#msg").value = this.S.msg; $("#vol").value = this.S.vol; $("#ytkey").value = store.get("ytkey") || ""; dlg.showModal(); };
    $("#done").onclick = () => dlg.close();
    $("#msgf").onsubmit = (e) => { e.preventDefault(); this.host({ c: "msg", x: $("#msg").value }); $("#msg").value = this.S.msg; toast("Message saved"); };
    onPic(dlg, (x) => this.picture(x));
    $("#keyf").onsubmit = (e) => { e.preventDefault(); store.set("ytkey", $("#ytkey").value.trim() || null); this.finds.clear(); this.changed(); toast(store.get("ytkey") ? "YouTube search is on" : "YouTube search is off"); };
    $("#pp").onclick = () => this.host({ c: "pause" }); $("#sk").onclick = () => this.host({ c: "skip" });
    $("#vol").oninput = (e) => this.host({ c: "vol", x: +e.target.value });
    const fresh = $("#fresh"); fresh.onclick = () => { if (!fresh.sure) { fresh.sure = 1; fresh.textContent = "Tap again to clear"; setTimeout(() => { fresh.sure = 0; fresh.textContent = "Clear songs and votes"; }, 3000); return; } Object.assign(this.S, { queue: [], votes: {}, played: this.S.now ? [this.S.now.v] : [], bad: [] }); this.changed(); toast("Cleared"); };
    if (!this.S.now) { this.S.now = this.pick(); this.S.played.push(this.S.now.v); }
    this.listen(); this.loadPlayer(); this.changed();
    setInterval(() => this.sweep(), 5000);
    const wake = () => document.visibilityState === "visible" && navigator.wakeLock?.request("screen").catch(() => {}); wake(); document.addEventListener("visibilitychange", wake);
    if (!store.get("hosted")) { store.set("hosted", 1); $("#hostbtn").click(); }
  }

  // --- YouTube player
  loadPlayer() {
    window.onYouTubeIframeAPIReady = () => {
      this.p = new YT.Player("yt", { width: "100%", height: "100%", videoId: this.S.now.v, playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin }, events: {
        onReady: () => { this.ready = true; this.p.setVolume(this.S.vol); this.load(); },
        onStateChange: (e) => this.onState(e.data),
        onError: () => this.onFail(),
      } });
    };
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => this.note("YouTube didn't load. Check the internet connection, then refresh this page."); document.head.append(s);
  }
  load() { // play whatever S.now is
    if (!this.ready) return;
    this.loadedAt = Date.now(); this.failing = false; this.note("");
    this.p.loadVideoById(this.S.now.v);
    clearTimeout(this.dog); this.dog = setTimeout(() => { if (!this.playing && !this.failing) this.note("If the music hasn't started, click the video once."); }, 9000);
  }
  onState(st) {
    if (st === 1) {
      this.fails = 0; this.playing = true; this.note("");
      const d = this.p.getVideoData?.(), v = this.S.now.v;
      if (d?.title && d.video_id === v && this.S.meta[v]?.guess) { this.S.meta[v] = tidy(d.title, d.author); }
    } else if (st === 2) this.playing = false;
    else if (st === 0 && Date.now() - this.loadedAt > 1500) { this.playing = false; return this.advance(); }
    this.changed();
  }
  onFail() {
    if (this.failing) return; this.failing = true; this.playing = false; const s = this.song(this.S.now.v);
    if (++this.fails >= 4) { this.note("YouTube isn't playing songs here. Check the internet connection, then use Skip song in Host controls."); return; }
    this.S.bad.push(s.v); this.note(`YouTube won't play "${s.t}" here. Skipping it.`);
    const was = this.S.now; setTimeout(() => { if (this.S.now === was) this.advance(); }, 2800);
  }
  note(m) { const n = $(".screen .note"); n.textContent = m; n.hidden = !m; }
  pick() { this.fill(); return { v: this.bag.shift() || SONGS[0][0] }; }
  advance() {
    this.S.now = this.S.queue.shift() || this.pick();
    this.S.played = [...this.S.played.filter((v) => v !== this.S.now.v), this.S.now.v];
    this.fill(); this.playing = false; this.load(); this.changed();
  }

  // --- phones
  listen() {
    const p = this.peer = new Peer(PRE + this.S.code, PEER_OPTS);
    p.on("open", () => { this.net = "ok"; this.changed(); });
    p.on("connection", (c) => {
      c.on("data", (m) => { try { this.onMsg(c, m); } catch (e) { console.warn(e); } });
      c.on("close", () => this.drop(c)); c.on("error", () => this.drop(c));
    });
    p.on("disconnected", () => { if (p.destroyed || this.peer !== p) return; this.net = "wait"; this.changed(); setTimeout(() => { try { if (!p.destroyed && p.disconnected) p.reconnect(); } catch (e) {} }, 2000); });
    p.on("error", (e) => {
      if (this.peer !== p || !["unavailable-id", "network", "server-error", "socket-error", "socket-closed"].includes(e.type)) return;
      this.net = "wait"; this.changed();
      if (p.destroyed || e.type === "unavailable-id") setTimeout(() => { if (this.peer === p) { try { p.destroy(); } catch (x) {} this.listen(); } }, 3000);
    });
  }
  drop(c) { if (this.conns.delete(c)) this.changed(); }
  sweep() { for (const [c, g] of this.conns) if (Date.now() - g.seen > 20000) { try { c.close(); } catch (e) {} this.drop(c); } }
  tell(c, m) { try { if (c.open) c.send(m); } catch (e) {} }
  onMsg(c, m) {
    if (!m || typeof m !== "object") return;
    if ((m.k === "peek" || m.k === "hello") && m.pv !== this.S.pv) this.tell(c, { k: "pic", x: PIC, pv: this.S.pv });
    if (m.k === "peek") return;
    if (m.k === "hello") {
      if (typeof m.id !== "string" || !/^[a-z0-9]{12,40}$/.test(m.id)) return;
      for (const [o, g] of this.conns) if (g.id === m.id && o !== c) { this.conns.delete(o); try { o.close(); } catch (e) {} }
      this.conns.set(c, { id: m.id, name: clip(m.name, 24) || "A guest", host: m.key === this.S.key, seen: Date.now() });
      if (m.key === this.S.key && this.dlg.open) { this.dlg.close(); toast("Host phone connected"); }
      return this.changed();
    }
    const g = this.conns.get(c); if (!g) return; g.seen = Date.now();
    if (m.k === "ping") return this.tell(c, { k: "pong" });
    if (m.k === "vote" && isId(m.v) && (m.v === this.S.now?.v || this.S.played.includes(m.v))) {
      const V = this.S.votes[m.v] ||= {}; if (m.d === 0) delete V[g.id]; else V[g.id] = m.d > 0 ? 1 : -1;
      return this.changed();
    }
    if (m.k === "add") { const r = this.add(m, g); this.tell(c, { k: "toast", m: r }); return; }
    if (m.k === "find") return this.find(c, g, m);
    if (m.k === "host" && g.host) return this.host(m);
  }
  picture(x) { // keep it, show it, and send it to every phone
    setPic(x); store.set("pic", PIC); this.S.pv = PIC ? rand(8, ALNUM) : ""; this.changed();
    for (const c of this.conns.keys()) this.tell(c, { k: "pic", x: PIC, pv: this.S.pv });
    toast(PIC ? "Picture changed" : "Back to the original picture");
  }
  add(m, g) {
    if (!isId(m.v)) return "That link doesn't look like a YouTube video.";
    const S = this.S, known = SONGS.some((s) => s[0] === m.v);
    if (S.bad.includes(m.v)) return "YouTube won't let that one play here. Try another version.";
    if (S.now?.v === m.v) return "That one is playing right now.";
    const at = S.queue.findIndex((q) => q.v === m.v); if (at >= 0) return `Already in line, number ${at + 1}.`;
    if (S.queue.filter((q) => q.pid === g.id).length >= MAX_WAITING) return `You have ${MAX_WAITING} songs in line. Add more after one plays.`;
    if (S.queue.length >= 200) return "The line is full. Try again soon.";
    if (!known && !(S.meta[m.v] && !S.meta[m.v].guess)) { const t = clip(m.t, 120); S.meta[m.v] = t ? { t, a: clip(m.a, 90) } : { t: "YouTube video", a: "", guess: 1 }; }
    S.queue.push({ u: ++S.n, v: m.v, by: g.name, pid: g.id }); this.bag = this.bag.filter((v) => v !== m.v); this.fill(); this.changed();
    toast(`${g.name} queued ${S.meta[m.v].t}`);
    return `Queued. It's number ${S.queue.length} in line.`;
  }
  host(m) {
    const S = this.S, i = S.queue.findIndex((q) => q.u === m.u);
    if (m.c === "pic") return void ((m.x === null || okPic(m.x)) && this.picture(m.x));
    if (m.c === "msg") S.msg = clip(m.x, 90) || DEFAULT_MSG;
    else if (m.c === "skip") { this.fails = 0; return this.advance(); }
    else if (m.c === "pause") { if (this.ready) this.playing ? this.p.pauseVideo() : this.p.playVideo(); return; }
    else if (m.c === "vol" && Number.isFinite(m.x)) { S.vol = Math.max(0, Math.min(100, Math.round(m.x))); if (this.ready) { this.p.unMute?.(); this.p.setVolume(S.vol); } }
    else if (m.c === "remove" && i >= 0) S.queue.splice(i, 1);
    else if (m.c === "top" && i >= 0) S.queue.unshift(...S.queue.splice(i, 1));
    this.changed();
  }
  async find(c, g, m) { // the key stays here; phones only get results
    const key = store.get("ytkey"), q0 = clip(m.q, 80), q = q0.length > 1 && !/christmas|xmas|noel|noël/i.test(q0) ? q0 + " christmas" : q0, r = m.r, done = (x) => this.tell(c, { k: "found", r, ...x });
    if (!key || q.length < 2) return done({ err: "Search isn't available." });
    const id = q.toLowerCase(); if (this.finds.has(id)) return done({ items: this.finds.get(id) });
    if (Date.now() - (g.last || 0) < 1500) return done({ err: "One moment, then search again." }); g.last = Date.now();
    try {
      const res = await fetch("https://www.googleapis.com/youtube/v3/search?" + new URLSearchParams({ part: "snippet", type: "video", videoEmbeddable: "true", maxResults: "10", q, key })), j = await res.json();
      if (!res.ok) throw new Error(j.error?.errors?.[0]?.reason || res.status);
      const items = j.items.filter((x) => isId(x.id?.videoId)).map((x) => ({ v: x.id.videoId, ...tidy(unhtml(x.snippet.title), unhtml(x.snippet.channelTitle)) }));
      this.finds.set(id, items); done({ items });
    } catch (e) { done({ err: /quota/i.test(e.message) ? "YouTube search has hit its daily limit. You can still paste a link." : "YouTube search didn't work. You can still paste a link." }); }
  }

  // --- what everyone sees
  view() {
    const S = this.S, pub = (q) => ({ ...this.song(q.v), u: q.u, by: q.by }), rank = S.played.filter((v) => !S.bad.includes(v)).map((v) => ({ ...this.song(v), ...this.tally(v) }));
    return { msg: S.msg, now: S.now && { ...pub(S.now), ...this.tally(S.now.v) }, queue: S.queue.map(pub), next: this.bag.slice(0, 4).map((v) => this.song(v)), rank, playing: this.playing, vol: S.vol, search: !!store.get("ytkey") };
  }
  changed() { if (this.due) return; this.due = setTimeout(() => { this.due = 0; this.render(); }, 40); }
  render() {
    const V = this.view(), S = this.S; store.set("tv", { code: S.code, key: S.key, msg: S.msg, queue: S.queue, now: S.now, votes: S.votes, meta: S.meta, played: S.played, bad: S.bad, vol: S.vol, n: S.n, pv: S.pv, at: Date.now() });
    for (const [c, g] of this.conns) { const mine = {}; for (const r of [...V.rank, V.now]) { const d = S.votes[r.v]?.[g.id]; if (d) mine[r.v] = d; } this.tell(c, { k: "state", V, mine, host: g.host }); }
    $("h1").textContent = V.msg; const n = V.now, tot = n.g + n.b;
    put($(".playing"), `<ul class="stack">${strip(n)}</ul>`);
    let me = $(".meter"); if (!me) { me = document.createElement("div"); me.className = "meter"; $(".stage").append(me); me.innerHTML = `<span>${UP}<em></em></span><i><u></u><s></s></i><span>${DOWN}<em></em></span>`; }
    const [a, b] = me.querySelectorAll("em"); a.textContent = `Good ${n.g}`; b.textContent = `Bad ${n.b}`; a.style.fontStyle = b.style.fontStyle = "normal";
    $("u", me).style.width = (tot ? (100 * n.g) / tot : 0) + "%"; $("s", me).style.width = (tot ? (100 * n.b) / tot : 0) + "%";
    const best = ranked(V.rank, 1)[0], worst = ranked(V.rank, -1)[0], room = best || worst ? 3 : 4, up = V.queue.slice(0, room);
    put($("#next"), up.map((q) => strip(q, "one")).join("") + V.next.slice(0, Math.max(0, room - up.length)).map((s) => strip(s, "house one")).join("") + (V.queue.length > room ? `<li>and ${V.queue.length - room} more in line</li>` : ""));
    put($(".tops"), [["Best so far", best, UP], ["Worst so far", worst, DOWN]].filter((x) => x[1]).map(([h, s, ic]) => `<h2>${h}</h2><ul>${strip(s, "one", `<span class="n">${s.g - s.b > 0 ? "+" : ""}${s.g - s.b}</span>`, ic)}</ul>`).join(""));
    $("#netline").textContent = this.net !== "ok" ? "Connecting phones…" : this.conns.size ? `${this.conns.size} phone${this.conns.size > 1 ? "s" : ""} connected` : "";
    $("#pp").textContent = this.playing ? "Pause" : "Play";
  }
}
// dir 1: most liked first. dir -1: most disliked first.
const ranked = (r, dir) => r.filter((s) => (s.g - s.b) * dir > 0).sort((x, y) => dir * ((y.g - y.b) - (x.g - x.b)) || (y.g + y.b) - (x.g + x.b));

// ---------------------------------------------------------------- phones
class Phone {
  constructor(code, key) {
    this.code = code; this.key = key; this.tab = "add"; this.res = null; this.rid = 0;
    this.id = store.get("me"); if (!this.id) store.set("me", this.id = rand(20, ALNUM));
  }
  askName() {
    $("#app").innerHTML = `<main class="start"><div>${arch()}</div><div><h1>Join the jukebox</h1><form><label for="nm">Your name</label><input id="nm" type="text" maxlength="24" autocomplete="given-name" enterkeyhint="go"><button>Join</button></form></div></main>`;
    $("img.arch").classList.add("hold"); setTimeout(() => $("img.arch")?.classList.remove("hold"), 4000); this.connect(); // fetch the party's picture while they type
    $("#nm").value = store.get("name") || "";
    $("form").onsubmit = (e) => { e.preventDefault(); this.name = clip($("#nm").value, 24); store.set("name", this.name); this.start(); };
  }
  start() {
    $("#app").innerHTML = `<main class="ph"><header>${arch()}<h1>${esc(DEFAULT_MSG)}</h1></header><p class="wait" role="status">Connecting to the party…</p>
      <section class="now" hidden><ul></ul><div class="vote"><button class="g" data-d="1">${UP}<span></span></button><button class="b" data-d="-1">${DOWN}<span></span></button></div></section>
      <nav role="tablist" hidden>${[["add", "Add"], ["next", "Up next"], ["rank", "Ranking"], ["host", "Host"]].map(([k, t]) => `<button role="tab" data-tab="${k}">${t}</button>`).join("")}</nav>
      <section class="pane" data-pane="add" hidden><div><label for="q">Song, artist or YouTube link</label><input id="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></div><div id="yt" class="pane"></div><ul class="stack" id="list"></ul></section>
      <section class="pane" data-pane="next" hidden></section><section class="pane" data-pane="rank" hidden></section>
      <section class="pane" data-pane="host" hidden><form id="msgf"><label for="msg">Welcome message</label><div class="row"><input id="msg" type="text" maxlength="90" autocomplete="off"><button>Save</button></div></form>
        ${picCtl()}
        <div class="row"><button data-h="pause" id="pp"></button><button data-h="skip">Skip song</button></div><div><label for="vol">Volume</label><input id="vol" type="range" min="0" max="100"></div><p class="hint">To remove a song or move it to the front, open Up next.</p></section></main>`;
    let t; $("#q").oninput = () => { this.res = null; this.link = null; this.rid++; this.pAdd(); clearTimeout(t); const v = videoId($("#q").value); if (v) t = setTimeout(() => this.lookup(v), 150); };
    $("#q").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); if (this.V?.search && !videoId(e.target.value)) this.find(); } };
    $("#msgf").onsubmit = (e) => { e.preventDefault(); this.send({ k: "host", c: "msg", x: $("#msg").value }) && toast("Message saved"); $("#msg").blur(); };
    let vt; $("#vol").oninput = (e) => { clearTimeout(vt); const x = +e.target.value; vt = setTimeout(() => this.send({ k: "host", c: "vol", x }), 80); };
    $("#app").onclick = (e) => this.click(e);
    onPic($('[data-pane="host"]'), (x) => this.send({ k: "host", c: "pic", x }) && toast(x ? "Sending your picture…" : "Back to the original picture"));
    this.joined = true; if (this.c?.open) this.hello(); else this.connect(); setInterval(() => this.beat(), 4000);
    document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && this.beat());
  }
  click(e) {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.tab) { this.tab = d.tab; this.render(); }
    else if (d.d && this.V) { const v = d.v || this.V.now.v, x = +d.d; this.send({ k: "vote", v, d: this.mine[v] === x ? 0 : x }); }
    else if (d.add) { const s = this.find4(d.add); if (this.send({ k: "add", v: d.add, t: s?.t, a: s?.a }) && this.link?.v === d.add) { $("#q").value = ""; this.link = null; this.pAdd(); } }
    else if (d.h) this.send({ k: "host", c: d.h, u: +d.u || undefined });
    else if (b.id === "go") this.find();
  }
  find4(v) { return this.link?.v === v ? this.link : (this.res?.items || []).find((s) => s.v === v) || ((s) => s && { t: s[1], a: s[2] })(SONGS.find((s) => s[0] === v)); }

  // --- connection
  connect() {
    clearTimeout(this.rt); try { this.peer?.destroy(); } catch (e) {} this.c = null; this.last = Date.now();
    const p = this.peer = new Peer(PEER_OPTS), mine = () => this.peer === p;
    p.on("open", () => { if (!mine()) return; const c = this.c = p.connect(PRE + this.code, { reliable: true });
      c.on("open", () => { if (!mine()) return; this.last = Date.now(); this.joined ? this.hello() : c.send({ k: "peek", pv: this.pv }); });
      c.on("data", (m) => mine() && this.onMsg(m)); c.on("close", () => mine() && this.again()); c.on("error", () => mine() && this.again()); });
    p.on("error", (e) => mine() && this.again(e.type === "peer-unavailable" ? `Can't find party ${this.code}. Is the jukebox open on the TV? Still trying…` : null));
  }
  hello() { this.last = Date.now(); this.c.send({ k: "hello", id: this.id, name: this.name, key: this.key || undefined, pv: this.pv }); }
  again(why) { this.on = false; this.wait(why || "Lost the TV for a moment. Reconnecting…"); clearTimeout(this.rt); this.rt = setTimeout(() => this.connect(), 2500); }
  beat() { if (this.on && this.c?.open) try { this.c.send({ k: "ping" }); } catch (e) {} if (Date.now() - this.last > 13000) { this.on = false; this.wait("Still trying to reach the TV. Make sure you're on the same Wi-Fi."); this.connect(); } }
  wait(m) { const w = $(".wait"); if (!w) return; w.textContent = m || ""; w.hidden = !m; }
  send(m) { if (!this.on || !this.c?.open) { toast("Not connected yet. Try again in a moment."); return false; } this.c.send(m); return true; }
  onMsg(m) {
    this.last = Date.now(); if (!m) return;
    if (m.k === "toast") toast(m.m);
    if (m.k === "pic") { this.pv = m.pv; setPic(m.x); }
    if (m.k === "found" && m.r === this.rid) { this.res = m; this.pAdd(); }
    if (m.k === "state") { const first = !this.V; this.on = true; this.wait(""); this.V = m.V; this.mine = m.mine; this.isHost = m.host; if (first) { $(".now").hidden = $("nav").hidden = false; if (m.host) { this.tab = "host"; $("#msg").value = m.V.msg; $("#vol").value = m.V.vol; } } this.render(); }
  }

  // --- adding songs
  async lookup(v) { // title for a pasted link
    const rid = this.rid, url = "https://www.youtube.com/watch?v=" + v; let s = { v, t: "", a: "" };
    for (const u of ["https://www.youtube.com/oembed?format=json&url=", "https://noembed.com/embed?url="]) {
      try { const r = await fetch(u + encodeURIComponent(url), { signal: AbortSignal.timeout(5000) }); if (r.status === 401 || r.status === 403) { s.no = 1; break; } const j = await r.json(); if (/401|403/.test(j.error || "")) { s.no = 1; break; } if (j.title) { Object.assign(s, tidy(j.title, j.author_name)); break; } } catch (e) {}
    }
    if (rid === this.rid) { this.link = s; this.pAdd(); }
  }
  find() { const q = clip($("#q").value, 80); if (q.length < 2) return toast("Type a song or artist first."); this.res = { busy: 1 }; const r = ++this.rid; if (!this.send({ k: "find", q, r })) this.res = null; this.pAdd(); setTimeout(() => { if (this.rid === r && this.res?.busy) { this.res = { err: "Search took too long. Try again, or paste a link." }; this.pAdd(); } }, 12000); }
  addBtn(v) { const V = this.V; return V.now?.v === v ? '<span class="n">Playing</span>' : V.queue.some((q) => q.v === v) ? '<span class="n">In line</span>' : `<button data-add="${esc(v)}">Queue</button>`; }
  row(s) { return isId(s.v) ? strip({ t: s.t || "YouTube video", a: s.a }, "", this.addBtn(s.v), s.pic ? `<img src="https://i.ytimg.com/vi/${s.v}/mqdefault.jpg" alt="">` : "") : ""; }
  pAdd() {
    if (!this.V) return; const raw = $("#q").value, q = raw.trim(), v = videoId(raw); let h = "", list = "";
    if (v) h = !this.link ? "<p>Looking up that video…</p>" : this.link.no ? "<p>YouTube doesn't let that video play outside its own site. Try another version of the song.</p>" : `<ul>${this.row({ ...this.link, pic: 1 })}</ul>`;
    else {
      const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’!,.]/g, ""), words = norm(q).split(/\s+/).filter(Boolean);
      const hit = SONGS.filter((s) => words.every((w) => norm(s[1] + " " + s[2]).includes(w)));
      if (q) {
        if (this.V.search) h = this.res?.busy ? "<p>Searching YouTube…</p>" : this.res?.err ? `<p>${esc(this.res.err)}</p><button id="go">Search YouTube</button>` : this.res ? `<h2>From YouTube</h2><ul class="stack">${this.res.items.map((s) => this.row({ ...s, pic: 1 })).join("") || "<li>Nothing found. Try other words.</li>"}</ul>` : `<button id="go">Search YouTube for "${esc(clip(q, 40))}"</button>`;
        else h = `<a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${esc(encodeURIComponent(q + (/christmas|xmas|noel/i.test(q) ? "" : " christmas")))}">Find "${esc(clip(q, 30))}" on YouTube</a><p class="hint">On the video, tap Share, then Copy link. Come back and paste it in the box above.</p>`;
      }
      list = (hit.length ? `<li><h2>${q ? "On the party playlist" : "Pick from the party playlist"}</h2></li>` : "") + hit.map((s) => this.row({ v: s[0], t: s[1], a: s[2] })).join("");
    }
    put($("#yt"), h); put($("#list"), list);
  }
  render() {
    const V = this.V, n = V.now, m = this.mine; if ($("h1").textContent !== V.msg) $("h1").textContent = V.msg;
    put($(".now ul"), strip(n));
    for (const [c, d, t, k] of [["g", 1, "Good", n.g], ["b", -1, "Bad", n.b]]) { const b = $(".vote ." + c); b.setAttribute("aria-pressed", m[n.v] === d); $("span", b).textContent = `${t} (${k})`; }
    $('[data-tab="host"]').hidden = !this.isHost;
    for (const b of document.querySelectorAll("nav button")) b.setAttribute("aria-selected", b.dataset.tab === this.tab);
    for (const p of document.querySelectorAll("[data-pane]")) p.hidden = p.dataset.pane !== this.tab;
    this.pAdd(); $("#pp").textContent = V.playing ? "Pause" : "Play";
    put($('[data-pane="next"]'), (V.queue.length ? `<h2>In line</h2><ol class="stack">${V.queue.map((q, i) => strip(q, "", this.isHost ? `${i ? `<button class="mini" data-h="top" data-u="${+q.u}" aria-label="Move ${esc(q.t)} to the front"><svg class="i" viewBox="0 0 24 24"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg></button>` : ""}<button class="mini" data-h="remove" data-u="${+q.u}" aria-label="Remove ${esc(q.t)}"><svg class="i" viewBox="0 0 24 24"><path d="M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z"/></svg></button>` : "")).join("")}</ol>` : "<p>No requests in line. Yours would play next.</p>") + `<h2>Then from the party playlist</h2><ol class="stack">${V.next.map((s) => strip(s, "house")).join("")}</ol>`);
    const vote = (s) => { const k = s.g - s.b; return `<button class="mini" data-d="1" data-v="${s.v}" aria-pressed="${m[s.v] === 1}" aria-label="Good song: ${esc(s.t)}">${UP}</button><span class="n">${k > 0 ? "+" : ""}${k}</span><button class="mini b" data-d="-1" data-v="${s.v}" aria-pressed="${m[s.v] === -1}" aria-label="Bad song: ${esc(s.t)}">${DOWN}</button>`; };
    const group = (h, l) => (l.length ? `<h2>${h}</h2><ol class="stack">${l.map((s) => strip(s, "", vote(s))).join("")}</ol>` : "");
    put($('[data-pane="rank"]'), group("Best", ranked(V.rank, 1)) + group("Worst", ranked(V.rank, -1)) + group("Tied or no votes yet", V.rank.filter((s) => s.g === s.b).reverse()));
  }
}

// ---------------------------------------------------------------- first screen
function home() {
  PIC = okPic(store.get("pic")) ? store.get("pic") : null;
  const saved = store.get("tv"), old = saved?.code && saved.key && Date.now() - saved.at < 864e5 ? saved : null;
  $("#app").innerHTML = `<main class="start"><div>${arch()}</div><div><h1></h1><form id="sf"><label for="m0" style="margin:0">Welcome message</label><input id="m0" type="text" maxlength="90" autocomplete="off">${picCtl()}<button>${old ? "Pick up where we left off" : "Start the jukebox on this screen"}</button>${old ? '<button type="button" id="new" class="quiet">Start a new party</button>' : ""}<p class="hint">Use the computer that's plugged into the TV or speakers. Guests join from their phones.</p></form><hr><form id="jf" style="margin-top:8px"><label for="code" style="margin:0">Joining a party?</label><div class="row"><input id="code" type="text" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Code on the TV"><button>Join</button></div></form></div></main>`;
  const m = $("#m0"), h = $("h1"), show = () => (h.textContent = clip(m.value, 90) || DEFAULT_MSG); m.value = old?.msg || store.get("msg") || DEFAULT_MSG; m.oninput = show; show();
  const go = (s) => { store.set("msg", clip(m.value, 90) || null); window.jukebox = new Jukebox(s, m.value); window.jukebox.start(); };
  onPic($("#sf"), (x) => { setPic(x); store.set("pic", PIC); });
  $("#sf").onsubmit = (e) => { e.preventDefault(); go(old); };
  if (old) $("#new").onclick = () => { store.set("hosted", null); go(null); };
  $("#jf").onsubmit = (e) => { e.preventDefault(); const c = $("#code").value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(c)) location.hash = c; else toast("The code is the 4 letters on the TV."); };
}
function route() {
  const [, code, key] = location.hash.match(/^#([A-Za-z]{4})(?:\.([a-z0-9]{16}))?$/) || [];
  if (!code) return home();
  const C = code.toUpperCase(); if (key) { store.set("host-" + C, key); history.replaceState(null, "", base() + "#" + C); }
  window.phone = new Phone(C, key || store.get("host-" + C)); window.phone.askName();
}
addEventListener("hashchange", () => location.reload());
route();
