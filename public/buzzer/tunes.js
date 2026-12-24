// 8-bit jukebox. Every tune is a public-domain carol, written out as note:length. Bars are split by |.
"use strict";
const TUNES = (() => {
  const jC1 = "B4:2 B4:2 B4:4|B4:2 B4:2 B4:4|B4:2 D5:2 G4:3 A4:1|B4:8|C5:2 C5:2 C5:3 C5:1|C5:2 B4:2 B4:2 B4:1 B4:1|", jingle = jC1 + "B4:2 A4:2 A4:2 B4:2|A4:4 D5:4|" + jC1 + "D5:2 D5:2 C5:2 A4:2|G4:8", jCh = "G G G G C G A D G G G G C G D G";
  const jV = "D4:2 B4:2 A4:2 G4:2|D4:6 D4:1 D4:1|D4:2 B4:2 A4:2 G4:2|E4:8|E4:2 C5:2 B4:2 A4:2|F#4:8|D5:2 D5:2 C5:2 A4:2|B4:8|D4:2 B4:2 A4:2 G4:2|D4:8|D4:2 B4:2 A4:2 G4:2|E4:6 E4:2|E4:2 C5:2 B4:2 A4:2|D5:2 D5:2 D5:2 D5:2|E5:2 D5:2 C5:2 A4:2|G4:4 D5:4", jVh = "G G G C C D D G G G G C C D D G";
  const dk = "C5:3 Bb4:1 A4:2 G4:2|F4:2 G4:2 A4:2 F4:2|G4:1 A4:1 Bb4:1 G4:1 A4:3 G4:1|F4:2 E4:2 F4:4", tn = "F4:3 F4:1 F4:4 G4:4|A4:3 A4:1 A4:6 A4:2|G4:2 A4:2 Bb4:4 E4:4|";
  const cb = (n) => Array(n).fill("Bb4:2 A4:1 Bb4:1 G4:2").join("|"), cb2 = Array(4).fill("D5:2 C5:1 D5:1 Bb4:2").join("|");
  const jo = "B4:1 B4:1 B4:1 B4:1 A4:1 A4:1 A4:2|G4:1 G4:1 G4:1 G4:1 B4:4|E4:1 E4:1 E4:1 E4:1 D4:1 D4:1 G4:2|", wn = "G4:2 G4:2 G4:2 A4:2|G4:2 G4:2 D4:4|E4:2 D4:2 E4:2 F#4:2|G4:4 G4:4";
  const sn = "G4:3 A4:1 G4:2 E4:6", s2 = "A4:4 A4:2 C5:3 B4:1 A4:2";
  return [
    { n: "Jingle Bells", bpm: 192, u: 2, bar: 8, m: jingle + "|" + jV + "|" + jingle, c: `${jCh} ${jVh} ${jCh}` },
    { n: "Deck the Halls", bpm: 168, u: 2, bar: 8, m: `${dk}|${dk}|G4:3 A4:1 Bb4:2 G4:2|A4:3 Bb4:1 C5:2 G4:2|A4:1 B4:1 C5:2 D5:1 E5:1 F5:2|E5:2 D5:2 C5:4|C5:3 Bb4:1 A4:2 G4:2|F4:2 G4:2 A4:2 F4:2|D5:1 D5:1 D5:1 D5:1 C5:3 Bb4:1|A4:2 G4:2 F4:4`, c: "F F C F F F C F C F F C F F Bb F" },
    { n: "We Wish You a Merry Christmas", bpm: 176, u: 2, bar: 6, p: "D4:2", m: "G4:2 G4:1 A4:1 G4:1 F#4:1|E4:2 E4:2 E4:2|A4:2 A4:1 B4:1 A4:1 G4:1|F#4:2 D4:2 D4:2|B4:2 B4:1 C5:1 B4:1 A4:1|G4:2 E4:2 D4:1 D4:1|E4:2 A4:2 F#4:2|G4:4 D4:2|G4:2 G4:2 G4:2|F#4:4 F#4:2|G4:2 F#4:2 E4:2|D4:4 A4:2|B4:2 A4:2 G4:2|D5:2 D4:2 D4:1 D4:1|E4:2 A4:2 F#4:2|G4:6", c: "G C A D B Em D G G D Em D G D D G" },
    { n: "Joy to the World", bpm: 104, u: 4, bar: 8, m: "D5:4 C#5:3 B4:1|A4:6 G4:2|F#4:4 E4:4|D4:6 A4:2|B4:6 B4:2|C#5:6 C#5:2|D5:6 D5:2|D5:2 C#5:2 B4:2 A4:2|A4:3 G4:1 F#4:2 D5:2|D5:2 C#5:2 B4:2 A4:2|A4:3 G4:1 F#4:2 F#4:2|F#4:2 F#4:2 F#4:2 F#4:1 G4:1|A4:6 G4:1 F#4:1|E4:2 E4:2 E4:2 E4:1 F#4:1|G4:6 F#4:1 E4:1|D4:2 D5:4 B4:2|A4:3 G4:1 F#4:2 G4:2|F#4:4 E4:4|D4:8", c: "D D A D G A D D D D D D D A A D D A D" },
    { n: "Carol of the Bells", bpm: 176, u: 2, bar: 6, m: `${cb(8)}|${cb2}|${cb(4)}|${cb2}|${cb(8)}`, c: "Gm F Eb D Gm F Eb D Gm F Eb D Gm F Eb D Gm F Eb D Gm F Eb D Gm Gm Gm Gm" },
    { n: "Good King Wenceslas", bpm: 168, u: 2, bar: 8, m: `${wn}|${wn}|D5:2 C5:2 B4:2 A4:2|B4:2 A4:2 G4:4|E4:2 D4:2 E4:2 F#4:2|G4:4 G4:4|D4:2 D4:2 E4:2 F#4:2|G4:2 G4:2 A4:4|D5:2 C5:2 B4:2 A4:2|G4:4 C5:4|G4:8`, c: "G G C G G G C G G G C G D D G C G" },
    { n: "God Rest Ye Merry, Gentlemen", bpm: 160, u: 2, bar: 8, p: "E4:2", m: "E4:2 B4:2 B4:2 A4:2|G4:2 F#4:2 E4:2 D4:2|E4:2 F#4:2 G4:2 A4:2|B4:6 E4:2|E4:2 B4:2 B4:2 A4:2|G4:2 F#4:2 E4:2 D4:2|E4:2 F#4:2 G4:2 A4:2|B4:6 B4:2|C5:2 A4:2 B4:2 C5:2|D5:2 E5:2 B4:2 A4:2|G4:2 E4:2 F#4:2 G4:2|A4:4 G4:2 A4:2|B4:4 C5:2 B4:2|B4:2 A4:2 G4:2 F#4:2|E4:4 G4:1 F#4:1 E4:2|A4:4 G4:2 A4:2|B4:2 C5:2 D5:2 E5:2|B4:2 A4:2 G4:2 F#4:2|E4:8", c: "Em Em Em B Em Em Em B Am G Em D G Em Em D G B Em" },
    { n: "Jolly Old Saint Nicholas", bpm: 126, u: 2, bar: 8, m: `${jo}A4:1 G4:1 A4:1 B4:1 A4:4|${jo}A4:1 G4:1 A4:1 B4:1 G4:4`, c: "G Em C D G Em C G" },
    { n: "O Christmas Tree", bpm: 116, u: 4, bar: 12, p: "C4:4", calm: 1, m: `${tn}G4:4 F4:4 C4:4|${tn}G4:4 F4:4 R:2 C5:2|C5:2 A4:2 D5:6 C5:2|C5:2 Bb4:2 Bb4:4 R:2 Bb4:2|Bb4:2 G4:2 C5:6 Bb4:2|Bb4:2 A4:2 A4:4 C4:4|${tn}G4:4 F4:8`, c: "F F C F F F C F F Bb C F F F C F" },
    { n: "Silent Night", bpm: 104, u: 2, bar: 12, calm: 1, m: `${sn}|${sn}|D5:4 D5:2 B4:6|C5:4 C5:2 G4:6|${s2}|${sn}|${s2}|${sn}|D5:4 D5:2 F5:3 D5:1 B4:2|C5:6 E5:6|C5:2 G4:2 E4:2 G4:3 F4:1 D4:2|C4:12`, c: "C C G C F C F C G C G C" }
  ].map((t) => /Jingle|Silent/.test(t.n) ? t : { ...t, m: t.m + "|" + t.m, c: t.c + " " + t.c });
})();
// original loops for thinking time: no melody anyone could mistake for a song
const LOOPS = { groove: { bpm: 132, bass: [45, 0, 45, 57, 0, 45, 48, 0, 50, 0, 50, 62, 0, 50, 48, 43], hat: 1 }, tense: { bpm: 150, bass: [40, 0, 40, 0, 41, 0, 40, 0, 40, 0, 40, 0, 43, 0, 41, 0], hat: 1 } };
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return m ? SEMI[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12 * (+m[3] + 1) : 0; };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function score(t) { // [beatTime(quarters), midi, lengthQuarters, voice]
  if (t._s) return t._s; const ev = []; let at = 0; const mel = (s) => s.trim().split(/\s+/).forEach((x) => { const [n, d] = x.split(":"); if (n !== "R") ev.push([at, midi(n), +d / t.u, "m"]); at += +d / t.u; });
  if (t.p) mel(t.p); const start = at, len = t.bar / t.u; t.m.split("|").forEach(mel); const end = at;
  t.c.split(" ").forEach((c, i) => { const minor = /m$/.test(c), r = midi(c.replace(/m$/, "") + "2"), third = minor ? 3 : 4, a = start + i * len, step = len === 3 && t.bar === 6 || t.bar === 12 && len === 3 ? 3 : 4;
    for (let b = 0; b < len; b++) { const k = b % (len % 3 === 0 && len !== 4 ? 3 : 2); ev.push([a + b, k ? r + 7 : r, .5, "b"]); if (!t.calm || b % 1 === 0) { ev.push([a + b, r + 24 + [0, third, 7, third][b % 4], .24, "a"], [a + b + .5, r + 24 + [third, 7, 12, 7][b % 4], .24, "a"]); } if (!t.calm) ev.push([a + b + .5, 0, .05, "h"]); } });
  ev.sort((x, y) => x[0] - y[0]); return t._s = { ev, end };
}
const Band = {
  mode: null, idx: 0, vol: .5, order: null,
  play(mode) { // "carols", "calm", "groove", "tense" or null
    if (mode === this.mode) return; const was = this.mode; this.mode = mode;
    if (was === "carols" || was === "calm") this.keep = { t: this.tune, beat: this.beat(), was };
    this.stopNow(); if (!mode) return; clearInterval(this.iv); this.iv = setInterval(() => this.pump(), 60); this.begin(); this.onName?.();
  },
  setVol(v) { this.vol = v; if (this.g) this.g.gain.value = v; },
  stopNow() { clearInterval(this.iv); this.iv = null; if (this.g) { try { const g = this.g, a = Sfx.ac; g.gain.setTargetAtTime(0, a.currentTime, .04); setTimeout(() => g.disconnect(), 300); } catch (e) {} this.g = null; } this.on = false; },
  beat() { return this.on && Sfx.ac ? Math.max(0, (Sfx.ac.currentTime - this.t0) / this.spb) : 0; },
  next() { const L = TUNES.map((t, i) => i).filter((i) => this.mode === "calm" ? TUNES[i].calm : true); if (!this.order?.length) { this.order = L.filter((i) => i !== this.tune).sort(() => Math.random() - .5); if (this.tune === undefined && this.mode === "carols") this.order = [0, ...this.order.filter((i) => i)]; } let i = this.order.shift(); if (this.mode === "calm" && !TUNES[i].calm) i = L[Math.floor(Math.random() * L.length)]; return i; },
  begin() { this.pending = true; this.pump(); },
  start(from = 0) { const a = Sfx.ac; if (!this.g) { this.g = a.createGain(); this.g.gain.value = this.vol; this.g.connect(a.destination); }
    const L = LOOPS[this.mode]; if (L) { this.spb = 60 / L.bpm; this.t0 = a.currentTime + .05; this.step = 0; } else { const k = this.keep; if (k && k.t !== undefined && k.was === this.mode && !from) { this.tune = k.t; from = Math.max(0, Math.floor(k.beat) - 1); } else this.tune = this.next(); this.keep = null; const s = score(TUNES[this.tune]); this.spb = 60 / TUNES[this.tune].bpm; this.t0 = a.currentTime + .08 - from * this.spb; this.k = s.ev.findIndex((e) => e[0] >= from); if (this.k < 0) this.k = 0; }
    this.on = true; this.pending = false; this.onName?.(); },
  pump() { const a = Sfx.ac; if (!this.mode || !a || a.state !== "running") return; if (this.pending) this.start();
    const till = a.currentTime + (document.hidden ? 1.4 : .25), L = LOOPS[this.mode];
    if (L) { for (;;) { const t = this.t0 + this.step * this.spb / 2; if (t > till) break; const n = L.bass[this.step % 16]; if (n) this.note(hz(n), t, this.spb * .42, "b", 1.15); if (L.hat) this.hat(t, this.step % 2 ? .03 : .012); if (this.step % 8 === 4) this.hat(t, .07, .09); this.step++; } return; }
    const s = score(TUNES[this.tune]); while (this.k < s.ev.length) { const e = s.ev[this.k], t = this.t0 + e[0] * this.spb; if (t > till) break; if (e[3] === "h") this.hat(t, .014); else this.note(hz(e[1]), Math.max(t, a.currentTime), e[2] * this.spb, e[3], 1); this.k++; }
    if (this.k >= s.ev.length && a.currentTime > this.t0 + s.end * this.spb + 1.1) this.start(0); },
  note(f, t, d, v, m) { const a = Sfx.ac, o = a.createOscillator(), g = a.createGain(), V = { m: .085, a: .022, b: .13 }[v] * m; o.type = v === "b" ? "triangle" : "square"; o.frequency.value = f; const e = t + Math.max(.04, d * (v === "m" ? .88 : .95)); g.gain.setValueAtTime(V, t); g.gain.setValueAtTime(V * (v === "m" ? .75 : .6), t + Math.min(.09, d / 3)); g.gain.setValueAtTime(V * .6, Math.max(t + .02, e - .025)); g.gain.linearRampToValueAtTime(.0001, e); o.connect(g).connect(this.g); o.start(t); o.stop(e + .02); },
  hat(t, v, d = .03) { const a = Sfx.ac; if (!this.nb) { this.nb = a.createBuffer(1, 4096, a.sampleRate); const x = this.nb.getChannelData(0); for (let i = 0; i < 4096; i++) x[i] = Math.random() > .5 ? 1 : -1; } const s = a.createBufferSource(), g = a.createGain(); s.buffer = this.nb; s.playbackRate.value = .7; g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(.0001, t + d); s.connect(g).connect(this.g); s.start(Math.max(t, a.currentTime), Math.random() * .03, d + .01); }
};
if (typeof module !== "undefined") module.exports = { TUNES, score };
