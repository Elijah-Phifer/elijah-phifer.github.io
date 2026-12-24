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
// Each tune is rendered to one finished recording first, then simply played back. Nothing is scheduled live,
// so a busy page (casting, animation) can't make notes drop out.
const Band = {
  soft: false, mode: null, vol: .5, order: null, cache: new Map(), tok: 0,
  play(mode) { // "carols", "calm", "groove", "tense" or null
    if (mode === this.mode) return; const was = this.mode; this.mode = mode;
    if ((was === "carols" || was === "calm") && this.on) this.keep = { t: this.tune, beat: this.beat(), was };
    this.stopNow(); if (mode && Sfx.ac) this.start(); this.onName?.();
  },
  setSoft(v) { v = !!v; if (v === this.soft) return; this.soft = v; const m = this.mode; if (m) { this.play(null); this.play(m); } },
  setVol(v) { this.vol = v; if (this.g) this.g.gain.setTargetAtTime(v, Sfx.ac.currentTime, .03); },
  stopNow() { this.tok++; clearTimeout(this.nx); this.making = false; if (this.g) { const g = this.g, s = this.src, a = Sfx.ac; try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, a.currentTime, .05); s.onended = null; s.stop(a.currentTime + .4); } catch (e) {} this.g = this.src = null; } this.on = false; },
  beat() { return this.on ? Math.max(0, (Sfx.ac.currentTime - this.t0) / this.spb) : 0; },
  next() { const L = TUNES.map((t, i) => i).filter((i) => this.mode === "calm" ? TUNES[i].calm : true); if (!this.order?.length) { this.order = L.filter((i) => i !== this.tune).sort(() => Math.random() - .5); if (this.tune === undefined && this.mode === "carols") this.order = [0, ...this.order.filter((i) => i)]; } let i = this.order.shift(); if (this.mode === "calm" && !TUNES[i].calm) i = L[Math.floor(Math.random() * L.length)]; return i; },
  record(key) { // -> Promise<AudioBuffer>
    const sf = this.soft, id = (k) => (sf ? "~" : "") + k, ck = id(key); if (this.cache.has(ck)) return this.cache.get(ck); const p = sf ? this.mellow(key) : this.synth(key); this.cache.set(ck, p);
    p.catch(() => this.cache.delete(ck)); if (this.cache.size > 5) for (const k of this.cache.keys()) if (k !== ck && k !== id(this.tune) && !LOOPS[k.replace("~", "")]) { this.cache.delete(k); break; }
    return p;
  },
  async synth(key) { // write the samples ourselves: quick, and every note starts and ends at zero so nothing clicks
    const sr = Sfx.ac.sampleRate, L = LOOPS[key], T = L ? null : TUNES[key], sc = T && score(T), spb = 60 / (L || T).bpm, N = Math.ceil((L ? 8 * spb : sc.end * spb + .5) * sr), buf = Sfx.ac.createBuffer(1, N, sr), x = buf.getChannelData(0);
    const note = (f, t, d, v, m) => {
      const V = { m: .085, a: .022, b: .13 }[v] * m, n0 = Math.round(t * sr), n = Math.min(N - n0, Math.floor(Math.max(.05, d * (v === "m" ? .88 : .95)) * sr)), at = .006 * sr, dc = Math.min(.1 * sr, n / 2), rl = .018 * sr, st = f / sr; let ph = 0;
      for (let i = 0; i < n; i++) {
        let y; if (v === "b") y = 1 - 4 * Math.abs(((ph + .25) % 1) - .5); else { y = ph < .5 ? 1 : -1; const q = (ph + .5) % 1; if (ph < st) { const u = ph / st; y += u + u - u * u - 1; } else if (ph > 1 - st) { const u = (ph - 1) / st; y += u * u + u + u + 1; } if (q < st) { const u = q / st; y -= u + u - u * u - 1; } else if (q > 1 - st) { const u = (q - 1) / st; y -= u * u + u + u + 1; } } // softened square edges
        x[n0 + i] += y * V * Math.min(1, i / at) * (i < dc ? 1 - .34 * i / dc : .66) * Math.min(1, (n - i) / rl); ph += st; if (ph >= 1) ph -= 1;
      }
    };
    const hat = (t, v, d = .03) => { const n0 = Math.round(t * sr), n = Math.min(N - n0, Math.floor(d * sr)); let r = 1; for (let i = 0; i < n; i++) { if (i % 2 === 0) r = Math.random() > .5 ? 1 : -1; x[n0 + i] += r * v * Math.min(1, i / 60) * (1 - i / n); } };
    if (L) for (let i = 0; i < 16; i++) { const t = i * spb / 2, n = L.bass[i]; if (n) note(hz(n), t, spb * .42, "b", 1.15); hat(t, i % 2 ? .03 : .012); if (i % 8 === 4) hat(t, .07, .09); }
    else { let t0 = performance.now(); for (const [b, n, l, v] of sc.ev) { if (v === "h") hat(b * spb, .014); else note(hz(n), b * spb, l * spb, v, 1); if (!document.hidden && performance.now() - t0 > 10) { await new Promise((r) => setTimeout(r)); t0 = performance.now(); } } }
    return buf;
  },
  async mellow(key) { // the soft version: round sine tones that swell in and ring out, a low bass, no ticking, and a little echo
    const sr = Sfx.ac.sampleRate, L = LOOPS[key], T = L ? null : TUNES[key], sc = T && score(T), spb = 60 / (L || T).bpm, N = Math.ceil((L ? 8 * spb : sc.end * spb + 2) * sr), buf = Sfx.ac.createBuffer(1, N, sr), x = buf.getChannelData(0), W = 2 * Math.PI;
    const V = { m: [.17, .03, 1.1, .3], a: [.035, .06, .5, .4], b: [.15, .025, .9, .16], p: [.045, .35, .05, .5] }; // loudness, swell, fade per second, ring
    const note = (f, t, d, v) => { const [g, at, k, ring] = V[v], n0 = Math.round(t * sr), n = Math.floor((d + ring) * sr), h = Math.floor(d * sr), st = W * f / sr, two = v === "b" ? .12 : v === "m" ? .22 : .06, a = at * sr;
      for (let i = 0; i < n; i++) { let j = n0 + i; if (j >= N) { if (!L) break; j %= N; } const s = i / sr, up = i < a ? .5 - .5 * Math.cos(Math.PI * i / a) : 1, dn = i > h ? (1 + Math.cos(Math.PI * (i - h) / (n - h))) / 2 : 1, e = Math.exp(-s * k); x[j] += g * up * dn * e * (Math.sin(st * i) + two * e * e * Math.sin(2 * st * i)); } };
    if (L) for (let i = 0; i < 16; i++) { const t = i * spb / 2, n = L.bass[i]; if (n) note(hz(n), t, spb * .45, "b"); if (i % 8 === 0) { note(hz(n + 12), t, spb * 3.6, "p"); note(hz(n + 19), t, spb * 3.6, "p"); } }
    else { let t0 = performance.now(); for (const [b, n, l, v] of sc.ev) { if (v === "h") continue; note(hz(n), b * spb, l * spb, v); if (!document.hidden && performance.now() - t0 > 10) { await new Promise((r) => setTimeout(r)); t0 = performance.now(); } } }
    const E = Math.round(spb * .75 * sr); for (let i = E; i < N; i++) x[i] += x[i - E] * .24; let y = 0; const c = 1 - Math.exp(-W * 2400 / sr); for (let i = 0; i < N; i++) { y += c * (x[i] - y); x[i] = y * .74; } // echo, then take the edge off
    const f = Math.round(.02 * sr); for (let i = 0; i < f; i++) { x[i] *= i / f; x[N - 1 - i] *= i / f; }
    return buf;
  },
  async start() {
    const t = ++this.tok, a = Sfx.ac, L = LOOPS[this.mode]; if (!a || !this.mode) return; this.making = true; let key = this.mode, from = 0;
    if (!L) { const k = this.keep; if (k && k.t !== undefined && k.was === this.mode) { this.tune = k.t; from = Math.max(0, Math.floor(k.beat) - 1); } else this.tune = this.next(); this.keep = null; key = this.tune; }
    const spb = 60 / (L || TUNES[key]).bpm; let buf; try { buf = await this.record(key); } catch (e) { this.making = false; return; } if (t !== this.tok) return;
    let at = from * spb; if (at >= buf.duration - 1) at = 0; const s = this.src = a.createBufferSource(), g = this.g = a.createGain(); s.buffer = buf; s.loop = !!L; g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(this.vol, a.currentTime + .04); s.connect(g).connect(Sfx.out); s.start(0, at);
    this.spb = spb; this.t0 = a.currentTime - at; this.on = true; this.making = false; s.onended = () => { if (t !== this.tok) return; this.on = false; this.g = this.src = null; this.nx = setTimeout(() => t === this.tok && this.start(), 700); };
    if (!L) { if (!this.order?.length) { const i = this.tune, o = this.next(); this.order.unshift(o); this.tune = i; } this.record(this.order[0]).catch(() => {}); } // have the next one ready
    this.onName?.();
  }
};
if (typeof module !== "undefined") module.exports = { TUNES, score };
