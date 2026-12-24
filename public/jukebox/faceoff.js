// The face-off: the party's top songs meet in a bracket until one wins.
// Engine and TV drawing (mixed into Jukebox), and the phones' voting panel. Loaded before app.js.
"use strict";
const CLIP = 25, CLIP_FROM = 40, VOTE = 15, REVOTE = 12, SHOW = 7; // seconds; clips start CLIP_FROM into the song
const SEEDS = { 2: [[0, 1]], 4: [[0, 3], [1, 2]], 8: [[0, 7], [3, 4], [1, 6], [2, 5]] };
const ROUND = { 1: "The final", 2: "Semifinal", 4: "Quarterfinal" };
const FACE_LEN = { 2: "about 1 minute", 4: "about 4 minutes", 8: "about 9 minutes" };

const FaceOff = {
  // best first: more good than bad, then the higher share of good, then more votes
  topSongs() {
    return this.S.played.filter((v) => !this.S.bad.includes(v)).map((v) => ({ v, ...this.tally(v) })).filter((s) => s.g + s.b)
      .sort((x, y) => (y.g - y.b) - (x.g - x.b) || y.g / (y.g + y.b) - x.g / (x.g + x.b) || (y.g + y.b) - (x.g + x.b));
  },
  startFace(size) {
    const top = this.topSongs().slice(0, size); if (!SEEDS[size] || top.length < size) return "Not enough songs with votes yet.";
    const seeds = top.map((s) => s.v);
    this.S.F = { seeds, rounds: [SEEDS[size].map(([a, b]) => ({ a: seeds[a], b: seeds[b] }))], r: 0, i: 0 }; this.S.champ = null;
    this.match(); return "Face-off started";
  },
  get cur() { const F = this.S.F; return F.rounds[F.r][F.i]; },
  match() { const F = this.S.F; for (const k of ["w", "ca", "cb"]) delete this.cur[k]; F.picks = {}; F.re = 0; F.tie = ""; this.phase("a"); },
  phase(ph) {
    const F = this.S.F, m = this.cur; F.ph = ph; this.until = this.hold = this.left = this.need = 0;
    const clip = (v) => { this.S.now = { v }; this.need = CLIP; this.hold = Date.now() + 20000; this.load(CLIP_FROM); }; // the clock starts when the music does
    if (ph === "a") clip(m.a); else if (ph === "b") clip(m.b);
    else if (ph === "vote") { this.until = Date.now() + VOTE * 1000; this.allIn(); }
    else if (ph === "show") this.until = Date.now() + SHOW * 1000;
    this.changed();
  },
  voters() { return [...this.conns.values()].filter((g) => !g.local).map((g) => g.id); },
  allIn() { // everyone here has voted: no need to wait out the clock
    const F = this.S.F, all = this.voters(); if ((F.ph === "vote" || (F.ph === "b" && this.until)) && all.length && all.every((id) => id in F.picks)) this.until = Math.min(this.until, Date.now() + 3000);
  },
  pick(id, s, key) { const F = this.S.F; if (!F || F.ph === "show" || F.ph === "champ" || key !== this.matchKey()) return; F.picks[id] = s ? 1 : 0; this.allIn(); this.changed(); },
  matchKey() { const F = this.S.F; return `${F.r}.${F.i}.${F.re}`; },
  count() { let a = 0, b = 0; for (const s of Object.values(this.S.F.picks)) s ? b++ : a++; return [a, b]; },
  decide() {
    const F = this.S.F, m = this.cur, [a, b] = this.count();
    if (a === b && a && !F.re) { F.re = 1; F.picks = {}; F.tie = `Tied ${a} to ${b}. Vote again!`; this.phase("vote"); this.until = Date.now() + REVOTE * 1000; return; }
    m.ca = a; m.cb = b; F.tie = "";
    if (a !== b) m.w = a > b ? m.a : m.b;
    else { m.w = F.seeds.indexOf(m.a) < F.seeds.indexOf(m.b) ? m.a : m.b; F.tie = a ? "Still tied, so the song with the better party score goes through." : "No votes, so the song with the better party score goes through."; }
    this.phase("show");
  },
  step() { // on to the next part
    const F = this.S.F; if (!F) return;
    if (F.ph === "a") return this.phase("b");
    if (F.ph === "b") return this.phase("vote");
    if (F.ph === "vote") return this.decide();
    if (F.ph === "show") {
      const R = F.rounds[F.r];
      if (F.i + 1 < R.length) { F.i++; return this.match(); }
      if (R.length > 1) { const w = R.map((m) => m.w), next = []; for (let i = 0; i < w.length; i += 2) next.push({ a: w[i], b: w[i + 1] }); F.rounds.push(next); F.r++; F.i = 0; return this.match(); }
      const m = this.cur; F.ph = "champ"; this.S.champ = m.w; this.S.now = { v: m.w }; this.until = this.hold = this.need = 0; this.load(); return this.changed();
    }
    this.endFace();
  },
  endFace() { if (!this.S.F) return; this.S.F = null; this.until = this.hold = this.need = this.left = 0; this.advance(); },
  tickFace() { const n = Date.now(); if (this.S.F && ((this.until && n >= this.until) || (this.hold && n >= this.hold))) this.step(); },
  faceState(st) { // the player started, paused or ended
    const n = Date.now(), F = this.S.F; if (F.ph === "champ") { if (st === 0) this.endFace(); return; }
    if (st === 1) { this.hold = 0; if (this.need) { this.until = n + this.need * 1000; this.need = 0; this.allIn(); } else if (this.left) { this.until = n + this.left; this.left = 0; } }
    else if (st === 2 && this.until) { this.left = this.until - n; this.until = 0; }
  },
  faceView() {
    const F = this.S.F; if (!F) return null; const m = this.cur, R = F.rounds[F.r], song = (v) => v && this.song(v), [a, b] = this.count(), size = F.seeds.length, shown = F.ph === "show" || F.ph === "champ";
    const rounds = F.rounds.map((r, x) => r.map((q, i) => ({ a: song(q.a), b: song(q.b), w: q.w || "", ca: q.w ? q.ca : undefined, cb: q.w ? q.cb : undefined, on: x === F.r && i === F.i && F.ph !== "champ" })));
    return { ph: F.ph, key: this.matchKey(), label: F.ph === "champ" ? "We have a winner!" : ROUND[R.length] + (R.length > 1 ? ` ${F.i + 1} of ${R.length}` : ""), a: song(m.a), b: song(m.b), w: shown ? m.w : "", ca: shown ? m.ca : 0, cb: shown ? m.cb : 0, tie: F.tie, votes: a + b, of: this.voters().length, left: this.until ? Math.max(0, this.until - Date.now()) : 0, rounds, size };
  },
  drawFace(V) { // the TV
    const f = V.face, tv = $(".tv"), n = { a: "Song one is playing", b: "Song two is playing", vote: "Last call for votes", show: "", champ: "" }; tv.classList.toggle("face", !!f); $(".duel").hidden = $(".bracket").hidden = !f; if (!f) return;
    $("h1").textContent = f.label;
    put($(".duel"), duel(f) + `<p class="say">${esc(f.ph === "champ" ? "The party's favorite Christmas song" : f.tie || n[f.ph])}${f.ph === "show" || f.ph === "champ" ? "" : ` <b>${f.votes} of ${f.of} votes in</b> <span class="secs"></span>`}</p>`);
    const later = []; for (let k = f.rounds.at(-1).length / 2; k >= 1; k /= 2) later.push(k);
    put($(".bracket"), f.rounds.map((r) => `<div><h2>${ROUND[r.length]}${r.length > 1 ? "s" : ""}</h2><ul class="stack">${r.map((q) => `<li class="strip one${q.on ? " on" : ""}"><div>${[["a", q.ca], ["b", q.cb]].map(([k, c]) => `<b class="${q.w && q.w !== q[k].v ? "lost" : ""}">${esc(q[k].t)}${c == null ? "" : ` (${c})`}</b>`).join("")}</div></li>`).join("")}</ul></div>`).join("") + later.map((k) => `<div><h2>${ROUND[k]}${k > 1 ? "s" : ""}</h2><ul class="stack">${Array.from({ length: k }, (_, i) => `<li class="strip one tbd"><div>${[1, 2].map((x) => `<b>${ROUND[k * 2]} ${i * 2 + x} winner</b>`).join("")}</div></li>`).join("")}</ul></div>`).join(""));
    clock(f.left);
  },
};
function duel(f) {
  if (f.ph === "champ") { const s = f.w === f.b.v ? f.b : f.a; return `<div class="champ">${CROWN}${thumb(s.v)}<div><b>${esc(s.t)}</b><span>${esc(s.a)}</span></div>${CROWN}</div>`; }
  const c = (s, k, n) => `<div class="side1${f.w ? (f.w === s.v ? " won" : " out") : f.ph === k ? " live" : ""}">${thumb(s.v)}<b>${esc(s.t)}</b><span>${esc(s.a)}</span>${f.w ? `<strong>${n}</strong>` : ""}</div>`;
  return `<div class="pair">${c(f.a, "a", f.ca)}<em>or</em>${c(f.b, "b", f.cb)}</div>`;
}
const CROWN = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7l5 4 5-8 5 8 5-4-2 11H4zM4 19.500h16v2H4z"/></svg>';
let clockEnd = 0; const clock = (left) => { clockEnd = left ? Date.now() + left : 0; tock(); };
const tock = () => { for (const e of document.querySelectorAll(".secs")) e.textContent = clockEnd ? `${Math.max(0, Math.ceil((clockEnd - Date.now()) / 1000))}s` : ""; };
setInterval(tock, 250);

// what phones see while a face-off is on
function facePanel(f, mine, canVote) {
  if (f.ph === "champ") return `<h2>${esc(f.label)}</h2>${duel(f)}`;
  const open = f.ph !== "show", b = (s, i, n) => canVote && open ? `<button class="big" data-pick="${i}" aria-pressed="${mine === i}"><b>${esc(s.t)}</b><span>${esc(s.a)}</span>${f.ph === (i ? "b" : "a") ? "<small>Playing now</small>" : ""}</button>` : `<div class="big${f.w ? (f.w === s.v ? " won" : " out") : ""}"><b>${esc(s.t)}</b><span>${esc(s.a)}</span>${f.w ? `<small>${n} vote${n === 1 ? "" : "s"}</small>` : f.ph === (i ? "b" : "a") ? "<small>Playing now</small>" : ""}</div>`;
  return `<h2>${esc(f.label)}</h2>${canVote && open ? "<p>Tap the better song. You can switch until time's up.</p>" : ""}<div class="picks">${b(f.a, 0, f.ca)}${b(f.b, 1, f.cb)}</div><p class="say">${esc(f.tie)} ${open ? `${f.votes} of ${f.of} votes in <span class="secs"></span>` : ""}</p>`;
}
