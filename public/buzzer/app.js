// Jingle Buzz. One static page, three roles:
//   #tv            the big screen. It owns the game state; everyone else talks to it.
//   #h=CODE.KEY    the host's phone (remote control)
//   #j=CODE        a player's phone (buzzer)
//   #edit          question editor (saved in this browser)
// Phones connect directly to the TV over WebRTC (PeerJS). The public PeerJS server only introduces them.
"use strict";
const $ = (s, r = document) => r.querySelector(s), app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const int = (v, d, a, b) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? clamp(n, a, b) : d; };
const rid = (n = 8) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const put = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; };
const signed = (n) => (n > 0 ? "+" : n < 0 ? "-" : "") + Math.abs(n);
const num = (n) => (n < 0 ? "-" : "") + Math.abs(n);
const PRE = "jinglebuzz-v1-";
const params = new URLSearchParams(location.search);
// ?broker=host:port uses your own PeerJS server instead of the public one
const PEER_OPTS = (() => { const b = params.get("broker"); if (!b) return { debug: 0 }; const [host, port] = b.split(":"); return { host, port: +port || 443, path: "/", secure: !/^(localhost|127\.|192\.168\.|10\.)/.test(host), debug: 0 }; })();
const linkTo = (hash) => location.href.split("#")[0] + "#" + hash;
const img = (url) => /^sprite:\w+$/.test(url || "") ? spriteURL(url.slice(7), 240) : /^data:image\/(png|jpeg|webp|gif);base64,/.test(url || "") ? url : "";
const ava = (i, cls = "") => `<span class="ava ${cls}" style="--t:${TILE[i % 12]}"><img src="${spriteURL(AVS[i % 12])}" alt=""></span>`;
const TEAMC = ["#f04438", "#35b45a", "#ffd23f", "#4aa3df"];
const TYPES = { trivia: "Trivia", challenge: "Challenge", picture: "Picture", live: "Live round", word: "Song association", song: "Christmas song", movie: "Christmas movie" };
let wl; const awake = async () => { try { wl = await navigator.wakeLock?.request("screen"); } catch (e) {} };
document.addEventListener("visibilitychange", () => { if (!document.hidden && wl) awake(); });

// ---------- questions, saved in this browser ----------
const Bank = {
  db() { return this._p ||= new Promise((ok, no) => { const r = indexedDB.open("jinglebuzz", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async get() {
    try { const d = await this.db(); const v = await new Promise((ok, no) => { const r = d.transaction("kv").objectStore("kv").get("q"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); if (Array.isArray(v)) return v.map(cleanQ).filter(Boolean); } catch (e) {}
    return STARTER.map(cleanQ);
  },
  async pics() { const d = await this.db(); return new Promise((ok, no) => { const r = d.transaction("kv").objectStore("kv").getAllKeys(); r.onsuccess = () => ok(r.result.filter((k) => String(k).startsWith("m:")).map((k) => k.slice(2))); r.onerror = () => no(r.error); }).catch(() => []); },
  async pic(id, v) { const d = await this.db(); return new Promise((ok, no) => { const t = d.transaction("kv", v === undefined ? "readonly" : "readwrite"), st = t.objectStore("kv"), r = v === undefined ? st.get("m:" + id) : v ? st.put(v, "m:" + id) : st.delete("m:" + id); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); },
  async set(list) { try { const d = await this.db(); await new Promise((ok, no) => { const t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(list, "q"); t.oncomplete = ok; t.onerror = () => no(t.error); }); return true; } catch (e) { return false; } }
};
function cleanQ(q) {
  if (!q || typeof q !== "object") return null;
  const type = ["trivia", "challenge", "picture"].includes(q.type) ? q.type : "trivia", im = typeof q.img === "string" && q.img.length < 3e6 && img(q.img) ? q.img : "";
  const prompt = String(q.prompt || "").trim().slice(0, 300); if (!prompt && !im) return null;
  return { id: typeof q.id === "string" && /^[a-z0-9]{4,16}$/.test(q.id) ? q.id : rid(), type, prompt, answer: String(q.answer || "").trim().slice(0, 200), pts: int(q.pts, 100, 0, 100000), secs: int(q.secs, 10, 3, 600), img: im, sharpen: !!q.sharpen };
}
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const i = new Image(); i.src = url; await i.decode();
    const k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.max(1, i.naturalWidth * k); c.height = Math.max(1, i.naturalHeight * k);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .8);
  } finally { URL.revokeObjectURL(url); }
}

// ---------- another window in the same browser talks to the TV directly, no network needed ----------
function localLink(code) {
  return new Promise((ok) => {
    if (!window.BroadcastChannel) return ok(null); const me = rid(10), bc = new BroadcastChannel("jb-" + code), on = {}; let done = false;
    const c = { local: true, open: true, on: (e, f) => { on[e] = f; }, send: (m) => { if (c.open) bc.postMessage({ from: me, m }); }, close: () => { if (!c.open) return; c.send({ t: "bye" }); c.open = false; bc.close(); } };
    bc.onmessage = ({ data: d }) => { if (d?.to !== me) return; if (d.yo && !done) { done = true; ok(c); } else if (d.gone) { c.open = false; bc.close(); on.close?.(); } else if (d.m) on.data?.(d.m); };
    bc.postMessage({ from: me, hi: 1 }); setTimeout(() => { if (!done) { done = true; c.open = false; bc.close(); ok(null); } }, 350);
  });
}
// ---------- phone side of the connection ----------
class Link {
  constructor(code, hello, onMsg, onStatus) { Object.assign(this, { code, hello, onMsg, onStatus, off: 0, best: 1e9, n: 0, seen: 0 }); this.go(); this.hb = setInterval(() => this.beat(), 2500);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.beat(true); }); }
  now() { return Date.now() + this.off; }
  go() {
    clearTimeout(this.rt); try { this.peer?.destroy(); this.c?.local && this.c.close(); } catch (e) {} this.peer = this.c = null;
    this.ok = false; this.started = Date.now(); const turn = this.turn = {};
    localLink(this.code).then((c) => { if (this.turn !== turn || this.dead) { c?.close(); return; } if (c) this.wire(c, () => this.turn === turn && !this.dead); else this.remote(); });
  }
  wire(c, mine) {
    this.c = c; const up = () => { if (!mine()) return; this.ok = true; this.n = 0; this.best = 1e9; this.seen = Date.now(); c.send(this.hello()); for (let i = 0; i < 5; i++) setTimeout(() => this.ping(), i * 200); };
    c.on("open", up); if (c.local) up();
    c.on("data", (m) => {
      if (!mine() || !m || typeof m !== "object") return; this.seen = Date.now();
      if (m.t === "pong") { const rt = Date.now() - m.c; if (rt <= this.best + 15) { this.best = Math.min(rt, this.best); this.off = m.s + rt / 2 - Date.now(); } return; }
      this.onMsg(m);
    });
    c.on("close", () => mine() && this.retry("lost"));
  }
  remote() {
    const p = this.peer = new Peer(PEER_OPTS), mine = () => this.peer === p && !this.dead;
    p.on("open", () => {
      if (!mine()) return;
      this.wire(p.connect(PRE + this.code, { reliable: true }), mine);
    });
    p.on("error", (e) => mine() && this.retry(e.type === "peer-unavailable" ? "nogame" : "net"));
  }
  retry(why) { if (this.dead) return; this.ok = false; this.onStatus(why); clearTimeout(this.rt); this.rt = setTimeout(() => this.go(), Math.min(6000, 700 * ++this.n)); }
  ping() { this.send({ t: "ping", c: Date.now() }); }
  beat(woke) {
    if (this.dead) return;
    if (this.ok) { this.ping(); if (Date.now() - this.seen > (woke ? 6000 : 9000)) this.retry("lost"); }
    else if (Date.now() - this.started > 14000) this.retry("net");
  }
  send(m) { try { if (this.ok && this.c?.open) { this.c.send(m); return true; } } catch (e) {} return false; }
  stop() { this.dead = true; clearInterval(this.hb); clearTimeout(this.rt); try { this.c?.local && this.c.close(); this.peer?.destroy(); } catch (e) {} }
}

// ---------- the TV: game engine ----------
const DANCE = ["lobby", "idle", "reveal", "final", "board", "review"]; // when phones show a Dance button
const DEF = { teams: false, secs: 10, pts: 100, half: false, neg: true, teamLock: true, early: true, voice: true, read: false, sfx: true, music: true, ...CFG };
class Game {
  constructor(old) {
    this.S = old || { code: Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => "ABCDEFGHJKMNPQRSTUVWXYZ"[x % 23]).join(""), key: rid(10), hosted: false, phase: "lobby", players: [], teams: ["Red", "Green"].map((name) => ({ name, adj: 0 })), set: { ...DEF }, q: null, rid: 0, queue: [], out: [], cur: null, used: [], hist: [], last: null };
    this.S.players.forEach((p) => p.on = false); this.S.set = { ...DEF, ...this.S.set }; this.initModes(); if (this.S.clip && this.S.phase !== "reveal") this.S.clip.st = "load";
    this.conns = new Map(); this.bank = []; this.net = "wait";
    if (old && ["called", "answering"].includes(this.S.phase) && !this.S.up) { this.S.phase = "answering"; this.S.hold = this.S.hold ?? Math.max(1, (this.S.deadline || 0) - Date.now()); }
  }
  async start() { this.bank = await Bank.get(); if (this.S.q && !this.S.q.live) this.S.q = this.bank.find((q) => q.id === this.S.q.id) || this.S.q; this.listen(); setInterval(() => this.tick(), 60); addEventListener("pagehide", () => { this.persist(); try { this.peer.destroy(); } catch (e) {} }); this.changed(); }
  localHub() { // host window on this same computer
    if (!window.BroadcastChannel) return; this.hub?.close(); const bc = this.hub = new BroadcastChannel("jb-" + this.S.code), all = new Map();
    bc.onmessage = ({ data: d }) => { if (!d?.from) return; let e = all.get(d.from);
      if (d.hi) { const on = {}; e = { on, c: { local: true, open: true, on: (k, f) => { on[k] = f; }, send: (m) => bc.postMessage({ to: d.from, m }), close: () => { if (!e.c.open) return; e.c.open = false; all.delete(d.from); try { bc.postMessage({ to: d.from, gone: 1 }); } catch (x) {} } } }; all.set(d.from, e); this.accept(e.c); return bc.postMessage({ to: d.from, yo: 1 }); }
      if (!e) return bc.postMessage({ to: d.from, gone: 1 }); if (d.m?.t === "bye") { e.c.open = false; all.delete(d.from); return e.on.close?.(); } if (d.m) e.on.data?.(d.m); };
  }
  listen() {
    this.localHub();
    const p = this.peer = new Peer(PRE + this.S.code, PEER_OPTS);
    p.on("open", () => { this.net = "ok"; this.changed(); });
    p.on("connection", (c) => this.accept(c));
    p.on("disconnected", () => { if (p.destroyed || this.peer !== p) return; this.net = "wait"; this.changed(); setTimeout(() => { try { if (!p.destroyed && p.disconnected) p.reconnect(); } catch (e) {} }, 2000); });
    p.on("error", (e) => {
      if (e.type === "unavailable-id" && !this.S.players.length && !this.S.hosted) { const n = new Game(); this.S.code = n.S.code; }
      if (["unavailable-id", "network", "server-error", "socket-error", "socket-closed"].includes(e.type)) { this.net = "bad"; this.changed(); if (p.destroyed || e.type === "unavailable-id") setTimeout(() => { if (this.peer === p) { try { p.destroy(); } catch (x) {} this.listen(); } }, 3000); }
    });
  }
  accept(c) {
    const who = { role: null, id: null, seen: Date.now() }; this.conns.set(c, who);
    c.on("data", (m) => { if (!m || typeof m !== "object") return; who.seen = Date.now(); try { this.msg(c, who, m); } catch (e) { console.error(e); } });
    const bye = () => { if (!this.conns.delete(c)) return; this.gone(who); };
    c.on("close", bye); c.on("error", bye); who.bye = () => { bye(); try { c.close(); } catch (e) {} };
  }
  gone(who) { if (who.role === "player" && ![...this.conns.values()].some((w) => w.id === who.id)) { const p = this.P(who.id); if (p) p.on = false; } this.changed(); }
  P(id) { return this.S.players.find((p) => p.id === id); }
  msg(c, who, m) {
    const S = this.S;
    if (m.t === "ping") return c.send({ t: "pong", c: m.c, s: Date.now() });
    if (m.t === "hello") {
      if (m.role === "host") {
        if (m.key !== S.key) return c.send({ t: "bad", why: "This host link doesn't match the game on the TV." });
        who.role = "host"; S.hosted = true; this.overlay = false; this.sendBank(c); this.sendLists(c); return this.changed();
      }
      const tok = String(m.tok || "").slice(0, 40); if (tok.length < 8) return;
      let p = S.players.find((x) => x.tok === tok);
      if (!p) {
        if (S.players.length >= 16) return c.send({ t: "bad", why: "This game is full (16 players)." });
        p = { id: rid(6), tok, name: "", av: 0, team: 0, score: 0 }; S.players.push(p);
        const free = AVS.map((_, i) => i).filter((i) => !S.players.some((x) => x !== p && x.av === i)); p.av = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * 12);
        const n = S.teams.map((_, i) => S.players.filter((x) => x !== p && x.team === i).length); p.team = n.indexOf(Math.min(...n));
        this.name(p, m.name); this.fx("join", p.av);
      }
      for (const w of [...this.conns.values()]) if (w !== who && w.id === p.id) { w.id = null; w.bye(); }
      who.role = "player"; who.id = p.id; p.on = true; return this.changed();
    }
    if (who.role === "player") { const p = this.P(who.id); if (p) this.player(p, m); }
    if (who.role === "host") this.host(c, m);
  }
  name(p, n) { n = String(n || "").replace(/\s+/g, " ").trim().slice(0, 14) || "Player"; let k = n, i = 2; while (this.S.players.some((x) => x !== p && x.name.toLowerCase() === k.toLowerCase())) k = n.slice(0, 12) + " " + i++; p.name = k; }
  player(p, m) {
    const S = this.S; if (this.modePlayer(p, m)) return;
    if (m.t === "me") {
      if (typeof m.name === "string") this.name(p, m.name);
      if (Number.isInteger(m.av) && m.av >= 0 && m.av < 12 && !S.players.some((x) => x !== p && x.av === m.av)) p.av = m.av;
      if (Number.isInteger(m.team) && S.phase === "lobby") this.move(p, m.team);
      return this.changed();
    }
    if (m.t === "poke" && S.phase === "lobby") { this.fx("poke", p.av); this.onPoke?.(p.id); return; }
    if (m.t === "dance") { const n = Date.now(), d = this.dz ||= {}; if (!DANCE.includes(S.phase) || n - (d[p.id] || 0) < 1200) return; d[p.id] = n; if (S.phase === "lobby" || S.phase === "idle") this.fx("poke", p.av); this.onDance?.([p.id], 5000); return; }
    if (m.t !== "buzz" || m.rid !== S.rid || !["open", "called", "answering"].includes(S.phase)) return;
    if (this.locked(p) || S.queue.some((x) => x.id === p.id) || p.id === S.cur) return;
    // Phones report when the button was pressed on the TV's clock, so slow Wi-Fi doesn't cost anyone the buzz.
    const now = Date.now(), at = clamp(Number(m.at) || now, Math.max(S.openedAt, now - 400), now);
    S.queue.push({ id: p.id, at, ms: at - S.openedAt + (S.openAcc || 0) });
    if (S.phase === "open" && !this.settle) { this.fx("buzz"); isClip(S.q) && this.yt?.stop(); this.settle = setTimeout(() => { this.settle = null; if (S.phase === "open") { S.queue.sort((a, b) => a.at - b.at); this.call(); } }, 180); }
    this.changed();
  }
  locked(p) { const S = this.S; return (S.only && !S.only.includes(p.id)) || S.out.includes(p.id) || (S.set.teams && S.set.teamLock && S.out.some((id) => this.P(id)?.team === p.team)); }
  nextUp() { return this.S.queue.find((x) => { const p = this.P(x.id); return p && !this.locked(p); }); }
  call() { // the first eligible person in line is up
    const S = this.S, n = this.nextUp(); if (!n) return;
    S.queue = S.queue.filter((x) => x !== n); if (S.phase === "open") S.openAcc = (S.openAcc || 0) + Date.now() - S.openedAt;
    S.cur = n.id; S.ms = n.ms; S.phase = "called"; S.up = false; S.hold = null; S.last = null; S.callEnd = Date.now() + 2000;
    const p = this.P(n.id); this.say(S.set.teams ? `${p.name}, for ${S.teams[p.team].name}!` : `${p.name}!`); this.changed();
  }
  open(fresh) {
    const S = this.S; clearTimeout(this.settle); this.settle = null; if (fresh) { S.out = []; S.openAcc = 0; }
    S.rid++; S.queue = []; S.cur = null; S.phase = "open"; S.openedAt = Date.now(); if (isClip(S.q)) S.clip.votes = []; if (S.q?.type !== "song") this.fx("open"); this.changed();
  }
  snap() { const S = this.S; S.hist.push({ p: S.players.map((x) => [x.id, x.score]), t: S.teams.map((x) => x.adj), q: S.b ? [...S.b.q] : null }); if (S.hist.length > 20) S.hist.shift(); }
  zero() { this.snap(); this.S.players.forEach((p) => p.score = 0); this.S.teams.forEach((t) => t.adj = 0); this.S.last = null; this.tell("All points are back to zero. Undo brings them back."); }
  add(p, n) { const S = this.S; if (n > 0 && S.set.board && S.b?.dbl[p.team] > 0) { S.b.dbl[p.team]--; n *= 2; } if (!S.set.neg && n < 0) n = -Math.min(-n, Math.max(0, S.set.teams ? this.tscore(p.team) : p.score)); p.score += n; return n; }
  tscore(i) { return this.S.teams[i].adj + this.S.players.filter((p) => p.team === i).reduce((a, p) => a + p.score, 0); }
  move(p, t) { const T = this.S.teams; if (t === p.team || !T[t]) return; if (T[p.team]) T[p.team].adj += p.score; T[t].adj -= p.score; p.team = t; }
  play(q) { const S = this.S; clearTimeout(this.settle); this.settle = null; this.say(""); Object.assign(S, { q, only: null, g: null, mode: q.type === "word" ? "assoc" : q.type === "song" ? "song" : q.type === "movie" ? "movie" : "quiz", phase: "ready", rid: S.rid + 1, queue: [], out: [], cur: null, last: null, openAcc: 0, up: false, hold: null }); if (!q.live && !S.used.includes(q.id)) S.used.push(q.id); if (S.set.read && q.prompt && !["word", "song", "movie"].includes(q.type)) this.say(q.prompt); this.changed(); }
  end() { const S = this.S; if (S.phase === "typing") S.last = null; clearTimeout(this.settle); this.settle = null; S.cur = null; S.queue = []; S.phase = S.q ? "reveal" : "idle"; this.changed(); }
  sendBank(c) { const m = { t: "bank", list: this.bank.map(({ img, ...q }) => ({ ...q, pic: !!img })) }; if (c) return c.send(m); for (const [k, w] of this.conns) if (w.role === "host") k.send(m); }
  async saveBank() { this.sendBank(); if (!await Bank.set(this.bank)) this.tell("The TV couldn't save the questions. They last until the TV page closes."); }
  tell(msg) { for (const [k, w] of this.conns) if (w.role === "host") k.send({ t: "note", msg }); }
  host(c, m) {
    const S = this.S, cur = this.P(S.cur), a = m.a;
    if (m.t !== "do" || this.modeHost(a, m)) return;
    if (["play", "live"].includes(a) && LIVE.includes(S.phase)) return;
    if (a === "play") { const q = this.bank.find((x) => x.id === m.id); if (q) this.play(q); }
    else if (a === "live") { const q = { id: rid(), live: true, type: "live", prompt: String(m.prompt || "").trim().slice(0, 300), answer: "", pts: int(m.pts, S.set.pts, 0, 1e5), secs: int(m.secs, S.set.secs, 3, 600), img: "" }; this.play(q); if (m.now) this.open(true); }
    else if (a === "open" && S.phase === "ready") this.open(true);
    else if (a === "cancel" && S.phase === "ready") { if (S.only) S.only.forEach((id) => { const t = this.P(id)?.team; if (t !== undefined) S.rep[t] = Math.max(0, S.rep[t] - 1); }); S.only = null; S.used = S.used.filter((x) => x !== S.q?.id); S.q = null; S.phase = "idle"; this.changed(); }
    else if (a === "judge" && cur && ["called", "answering"].includes(S.phase)) {
      const v = int(m.v, S.q?.pts || 0, 0, 1e5); this.snap(); this.say("");
      if (m.r === "yes") { S.last = { id: cur.id, d: this.add(cur, v), ok: true }; this.earn(cur.team); this.fx("yes"); S.cur = null; S.queue = []; S.phase = "reveal"; }
      else { S.last = { id: cur.id, d: m.r === "no" ? this.add(cur, -v) : 0, ok: false }; this.fx("no"); S.out.push(cur.id); S.phase = "decide"; }
      this.changed();
    }
    else if (a === "next" && S.phase === "decide" && this.nextUp()) this.call();
    else if (a === "reopen" && S.phase === "decide" && this.anyLeft()) this.open(false);
    else if (a === "end" && ["open", "decide", "called", "answering", "typing"].includes(S.phase)) this.end();
    else if (a === "pause" && S.phase === "answering" && !S.up) { if (S.hold == null) S.hold = Math.max(1, S.deadline - Date.now()); else { S.deadline = Date.now() + S.hold; S.hold = null; } this.changed(); }
    else if (a === "more" && S.phase === "answering") { if (S.up) { S.up = false; S.hold = null; S.deadline = Date.now() + 5000; S.total = 5000; } else if (S.hold != null) S.hold += 5000; else S.deadline += 5000; this.changed(); }
    else if (a === "undo" && S.hist.length) { const h = S.hist.pop(); h.p.forEach(([id, s]) => { const p = this.P(id); if (p) p.score = s; }); h.t.forEach((v, i) => { if (S.teams[i]) S.teams[i].adj = v; }); if (h.q && S.b && !S.b.turn) S.b.q = h.q; S.last = null; this.changed(); }
    else if (a === "score") { const p = this.P(m.id); if (p) { this.snap(); p.score += int(m.v, 0, -1e5, 1e5); this.changed(); } }
    else if (a === "tscore" && S.teams[m.i]) { this.snap(); S.teams[m.i].adj += int(m.v, 0, -1e5, 1e5); this.changed(); }
    else if (a === "team") { const p = this.P(m.id); if (p) { S.hist = []; this.move(p, m.i); this.changed(); } }
    else if (a === "kick") { const p = this.P(m.id); if (!p) return; if (p.id === S.cur) this.end(); for (const [k, w] of [...this.conns]) if (w.id === p.id) { k.send({ t: "bad", why: "The host removed you from the game." }); w.id = null; setTimeout(w.bye, 300); } S.hist = []; if (S.teams[p.team]) S.teams[p.team].adj += p.score; S.players = S.players.filter((x) => x !== p); S.queue = S.queue.filter((x) => x.id !== p.id); S.out = S.out.filter((x) => x !== p.id); S.pairs = S.pairs.filter((x) => !x.includes(p.id)); if (S.only) S.only = S.only.filter((x) => x !== p.id); if (S.g?.pid === p.id) { S.phase = "idle"; S.g = null; } this.left(p.id); this.changed(); }
    else if (a === "kickoff") S.players.filter((p) => !p.on).forEach((p) => this.host(null, { t: "do", a: "kick", id: p.id }));
    else if (a === "set" && m.k in DEF) { const d = DEF[m.k]; S.set[m.k] = typeof d === "boolean" ? !!m.v : OPTS[m.k] ? (OPTS[m.k].includes(m.v) ? m.v : d) : int(m.v, d, ...(LIM[m.k] || [0, 1e5])); if (m.k === "level") S.nx.words = null; if (m.k === "teams") S.autoT = false; if (m.k === "board") { if (m.v) { if (!S.set.teams) S.autoT = true; this.newBoard(); } else if (S.phase === "board") { S.set.board = true; return; } } if (m.k === "boardMap" && S.b) S.b.map = this.pickMap(); if (m.k === "teams" && !m.v) S.set.board = false; if (["board", "assocStyle", "songStyle", "movieStyle"].includes(m.k)) this.autoTeams(); this.changed(); }
    else if (a === "tname" && S.teams[m.i]) { S.teams[m.i].name = String(m.v || "").trim().slice(0, 14) || S.teams[m.i].name; this.changed(); }
    else if (a === "tcount") { const n = int(m.v, 2, 2, 4); S.hist = []; while (S.teams.length < n) S.teams.push({ name: ["Red", "Green", "Gold", "Blue"][S.teams.length], adj: 0 }); S.players.forEach((p) => { if (p.team >= n) { p.team = S.players.filter((x) => x.team === 0).length <= S.players.filter((x) => x.team === 1).length ? 0 : 1; S.teams[p.team].adj -= 0; } }); S.teams.length = n; if (S.b) { S.b.q = S.b.q.filter((i) => i < n); S.b.turn = null; } this.changed(); }
    else if (a === "lobby" || a === "final" || a === "idle") { if (LIVE.includes(S.phase)) return; S.phase = a; S.only = null; S.g = null; S.q = null; S.last = null; if (a === "final") this.fx("win"); this.changed(); }
    else if (a === "zero") { this.zero(); this.changed(); }
    else if (a === "reset") { // everyone stays in; everything else starts fresh, in the same game
      clearTimeout(this.settle); this.settle = null; this.say(""); S.players.forEach((p) => p.score = 0); S.teams.forEach((t) => t.adj = 0);
      Object.assign(S, { hist: [], used: [], usedx: [], sat: [], rep: [0, 0, 0, 0], only: null, g: null, b: null, q: null, last: null, cur: null, queue: [], out: [], rid: S.rid + 1, phase: S.phase === "lobby" ? "lobby" : "idle" }); if (S.set.board) this.newBoard(); this.tell("Starting over. Everyone is back to zero."); this.changed(); }
    else if (a === "endgame") { // everyone goes home: phones say goodbye and this screen goes back to the front page
      clearTimeout(this.settle); this.say(""); this.dead = true; const rank = (p) => { const l = S.set.teams ? S.teams.map((_, i) => this.tscore(i)) : S.players.map((x) => x.score), me = S.set.teams ? this.tscore(p.team) : p.score; return { score: me, place: l.filter((x) => x > me).length + 1, team: S.set.teams ? S.teams[p.team].name : "" }; };
      for (const [k, w] of this.conns) try { const p = this.P(w.id); k.send({ t: "over", ...(p ? rank(p) : {}) }); } catch (e) {}
      try { localStorage.removeItem("jb-game"); } catch (e) {} setTimeout(() => { try { this.peer.destroy(); this.hub?.close(); } catch (e) {} history.replaceState(null, "", location.pathname + location.search); location.reload(); }, 900); }
    else if (a === "morequiz") { const have = new Set(this.bank.map((q) => q.prompt)), add = MOREQ.filter((q) => !have.has(q.prompt)).map(cleanQ).filter(Boolean); this.bank.push(...add); this.saveBank(); this.tell(add.length ? `Added ${add.length} Christmas trivia questions.` : "Those questions are already in your list."); this.changed(); }
    else if (a === "addq") { const q = cleanQ(m.q); if (!q) return; const i = this.bank.findIndex((x) => x.id === q.id); if (i < 0) this.bank.push(q); else { if (m.keepPic) { q.img = this.bank[i].img; } this.bank[i] = q; } this.saveBank(); }
    else if (a === "delq") { this.bank = this.bank.filter((x) => x.id !== m.id); this.saveBank(); }
    else if (a === "bankall" && Array.isArray(m.list)) { this.up = m.i === 0 ? [] : this.up || []; m.list.map(cleanQ).forEach((q) => q && this.up.push(q)); if (m.last && this.up.length) { this.bank = this.up; this.up = null; S.used = []; this.saveBank(); this.tell(`The TV now has ${this.bank.length} questions.`); this.changed(); } }
  }
  anyLeft() { return this.S.players.some((p) => p.on && !this.locked(p)); }
  tick() {
    const S = this.S, now = Date.now();
    if (S.phase === "called" && now >= S.callEnd) { S.phase = "answering"; S.total = (S.q?.secs || S.set.secs) * 1000; S.deadline = now + S.total; this.lastTick = null; this.changed(); }
    if (S.phase === "answering" && !S.up && S.hold == null) {
      const left = Math.ceil((S.deadline - now) / 1000);
      if (left <= 0) { S.up = true; this.fx("up"); this.changed(); } else if (left !== this.lastTick) { this.lastTick = left; this.fx("tick", left <= 3); }
    }
    if (!this.sweep || now - this.sweep > 2000) { this.sweep = now; for (const w of [...this.conns.values()]) if (now - w.seen > 12000) w.bye(); }
    this.modeTick(now); this.onTick?.();
  }
  fx(k, x) { if (this.S.set.sfx) Sfx[k]?.(x); }
  say(t) { try { speechSynthesis.cancel(); if (t && this.S.set.voice) { const u = new SpeechSynthesisUtterance(t); u.rate = 1; u.pitch = 1.05; speechSynthesis.speak(u); } } catch (e) {} }
  view(role) {
    const S = this.S, host = role === "host", show = host || S.phase === "reveal";
    return { ...this.modeView(role), t: "s", code: S.code, phase: S.phase, rid: S.rid, cur: S.cur, ms: S.ms, up: S.up, hold: S.hold ?? null, deadline: S.deadline || 0, total: S.total || 0, callEnd: S.callEnd || 0, last: S.last, out: S.out, queue: S.queue.map((x) => ({ id: x.id, ms: x.ms })),
      teams: S.teams.map((t, i) => ({ name: t.name, score: this.tscore(i) })), set: S.set, players: S.players.map((p) => ({ id: p.id, name: p.name, av: p.av, team: p.team, score: p.score, on: p.on, lock: this.locked(p) })),
      q: S.q && { id: S.q.id, type: S.q.type, prompt: ["word", "movie"].includes(S.q.type) && S.phase === "ready" && role === "player" ? "" : S.q.prompt, pts: S.q.pts, secs: S.q.secs, answer: show && !(S.q.type === "word" && S.phase === "reveal") ? S.q.answer : "" }, ...(host ? { used: S.used, undo: S.hist.length, next: this.nextUp()?.id || null, left: this.anyLeft() } : {}) };
  }
  changed() { if (this.pend) return; this.pend = true; queueMicrotask(() => { this.pend = false; const h = this.view("host"), p = this.view("player"); for (const [c, w] of this.conns) { if (!w.role || !c.open) continue; try { c.send(w.role === "host" ? h : { ...p, you: w.id, mine: this.mine(w.id) }); } catch (e) {} } this.persist(); this.onChange?.(); }); }
  persist() { if (this.dead) return; const { q, ...r } = this.S; save("jb-game", { ...r, q: q && { ...q, img: "" }, savedAt: Date.now() }); }
}

Object.assign(Game.prototype, ModeEngine, BoardEngine, ShowEngine);

// ---------- TV screens ----------
const scoreOf = (V, p) => V.set.teams ? V.teams[p.team].score : p.score;
function qr(text) { const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M-3-3h${n + 6}v${n + 6}h-${n + 6}z"/><path d="${d}"/></svg>`; }
const shortURL = () => (location.host + location.pathname).replace(/index\.html$/, "").replace(/\/$/, "");
function fit(name, vw, max) { return `font-size:min(${max}vw, ${(vw / Math.max(3, [...name].length)).toFixed(2)}vw)`; }

function startTV(old) {
  document.body.className = "tv"; awake(); Sfx.wake();
  app.innerHTML = `<canvas id="scene" aria-hidden="true"></canvas><div class="lights" aria-hidden="true">${"<i></i>".repeat(40)}</div>
    <header id="top"></header><main id="stage"></main><section id="wall" aria-label="Contestants"></section><div id="over"></div>`;
  scene($("#scene"));
  document.body.dataset.phase = ""; const G = window.game = new Game(old), S = () => G.S; let picURL = "", pic = null; Yt.init(G); G.yt = Yt;
  G.onPoke = (id) => { const e = $(`[data-p="${id}"]`); if (e) { e.classList.remove("poke"); void e.offsetWidth; e.classList.add("poke"); } };
  const dn = new Map(), dance = () => { const now = Date.now(); for (const [id, d] of dn) if (d.t <= now) dn.delete(id); // who's dancing right now, and which move
    const set = (e, k) => { if ((e._k || 0) === k) return; if (e._k) e.classList.remove("dn" + e._k); e._k = k; if (k) e.classList.add("dn" + k); };
    document.querySelectorAll("#wall [data-p]").forEach((e) => set(e, dn.get(e.dataset.p)?.k || 0)); [0, 1, 2, 3].forEach((i) => { const e = $("#pc" + i); if (e) set(e, S().players.find((p) => p.team === i && dn.has(p.id)) ? dn.get(S().players.find((p) => p.team === i && dn.has(p.id)).id).k : 0); }); };
  G.onDance = (ids, ms) => { ids.forEach((id) => { const was = dn.get(id)?.k; let k; do k = 1 + Math.floor(Math.random() * 6); while (k === was); dn.set(id, { t: Date.now() + ms, k }); }); dance(); setTimeout(dance, ms + 40); };
  setInterval(() => { const s = S(), on = s.players.filter((p) => p.on); if (s.phase === "lobby" && on.length && !s.set.lite) G.onDance([on[Math.floor(Math.random() * on.length)].id], 3600); }, 5000);
  let won = -1; G.onChange = () => {
    const V = G.view("tv"), s = S(), lob = s.phase === "lobby", cur = G.P(s.cur), joinURL = linkTo("j=" + s.code);
    document.body.dataset.phase = s.phase;
    document.body.dataset.kind = s.q?.type || ""; document.body.classList.toggle("lite", !!s.set.lite); Band.setVol(s.set.vol / 10); Band.setSoft(s.set.soft); Band.play(tuneFor(s));
    put($("#top"), `<b class="logo">Jingle Buzz</b>${G.net !== "ok" ? `<span class="warn">${G.net === "wait" ? "Connecting to the matchmaking server" : "Can't reach the matchmaking server. Trying again"}</span>` : ""}
      <span class="join">${lob ? "" : `Join at <b>${esc(shortURL())}</b> with code <b class="code">${s.code}</b>`}</span><button class="mini" data-a="win">Host window</button><button class="mini" data-a="host">Host code</button><button class="mini" data-a="full">Full screen</button>`);
    let h = "";
    const q = s.q, qhtml = (small) => q ? `<div class="q ${small ? "small" : ""} ${q.img ? "haspic" : ""}">${q.img ? `<canvas id="pic"></canvas>` : ""}<div><p class="kind">${TYPES[q.type]}<b>${q.pts} points</b></p>${q.prompt ? `<h1 class="${q.prompt.length > 90 ? "long" : ""}">${esc(q.prompt)}</h1>` : `<h1>Listen to the host</h1>`}</div></div>` : "";
    const mh = modeTV(G, V);
    if (mh !== null) h = mh;
    else if (lob) {
      h = !s.hosted
        ? `<div class="lob"><div>${qr(linkTo(`h=${s.code}.${s.key}`))}</div><div><h1>Host, scan this first</h1><p>Your phone becomes the remote. You'll see the answers, judge each player and hand out points. The player code appears here once you're connected.</p><p><button class="btn gold" data-a="win">Or host from this computer</button></p><p class="fine">Turn the TV's sound on so everyone hears names called out.</p>${fileWarn()}</div></div>`
        : `<div class="lob"><div>${qr(joinURL)}</div><div><h1>Scan to play</h1><p>Or go to <b>${esc(shortURL())}</b> and enter</p><p class="bigcode">${s.code}</p><p class="fine">Tap your buzzer to test it. Your character will jump.</p>${fileWarn()}</div></div>`;
    } else if (s.phase === "idle") h = `<div class="mid"><h1>Get ready</h1><p>The next round is coming up</p></div>`;
    else if (s.phase === "ready") h = `${qhtml()}<p class="status wait">Hold your buzzers</p>`;
    else if (s.phase === "open") h = `${qhtml()}<p class="status go">Buzz now</p>`;
    else if (s.phase === "called" && cur) h = `<div class="call"><div class="burst"></div>${ava(cur.av, "huge")}<h1 style="${fit(cur.name, 88, 13)}">${esc(cur.name)}</h1><p>${s.ms == null ? "Your turn" : `${s.set.teams ? `Team ${esc(s.teams[cur.team].name)}, b` : "B"}uzzed in at ${(Math.max(0, s.ms) / 1000).toFixed(2)} seconds`}</p></div>`;
    else if (s.phase === "answering" && cur) h = `<div class="ans"><div class="who">${ava(cur.av, "big")}<h1 style="${fit(cur.name, 46, 6)}">${esc(cur.name)}</h1></div><div class="clock ${s.up ? "up" : ""}"><b data-clock>${s.up ? "0" : ""}</b><span>${s.up ? "Time's up" : s.hold != null ? "Paused" : "seconds"}</span></div><div class="bar"><i data-bar></i></div>${qhtml(true)}</div>`;
    else if (s.phase === "decide" || s.phase === "reveal") {
      const l = s.last, p = l && G.P(l.id);
      h = `<div class="res">${p ? `<p class="delta ${l.ok ? "yes" : "no"}">${ava(p.av, "big")}<span>${esc(p.name)}</span><b>${l.d ? signed(l.d) : l.ok ? "Correct" : "No points lost"}</b></p>` : ""}
        ${s.phase === "reveal" ? (q?.answer ? `<p class="kind">${q.type === "challenge" ? "Challenge" : q.type === "word" ? `${esc(q.prompt)}: one that works` : "The answer"}</p><h1 class="answer ${q.answer.length > 40 ? "long" : ""}">${esc(q.type === "challenge" ? q.prompt : q.answer)}</h1>${q.img ? `<canvas id="pic"></canvas>` : ""}` : `<h1 class="answer">${l?.ok ? "Nailed it" : "Round over"}</h1>`) : qhtml(true)}</div>`;
    } else if (s.phase === "final") {
      const rows = (V.set.teams ? V.teams.map((t, i) => ({ name: t.name, score: t.score, i, team: true })) : V.players.slice()).sort((a, b) => b.score - a.score), top = rows[0], tie = rows.filter((r) => top && r.score === top.score);
      h = top ? `<div class="fin"><p class="kind">${tie.length > 1 ? "It's a tie" : "Winner"}</p><div class="tops">${tie.slice(0, 4).map((t) => `<div>${t.team ? `<span class="flag" style="background:${TEAMC[t.i]}"></span>` : ava(t.av, "huge")}<h1 style="${fit(t.name, 84 / Math.min(4, tie.length), 9)}">${esc(t.name)}</h1></div>`).join("")}</div><p class="bigcode">${num(top.score)}</p></div>` : `<div class="mid"><h1>Thanks for playing</h1></div>`;
    }
    if (put($("#stage"), h)) { pic = $("#pic"); if (pic) { const u = img(q?.img); if (u !== picURL || !pic._i) { picURL = u; const i = new Image(); i.onload = () => { if (pic) pic._i = i; }; i.src = u; pic._l = 0; } } }
    // contestants
    const card = (p) => { const n = s.queue.findIndex((x) => x.id === p.id), lk = !["lobby", "final", "idle", "reveal", "typing", "seat", "write", "review", "pick", "board", "feud", "wheel"].includes(s.phase) && G.locked(p), hot = p.id === s.cur && s.phase !== "decide" || (s.phase === "seat" && s.g?.pid === p.id) || (s.phase === "feud" && G.fWho() === p.id) || (s.phase === "wheel" && s.g.step !== "won" && G.wP()?.id === p.id);
      return `<div class="p ${hot ? "cur" : ""} ${p.on ? "" : "off"} ${lk ? "lk" : ""}" data-p="${p.id}" ${s.set.teams ? `style="--team:${TEAMC[p.team]}"` : ""}>${ava(p.av)}<b class="${p.name.length > 9 ? "ln" : ""}">${esc(p.name)}</b><em class="${(p.score) < 0 ? "neg" : ""}">${num(p.score)}</em>${!p.on ? `<i class="tag">offline</i>` : lk && (!s.only || s.out.includes(p.id)) ? `<i class="tag">out</i>` : n >= 0 && s.phase !== "open" ? `<i class="tag inl">${["Next", "2nd", "3rd"][n] || n + 1 + "th"} in line</i>` : ""}</div>`; };
    const N = s.players.length, cols = N <= 8 ? Math.max(N, 4) : Math.ceil(N / 2);
    let w = "";
    if (s.set.teams) w = `<div class="teams" style="--n:${s.teams.length}">${s.teams.map((t, i) => { const m = s.players.filter((p) => p.team === i); return `<div class="team" style="--team:${TEAMC[i]}"><h2>${s.set.board && s.b ? `<img class="pcs" src="${spriteURL(PIECES[i])}" alt="">` : ""}<span>${esc(t.name)}</span>${s.set.board && s.b ? `<small>Space ${s.b.pos[i]}</small>` : ""}<b>${num(G.tscore(i))}</b></h2><div class="grid" style="--c:${Math.max(2, Math.min(4, m.length))}">${m.map(card).join("")}</div></div>`; }).join("")}</div>`;
    else if (N) w = `<div class="grid" style="--c:${cols}">${s.players.map(card).join("")}</div>`;
    else w = lob && s.hosted ? `<p class="empty">Waiting for the first contestant</p>` : "";
    put($("#wall"), w); Yt.sync(s); syncBoard(G); syncShow(G); if (s.phase === "reveal" && s.last?.ok && won !== s.rid) { won = s.rid; G.onDance([s.last.id], 6000); } else if (s.phase === "final" && won !== "f") { won = "f"; const sc = (p) => s.set.teams ? G.tscore(p.team) : p.score, top = Math.max(...s.players.map(sc)); G.onDance(s.players.filter((p) => sc(p) === top).map((p) => p.id), 20000); } else dance(); if (s.phase === "idle" && won === "f") won = -1; const mp = $("#mpic"); if (mp && mp._id !== q.id) { mp._id = q.id; Bank.pic(q.id).then((u) => { if (img(u)) mp.src = u; }).catch(() => {}); } document.body.classList.toggle("onboard", !!$(".bd")); $("#wall").classList.toggle("two", N > 8 && !s.set.teams);
    put($("#over"), (G.overlay ? `<div class="ov"><div>${qr(linkTo(`h=${s.code}.${s.key}`))}<h2>Host remote</h2><p>Scan this only if you're the host.</p><button class="btn" data-a="host">Hide</button></div></div>` : "") + (Sfx.ac && Sfx.ac.state !== "running" ? `<button class="snd btn" data-a="snd">Tap for sound</button>` : ""));
  };
  const fileWarn = () => location.protocol === "file:" ? `<p class="warn">Phones can't open this copy. Put it online first, then start the game there.</p>` : "";
  G.onTick = () => {
    const s = S(); modeTVTick(G);
    if (s.phase === "answering") { const left = s.up ? 0 : s.hold ?? Math.max(0, s.deadline - Date.now()), c = $("[data-clock]"), b = $("[data-bar]"); if (c) { const t = String(Math.ceil(left / 1000)); if (c.textContent !== t) c.textContent = t; c.parentNode.classList.toggle("hot", !s.up && left <= 3000); } if (b) b.style.width = clamp(left / (s.total || 1) * 100, 0, 100) + "%"; }
    if (pic?._i && s.q) { // sharpening pictures: big blocks that get finer while buzzers are open
      const i = pic._i, open = (s.openAcc || 0) + (s.phase === "open" ? Date.now() - s.openedAt : 0), full = !s.q.sharpen || s.phase === "reveal";
      const lv = full ? 1e4 : Math.round(4 * Math.pow(60, clamp(open / 25000, 0, 1))); if (lv === pic._l) return; pic._l = lv;
      const W = 960, H = Math.round(W * i.naturalHeight / i.naturalWidth); if (pic.width !== W || pic.height !== H) { pic.width = W; pic.height = H; } const x = pic.getContext("2d");
      if (lv >= W || lv >= 240) { x.imageSmoothingEnabled = i.naturalWidth > 300; x.drawImage(i, 0, 0, W, H); return; }
      const t = document.createElement("canvas"); t.width = lv; t.height = Math.max(1, Math.round(lv * H / W)); const y = t.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(i, 0, 0, t.width, t.height); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, W, H);
    }
  };
  const act = (a) => { Sfx.wake(); if (a === "win") { // on one screen, sit beside the game instead of on top of it
      const two = screen.isExtended, W = two ? 1120 : Math.min(520, screen.availWidth / 2), H = two ? 860 : screen.availHeight, pop = () => { const w = open(linkTo(`h=${G.S.code}.${G.S.key}`), "jbhost", `popup,width=${W},height=${H}` + (two ? "" : `,left=${(screen.availLeft || 0) + screen.availWidth - W},top=${screen.availTop || 0}`)); if (!w) { G.overlay = true; G.changed(); } else w.focus(); };
      if (Yt.warmed || !Yt.w_) pop(); else Promise.race([Yt.w_, new Promise((r) => setTimeout(r, 2500))]).then(pop); } if (a === "host") { G.overlay = !G.overlay; } if (a === "full") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); setTimeout(() => G.changed(), 80); };
  app.onclick = (e) => { const b = e.target.closest("[data-a]"); act(b?.dataset.a); };
  document.onkeydown = (e) => { if (e.key === "h") act("host"); if (e.key === "f") act("full"); if (e.key === "c") act("win"); };
  G.start();
}

// pixel village and falling snow, drawn tiny and scaled up
function scene(c) {
  const W = 320, H = 180, x = c.getContext("2d"); c.width = W; c.height = H;
  const bg = document.createElement("canvas"); bg.width = W; bg.height = H; const b = bg.getContext("2d");
  const R = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, r = R(77);
  ["#0a2f38", "#0c3940", "#0f4548", "#13524f", "#1a6157", "#24705f"].forEach((k, i) => { b.fillStyle = k; b.fillRect(0, i * 24, W, 60); });
  for (let i = 0; i < 70; i++) { b.fillStyle = r() > .8 ? "#ffe9a8" : "#79b7b4"; b.fillRect(r() * W | 0, r() * 90 | 0, 1, 1); }
  const tree = (X, Y, s, k) => { b.fillStyle = k; for (let i = 0; i < s; i++) { const w = 1 + ((i % 6) + Math.floor(i / 6) * 3); b.fillRect(X - w, Y - s + i, w * 2, 1); } };
  for (let i = 0; i < 46; i++) tree(i * 7 + r() * 5 | 0, 158, 16 + r() * 20 | 0, "#0d3f3c");
  b.fillStyle = "#b9dfe0"; for (let i = 0; i < W; i++) { const h = 24 + Math.sin(i / 31) * 4 + Math.sin(i / 13) * 1.5 | 0; b.fillRect(i, H - h, 1, h); }
  const house = (X, Y, w, h, k) => { b.fillStyle = k; b.fillRect(X, Y - h, w, h); for (let i = 0; i < 9; i++) { b.fillStyle = "#f4fbff"; b.fillRect(X - 3 + i, Y - h - i, w + 6 - i * 2, 1); } b.fillStyle = "#ffd23f"; for (let i = 4; i < w - 5; i += 9) b.fillRect(X + i, Y - h + 4, 5, 5); b.fillStyle = "#3a1c1f"; b.fillRect(X + w - 8, Y - 8, 5, 8); };
  house(18, 160, 30, 17, "#a81e2b"); house(56, 163, 24, 14, "#7a4526"); house(238, 163, 24, 14, "#7a4526"); house(270, 160, 32, 18, "#a81e2b");
  tree(8, 166, 26, "#1c7a43"); tree(92, 168, 30, "#1c7a43"); tree(226, 168, 28, "#1c7a43"); tree(312, 167, 30, "#1c7a43");
  b.fillStyle = "#f4fbff"; for (let i = 0; i < W; i++) { const h = 13 + Math.sin(i / 22 + 2) * 3 | 0; b.fillRect(i, H - h, 1, h); }
  const f = Array.from({ length: 90 }, () => [r() * W, r() * H, .12 + r() * .35, r() * 6, r() > .8 ? 2 : 1]), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = 0; const draw = (t) => { if (!c.isConnected) return; if (document.body.classList.contains("lite")) return void setTimeout(() => requestAnimationFrame(draw), 500); if (t - last > 50 || still) { last = t; x.drawImage(bg, 0, 0); x.fillStyle = "#fff"; for (const s of f) { s[1] += s[2] * 2; if (s[1] > H) s[1] = -2; x.fillRect((s[0] + Math.sin(t / 1400 + s[3]) * 5 + W) % W | 0, s[1] | 0, s[4], s[4]); } } if (!still) requestAnimationFrame(draw); }; draw(99);
}

// ---------- player phone ----------
function startPlayer(code) {
  document.body.className = "ph"; let formKey = "", rules = false, V = null, L = null, status = "", edit = false, frozen = 0, pressed = -1;
  let tok = load("jb-tok", null); if (!tok) { tok = rid(20); save("jb-tok", tok); }
  let name = load("jb-name", "");
  const joinForm = (msg) => { put(app, `<form class="card joinf" id="jf"><b class="logo">Jingle Buzz</b>${msg ? `<p class="warn" role="alert">${esc(msg)}</p>` : ""}<label for="jc">Game code</label><input id="jc" class="codein" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(code)}" placeholder="From the TV"><label for="jn">Your name</label><input id="jn" maxlength="14" autocomplete="nickname" value="${esc(name)}" placeholder="What the TV calls out"><button class="btn red">Join the game</button></form>`);
    $("#jf").onsubmit = (e) => { e.preventDefault(); const n = $("#jn").value.trim(), c = $("#jc").value.trim().toUpperCase(); if (c.length !== 4) return $("#jc").focus(); if (!n) return $("#jn").focus(); name = n; code = c; save("jb-name", n); connect(); }; };
  const connect = () => { L?.stop(); V = null; status = "join"; app._h = null; awake(); history.replaceState(null, "", "#j=" + code); render();
    L = new Link(code, () => ({ t: "hello", role: "player", tok, name }), (m) => { if (m.t === "bad") { L.stop(); return joinForm(m.why); } if (m.t === "over") { L.stop(); V = null; status = ""; save("jb-in", ""); app._h = null; return put(app, `<div class="card overc"><b class="logo">Jingle Buzz</b><h2>That's a wrap!</h2><p>The host ended the game. Thanks for playing!</p>${m.place ? `<p class="bigz">${m.team ? `Team ${esc(m.team)}: ` : ""}${num(m.score)} points, ${["1st", "2nd", "3rd"][m.place - 1] || m.place + "th"} place</p>` : ""}<button class="btn" data-a="back">Join another game</button></div>`); } if (m.t === "s") { if (!V) app.innerHTML = ""; if (V && V.phase !== m.phase && m.cur === m.you && m.phase === "called") navigator.vibrate?.([80, 60, 200]); if (m.phase !== "open") pressed = pressed === m.rid ? pressed : -1; V = m; status = ""; render(); } }, (w) => { if (w === "nogame" && !V) { L.stop(); return joinForm("No game with that code. Check the TV and try again."); } status = w; render(); }); };
  const me = () => V.players.find((p) => p.id === V.you);
  function render() {
    if (!V) { if (status) put(app, `<div class="card"><b class="logo">Jingle Buzz</b><p>${status === "join" ? "Joining" : "Still trying to reach the TV. Make sure you're on the same Wi-Fi as the TV"}</p><button class="btn" data-a="back">Back</button></div>`); return; }
    const p = me(); if (!p) return;
    if (!$("#bz")) { app._h = null; app.innerHTML = `<div class="buzzer"><header id="ph"></header><section id="pi" aria-live="polite"></section><div id="pa"><button id="bz" type="button"><span id="bl"></span></button><div id="pf" hidden></div></div><div id="bx"></div><p id="bs" role="status"></p><div id="pe"></div></div>`; $("#bz").addEventListener("pointerdown", (e) => { e.preventDefault(); press(); }); $("#bz").addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); } }); }
    const gd = guide(V, p, { pressed: pressed === V.rid, frozen: Date.now() < frozen }), kind = phoneKind(V), fk = kind + V.rid, press_ = kind === "bz" && !!gd.btn;
    put($("#pi"), `<div class="gt ${gd.tone}"><b>${gd.tag}</b>${gd.rules ? "" : `<button data-a="rules">Rules</button>`}</div><h2 class="${gd.head.replace(/<.*?>/g, "").length > 70 ? "long" : ""}">${gd.head}</h2>${gd.body ? `<p>${gd.body}</p>` : ""}`);
    $("#bz").hidden = kind !== "bz"; $("#pf").hidden = kind === "bz"; if (kind === "bz") formKey = ""; else { if (formKey !== fk) { formKey = fk; $("#pf").innerHTML = phoneForm(kind, V); $("#pf")._h = null; if ($("#ti") && (kind === "type" || kind === "wsol" || !V.mine?.text)) $("#ti").focus({ preventScroll: true }); } put($("#tl"), phoneLog(kind, V)); }
    put($("#bx"), phoneExtra(V, p));
    put($("#ph"), `<button class="meb" data-a="edit" aria-label="Edit your player">${ava(p.av)}<span><b>${esc(p.name)}</b>${V.set.teams ? `<i style="color:${TEAMC[p.team]}">${esc(V.teams[p.team].name)}</i>` : V.phase === "lobby" ? "<i>Tap to change</i>" : ""}</span></button><span class="sc"><b>${num(scoreOf(V, p))}</b><i>${V.set.teams ? "team points" : "points"}</i></span>`);
    $("#bz").className = press_ ? gd.btn[0] : "msg " + gd.tone; $("#bz").setAttribute("aria-disabled", String(!press_)); $("#bz").tabIndex = press_ ? 0 : -1; put($("#bl"), press_ ? `${gd.btn[1]}<small>Tap here</small>` : `${gd.zone || `<b class="bigz">${gd.tone === "good" ? "Nice work!" : gd.tone === "bad" ? "Hang in there" : "Watch the TV"}</b>`}${gd.rules ? "" : "<small>Nothing to tap right now</small>"}`); $("#bl").classList.toggle("sm", press_ && gd.btn[1].length > 4); $("#bl").classList.toggle("xsm", press_ && gd.btn[1].length > 6); put($("#bs"), status ? "Lost the TV. Reconnecting" : ""); $("#bs").classList.toggle("warn", !!status);
    const taken = V.players.filter((x) => x !== p).map((x) => x.av);
    const el = document.activeElement?.id === "pn"; if (!el || !edit) put($("#pe"), rules ? `<div class="sheet"><div class="card"><h2>${MODES[V.mode][0]}</h2>${rulesHTML(V)}<button class="btn red" data-a="rules">Back to the game</button></div></div>` : edit ? `<div class="sheet"><div class="card"><label for="pn">Name</label><input id="pn" maxlength="14" value="${esc(p.name)}"><p class="lab">Character</p><div class="avs">${AVS.map((_, i) => `<button data-a="av" data-i="${i}" class="${i === p.av ? "on" : ""}" ${taken.includes(i) ? "disabled" : ""} aria-label="${AVS[i]}">${ava(i)}</button>`).join("")}</div>${V.set.teams ? `<p class="lab">Team${V.phase === "lobby" ? "" : " (ask the host to move you)"}</p><div class="row">${V.teams.map((t, i) => `<button class="btn ${i === p.team ? "on" : ""}" style="--team:${TEAMC[i]}" data-a="tm" data-i="${i}" ${V.phase === "lobby" ? "" : "disabled"}>${esc(t.name)}</button>`).join("")}</div>` : ""}<button class="btn red" data-a="done">Done</button></div></div>` : "");
  }
  app.addEventListener("submit", (e) => { if (e.target.id !== "tf") return; e.preventDefault(); const i = $("#ti"), t = i.value.trim(); if (!t || !V) return; if (L.send({ t: V.wh ? "wtry" : V.phase === "typing" ? "guess" : "write", rid: V.rid, text: t })) { navigator.vibrate?.(30); if (V.phase === "typing") { i.value = ""; i.focus(); } else i.blur(); } });
  function press() {
    if (!V) return; const p = me(), b = $("#bz"); b.classList.add("dn"); setTimeout(() => b.classList.remove("dn"), 110);
    if (V.phase === "lobby") { navigator.vibrate?.(30); return L.send({ t: "poke" }); }
    if (V.phase === "feud" || V.phase === "wheel") { if (V.fd ? V.fd.step === "face" && V.fd.reps.includes(p.id) : V.wh?.step === "toss" && !V.wh.out.includes(p.id)) { L.send({ t: "buzz", rid: V.rid, at: L.now() }); navigator.vibrate?.(60); } return; }
    if (V.phase === "board") { L.send({ t: "broll" }); navigator.vibrate?.(60); return; }
    if (V.phase === "seat") { if (V.seat.pid === p.id && V.seat.step === "find") { L.send({ t: "buzz", rid: V.rid, at: L.now() }); navigator.vibrate?.(60); } return; }
    if (Date.now() < frozen) return;
    if (V.phase === "ready" && p.lock) return;
    if (V.phase === "ready" && V.set.early) { frozen = Date.now() + 1000; setTimeout(render, 1020); return render(); }
    if (!["open", "called", "answering"].includes(V.phase) || p.lock || V.cur === p.id || pressed === V.rid) return;
    if (L.send({ t: "buzz", rid: V.rid, at: L.now() })) { pressed = V.rid; navigator.vibrate?.(60); render(); }
  }
  setInterval(() => { const ge = $("[data-gend]"), en = V && (V.seat?.end || V.fd?.end || V.wh?.end || V.pk?.end || V.part?.end); if (ge && en) { const t = String(Math.max(0, Math.ceil((en - L.now()) / 1000))); if (ge.textContent !== t) ge.textContent = t; } const c = $("[data-clock]"); if (c && V) { const t = String(Math.ceil((V.hold ?? Math.max(0, V.deadline - L.now())) / 1000)); if (c.textContent !== t) c.textContent = t; } }, 100);
  app.onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, i = +b.dataset.i; if (a === "rules") { rules = !rules; return render(); } if (a === "fch") return void L.send({ t: "fch", play: i === 1 }); if (a === "wspin") { navigator.vibrate?.(60); return void L.send({ t: "wspin" }); } if (a === "wask") return void L.send({ t: "wask", k: b.dataset.k }); if (a === "wl") return void L.send({ t: "wl", c: b.dataset.c }); if (a === "pk4") { navigator.vibrate?.(40); return void L.send({ t: "pick", rid: V.rid, i, at: L.now() }); } if (a === "gift") return void L.send({ t: "bgift", i }); if (a === "dance") { navigator.vibrate?.(30); L.send({ t: "dance" }); const v = $("#ph .ava"); if (v) { v.classList.remove("dn1"); void v.offsetWidth; v.classList.add("dn1"); setTimeout(() => v.classList.remove("dn1"), 3500); } return; } if (a === "vote") return void L.send({ t: "vote", rid: V.rid }); if (a === "edit") edit = true; if (a === "av") L.send({ t: "me", av: i }); if (a === "tm") L.send({ t: "me", team: i }); if (a === "done") { name = $("#pn").value.trim() || name; save("jb-name", name); L.send({ t: "me", name }); document.activeElement?.blur(); edit = false; } if (a === "back") { L?.stop(); return joinForm(); } render(); };
  if (code && name && load("jb-in", "") === code) connect(); else joinForm();
  addEventListener("pagehide", () => V && save("jb-in", code));
}

// ---------- question form, shared by the host phone and the editor ----------
let qf = null; // the draft being edited
function qForm() {
  const q = qf, T = [["trivia", "Trivia"], ["challenge", "Challenge"], ["picture", "Picture"]], u = img(q.img);
  return `<div class="sheet"><form class="card" id="qform"><h2>${q.isNew ? "New question" : "Edit question"}</h2><div class="seg">${T.map(([k, l]) => `<button type="button" data-a="qt" data-k="${k}" class="${q.type === k ? "on" : ""}">${l}</button>`).join("")}</div>
  <label for="qp">${q.type === "challenge" ? "Challenge" : "Question"} on the TV</label><textarea id="qp" rows="3" maxlength="300">${esc(q.prompt)}</textarea>
  <label for="qa">${q.type === "challenge" ? "Note for the host" : "Answer"} (only the host sees it${q.type === "challenge" ? "" : " until the round ends"})</label><input id="qa" maxlength="200" value="${esc(q.answer)}">
  <div class="row two"><div><label for="qpts">Points</label><input id="qpts" type="number" inputmode="numeric" min="0" step="50" value="${q.pts}"></div><div><label for="qsec">Seconds to answer</label><input id="qsec" type="number" inputmode="numeric" min="3" value="${q.secs}"></div></div>
  ${q.type === "picture" ? `<label class="btn file" for="qi">${u || q.pic ? "Change picture" : "Choose a picture"}</label><input id="qi" class="vh" type="file" accept="image/*">${u ? `<img class="prev" src="${u}" alt="Picture preview">` : q.pic ? "<p>The current picture is on the TV.</p>" : ""}<button type="button" class="tog ${q.sharpen ? "on" : ""}" data-a="qsh" aria-pressed="${q.sharpen}">Start blocky and sharpen slowly<i></i></button>` : ""}
  <p class="warn" id="qe" role="alert"></p><div class="row"><button type="button" class="btn" data-a="qx">Cancel</button><button class="btn red">Save</button></div></form></div>`;
}
function keepForm() { if (qf && $("#qp")) { qf.prompt = $("#qp").value; qf.answer = $("#qa").value; qf.pts = $("#qpts").value; qf.secs = $("#qsec").value; } }
function bindForm(el, redraw, onSave) { // returns true if it handled the click
  el.addEventListener("submit", (e) => { if (e.target.id !== "qform") return; e.preventDefault(); keepForm(); if (qf.type === "picture" && !qf.img && !qf.pic) return void ($("#qe").textContent = "Choose a picture first."); if (!qf.prompt.trim() && qf.type !== "picture") return void ($("#qe").textContent = "Write something for the TV to show."); const d = qf; qf = null; document.activeElement?.blur(); onSave(d); redraw(); });
  el.addEventListener("change", async (e) => { if (e.target.id !== "qi" || !e.target.files[0]) return; const f = e.target.files[0]; keepForm(); try { qf.img = await shrink(f); redraw(); } catch (x) { $("#qe").textContent = "That file didn't open as a picture. Try a JPG or PNG."; } });
}
const newQ = () => ({ id: rid(), isNew: true, type: "trivia", prompt: "", answer: "", pts: 100, secs: 10, img: "", sharpen: true });
function formClick(a, b, redraw) { if (a === "qx") { qf = null; redraw(); return true; } if (a === "qt") { keepForm(); qf.type = b.dataset.k; redraw(); return true; } if (a === "qsh") { keepForm(); qf.sharpen = !qf.sharpen; redraw(); return true; } return false; }

// ---------- host phone ----------
function startHost(code, key) {
  document.body.className = "ph host"; awake(); let ended = false, V = null, bank = [], tab = "game", status = "join", note = "", val = null, vr = -1, pick = null, confirm = "", draft = {}, bad = "", V0 = "", lists = {}, lk = "quiz", pk = null;
  const L = new Link(code, () => ({ t: "hello", role: "host", key }), (m) => { if (m.t === "over") { ended = true; L.stop(); return render(); } if (m.t === "bad") { bad = m.why; L.stop(); } if (m.t === "bank") bank = m.list; if (m.t === "lists") lists = m; if (m.t === "note") toast(m.msg); if (m.t === "s") { V = m; status = ""; const k = m.rid + ":" + m.q?.id; if (V0 !== m.phase) { V0 = m.phase; if (tab === "game" && !/INPUT/.test(document.activeElement?.tagName)) setTimeout(() => scrollTo(0, 0)); } if (k !== vr) { vr = k; val = m.q?.pts ?? null; } } render(); }, (w) => { status = w; render(); });
  const toast = (t) => { note = t; clearTimeout(toast.t); toast.t = setTimeout(() => { note = ""; render(); }, 4000); render(); };
  const doit = (a, x = {}) => { if (!L.send({ t: "do", a, ...x })) toast("Not connected to the TV yet."); };
  const P = (id) => V.players.find((p) => p.id === id);
  const step = (k, v, by) => `<div class="step"><button data-a="st" data-k="${k}" data-v="${-by}" aria-label="Less">\u2212</button><b>${v}</b><button data-a="st" data-k="${k}" data-v="${by}" aria-label="More">+</button></div>`;
  let mk = { pts: null, secs: null };
  function gameTab() {
    const q = V.q, cur = P(V.cur), nextQ = bank.find((x) => !V.used.includes(x.id));
    const Q = q ? `<div class="hq"><p class="kind">${TYPES[q.type]}<b>${q.pts} points</b></p><p class="hp">${esc(q.prompt) || "Buzzers only"}</p>${q.answer ? `<p class="ha"><span>${q.type === "challenge" ? "Note" : q.type === "word" ? "One song that works" : "Answer"}</span>${esc(q.answer)}</p>` : ""}</div>` : "";
    const live = hostModeLive(V); if (live !== null) return live;
    const line = V.queue.length ? `<p class="hl">In line: ${V.queue.map((x) => esc(P(x.id)?.name)).join(", ")}</p>` : "";
    if (V.phase === "ready") return `${Q}<button class="btn go xl" data-a="open" data-key=" ">${q.type === "word" ? "Show the word" : "Open buzzers"}${kb("Space")}</button><button class="btn" data-a="cancel">Back out</button>`;
    if (V.phase === "open") return `${Q}<p class="hs">Waiting for a buzz</p><button class="btn" data-a="end" data-key="e">Nobody ${q?.type === "word" ? "has one" : "knows"}, end round${kb("E")}</button>`;
    if (["called", "answering"].includes(V.phase) && cur) return `<div class="hc ${V.up ? "up" : ""}">${ava(cur.av)}<b>${esc(cur.name)}</b><span class="t">${V.phase === "called" ? "" : V.up ? "Time's up" : "<span data-clock></span>"}</span></div>${Q}${line}
      <div class="stk"><span>Worth</span>${step("val", val, 50)}</div><button class="btn go xl" data-a="yes" data-key="y">Correct ${signed(val)}${kb("Y")}</button><button class="btn red xl" data-a="no" data-key="n">Wrong ${signed(-pen())}${kb("N")}</button><button class="btn" data-a="nopen" data-key="l">Wrong, lose nothing${kb("L")}</button><div class="row">${V.phase === "answering" ? `${V.up ? "" : `<button class="btn" data-a="pause" data-key="p">${V.hold != null ? "Resume" : "Pause"}${kb("P")}</button>`}<button class="btn" data-a="more" data-key="m">5 more seconds${kb("M")}</button>` : ""}<button class="btn" data-a="end">End round</button></div>`;
    if (V.phase === "decide") { const n = P(V.next); return `<p class="hs">${esc(P(V.last?.id)?.name || "They")} missed it. What now?</p>${Q}${n ? `<button class="btn go xl" data-a="next" data-key=" ">Next in line: ${esc(n.name)}${kb("Space")}</button>` : ""}${V.only ? V.only.filter((id) => id !== V.next && P(id) && !P(id).lock).map((id, i) => `<button class="btn go xl" data-a="give" data-id="${id}" ${!n && !i ? 'data-key=" "' : ""}>Give it to ${esc(P(id).name)}${!n && !i ? kb("Space") : ""}</button>`).join("") : ""}<button class="btn xl gold" data-a="reopen" data-key="r" ${V.left ? "" : "disabled"}>${V.left ? "Reopen for everyone else" : "Everyone is out"}${kb("R")}</button>${V.clip ? `<button class="btn" data-a="clip" data-key="c">Play the clip again${kb("C")}</button>` : ""}<button class="btn" data-a="end" data-key="e">End round and show the answer${kb("E")}</button>`; }
    const lp = mk.pts ?? V.set.pts, ls = mk.secs ?? V.set.secs, on = V.players.filter((p) => p.on).length;
    return `${V.phase === "lobby" ? `<p class="hs">${on ? `${on} ${on === 1 ? "player is" : "players are"} in` : "The player code is on the TV"}</p>` : V.phase === "reveal" ? Q : ""}
      <div class="modes">${Object.entries(MODES).map(([k, v]) => `<button data-a="mode" data-k="${k}" class="${V.mode === k ? "on" : ""}">${v[0]}</button>`).join("")}</div>
      ${hostBoardBar(V)}
      ${V.mode !== "quiz" ? hostModePanel(V, { step, tog, draft, pk }) : `${nextQ ? `<button class="btn go xl" data-a="play" data-id="${nextQ.id}" data-key=" ">Next question${kb("Space")}</button><p class="fine">${TYPES[nextQ.type]}, ${nextQ.pts} points: ${esc(nextQ.prompt)}</p>` : `<p class="hs">${bank.length ? "You've used every question" : "No questions loaded"}</p>`}
      <div class="box"><h2>Make one up</h2><input id="lq" maxlength="300" placeholder="Text for the TV (optional)" value="${esc(draft.lq || "")}" aria-label="Text for the TV"><div class="row two"><div><span class="lab">Points</span>${step("lp", lp, 50)}</div><div><span class="lab">Seconds</span>${step("ls", ls, 5)}</div></div><div class="row"><button class="btn" data-a="stage">Show it first</button><button class="btn gold" data-a="now">Open buzzers now</button></div></div>`}
      ${V.mode === "partner" ? "" : hostBoardSettings(V, { tog })}<div class="row">${V.phase !== "lobby" ? `<button class="btn" data-a="lobby">Show join screen</button>` : ""}${V.phase !== "final" ? `<button class="btn" data-a="final">Show winner</button>` : ""}<button class="btn" data-a="party">Everybody dance</button></div>${innerWidth >= 900 ? "" : `${V.undo ? `<button class="btn" data-a="undo">Undo last score change</button>` : ""}<div class="row"><button class="btn" data-a="zero">Points to zero</button><button class="btn ${confirm === "reset" ? "red" : ""}" data-a="reset">${confirm === "reset" ? "Tap again to start over" : "Start over"}</button></div>`}`;
  }
  const tog = (k, l, s) => `<button class="tog ${V.set[k] ? "on" : ""}" data-a="set" data-k="${k}" aria-pressed="${V.set[k]}"><span>${l}${s ? `<small>${s}</small>` : ""}</span><i></i></button>`;
  const pen = () => V.set.half ? Math.round(val / 2) : val;
  function qTab() {
    const top = `<div class="seg">${[["quiz", "Quiz"], ["words", "Words"], ["songs", "Songs"], ["movies", "Movies"], ["feud", "Face-Off"], ["puzzles", "Wheel"], ["partner", "Partner"]].map(([k, l]) => `<button data-a="lk" data-k="${k}" class="${lk === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
    if (lk !== "quiz") return top + hostLists(lk, lists, { draft });
    return top + `<div class="row"><button class="btn gold" data-a="newq">Add a question</button>${MOREQ.some((q) => !bank.some((x) => x.prompt === q.prompt)) ? `<button class="btn" data-a="morequiz">Add ${MOREQ.length} Christmas trivia questions</button>` : ""}<button class="btn" data-a="push">Send this phone's set to the TV</button></div>${confirm === "push" ? `<p class="warn">This replaces the TV's questions. Tap again to send.</p>` : ""}<ul class="list">${bank.map((q) => `<li class="${V.used.includes(q.id) ? "used" : ""}"><button class="lp" data-a="play" data-id="${q.id}" ${busy() ? "disabled" : ""}><span class="kind">${TYPES[q.type]}<b>${q.pts}</b></span>${esc(q.prompt) || "Picture"}${q.answer ? `<i>${esc(q.answer)}</i>` : ""}</button><button class="mini" data-a="editq" data-id="${q.id}">Edit</button><button class="mini" data-a="delq" data-id="${q.id}">${confirm === "d" + q.id ? "Sure?" : "Delete"}</button></li>`).join("")}</ul><p class="fine">Tap a question to put it on the TV. Faded ones have been used.</p>`;
  }
  const busy = () => LIVE.includes(V.phase);
  function pTab() {
    const adj = (a, x) => `<div class="adj">${[-100, -50, -10, 10, 50, 100].map((v) => `<button data-a="${a}" ${x} data-v="${v}">${signed(v)}</button>`).join("")}</div>`;
    return `<div class="row"><button class="btn" data-a="zero">Points to zero</button><button class="btn ${confirm === "reset" ? "red" : ""}" data-a="reset">${confirm === "reset" ? "Tap again to start over" : "Start over"}</button></div>${V.undo ? `<button class="btn" data-a="undo">Undo last score change</button>` : ""}${V.set.teams ? V.teams.map((t, i) => `<div class="pl" style="--team:${TEAMC[i]}"><div class="pr"><b>${esc(t.name)}</b><em>${num(t.score)}</em></div>${adj("tadj", `data-i="${i}"`)}</div>`).join("") : ""}
    ${V.players.map((p) => `<div class="pl" ${V.set.teams ? `style="--team:${TEAMC[p.team]}"` : ""}><div class="plr"><button class="pr" data-a="pick" data-id="${p.id}" aria-expanded="${pick === p.id}">${ava(p.av)}<b>${esc(p.name)}${p.on ? "" : " (offline)"}</b><em>${num(p.score)}</em></button><button class="mini rm ${confirm === "k" + p.id ? "red" : ""}" data-a="kick" data-id="${p.id}" aria-label="Remove ${esc(p.name)} from the game">${confirm === "k" + p.id ? "Sure?" : "Remove"}</button></div>${pick === p.id ? `${adj("adj", `data-id="${p.id}"`)}${V.set.teams ? `<div class="row">${V.teams.map((t, i) => `<button class="btn ${i === p.team ? "on" : ""}" data-a="mv" data-id="${p.id}" data-i="${i}">${esc(t.name)}</button>`).join("")}</div>` : ""}` : ""}</div>`).join("") || `<p class="hs">Nobody has joined yet</p>`}${V.players.some((p) => !p.on) ? `<button class="btn ${confirm === "koff" ? "red" : ""}" data-a="kickoff">${confirm === "koff" ? "Tap again to remove them" : `Remove everyone offline (${V.players.filter((p) => !p.on).length})`}</button>` : ""}<p class="fine">Tap a name to change points${V.set.teams ? " or switch teams" : ""}. Anyone you remove can join again with the code.</p>`;
  }
  function sTab() {
    const t = (k, l, s) => `<button class="tog ${V.set[k] ? "on" : ""}" data-a="set" data-k="${k}" aria-pressed="${V.set[k]}"><span>${l}${s ? `<small>${s}</small>` : ""}</span><i></i></button>`;
    return `<h2>Teams</h2>${t("teams", "Play in teams", "Points add up for the whole team")}${V.set.teams ? `<div class="stk"><span>How many</span>${step("tc", V.teams.length, 1)}</div>${V.teams.map((x, i) => `<input id="tn${i}" class="tn" style="--team:${TEAMC[i]}" maxlength="14" value="${esc(draft["tn" + i] ?? x.name)}" aria-label="Team ${i + 1} name">`).join("")}${t("teamLock", "One miss locks the whole team")}` : ""}
    <h2>Scoring</h2>${t("half", "Wrong answers cost half")}${t("neg", "Scores can go below zero")}${t("fresh", "Zero the points when I switch games", "Each game starts from zero. Off: points carry over from game to game")}
    <h2>Made-up rounds</h2><div class="stk"><span>Seconds</span>${step("secs", V.set.secs, 5)}</div><div class="stk"><span>Points</span>${step("pts", V.set.pts, 50)}</div>
    <h2>Buzzers</h2>${t("early", "Freeze early buzzers", "Tapping before buzzers open costs one second")}
    <h2>TV sound</h2>${t("voice", "Say names out loud")}${t("read", "Read questions out loud")}${t("sfx", "Sound effects")}${t("music", "Background music", "Plays in the menu and quiet moments, and stops for songs")}${t("soft", "Soft music", "Off brings back the 8-bit sound")}<div class="stk"><span>Music volume</span>${step("vol", V.set.vol, 1)}</div>
    <h2>Casting to a TV</h2>${t("lite", "Still background", "Stops the snow and lights so a cast has less to send. Turn it on if sound or picture stutters")}
    <h2>Finished playing?</h2><button class="btn red xl" data-a="endgame">${confirm === "endgame" ? "Tap again to end it for everyone" : "End this game session"}</button><p class="fine">Signs out every phone, erases the scores and sends the TV back to the front page. This can't be undone. Questions, songs and movies you added are kept. To keep everyone in and just reset, use Start over instead.</p>`;
  }
  function render() {
    if (ended) return put(app, `<div class="card"><b class="logo">Jingle Buzz</b><h2>The game is over</h2><p>Every phone has been signed out and the TV is back on the front page. You can close this window.</p></div>`);
    if (bad) return put(app, `<div class="card"><b class="logo">Jingle Buzz</b><p class="warn">${esc(bad)}</p><p>Press H on the TV's keyboard, or its Host code button, and scan the new code.</p></div>`);
    if (!V) return put(app, `<div class="card"><b class="logo">Jingle Buzz</b><p>${status === "join" ? "Connecting to the TV" : "Still trying to reach the TV. Use the same Wi-Fi as the TV and keep its page open."}</p></div>`);
    if (qf && $("#qform") && !render.f) { return; }
    const ae = document.activeElement, id = ae?.id, sel = ae?.selectionStart, typing = ae && /INPUT|TEXTAREA/.test(ae.tagName);
    const y = scrollY, h = `<header class="ht"><span>Host remote<b>${V.code}</b></span>${status ? `<span class="warn">Reconnecting</span>` : ""}</header><main class="hm">${tab === "game" ? `<div class="gm">${gameTab()}</div>${innerWidth >= 900 ? `<aside>${pTab()}</aside>` : ""}` : tab === "q" ? qTab() : tab === "p" ? pTab() : sTab()}</main>${note ? `<p class="toast" role="status">${esc(note)}</p>` : ""}<nav class="hn">${[["game", "Game"], ["q", "Lists"], ["p", "Players"], ["s", "Settings"]].map(([k, l]) => `<button data-a="tab" data-k="${k}" ${tab === k ? 'aria-current="page"' : ""}>${l}</button>`).join("")}</nav>${qf ? qForm() : ""}`;
    const od = [...document.querySelectorAll("details")].map((d) => d.open); if (put(app, h)) { document.querySelectorAll("details").forEach((d, i) => { if (od[i]) d.open = true; }); scrollTo(0, y); if (typing && id) { const n = document.getElementById(id); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(sel, sel); } catch (e) {} } } }
    tickClock();
  }
  const redraw = () => { render.f = true; render(); render.f = false; };
  const tickClock = () => { const c = $("[data-clock]"); if (c && V) { const t = String(Math.ceil((V.hold ?? Math.max(0, V.deadline - L.now())) / 1000)); if (c.textContent !== t) c.textContent = t; } }; setInterval(() => { tickClock(); const c = $("[data-hclock]"), e = V?.seat?.end || V?.part?.end || V?.fd?.end || V?.wh?.end; if (c && e) { const t = Math.max(0, Math.ceil((e - L.now()) / 1000)) + " seconds"; if (c.textContent !== t) c.textContent = t; } }, 100);
  addEventListener("resize", () => V && render());
  addEventListener("keydown", (e) => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || qf || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; const b = [...document.querySelectorAll("[data-key]")].find((x) => x.dataset.key === e.key.toLowerCase() && !x.disabled); if (b) { e.preventDefault(); b.click(); } });
  const ask = (k) => { if (confirm === k) { confirm = ""; return true; } confirm = k; setTimeout(() => { if (confirm === k) { confirm = ""; render(); } }, 3000); render(); return false; };
  app.addEventListener("input", (e) => { if (e.target.id && !e.target.closest("#qform")) draft[e.target.id] = e.target.value; });
  app.addEventListener("change", async (e) => { if (!e.target.classList.contains("mpin") || !e.target.files[0]) return; try { doit("mpic", { id: e.target.dataset.id, img: await shrink(e.target.files[0]) }); } catch (x) { toast("That file didn't open as a picture."); } });
  app.addEventListener("change", (e) => { const m = /^tn(\d)$/.exec(e.target.id); if (m) { doit("tname", { i: +m[1], v: e.target.value }); delete draft[e.target.id]; } });
  bindForm(app, redraw, (q) => { const { isNew, pic, ...r } = q; if (r.type !== "picture") r.img = ""; doit("addq", { q: r, keepPic: !!pic && !r.img && r.type === "picture" }); });
  app.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-a]"); if (!b || !V) return; const { a, k, id } = b.dataset, v = +b.dataset.v, i = +b.dataset.i;
    if (formClick(a, b, redraw)) return;
    const val1 = (x) => document.getElementById(x)?.value || "";
    if (a === "tab") { tab = k; scrollTo(0, 0); }
    else if (a === "lk") { lk = k; ["l1", "l2", "l3"].forEach((x) => delete draft[x]); }
    else if (a === "opt") doit("set", { k, v: ["level", "feudMult"].includes(k) ? +b.dataset.v : b.dataset.v });
    else if (a === "mode" || a === "reroll") doit(a, { k });
    else if (["word", "song", "movie", "feud", "wheel", "seat", "give", "ldel"].includes(a)) { doit(a, { id }); if (a !== "ldel") tab = "game"; }
    else if (a === "ask") { if (id && !V.pairs.length) { toast("Pair people up first, in the Game tab."); doit("mode", { k: "partner" }); } else doit("ask", { id }); tab = "game"; }
    else if (a === "askown") { const q = val1("pq").trim(); if (!q) return; doit("ask", { q }); draft.pq = ""; }
    else if (a === "swap" || a === "unpair" || a === "bgift" || a === "bturn" || a === "fa" || a === "fbz") doit(a, { i });
    else if (a === "fch") doit(a, { play: i === 1 }); else if (a === "wj") doit(a, { ok: i === 1 }); else if (a === "wl") doit(a, { c: b.dataset.c }); else if (a === "wask") doit(a, { k });
    else if (a === "bmove") doit(a, { i, v }); else if (a === "blen") doit(a, { v }); else if (a === "bdare") doit(a, { ok: v === 1 }); else if (a === "bnew") { if (ask("bnew")) doit(a); else toast("Tap again to start a new board."); } else if (a === "mpdel") doit("mpic", { id, img: null });
    else if (a === "pk") { if (pk && pk !== id) { doit("pair", { p1: pk, p2: id }); pk = null; } else pk = pk === id ? null : id; }
    else if (a === "syes" || a === "sno" || a === "sskip") doit("sres", { r: { syes: "yes", sno: "no", sskip: "skip" }[a] });
    else if (a === "pyes" || a === "pno") doit("pres", { ok: a === "pyes" });
    else if (a === "gok") doit("gok", { n: +b.dataset.n });
    else if (a === "ladd") { const x = { words: { w: val1("l1"), eg: val1("l2"), pts: val1("l3") }, songs: { url: val1("l1"), title: val1("l2"), by: val1("l3") }, movies: { q: val1("l1"), title: val1("l2"), url: val1("l3") }, feud: { q: val1("l1"), a: val1("l2") }, puzzles: { t: val1("l1"), cat: val1("l2") }, partner: { q: val1("l1"), s: val1("l2") } }[k]; doit("ladd", { k, x }); ["l1", "l2", "l3"].forEach((y) => delete draft[y]); }
    else if (a === "play") { doit("play", { id }); tab = "game"; }
    else if (a === "yes" || a === "no" || a === "nopen") doit("judge", { r: a, v: a === "no" ? pen() : val });
    else if (a === "stage" || a === "now") { doit("live", { prompt: draft.lq, pts: mk.pts ?? V.set.pts, secs: mk.secs ?? V.set.secs, now: a === "now" }); draft.lq = ""; }
    else if (a === "st") { if (k === "val") val = clamp(val + v, 0, 1e5); else if (k === "lp") mk.pts = clamp((mk.pts ?? V.set.pts) + v, 0, 1e5); else if (k === "ls") mk.secs = clamp((mk.secs ?? V.set.secs) + v, 5, 600); else if (k === "tc") doit("tcount", { v: V.teams.length + v }); else doit("set", { k, v: V.set[k] + v }); }
    else if (a === "set") doit("set", { k, v: !V.set[k] });
    else if (a === "pick") pick = pick === id ? null : id;
    else if (a === "adj") doit("score", { id, v }); else if (a === "tadj") doit("tscore", { i, v }); else if (a === "mv") doit("team", { id, i });
    else if (a === "kick") { if (ask("k" + id)) doit("kick", { id }); } else if (a === "kickoff") { if (ask("koff")) doit("kickoff"); } else if (a === "reset") { if (ask("reset")) doit("reset"); }
    else if (a === "endgame") { if (ask("endgame")) doit("endgame"); }
    else if (a === "flt") doit("flt", { g: k, f: b.dataset.f, v: b.dataset.v });
    else if (a === "delq") { if (ask("d" + id)) doit("delq", { id }); }
    else if (a === "newq") { qf = newQ(); return redraw(); } else if (a === "editq") { qf = { ...bank.find((x) => x.id === id), img: "" }; return redraw(); }
    else if (a === "push") { if (ask("push")) { const l = await Bank.get(); l.forEach((q, n) => doit("bankall", { list: [q], i: n, last: n === l.length - 1 })); } }
    else doit(a);
    render();
  });
  render();
}

// ---------- question editor ----------
async function startEdit() {
  document.body.className = "ph ed"; let list = await Bank.get(), note = "", sure = "";
  const commit = async () => { if (!await Bank.set(list)) note = "This browser couldn't save. Use Save to a file so you don't lose your questions."; };
  const render = () => { const y = scrollY; put(app, `<header class="ht"><span>Your questions<b>${list.length}</b></span><a class="mini" href="#">Done</a></header><main class="hm"><p>Saved in this browser. Prepare them on the computer that runs the TV and they'll be ready when you start. Made them on another device? Save to a file and open it there.</p><div class="row"><button class="btn gold" data-a="newq">Add a question</button><button class="btn" data-a="exp">Save to a file</button><label class="btn file" for="imp">Open a file</label><input class="vh" type="file" id="imp" accept=".json,application/json"></div>${note ? `<p class="warn" role="status">${esc(note)}</p>` : ""}
    <ul class="list">${list.map((q, i) => `<li>${img(q.img) ? `<img class="th" src="${img(q.img)}" alt="">` : ""}<button class="lp" data-a="editq" data-id="${q.id}"><span class="kind">${TYPES[q.type]}<b>${q.pts}</b></span>${esc(q.prompt) || "Picture"}<i>${esc(q.answer)}</i></button><button class="mini" data-a="mv" data-i="${i}" data-v="-1" ${i ? "" : "disabled"} aria-label="Move up">Up</button><button class="mini" data-a="mv" data-i="${i}" data-v="1" ${i < list.length - 1 ? "" : "disabled"} aria-label="Move down">Down</button><button class="mini" data-a="delq" data-id="${q.id}">${sure === q.id ? "Sure?" : "Delete"}</button></li>`).join("")}</ul><div class="row"><button class="btn" data-a="starter">Add the starter questions</button><button class="btn" data-a="clear">${sure === "all" ? "Tap again to delete all" : "Delete all"}</button></div></main>${qf ? qForm() : ""}`); scrollTo(0, y); };
  bindForm(app, render, (q) => { const c = cleanQ(q); if (!c) return; if (c.type !== "picture") c.img = ""; const i = list.findIndex((x) => x.id === c.id); if (i < 0) list.push(c); else list[i] = c; note = ""; commit(); });
  app.addEventListener("change", async (e) => { if (e.target.id !== "imp" || !e.target.files[0]) return; try { const d = JSON.parse(await e.target.files[0].text()), l = (Array.isArray(d) ? d : d.questions).map(cleanQ).filter(Boolean); if (!l.length) throw 0; const ids = new Set(list.map((q) => q.id)); l.forEach((q) => { if (ids.has(q.id)) q.id = rid(); }); list = list.concat(l); note = `Added ${l.length} questions.`; commit(); } catch (x) { note = "That isn't a Jingle Buzz question file."; } render(); });
  app.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b) return; const { a, id } = b.dataset; if (formClick(a, b, render)) return; const s = (k) => { if (sure === k) { sure = ""; return true; } sure = k; setTimeout(() => { if (sure === k) { sure = ""; if (!qf) render(); } }, 3000); return false; };
    if (a === "newq") qf = newQ(); if (a === "editq") qf = { ...list.find((q) => q.id === id) };
    if (a === "mv") { const i = +b.dataset.i, j = i + +b.dataset.v; [list[i], list[j]] = [list[j], list[i]]; commit(); }
    if (a === "delq" && s(id)) { list = list.filter((q) => q.id !== id); commit(); } if (a === "clear" && s("all")) { list = []; commit(); }
    if (a === "starter") { list = list.concat(STARTER.map(cleanQ)); commit(); }
    if (a === "exp") { const u = URL.createObjectURL(new Blob([JSON.stringify({ questions: list }, null, 1)], { type: "application/json" })), l = document.createElement("a"); l.href = u; l.download = "jingle-buzz-questions.json"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    render(); });
  render();
}

// ---------- front page ----------
function startHome() {
  document.body.className = "tv home"; const g = load("jb-game", null), ok = g?.code && g.players?.length && Date.now() - g.savedAt < 864e5;
  app.innerHTML = `<canvas id="scene" aria-hidden="true"></canvas><div class="lights" aria-hidden="true">${"<i></i>".repeat(40)}</div><main class="hero"><h1>Jingle Buzz</h1><p>One big screen, a buzzer on every phone, and points to win or lose.</p><div class="menu">${ok ? `<button class="btn gold xl" data-a="resume">Resume game ${esc(g.code)}</button>` : ""}<button class="btn red xl" data-a="tv">Start a game on this screen</button><a class="btn xl" href="#j=">Join with a code</a><a class="btn xl" href="#edit">Write questions</a><button class="btn xl" data-a="mus" aria-pressed="false">Play music</button></div><p class="now" id="now"></p></main>`;
  scene($("#scene"));
  let on = load("jb-mus", true); const show = () => { const b = $("[data-a=mus]"); if (!b) return; const live = Band.mode && Sfx.ac?.state === "running"; b.textContent = live ? "Music off" : "Play music"; b.setAttribute("aria-pressed", String(!!live)); $("#now").textContent = live && Band.on ? "Now playing: " + TUNES[Band.tune].n : ""; };
  Band.onName = show; Band.setSoft(true); const go = () => { Sfx.wake(); Band.play("carols"); setTimeout(show, 150); }; if (on) addEventListener("pointerdown", (e) => { if (!e.target.closest?.("[data-a]")) go(); }, { once: true });
  app.onclick = (e) => { const a = e.target.closest("[data-a]")?.dataset.a; if (a === "mus") { if (Band.mode) { Band.play(null); save("jb-mus", false); show(); } else { save("jb-mus", true); go(); } return; } if (a) { Band.onName = null; app.onclick = null; history.replaceState(null, "", "#tv"); startTV(a === "resume" ? g : null); } };
}
function route() {
  const h = location.hash.slice(1); let m;
  if ((m = /^h=([A-Z]{4})\.([a-z0-9]+)$/.exec(h))) return startHost(m[1], m[2]);
  if ((m = /^j=([A-Za-z]{0,4})$/.exec(h))) return startPlayer(m[1].toUpperCase());
  if (h === "edit") return startEdit();
  if (h === "tv") { const g = load("jb-game", null); if (g?.code && Date.now() - g.savedAt < 864e5) return startTV(g); }
  startHome();
}
addEventListener("hashchange", () => location.reload());
route();
