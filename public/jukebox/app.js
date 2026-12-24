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
const DEFAULT_PIC = "photo.jpg?v=2", PHOTO_ALT = "Hurry before Santa comes! A cat and a dog in Santa hats sneak Santa's milk and cookies";
// square and wide pictures get a frame their own shape, so nothing is cut off; tall ones fill the arch
document.addEventListener("load", (e) => { const i = e.target; if (i.matches?.("img.arch")) { const k = i.naturalWidth / i.naturalHeight; i.classList.toggle("whole", k > 0.8); i.style.aspectRatio = k > 0.8 ? k : ""; i.closest(".tv")?.classList.toggle("wide", k > 0.8); } }, true);
const arch = () => `<img class="arch${PIC ? " own" : ""}" src="${PIC || DEFAULT_PIC}" alt="${PIC ? "The host's picture" : PHOTO_ALT}">`;
function setPic(x) { PIC = okPic(x) ? x : null; for (const i of document.querySelectorAll("img.arch")) { i.src = PIC || DEFAULT_PIC; i.alt = PIC ? "The host's picture" : PHOTO_ALT; i.classList.toggle("own", !!PIC); i.classList.remove("hold"); } for (const b of document.querySelectorAll(".orig")) b.hidden = !PIC; }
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
const thumb = (v) => (isId(v) ? `<img class="th" src="https://i.ytimg.com/vi/${v}/mqdefault.jpg" alt="" loading="lazy">` : "");
document.addEventListener("error", (e) => { if (e.target.matches?.("img.th")) e.target.remove(); }, true);
const strip = (s, cls = "", extra = "", lead = "") => `<li class="strip ${cls}">${lead || (/\bbare\b/.test(cls) ? "" : thumb(s.v))}<div><b>${esc(s.t)}</b><span>${esc(s.a)}</span>${s.by ? `<small>Queued by ${esc(s.by)}</small>` : ""}</div>${extra}</li>`;
const put = (el, html) => { if (el && el._h !== html) { el._h = html; el.innerHTML = html; } };

// ---------- playlists: the site's own (songs.js), or any public or unlisted YouTube playlist
const SITE_LIST = "The site's playlist", MAX_LIST = 200;
function playlistId(s) {
  s = String(s || "").trim(); if (!s) throw new Error("Paste a YouTube playlist link first.");
  if (/spotify|music\.apple|deezer|tidal|amazon|soundcloud|pandora/i.test(s)) throw new Error("The jukebox plays from YouTube, so it needs a YouTube or YouTube Music playlist link.");
  const id = (s.match(/youtu\.?be.*[?&]list=([\w-]{2,64})/i) || s.match(/^((?:PL|OLAK5uy_|RD|UU|FL)[\w-]{8,60})$/) || [])[1];
  if (!id) throw new Error("That isn't a playlist link. Open the playlist on YouTube, tap Share, then Copy link.");
  if (/^(WL|LL|LM)$/.test(id)) throw new Error("Watch later and Liked videos are private to you. Put the songs in a public or unlisted playlist.");
  return id;
}
async function yt(path, q) { // YouTube Data API, with the host's key
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?` + new URLSearchParams({ ...q, key: store.get("ytkey") })), j = await r.json();
  if (!r.ok) throw new Error(j.error?.errors?.[0]?.reason || r.status); return j;
}
async function details(ids) { const out = new Map(); for (let i = 0; i < ids.length; i += 50) for (const v of (await yt("videos", { part: "snippet,contentDetails,status,topicDetails", id: ids.slice(i, i + 50).join(","), maxResults: 50 })).items || []) out.set(v.id, v); return out; }
const secs = (d) => { const m = String(d).match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const plays = (v) => v && v.status?.embeddable !== false && v.status?.privacyStatus !== "private" && !/^(live|upcoming)$/.test(v.snippet?.liveBroadcastContent);
async function videoInfo(v, raw) { // { t, a } without a key, { no: 1 } if YouTube won't let it play here, {} if unknown
  const url = encodeURIComponent("https://www.youtube.com/watch?v=" + v);
  for (const u of ["https://www.youtube.com/oembed?format=json&url=", "https://noembed.com/embed?url="]) {
    try { const r = await fetch(u + url, { signal: AbortSignal.timeout(5000) }); if ([401, 403, 404].includes(r.status)) return { no: 1 }; const j = await r.json(); if (/401|403|404/.test(j.error || "")) return { no: 1 }; if (j.title) return raw ? { t: clip(j.title, 120), a: clip(j.author_name, 60) } : tidy(j.title, j.author_name); } catch (e) {}
  }
  return {};
}
let apiP; // YouTube's player code, loaded once
const loadYT = () => (apiP ||= new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { apiP = null; no(new Error("YouTube didn't load. Check the internet connection.")); }; document.head.append(s); }));
async function listIds(id) { // read a playlist through YouTube's player; needs no key
  await loadYT(); const box = document.createElement("div"); box.className = "off"; box.innerHTML = "<div></div>"; document.body.append(box); let p;
  try {
    return await new Promise((ok) => {
      const t0 = Date.now(); let ready, t; p = new YT.Player(box.firstChild, { width: 200, height: 200, playerVars: { listType: "playlist", list: id, origin: location.origin }, events: { onReady: () => { ready = 1; p.mute(); } } });
      t = setInterval(() => { const l = (ready && p.getPlaylist?.()) || []; if (l.length || Date.now() - t0 > 12000) { clearInterval(t); ok([...l]); } }, 200);
    });
  } finally { try { p?.destroy(); } catch (e) {} box.remove(); }
}
async function readPlaylist(link, say = () => {}) {
  const id = playlistId(link); let songs = null, total = 0; say("Reading the playlist…");
  if (store.get("ytkey") && !id.startsWith("RD")) try {
    const ids = []; let pageToken = ""; do { const j = await yt("playlistItems", { part: "contentDetails", playlistId: id, maxResults: 50, ...(pageToken && { pageToken }) }); ids.push(...(j.items || []).map((x) => x.contentDetails?.videoId).filter(isId)); pageToken = j.nextPageToken; } while (pageToken && ids.length < MAX_LIST);
    const uniq = [...new Set(ids)].slice(0, MAX_LIST), d = await details(uniq); total = uniq.length;
    songs = uniq.filter((v) => plays(d.get(v))).map((v) => { const s = tidy(d.get(v).snippet.title, d.get(v).snippet.channelTitle); return [v, s.t, s.a]; });
  } catch (e) { songs = null; } // fall through to the keyless way
  if (!songs?.length) {
    const uniq = [...new Set((await listIds(id)).filter(isId))].slice(0, MAX_LIST), got = new Map(); let i = 0, n = 0; total = uniq.length;
    await Promise.all(Array.from({ length: 8 }, async () => { while (i < uniq.length) { const v = uniq[i++]; got.set(v, await videoInfo(v)); say(`Reading song ${++n} of ${uniq.length}…`); } }));
    songs = uniq.filter((v) => !got.get(v).no).map((v) => [v, got.get(v).t || "", got.get(v).a || ""]);
  }
  if (!total) throw new Error("Couldn't open that playlist. Make sure it's Public or Unlisted, not Private.");
  if (!songs.length) throw new Error("YouTube doesn't let any of those videos play on other sites. Try another playlist.");
  let name = ""; try { const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/playlist?list=" + id), { signal: AbortSignal.timeout(5000) }); if (r.ok) name = clip((await r.json()).title, 80); } catch (e) {}
  return { id, name: name || "Your YouTube playlist", songs, left: total - songs.length };
}
const listSaid = (l) => `Now using ${l.name}, ${l.songs.length} song${l.songs.length > 1 ? "s" : ""}.${l.left ? ` Left out ${l.left} that can't play here.` : ""}`;
const listCtl = () => `<form class="plf"><label>Playlist</label><p class="hint plnow"></p><div class="row"><input class="pl" type="text" inputmode="url" autocomplete="off" placeholder="YouTube playlist link" aria-label="YouTube playlist link"><button>Use it</button></div><button type="button" class="quiet plsite">Use the site's playlist</button></form>`;

// ---------- song search: keep real songs, drop everything else YouTube returns
const NOT_SONG = /\b(reacts?|reaction|tutorial|lesson|how to (play|sing)|karaoke|instrumental|backing track|behind the scenes|interview|trailer|review|podcast|vlog|full album|album completo|playlist|compilation|medley|non-?stop|mix|megamix|top \d+|\d+ ?(hours?|hrs?|minutes)|slowed|reverb|nightcore|8d|sped up|ambience|fireplace|yule log|livestream|24\/7|teaser|episode|full movie|scene|shorts?)\b/i;
function songsOnly(found, d, q) {
  const seen = new Set(), rank = (v) => (/ - Topic$/.test(v.snippet.channelTitle) ? 2 : 0) + (/VEVO$/i.test(v.snippet.channelTitle) ? 2 : 0) + (/\bofficial\b/i.test(v.snippet.title) ? 1 : 0);
  return found.map((v) => d.get(v)).filter((v) => {
    if (!plays(v) || v.snippet.categoryId !== "10") return false;
    const len = secs(v.contentDetails.duration), topics = v.topicDetails?.topicCategories || [], odd = v.snippet.title.match(NOT_SONG);
    return len >= 75 && len <= 600 && !(topics.length && !topics.some((t) => /music/i.test(t))) && !(odd && !q.toLowerCase().includes(odd[0].toLowerCase()));
  }).map((v, i) => ({ v, at: i - 3 * rank(v) })).sort((a, b) => a.at - b.at).map(({ v }) => ({ v: v.id, ...tidy(v.snippet.title, v.snippet.channelTitle) }))
    .filter((s) => { const k = (s.t + "|" + s.a).toLowerCase().replace(/[^a-z0-9|]/g, ""); return !seen.has(k) && seen.add(k); }).slice(0, 10);
}
// karaoke versions only; titles stay long so people can tell versions apart
function karaokeOnly(found, d) {
  return found.map((v) => d.get(v)).filter((v) => plays(v) && KARA.test(v.snippet.title) && !/\b(reacts?|reaction|tutorial|how to|compilation|playlist|medley|shorts?|top \d+)\b/i.test(v.snippet.title)).filter((v) => { const n = secs(v.contentDetails.duration); return n >= 75 && n <= 720; })
    .slice(0, 12).map((v) => ({ v: v.id, t: clip(v.snippet.title, 120), a: clip(v.snippet.channelTitle, 60) }));
}
let toastT;
// run fn without the part of the page you're looking at moving, whatever changes size above it
function still(fn) { const p = [...document.querySelectorAll("[data-pane]")].find((x) => !x.hidden), y = p?.getBoundingClientRect().top; fn(); if (p && !p.hidden && scrollY > 0) { const d = p.getBoundingClientRect().top - y; if (Math.abs(d) >= 1) scrollBy({ top: d, behavior: "instant" }); } }
function toast(m, ms = 3500) { const el = $("#toast"); el.textContent = m; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), ms); }
const base = () => location.origin + location.pathname + location.search;
const qr = (text) => { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 4, scalable: true }); };

// ---------------------------------------------------------------- the TV
class Jukebox {
  constructor(saved, msg) {
    this.S = Object.assign({ code: rand(4, LETTERS), key: rand(16, ALNUM), msg: DEFAULT_MSG, queue: [], now: null, votes: {}, meta: {}, played: [], bad: [], vol: 80, n: 0, list: null, F: null, champ: null, mode: "juke", K: null }, saved); if (this.S.K && this.S.K.ph !== "wait") this.unCall(); if (this.S.now?.k) this.S.now = null; this.S.pv = PIC ? this.S.pv || rand(8, ALNUM) : "";
    if (msg != null) this.S.msg = clip(msg, 90) || DEFAULT_MSG;
    this.conns = new Map(); this.bag = []; this.fails = 0; this.loadedAt = 0; this.playing = false; this.net = "wait"; this.finds = new Map();
    this.learn(SONGS); if (this.S.list) this.learn(this.S.list.songs); this.S.lv = this.S.list ? this.S.lv || rand(8, ALNUM) : "";
    this.fill();
  }
  pool() { return this.S.list ? this.S.list.songs : SONGS; }
  learn(songs) { for (const [v, t, a] of songs) this.S.meta[v] = t ? { t, a } : this.S.meta[v] || { t: "YouTube video", a: "", guess: 1 }; }
  useList(l) { // l is null for the site's playlist
    const S = this.S; S.list = l; S.lv = l ? rand(8, ALNUM) : ""; if (l) this.learn(l.songs); this.bag = []; this.fill(); this.changed();
    for (const c of this.conns.keys()) this.tellList(c);
  }
  tellList(c) { this.tell(c, { k: "list", lv: this.S.lv, list: this.S.list && { name: this.S.list.name, songs: this.S.list.songs } }); }
  async setList(link, say) { // returns what to tell the host
    if (link === null) { this.useList(null); return "Back to the site's playlist"; }
    if (this.reading) return "Still reading the last playlist. One moment."; this.reading = true;
    try { const l = await readPlaylist(link, say); this.useList(l); store.set("listlink", clip(link, 300)); return listSaid(l); } catch (e) { return e.message; } finally { this.reading = false; }
  }
  fill() { // keep a shuffled stretch of the party playlist ready
    if (this.bag.length > 12) return;
    const skip = new Set([...this.S.bad, ...this.bag, this.S.now?.v, ...this.S.queue.map((q) => q.v)]);
    const ok = this.pool().map((s) => s[0]).filter((v) => !skip.has(v)), fresh = ok.filter((v) => !this.S.played.includes(v));
    this.bag.push(...shuffle(fresh), ...(fresh.length + this.bag.length > 12 ? [] : shuffle(ok.filter((v) => !fresh.includes(v)))));
  }
  song(v) { return { v, ...(this.S.meta[v] || { t: "YouTube video", a: "" }) }; }
  tally(v) { let g = 0, b = 0; for (const d of Object.values(this.S.votes[v] || {})) d > 0 ? g++ : b++; return { g, b }; }

  start() {
    $("#app").innerHTML = `<main class="tv">${LIGHTS}<div class="left"><div class="photo">${arch()}</div><div class="join"><div class="qr"></div><p><span id="joinsay"></span><strong>${esc(this.S.code)}</strong><span id="netline"></span></p></div></div>
      <header class="top"><h1></h1><button id="hostbtn" class="quiet">Host controls</button></header>
      <section class="stage"><div class="screen"><div id="yt"></div><div class="kcall" hidden></div><p class="note" hidden></p></div><div class="nowbar"><div class="playing"></div><div class="prog"><i></i></div></div><div class="duel" hidden></div><div class="kbar" hidden></div></section>
      <aside class="side"><h2 id="nexth">Up next</h2><ol class="stack" id="next"></ol><div class="tops"></div><div class="bracket" hidden></div><div class="klist" hidden></div></aside><section class="recap" hidden></section></main>
      <dialog aria-labelledby="ht"><h2 id="ht">Host controls</h2><div class="cols"><div class="qr" id="hostqr"></div><div class="form">
        <p>Run the party from another tab on this computer, or from your phone. This screen stays up for everyone.</p>
        <a class="btn" id="tabbtn" target="_blank">Open controls in a new tab</a>
        <p class="hint">If this computer has a second display for the TV, drag this jukebox tab out into its own window there.</p>
        <button id="done" type="button" class="quiet">Close</button></div></div></dialog>`;
    const link = base() + "#" + this.S.code;
    $(".join .qr").innerHTML = qr(link);
    $("#hostqr").innerHTML = qr(link + "." + this.S.key) + "<p class='hint'><b>Only you should scan this.</b> It makes your phone the host remote.</p>";
    const dlg = $("dialog"); this.dlg = dlg;
    $("#tabbtn").href = link + ".tab"; $("#hostbtn").onclick = () => dlg.showModal(); $("#done").onclick = () => dlg.close();
    if (!this.S.now) { this.S.now = this.next(); this.S.played.push(this.S.now.v); }
    setInterval(() => { this.tickFace(); this.tickKara(); }, 300); $(".recap").onclick = (e) => { if (e.target.id === "again") { this.dead = true; store.set("tv", null); store.set("hosted", null); location.reload(); } }; this.listen(); this.loadPlayer(); addEventListener("resize", () => this.fit());
    setInterval(() => { let k = 0; try { k = this.p.getCurrentTime() / this.p.getDuration(); } catch (e) {} $(".prog i").style.width = (k > 0 && k <= 1 ? 100 * k : 0) + "%"; }, 1000); this.changed();
    setInterval(() => this.sweep(), 5000);
    const wake = () => document.visibilityState === "visible" && navigator.wakeLock?.request("screen").catch(() => {}); wake(); document.addEventListener("visibilitychange", wake);
    if (!store.get("hosted")) { store.set("hosted", 1); $("#hostbtn").click(); }
  }

  // --- YouTube player
  loadPlayer() {
    loadYT().then(() => {
      this.p = new YT.Player("yt", { width: "100%", height: "100%", videoId: this.S.now.v, playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin }, events: {
        onReady: () => { this.ready = true; this.p.setVolume(this.S.vol); this.S.F && this.S.F.ph !== "champ" ? this.match() : this.load(); },
        onStateChange: (e) => this.onState(e.data),
        onError: () => this.onFail(),
      } });
    }, () => this.note("YouTube didn't load. Check the internet connection, then refresh this page."));
  }
  load(from = 0) { // play whatever S.now is
    if (!this.ready) return;
    this.loadedAt = Date.now(); this.failing = false; this.note("");
    this.p.loadVideoById(this.S.now.v, from);
    clearTimeout(this.dog); this.dog = setTimeout(() => { if (!this.playing && !this.failing) this.note("If the music hasn't started, click the video once."); }, 9000);
  }
  onState(st) {
    const kp = this.kara && this.S.K.ph;
    if (this.S.mode === "over") { if (st === 1) this.p.stopVideo(); return; }
    if (kp === "call") { if (st === 1) this.p.pauseVideo(); return; }
    if (kp === "sing" && st === 0) { if (Date.now() - this.loadedAt > 1500) this.finish(); return; }
    if (this.S.F && [0, 1, 2].includes(st) && Date.now() - this.loadedAt > (st ? 0 : 1500)) {
      this.playing = st === 1; if (st === 1) { this.fails = 0; this.note(""); } this.faceState(st); return this.changed();
    }
    if (st === 1) {
      this.fails = 0; this.playing = true; this.note("");
      const d = this.p.getVideoData?.(), v = this.S.now.v;
      if (d?.title && d.video_id === v && this.S.meta[v]?.guess) { this.S.meta[v] = tidy(d.title, d.author); }
    } else if (st === 2) this.playing = false;
    else if (st === 0 && Date.now() - this.loadedAt > 1500) { this.playing = false; return this.advance(); }
    this.changed();
  }
  onFail() {
    if (this.S.mode === "over") return; if (this.kara && this.S.K.ph === "sing") return this.singFail();
    if (this.S.F) { this.note("YouTube won't play this one here, so vote from memory."); this.hold = this.S.F.ph === "champ" ? 0 : Date.now() + 6000; return this.changed(); }
    if (this.failing) return; this.failing = true; this.playing = false; const s = this.song(this.S.now.v);
    if (++this.fails >= 8) { this.note("YouTube isn't playing songs here. Check the internet connection, then use Skip song in Host controls."); return; }
    this.S.bad.push(s.v); this.note(`YouTube won't play "${s.t}" here. Skipping it.`);
    const was = this.S.now; setTimeout(() => { if (this.S.now === was) this.advance(); }, 2800);
  }
  note(m) { const n = $(".screen .note"); n.textContent = m; n.hidden = !m; }
  next() { this.fill(); return { v: this.bag.shift() || this.pool()[0][0] }; }
  advance() {
    clearTimeout(this.kt); if (this.S.mode === "over" || (this.kara && this.S.K.ph !== "wait")) return;
    this.S.now = this.S.queue.shift() || this.next();
    this.S.played = [...this.S.played.filter((v) => v !== this.S.now.v), this.S.now.v];
    this.fill(); this.playing = false; this.load(); this.changed();
  }

  // --- phones
  listen() {
    if (!this.bc && window.BroadcastChannel) { // the controls tab in this same browser
      const tabs = new Map(), bc = this.bc = new BroadcastChannel("jk-" + this.S.code);
      bc.onmessage = ({ data }) => { if (data?.to !== "tv") return; let c = tabs.get(data.from); if (!c) tabs.set(data.from, c = { open: true, local: true, send: (m) => bc.postMessage({ to: data.from, m }), close() {} }); try { this.onMsg(c, data.m); } catch (e) { console.warn(e); } };
      bc.postMessage({ to: "all", m: { k: "tv" } });
    }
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
    if (m.k === "hello" && m.lv !== this.S.lv) this.tellList(c);
    if (m.k === "peek") return;
    if (m.k === "hello") {
      if (typeof m.id !== "string" || !/^[a-z0-9]{12,40}$/.test(m.id)) return;
      for (const [o, g] of this.conns) if (g.id === m.id && o !== c) { this.conns.delete(o); try { o.close(); } catch (e) {} }
      this.conns.set(c, { id: m.id, name: clip(m.name, 24) || "A guest", host: m.key === this.S.key, local: !!c.local, seen: Date.now() });
      if (m.key === this.S.key && !this.known?.has(m.id)) { (this.known ||= new Set()).add(m.id); if (this.dlg.open) { this.dlg.close(); toast(c.local ? "Controls tab connected" : "Host phone connected"); } }
      return this.changed();
    }
    const g = this.conns.get(c); if (!g) return; g.seen = Date.now();
    if (m.k === "ping") return this.tell(c, { k: "pong" });
    if (m.k === "pick" && !g.local) return this.pick(g.id, m.s, m.key);
    if (m.k === "vote" && !g.local && isId(m.v) && (m.v === this.S.now?.v || this.S.played.includes(m.v))) {
      const V = this.S.votes[m.v] ||= {}; if (m.d === 0) delete V[g.id]; else V[g.id] = m.d > 0 ? 1 : -1;
      return this.changed();
    }
    if (m.k === "add") { if (this.S.mode === "over") return; const r = this.kara ? this.addSinger(m, g) : this.add(m, g); this.tell(c, { k: "toast", m: r }); return; }
    if (m.k === "kdrop" && this.kara) { const K = this.S.K; K.q = K.q.filter((q) => q.u !== m.u || q.pid !== g.id); return this.changed(); }
    if (m.k === "find") return this.find(c, g, m);
    if (m.k === "host" && g.host) {
      if (m.c === "list") return void this.setList(m.x === null ? null : clip(m.x, 300), (x) => this.tell(c, { k: "plsay", m: x })).then((x) => this.tell(c, { k: "plsay", m: x }));
      if (m.c === "face") return this.tell(c, { k: "toast", m: this.startFace(m.x) });
      if (m.c === "mode") return this.setMode(m.x);
      if (this.kara && (m.c === "call" || /^k(sing|hold|later|again|end|auto|remove|top)$/.test(m.c))) return this.karaHost(m);
      return this.host(m);
    }
  }
  picture(x) { // keep it, show it, and send it to every phone
    setPic(x); store.set("pic", PIC); this.S.pv = PIC ? rand(8, ALNUM) : ""; this.changed();
    for (const c of this.conns.keys()) this.tell(c, { k: "pic", x: PIC, pv: this.S.pv });
    toast(PIC ? "Picture changed" : "Back to the original picture");
  }
  add(m, g) {
    if (!isId(m.v)) return "That link doesn't look like a YouTube video.";
    const S = this.S, known = this.pool().some((s) => s[0] === m.v) && !S.meta[m.v]?.guess;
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
    else if (m.c === "skip") { if (this.kara && S.K.ph !== "wait") return; this.fails = 0; return S.F ? this.step() : this.advance(); }
    else if (m.c === "noface") return this.endFace();
    else if (m.c === "clear") { Object.assign(S, { queue: [], votes: {}, played: S.now ? [S.now.v] : [], bad: [], F: null, champ: null, K: null }); this.until = this.hold = this.need = 0; }
    else if (m.c === "key") this.finds.clear();
    else if (m.c === "pause") { if (this.ready && S.mode !== "over" && !(this.kara && S.K.ph === "call")) this.playing ? this.p.pauseVideo() : this.p.playVideo(); return; }
    else if (m.c === "vol" && Number.isFinite(m.x)) { S.vol = Math.max(0, Math.min(100, Math.round(m.x))); if (this.ready) { this.p.unMute?.(); this.p.setVolume(S.vol); } }
    else if (m.c === "remove" && i >= 0) S.queue.splice(i, 1);
    else if (m.c === "top" && i >= 0) S.queue.unshift(...S.queue.splice(i, 1));
    this.changed();
  }
  async find(c, g, m) { // the key stays here; phones only get results
    const kara = this.kara, key = store.get("ytkey"), q0 = clip(m.q, 80), q = kara ? (KARA.test(q0) || q0.length < 2 ? q0 : q0 + " karaoke") : q0.length > 1 && !/christmas|xmas|noel|noël/i.test(q0) ? q0 + " christmas" : q0, r = m.r, done = (x) => this.tell(c, { k: "found", r, ...x });
    if (!key || q.length < 2) return done({ err: "Search isn't available." });
    const id = (kara ? "k:" : "") + q.toLowerCase(); if (this.finds.has(id)) return done({ items: this.finds.get(id) });
    if (Date.now() - (g.last || 0) < 1500) return done({ err: "One moment, then search again." }); g.last = Date.now();
    try {
      const j = await yt("search", { part: "snippet", type: "video", ...(!kara && { videoCategoryId: "10" }), videoEmbeddable: "true", videoSyndicated: "true", safeSearch: "moderate", maxResults: "30", q });
      const ids = (j.items || []).map((x) => x.id?.videoId).filter(isId), d = await details(ids), items = kara ? karaokeOnly(ids, d) : songsOnly(ids, d, q);
      this.finds.set(id, items); done({ items });
    } catch (e) { done({ err: /quota/i.test(e.message) ? "YouTube search has hit its daily limit. You can still paste a link." : "YouTube search didn't work. You can still paste a link." }); }
  }

  // --- what everyone sees
  view() {
    const S = this.S, pub = (q) => ({ ...this.song(q.v), u: q.u, by: q.by }), rank = S.played.filter((v) => !S.bad.includes(v)).map((v) => ({ ...this.song(v), ...this.tally(v) }));
    return { msg: S.msg, now: S.now && { ...pub(S.now), ...this.tally(S.now.v) }, queue: S.queue.map(pub), next: this.bag.slice(0, 10).map((v) => this.song(v)), list: S.list?.name || "", rank, face: this.faceView(), tops: this.topSongs().length, champ: S.champ ? this.song(S.champ) : null, mode: S.mode, kara: this.karaView(), playing: this.playing, vol: S.vol, search: !!store.get("ytkey") };
  }
  changed() { if (this.due) return; this.due = setTimeout(() => { this.due = 0; this.render(); }, 40); }
  render() {
    if (this.dead) return; const V = this.view(), S = this.S; store.set("tv", { code: S.code, key: S.key, msg: S.msg, queue: S.queue, now: S.now, votes: S.votes, meta: S.meta, played: S.played, bad: S.bad, vol: S.vol, n: S.n, pv: S.pv, list: S.list, lv: S.lv, F: S.F, champ: S.champ, mode: S.mode, K: S.K, at: Date.now() });
    for (const [c, g] of this.conns) { const mine = {}; for (const r of [...V.rank, V.now]) { const d = S.votes[r.v]?.[g.id]; if (d) mine[r.v] = d; } this.tell(c, { k: "state", V, mine, pick: S.F?.picks?.[g.id], sing: this.mySongs(g.id), host: g.host }); }
    $("h1").textContent = V.msg; $("h1").classList.toggle("long", V.msg.length > 26); const n = V.now, tot = n.g + n.b;
    put($(".playing"), `<small>Now playing</small><b>${esc(n.t)}</b><span>${esc(n.a)}</span>${n.by ? `<em>Queued by ${esc(n.by)}</em>` : ""}`);
    let me = $(".meter"); if (!me) { me = document.createElement("div"); me.className = "meter"; $(".nowbar").append(me); me.innerHTML = `<div class="g">${UP}<em></em><span>Good</span></div><div class="b">${DOWN}<em></em><span>Bad</span></div><i><u></u><s></s></i>`; }
    const [a, b] = me.querySelectorAll("em"); a.textContent = n.g; b.textContent = n.b;
    $("u", me).style.width = (tot ? (100 * n.g) / tot : 0) + "%"; $("s", me).style.width = (tot ? (100 * n.b) / tot : 0) + "%";
    const best = ranked(V.rank, 1)[0], worst = ranked(V.rank, -1)[0];
    put($("#nexth"), "Up next" + (V.queue.length ? ` <span>${V.queue.length} request${V.queue.length > 1 ? "s" : ""}</span>` : ""));
    put($("#next"), V.queue.slice(0, 12).map((q) => strip(q, "one")).join("") + V.next.map((s) => strip(s, "house one")).join(""));
    put($(".tops"), (V.champ ? `<h2>Face-off winner</h2><ul>${strip(V.champ, "one", "", CROWN)}</ul>` : "") + [[V.champ ? "" : "Best so far", V.champ ? null : best, UP], ["Worst so far", worst, DOWN]].filter((x) => x[1]).map(([h, s, ic]) => `<h2>${h}</h2><ul>${strip(s, "one", `<span class="n">${s.g - s.b > 0 ? "+" : ""}${s.g - s.b}</span>`, ic)}</ul>`).join(""));
    $("#netline").textContent = this.net !== "ok" ? "Connecting phones…" : this.voters().length ? `${this.voters().length} phone${this.voters().length > 1 ? "s" : ""} connected` : "";
    this.drawFace(V); this.drawKara(V); this.fit();
  }
  fit() { // show as many whole rows as the screen has room for
    for (const box of [$("#next"), $(".klist ol")]) if (box) { for (const li of box.children) li.hidden = false; const end = box.getBoundingClientRect().top + box.clientHeight + 1; for (const li of box.children) li.hidden = li.getBoundingClientRect().bottom > end; }
  }
}
Object.defineProperties(Jukebox.prototype, Object.getOwnPropertyDescriptors(FaceOff)); Object.defineProperties(Jukebox.prototype, Object.getOwnPropertyDescriptors(Karaoke));
// dir 1: most liked first. dir -1: most disliked first.
const ranked = (r, dir) => r.filter((s) => (s.g - s.b) * dir > 0).sort((x, y) => dir * ((y.g - y.b) - (x.g - x.b)) || dir * (y.g / (y.g + y.b) - x.g / (x.g + x.b)) || (y.g + y.b) - (x.g + x.b));

const ARROW = '<svg class="i" viewBox="0 0 24 24"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg>', CROSS = '<svg class="i" viewBox="0 0 24 24"><path d="M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z"/></svg>';

// ---------------------------------------------------------------- phones
class Phone {
  constructor(code, key, local) {
    this.local = local;
    this.code = code; this.key = key; this.tab = "add"; this.res = null; this.rid = 0;
    this.id = store.get("me"); if (!this.id) store.set("me", this.id = rand(20, ALNUM)); if (local) this.id = "tab" + rand(20, ALNUM); this.songs = SONGS;
  }
  askName() {
    $("#app").innerHTML = `${LIGHTS}<main class="start join1"><div class="hero"><h1>Join the jukebox</h1><div class="photo">${arch()}</div></div><div class="card"><form><label for="nm">Your name</label><input id="nm" type="text" maxlength="24" autocomplete="given-name" enterkeyhint="go"><button>Join</button></form></div></main>`;
    $("img.arch").classList.add("hold"); setTimeout(() => $("img.arch")?.classList.remove("hold"), 4000); this.connect(); // fetch the party's picture while they type
    $("#nm").value = store.get("name") || "";
    $("form").onsubmit = (e) => { e.preventDefault(); this.name = clip($("#nm").value, 24); store.set("name", this.name); this.start(); };
  }
  start() {
    $("#app").innerHTML = `${this.local ? "" : LIGHTS}<main class="ph${this.local ? " desk" : ""}"><header>${arch()}<h1>${esc(DEFAULT_MSG)}</h1></header><p class="wait" role="status">Connecting to the party…</p>
      <section class="now" hidden><ul></ul><div class="vote"><button class="g" data-d="1">${UP}<span></span></button><button class="b" data-d="-1">${DOWN}<span></span></button></div></section>
      <section class="fo" hidden></section>
      <nav role="tablist" hidden>${[["add", "Add"], ["next", "Up next"], ["rank", "Ranking"], ["host", "Host"]].map(([k, t]) => `<button role="tab" data-tab="${k}">${t}</button>`).join("")}</nav>
      <section class="pane" data-pane="add" hidden><div id="sgw" hidden><label for="sg">Who's singing?</label><input id="sg" type="text" maxlength="40" autocomplete="off" placeholder="Name, or names for a duet"></div><div><label for="q">Song, artist or YouTube link</label><input id="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></div><div id="yt" class="pane"></div><ul class="stack" id="list"></ul></section>
      <section class="pane" data-pane="next" hidden></section><section class="pane" data-pane="rank" hidden></section>
      <section class="pane" data-pane="host" hidden><div class="row"><button data-h="pause" id="pp"></button><button data-h="skip" id="skp">Skip song</button></div><div><label for="vol">Volume</label><input id="vol" type="range" min="0" max="100"></div>
        <div class="fctl"></div>
        <form id="msgf"><label for="msg">Welcome message</label><div class="row"><input id="msg" type="text" maxlength="90" autocomplete="off"><button>Save</button></div></form>
        ${picCtl()}
        ${listCtl()}
        ${this.local ? `<details><summary>Set up YouTube search</summary><form id="keyf" class="form"><p class="hint">Lets guests search YouTube for Christmas songs from their phones. Paste a <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Google API key</a> for "YouTube Data API v3", limited to this website. It stays in this browser and is never sent to phones.</p><div class="row"><input id="ytkey" type="password" autocomplete="off" aria-label="YouTube Data API key" placeholder="API key"><button>Save</button></div></form></details>` : ""}
        <div class="sess"></div>
        <button type="button" class="quiet" id="fresh">Clear songs and votes</button></section></main>`;
    const fresh = $("#fresh"); fresh.onclick = (e) => { e.stopPropagation(); if (!fresh.sure) { fresh.sure = 1; fresh.textContent = "Tap again to clear"; setTimeout(() => { fresh.sure = 0; fresh.textContent = "Clear songs and votes"; }, 3000); } else if (this.send({ k: "host", c: "clear" })) toast("Cleared"); };
    if (this.local) for (const col of [[".now", ".fo", "[data-pane=host]"], ["[data-pane=add]"], ["[data-pane=next]", "[data-pane=rank]"]]) { const d = document.createElement("div"); d.className = "dcol"; d.append(...col.map((q) => $(q))); $(".ph").append(d); }
    if (this.local) { document.title = "Jukebox controls"; $(".pl").value = store.get("listlink") || ""; $("#ytkey").value = store.get("ytkey") || ""; $("#keyf").onsubmit = (e) => { e.preventDefault(); store.set("ytkey", $("#ytkey").value.trim() || null); this.send({ k: "host", c: "key" }); toast(store.get("ytkey") ? "YouTube search is on" : "YouTube search is off"); }; }
    $("#sg").value = this.local ? "" : this.name || ""; $("#app").onchange = (e) => { if (e.target.id === "kauto") this.send({ k: "host", c: "kauto", x: +e.target.value }); };
    let t; $("#q").oninput = () => { this.res = null; this.link = null; this.rid++; this.pAdd(); clearTimeout(t); const v = videoId($("#q").value); if (v) t = setTimeout(() => this.lookup(v), 150); };
    $("#q").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); if (this.V?.search && !videoId(e.target.value)) this.find(); } };
    $("#msgf").onsubmit = (e) => { e.preventDefault(); this.send({ k: "host", c: "msg", x: $("#msg").value }) && toast("Message saved"); $("#msg").blur(); };
    let vt; $("#vol").oninput = (e) => { clearTimeout(vt); const x = +e.target.value; vt = setTimeout(() => this.send({ k: "host", c: "vol", x }), 80); };
    $("#app").onclick = (e) => this.click(e);
    onPic($('[data-pane="host"]'), (x) => this.send({ k: "host", c: "pic", x }) && toast(x ? "Sending your picture…" : "Back to the original picture"));
    const hp = $('[data-pane="host"]'), ask = (x) => { if (this.send({ k: "host", c: "list", x })) $(".plnow", hp).textContent = "Sending to the TV…"; };
    $(".plf", hp).onsubmit = (e) => { e.preventDefault(); $(".pl", hp).blur(); try { playlistId($(".pl", hp).value); ask($(".pl", hp).value); } catch (x) { $(".plnow", hp).textContent = x.message; } };
    $(".plsite", hp).onclick = () => ask(null);
    this.joined = true; if (this.c?.open) this.hello(); else this.connect(); setInterval(() => this.beat(), 4000);
    document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && this.beat());
  }
  click(e) {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.q) { $("#q").value = d.q; this.res = this.link = null; this.rid++; if (this.V.search) this.find(); else this.pAdd(); }
    else if (d.tab) { this.tab = d.tab; this.render(); }
    else if (d.d && this.V) { const v = d.v || this.V.now.v, x = +d.d; this.send({ k: "vote", v, d: this.mine[v] === x ? 0 : x }); }
    else if (d.mode) {
      if (d.mode === "over" && !this.sure) { this.sure = 1; b.textContent = "Tap again to end the party"; setTimeout(() => { this.sure = 0; if (b.isConnected) b.textContent = "End session"; }, 3500); return; }
      this.sure = 0; this.send({ k: "host", c: "mode", x: d.mode });
    }
    else if (d.drop) this.send({ k: "kdrop", u: +d.drop });
    else if (d.add && this.V?.mode === "kara") {
      const s = this.find4(d.add), by = clip($("#sg").value, 40); if (!by) { toast("Type who's singing first."); $("#sg").focus(); return; }
      if (this.send({ k: "add", v: d.add, t: s?.t, a: s?.a, by })) { $("#q").value = ""; this.link = this.res = null; this.rid++; if (this.local) $("#sg").value = ""; this.pAdd(); }
    }
    else if (d.add) { const s = this.find4(d.add); if (this.send({ k: "add", v: d.add, t: s?.t, a: s?.a }) && this.link?.v === d.add) { $("#q").value = ""; this.link = null; this.pAdd(); } }
    else if (d.pick) this.send({ k: "pick", s: +d.pick, key: this.V.face?.key });
    else if (d.h) this.send({ k: "host", c: d.h, u: +d.u || undefined, x: +d.x || undefined });
    else if (b.id === "go") this.find();
  }
  find4(v) { return this.link?.v === v ? this.link : (this.res?.items || []).find((s) => s.v === v) || ((s) => s && { t: s[1], a: s[2] })(this.songs.find((s) => s[0] === v)); }

  // --- connection
  connect() {
    clearTimeout(this.rt); try { this.peer?.destroy(); } catch (e) {} this.c = null; this.last = Date.now();
    if (this.local) {
      this.bc ||= Object.assign(new BroadcastChannel("jk-" + this.code), { onmessage: ({ data }) => { if (data?.to === "all" && data.m.k === "tv") this.hello(); else if (data?.to === this.id) this.onMsg(data.m); } });
      this.c = { open: true, send: (m) => this.bc.postMessage({ to: "tv", from: this.id, m }) }; return this.hello();
    }
    const p = this.peer = new Peer(PEER_OPTS), mine = () => this.peer === p;
    p.on("open", () => { if (!mine()) return; const c = this.c = p.connect(PRE + this.code, { reliable: true });
      c.on("open", () => { if (!mine()) return; this.last = Date.now(); this.joined ? this.hello() : c.send({ k: "peek", pv: this.pv }); });
      c.on("data", (m) => mine() && this.onMsg(m)); c.on("close", () => mine() && this.again()); c.on("error", () => mine() && this.again()); });
    p.on("error", (e) => mine() && this.again(e.type === "peer-unavailable" ? `Can't find party ${this.code}. Is the jukebox open on the TV? Still trying…` : null));
  }
  hello() { this.last = Date.now(); this.c.send({ k: "hello", id: this.id, name: this.name, key: this.key || undefined, pv: this.pv, lv: this.lv }); }
  again(why) { this.on = false; this.wait(why || "Lost the TV for a moment. Reconnecting…"); clearTimeout(this.rt); this.rt = setTimeout(() => this.connect(), 2500); }
  beat() { if (this.on && this.c?.open) try { this.c.send({ k: "ping" }); } catch (e) {} if (Date.now() - this.last > 13000) { this.on = false; this.wait(this.local ? "Can't find the jukebox. Keep its tab open in this browser." : "Still trying to reach the TV. Make sure you're on the same Wi-Fi."); this.connect(); } }
  wait(m) { const w = $(".wait"); if (!w) return; if (w.textContent !== (m || "")) still(() => { w.textContent = m || ""; w.hidden = !m; }); }
  send(m) { if (!this.on || !this.c?.open) { toast("Not connected yet. Try again in a moment."); return false; } this.c.send(m); return true; }
  onMsg(m) {
    this.last = Date.now(); if (!m) return;
    if (m.k === "toast") toast(m.m);
    if (m.k === "pic") { this.pv = m.pv; setPic(m.x); }
    if (m.k === "list") { this.lv = m.lv; this.songs = Array.isArray(m.list?.songs) ? m.list.songs.filter((s) => isId(s?.[0])) : SONGS; if (this.V) this.pAdd(); }
    if (m.k === "plsay") { const e = $(".plnow"); if (e) e.textContent = m.m; }
    if (m.k === "found" && m.r === this.rid) { this.res = m; this.pAdd(); }
    if (m.k === "state") { const first = !this.V; this.on = true; this.wait(""); this.V = m.V; this.mine = m.mine; this.picked = m.pick; this.sing = m.sing || []; this.isHost = m.host; if (first) { $("nav").hidden = false; if (m.host) { this.tab = "host"; $("#msg").value = m.V.msg; $("#vol").value = m.V.vol; $(".plnow").textContent = `Now using ${m.V.list || SITE_LIST.toLowerCase()}.`; } } this.render(); }
  }

  // --- adding songs
  async lookup(v) { // title for a pasted link
    const rid = this.rid, s = { v, t: "", a: "", ...(await videoInfo(v, this.V?.mode === "kara")) };
    if (rid === this.rid) { this.link = s; this.pAdd(); }
  }
  find() { const q = clip($("#q").value, 80); if (q.length < 2) return toast("Type a song or artist first."); this.res = { busy: 1 }; const r = ++this.rid; if (!this.send({ k: "find", q, r })) this.res = null; this.pAdd(); setTimeout(() => { if (this.rid === r && this.res?.busy) { this.res = { err: "Search took too long. Try again, or paste a link." }; this.pAdd(); } }, 12000); }
  addBtn(v) { const V = this.V; if (V.mode === "kara") return `<button data-add="${esc(v)}">Sing it</button>`; return V.now?.v === v ? '<span class="n">Playing</span>' : V.queue.some((q) => q.v === v) ? '<span class="n">In line</span>' : `<button data-add="${esc(v)}">Queue</button>`; }
  row(s) { return isId(s.v) ? strip({ v: s.v, t: s.t || "YouTube video", a: s.a }, "", this.addBtn(s.v)) : ""; }
  pAdd() {
    if (!this.V) return; const raw = $("#q").value, q = raw.trim(), v = videoId(raw); let h = "", list = "";
    if (v) h = !this.link ? "<p>Looking up that video…</p>" : this.link.no ? "<p>YouTube doesn't let that video play outside its own site. Try another version of the song.</p>" : `<ul>${this.row({ ...this.link, pic: 1 })}</ul>`;
    else if (/[?&]list=/.test(raw)) h = "<p>That's a link to a whole playlist. Paste the link to one song.</p>";
    else if (this.V.mode === "kara") {
      const go = `<button id="go">Search karaoke for "${esc(clip(q, 40))}"</button>`, out = `<a class="btn quiet" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${esc(encodeURIComponent(q + (KARA.test(q) ? "" : " karaoke")))}">Find it on YouTube</a><p class="hint">On the video, tap Share, then Copy link. Come back and paste it in the box above.</p>`;
      if (!q) h = `<p class="hint">Type any song and we'll find karaoke versions, or paste a YouTube link.</p><h2>Crowd pleasers</h2><div class="chips">${PICKS.map(([t, a]) => `<button data-q="${esc(t + " " + a)}"><b>${esc(t)}</b><span>${esc(a)}</span></button>`).join("")}</div>`;
      else if (!this.V.search) h = out;
      else h = this.res?.busy ? "<p>Searching YouTube…</p>" : this.res?.err ? `<p>${esc(this.res.err)}</p>${go}${out}` : this.res ? `<h2>Karaoke versions</h2><ul class="stack">${this.res.items.map((s) => this.row({ ...s, pic: 1 })).join("") || "<li>No karaoke versions found. Try the title and artist.</li>"}</ul>${out}` : go;
    }
    else {
      const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’!,.]/g, ""), words = norm(q).split(/\s+/).filter(Boolean);
      const hit = this.songs.filter((s) => words.every((w) => norm(s[1] + " " + s[2]).includes(w)));
      if (q) {
        if (this.V.search) h = this.res?.busy ? "<p>Searching YouTube…</p>" : this.res?.err ? `<p>${esc(this.res.err)}</p><button id="go">Search YouTube</button>` : this.res ? `<h2>From YouTube</h2><ul class="stack">${this.res.items.map((s) => this.row({ ...s, pic: 1 })).join("") || "<li>No songs found. Try the title and artist.</li>"}</ul>` : `<button id="go">Search YouTube for "${esc(clip(q, 40))}"</button>`;
        else h = `<a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${esc(encodeURIComponent(q + (/christmas|xmas|noel/i.test(q) ? "" : " christmas")))}">Find "${esc(clip(q, 30))}" on YouTube</a><p class="hint">On the video, tap Share, then Copy link. Come back and paste it in the box above.</p>`;
      }
      list = (hit.length ? `<li><h2>${q ? "On the party playlist" : "Pick from the party playlist"}</h2></li>` : "") + hit.map((s) => this.row({ v: s[0], t: s[1] || this.V.rank.find((r) => r.v === s[0])?.t, a: s[2] })).join("");
    }
    put($("#yt"), h); put($("#list"), list);
  }
  newMode(mode) { // the jukebox became karaoke, or the other way round, or the party ended
    this.mode = mode; const ka = mode === "kara", over = mode === "over"; if (this.tab === "rank" && ka) this.tab = "add"; if (over && this.isHost) this.tab = "host";
    $("#q").value = ""; this.link = this.res = null; this.rid++; $("#sgw").hidden = !ka; $('label[for="q"]').textContent = ka ? "Karaoke song or YouTube link" : "Song, artist or YouTube link";
    $('[data-tab="add"]').textContent = ka ? "Sign up" : "Add"; $('[data-tab="next"]').textContent = ka ? "Singers" : "Up next"; $('[data-tab="rank"]').hidden = ka; $("nav").hidden = over;
    for (const d of document.querySelectorAll(".dcol")) d.scrollTop = 0;
    for (const p of document.querySelectorAll("[data-pane]")) p.classList.toggle("off2", (over && !(this.isHost && p.dataset.pane === "host")) || (ka && p.dataset.pane === "rank"));
  }
  render() { still(() => this.draw()); }
  draw() {
    const V = this.V, n = V.now, m = this.mine; if ($("h1").textContent !== V.msg) $("h1").textContent = V.msg;
    put($(".now ul"), `<li class="strip np">${thumb(n.v)}<div><small>Now playing</small><b>${esc(n.t)}</b><span>${esc(n.a)}</span>${n.by ? `<small>Queued by ${esc(n.by)}</small>` : ""}</div></li>`);
    for (const [c, d, t, k] of [["g", 1, "Good", n.g], ["b", -1, "Bad", n.b]]) { const b = $(".vote ." + c); b.setAttribute("aria-pressed", m[n.v] === d); $("span", b).textContent = `${t} (${k})`; }
    $('[data-tab="host"]').hidden = !this.isHost;
    for (const b of document.querySelectorAll("nav button")) b.setAttribute("aria-selected", b.dataset.tab === this.tab);
    for (const p of document.querySelectorAll("[data-pane]")) p.hidden = p.dataset.pane !== this.tab;
    if (this.local) for (const p of document.querySelectorAll("[data-pane]")) p.hidden = false;
    const f = V.face, ka = V.mode === "kara", over = V.mode === "over"; if (this.mode !== V.mode) this.newMode(V.mode);
    $(".fo").hidden = !f && !ka && !over; $(".now").hidden = !!f || ka || over;
    if (ka) { put($(".fo"), singPanel(V.kara, this.sing)); clock(V.kara.left); const up = V.kara.ph === "call" && this.sing.includes(V.kara.cur.u); if (up && !this.buzzed) try { navigator.vibrate?.([200, 100, 200]); } catch (e) {} this.buzzed = up; }
    if (over) put($(".fo"), `<h2>That's a wrap!</h2>${recap(V)}`);
    if (f) { put($(".fo"), facePanel(f, this.picked, !this.local)); clock(f.left); }
    $("#skp").textContent = !f ? "Skip song" : f.ph === "champ" ? "Back to the jukebox" : "Next step"; $("#fresh").hidden = !!f || ka || over; $("#skp").hidden = over || (ka && V.kara.ph !== "wait"); $("#pp").hidden = over || (ka && V.kara.ph === "call"); $(".fctl").classList.toggle("first", ka);
    put($(".sess"), over ? '<h2>The party is over</h2><p class="hint">Changed your mind? Everything is still here until you start a new party on the TV.</p><div class="row"><button data-mode="juke">Reopen the jukebox</button><button class="quiet" data-mode="kara">Open karaoke</button></div>' : `<h2>Session</h2><div class="row">${ka ? '<button data-mode="juke">Back to the jukebox</button>' : '<button data-mode="kara">Start karaoke</button>'}<button class="quiet" data-mode="over">End session</button></div><p class="hint">${ka ? "Going back keeps the singer list." : "Karaoke keeps all your songs and votes."} Ending stops the music and shows the night's winners.</p>`);
    put($(".fctl"), over ? "" : ka ? singControls(V.kara) : f ? (f.ph === "champ" ? "" : '<h2>Face-off</h2><p class="hint">It moves along by itself. Next step hurries it up.</p><button class="quiet" data-h="noface">Cancel the face-off</button>') : `<h2>End with a face-off</h2><p class="hint">The top songs play in pairs and phones pick the better one until a single song wins.</p><div class="row">${[4, 8].filter((k) => V.tops >= k).concat(V.tops > 1 && V.tops < 4 ? [2] : []).map((k) => `<button data-h="face" data-x="${k}">Top ${k}, ${FACE_LEN[k]}</button>`).join("") || `<p class="hint">Ready once ${2 - V.tops} more song${V.tops ? " has" : "s have"} votes.</p>`}</div>`);
    this.pAdd(); $("#pp").textContent = V.playing ? "Pause" : "Play";
    if (ka) {
      const b = (c, u, l, i) => `<button class="mini" ${c}="${u}" aria-label="${esc(l)}">${i}</button>`, k = V.kara;
      return put($('[data-pane="next"]'), k.q.length ? `<h2>Singers</h2><ol class="stack">${k.q.map((q, i) => `<li class="strip${this.sing.includes(q.u) ? " mine" : ""}"><span class="n">${i + 1}</span><div><b>${esc(q.by)}</b><span>${esc(q.t)}</span></div>${this.isHost ? (i ? b('data-h="ktop" data-u', +q.u, `Move ${q.by} to the front`, ARROW) : "") + b('data-h="kremove" data-u', +q.u, `Remove ${q.by}`, CROSS) : this.sing.includes(q.u) ? b("data-drop", +q.u, "Take my song out", CROSS) : ""}</li>`).join("")}</ol>` : "<p>Nobody is in line yet.</p>");
    }
    put($('[data-pane="next"]'), (V.queue.length ? `<h2>In line</h2><ol class="stack">${V.queue.map((q, i) => strip(q, this.isHost && !this.local ? "bare" : "", this.isHost ? `${i ? `<button class="mini" data-h="top" data-u="${+q.u}" aria-label="Move ${esc(q.t)} to the front"><svg class="i" viewBox="0 0 24 24"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg></button>` : ""}<button class="mini" data-h="remove" data-u="${+q.u}" aria-label="Remove ${esc(q.t)}"><svg class="i" viewBox="0 0 24 24"><path d="M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z"/></svg></button>` : "")).join("")}</ol>` : "<p>No requests in line. Yours would play next.</p>") + `<h2>Then from the party playlist</h2><ol class="stack">${V.next.map((s) => strip(s, "house")).join("")}</ol>`);
    const vote = (s) => { const k = s.g - s.b; if (this.local) return `<span class="n">${k > 0 ? "+" : ""}${k}</span>`; return `<button class="mini" data-d="1" data-v="${s.v}" aria-pressed="${m[s.v] === 1}" aria-label="Good song: ${esc(s.t)}">${UP}</button><span class="n">${k > 0 ? "+" : ""}${k}</span><button class="mini b" data-d="-1" data-v="${s.v}" aria-pressed="${m[s.v] === -1}" aria-label="Bad song: ${esc(s.t)}">${DOWN}</button>`; };
    const group = (h, l) => (l.length ? `<h2>${h}</h2><ol class="stack">${l.map((s) => strip(s, "bare", vote(s))).join("")}</ol>` : "");
    put($('[data-pane="rank"]'), (V.champ ? `<h2>Face-off winner</h2><ul>${strip(V.champ, "", "", CROWN)}</ul>` : "") + (this.local ? "" : group("You haven't voted on these", V.rank.filter((s) => !m[s.v] && s.v !== n.v).reverse())) + group("Best", ranked(V.rank, 1)) + group("Worst", ranked(V.rank, -1)) + group("Tied or no votes yet", V.rank.filter((s) => s.g === s.b && (this.local || m[s.v] || s.v === n.v)).reverse()));
  }
}

// ---------------------------------------------------------------- first screen
function home() {
  PIC = okPic(store.get("pic")) ? store.get("pic") : null;
  const saved = store.get("tv"), old = saved?.code && saved.key && saved.mode !== "over" && Date.now() - saved.at < 864e5 ? saved : null;
  $("#app").innerHTML = `${LIGHTS}<main class="start"><div class="hero"><h1></h1><div class="photo">${arch()}</div></div><div class="card"><form id="sf"><label for="m0">Welcome message</label><input id="m0" type="text" maxlength="90" autocomplete="off">${picCtl()}<fieldset><legend>Starting playlist</legend><label class="opt"><input type="radio" name="pl" value="site"><span>The site's playlist<small>${SONGS.length} crooner, pop, R&amp;B, soul and gospel songs</small></span></label><label class="opt"><input type="radio" name="pl" value="own"><span>My own YouTube playlist<small>Any Public or Unlisted playlist, up to ${MAX_LIST} songs</small></span></label><input id="pl0" type="text" inputmode="url" autocomplete="off" placeholder="Paste the playlist link" aria-label="YouTube playlist link" hidden></fieldset><p id="plsay" class="wait" role="status" hidden></p><button id="startb">${old ? "Pick up where we left off" : "Start the jukebox on this screen"}</button>${old ? '<button type="button" id="new" class="quiet">Start a new party</button>' : ""}<p class="hint">Use the computer that's plugged into the TV or speakers. Guests join from their phones.</p></form><form id="jf"><label for="code">Joining a party?</label><div class="row"><input id="code" type="text" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Code on the TV"><button>Join</button></div></form></div></main>`;
  let busy = false; const m = $("#m0"), h = $("h1"), show = () => (h.textContent = clip(m.value, 90) || DEFAULT_MSG); m.value = old?.msg || store.get("msg") || DEFAULT_MSG; m.oninput = show; show();
  const own = $('[name=pl][value=own]'), site = $('[name=pl][value=site]'), link = $("#pl0"), say = (t) => { const e = $("#plsay"); e.textContent = t || ""; e.hidden = !t; };
  link.value = old?.list ? "https://www.youtube.com/playlist?list=" + old.list.id : store.get("listlink") || ""; (old?.list ? own : site).checked = true;
  const flip = () => { link.hidden = !own.checked; say(""); }; own.onchange = () => { flip(); link.focus(); }; site.onchange = flip; flip();
  const go = async (s) => {
    if (busy) return; let list = null;
    if (own.checked) {
      busy = true; for (const b of document.querySelectorAll("#sf button")) b.disabled = true;
      try { list = s?.list && s.list.id === playlistId(link.value) ? s.list : await readPlaylist(link.value, say); store.set("listlink", clip(link.value, 300)); } catch (e) { say(e.message); }
      busy = false; for (const b of document.querySelectorAll("#sf button")) b.disabled = false; if (!list) return;
    }
    if (s) s = { ...s, list, lv: list && s.list === list ? s.lv : "" }; else if (list) s = { list }; store.set("msg", clip(m.value, 90) || null); window.jukebox = new Jukebox(s, m.value); window.jukebox.start(); };
  onPic($("#sf"), (x) => { setPic(x); store.set("pic", PIC); });
  $("#sf").onsubmit = (e) => { e.preventDefault(); go(old); };
  if (old) $("#new").onclick = async () => { store.set("hosted", null); go(null); };
  $("#jf").onsubmit = (e) => { e.preventDefault(); const c = $("#code").value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(c)) location.hash = c; else toast("The code is the 4 letters on the TV."); };
}
function route() {
  const [, code, key, tab] = location.hash.match(/^#([A-Za-z]{4})(?:\.([a-z0-9]{16}))?(\.tab)?$/) || [];
  if (!code) return home();
  const C = code.toUpperCase(); if (key) { store.set("host-" + C, key); history.replaceState(null, "", base() + "#" + C); }
  if (tab && window.BroadcastChannel && store.get("tv")?.code === C) { window.phone = new Phone(C, store.get("tv").key, true); phone.name = store.get("name") || "The host"; return phone.start(); }
  window.phone = new Phone(C, key || store.get("host-" + C)); window.phone.askName();
}
addEventListener("hashchange", () => location.reload());
route();
