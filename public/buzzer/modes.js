// The prepared games: song association, guess the Christmas song, do you know your partner.
// Each part (engine on the TV, TV screens, player phones, host controls) lives here; app.js calls in.
"use strict";
const MODES = { quiz: ["Quiz and made-up rounds", "Your own questions, pictures and challenges, or anything you make up live"], assoc: ["Song association", "A word goes up. Buzz, then sing a song that has it in the title or lyrics"], song: ["Guess that Christmas song", "A second or two of a song plays. Vote for more if you need it"], movie: ["Guess that Christmas movie", "Read the clue and name the movie"], feud: ["Family Face-Off", "Guess the most popular answers. Three strikes and the other team can steal"], wheel: ["The Christmas Wheel", "Spin, pick letters and solve the puzzle"], partner: ["Do you know your partner?", "One of you answers, the other guesses the answer"] };
const LIVE = ["called", "answering", "open", "typing", "seat", "write", "review", "pick", "board", "feud", "wheel"];
const CFG = { assocStyle: "free", level: 0, assocSecs: 10, findSecs: 12, startSecs: 3, setN: 5, missPts: 50, songStyle: "buzz", songPts: 200, songSecs: 10, clip: 2, more: 3, votePct: 50, firstTeam: true, partSecs: 60, partPts: 100, vol: 5, lite: false, fresh: true, soft: true, boardMap: "mix", movieStyle: "pick", moviePts: 200, movieSecs: 30, movieAns: 10, peek: true, trailer: true, board: false, boardLen: 30, boardBonus: 500, feudMult: 2, feudSecs: 10, wheelStyle: "spin", wheelSecs: 25, vowel: 50, tossMs: 1300 };
const LIM = { secs: [3, 600], level: [0, 4], assocSecs: [3, 120], findSecs: [3, 120], startSecs: [1, 30], setN: [1, 20], songSecs: [3, 120], clip: [1, 30], more: [1, 30], votePct: [10, 100], partSecs: [15, 300], vol: [0, 10], movieSecs: [5, 180], movieAns: [3, 120], boardLen: [20, 40], boardBonus: [0, 5000], feudMult: [1, 3], feudSecs: [3, 60], wheelSecs: [5, 120], vowel: [0, 1000], tossMs: [400, 5000] };
const OPTS = { assocStyle: ["teams", "seat", "free"], songStyle: ["buzz", "type", "teams"], movieStyle: ["pick", "buzz", "type", "teams"], wheelStyle: ["spin", "toss"], boardMap: ["mix", "wonder", "candy", "night", "shop", "bayou"] };
const isClip = (q) => !!q && (q.type === "song" || (q.type === "movie" && !!q.yt)); // rounds that use the YouTube player
const pick1 = (a) => a[Math.floor(Math.random() * a.length)];

// ---------- engine (mixed into Game) ----------
const ModeEngine = {
  initModes() {
    const S = this.S; if (!S.sft) { S.sft = 1; S.set.soft = true; } S.mode ||= "quiz"; S.rep ||= [0, 0, 0, 0]; S.nx ||= {}; S.usedx ||= []; S.pairs ||= []; S.sat ||= []; S.only ??= null; S.g ??= null; S.b ??= null; S.flt ||= {}; for (const k in FLT) { S.flt[k] = { ...noFlt(), ...S.flt[k] }; if (S.flt[k].bk) S.flt[k].pick = ["bk"]; delete S.flt[k].bk; } this.pics = new Set(); Bank.pics().then((l) => { this.pics = new Set(l); this.sendLists(); });
    const x = load("jb-lists", {}); this.mods = { add: { words: [], songs: [], movies: [], partner: [], feud: [], puzzles: [], ...x.add }, del: x.del || [] };
  },
  lists(k) { return [...this.mods.add[k], ...{ words: WORDS, songs: SONGS, movies: MOVIES, partner: PARTNER, feud: FEUD, puzzles: PUZZLES }[k]].filter((x) => !this.mods.del.includes(x.id)); },
  sendLists(c) { const m = { t: "lists", words: this.lists("words"), songs: this.lists("songs").map(({ id, title, by }) => ({ id, title, by })), movies: this.lists("movies").map(({ id, title, q }) => ({ id, title, q, pic: this.pics.has(id) })), partner: this.lists("partner"), feud: this.lists("feud"), puzzles: this.lists("puzzles") }; if (c) return c.send(m); for (const [k, w] of this.conns) if (w.role === "host") k.send(m); },
  // the next unused item, remembered so the host can see it (and swap it) before it goes up
  upNext(k, reroll) {
    const S = this.S, all = this.lists(k).filter((x) => k === "words" ? !S.set.level || levelOf(x.pts) === S.set.level : !FLT[k] || fits(x, S.flt[k])); if (!all.length) return null;
    const cur = all.find((x) => x.id === S.nx[k]); if (cur && !reroll && !S.usedx.includes(cur.id)) return cur;
    let free = all.filter((x) => !S.usedx.includes(x.id) && x.id !== S.nx[k]); if (!free.length) { S.usedx = S.usedx.filter((id) => !all.some((x) => x.id === id)); free = all.filter((x) => all.length < 2 || x.id !== S.nx[k]); }
    const n = pick1(free); S.nx[k] = n.id; return n;
  },
  take(k, id) { const S = this.S, x = id ? this.lists(k).find((y) => y.id === id) : this.upNext(k); if (x) { S.usedx.push(x.id); if (S.nx[k] === x.id) S.nx[k] = null; } return x; },
  reps() { const S = this.S; return S.teams.map((_, i) => { const m = S.players.filter((p) => p.team === i && p.on); return m.length ? m[S.rep[i] % m.length].id : null; }); },
  live(q, only) { this.play({ live: true, img: "", ...q }); this.S.only = only || null; this.changed(); },
  voters() { const S = this.S; return S.players.filter((p) => p.on && !(S.phase === "pick" && S.g.picks[p.id]) && !(S.phase === "open" && this.locked(p)) && !(S.g?.solved || []).includes(p.team)); },
  need() { return Math.max(1, Math.ceil(this.S.set.votePct / 100 * this.voters().length)); },
  longer() { const S = this.S; S.clip.len = S.q.type === "movie" ? Math.min(6, S.clip.len + S.set.more) : S.clip.len + S.set.more; S.clip.votes = []; S.clip.n++; this.yt?.play(S.clip.len); this.changed(); },
  seatWorth(at) { const g = this.S.g, left = clamp((g.end - at) / (g.tot || 1), 0, 1); return Math.max(10, Math.round(g.list[g.i].pts * (.3 + .7 * left) / 10) * 10); },
  seatNext() { const g = this.S.g, n = Date.now(); if (g.i + 1 >= g.list.length) { g.step = "done"; g.end = 0; if (g.log.reduce((a, x) => a + x.d, 0) > 0) this.earn(this.P(g.pid).team); this.fx("win"); } else { g.i++; g.step = "find"; g.tot = this.S.set.findSecs * 1000; g.end = n + g.tot; g.up = false; this.lastTick = null; this.fx("open"); } this.changed(); },
  seatScore(ok, skip) {
    const S = this.S, g = S.g, p = this.P(g.pid); if (!p || !["find", "sing"].includes(g.step)) return; this.snap();
    const d = skip ? 0 : ok ? this.add(p, g.step === "sing" ? g.worth : this.seatWorth(Date.now())) : this.add(p, -S.set.missPts);
    g.log.push({ w: g.list[g.i].w, d, ok: !!ok && !skip, skip: !!skip }); g.step = "res"; g.end = Date.now() + (skip ? 500 : 1700); if (!skip) this.fx(ok ? "yes" : "no"); this.changed();
  },
  modeTick(now) {
    const S = this.S, g = S.g;
    if (S.phase === "seat" && g) {
      const left = Math.ceil((g.end - now) / 1000);
      if (g.step === "intro" && left <= 0) return this.seatNext();
      if (g.step === "res" && now >= g.end) return this.seatNext();
      if (g.step === "find" || g.step === "sing") { if (left <= 0) { if (g.step === "find") return this.seatScore(false); if (!g.up) { g.up = true; this.fx("up"); this.changed(); } } else if (left !== this.lastTick) { this.lastTick = left; if (g.step === "find") this.fx("tick", left <= 3); } }
    }
    this.boardTick(now); this.showTick(now);
    if (S.phase === "pick" && g) { const left = Math.ceil((g.end - now) / 1000); if (left <= 0) return this.endPick(); if (left <= 5 && left !== this.lastTick) { this.lastTick = left; this.fx("tick", left <= 3); } }
    if (S.phase === "write" && g) { const left = Math.ceil((g.end - now) / 1000); if (left <= 0) return this.toReview(); if (left <= 5 && left !== this.lastTick) { this.lastTick = left; this.fx("tick", left <= 3); } }
  },
  toReview() { const S = this.S; S.g.i = 0; S.g.shown = false; S.phase = "review"; this.fx("open"); this.changed(); },
  // messages from players; returns true when handled
  modePlayer(p, m) {
    const S = this.S, g = S.g; if (this.showPlayer(p, m)) return true;
    if (m.t === "vote" && m.rid === S.rid && S.clip && ["open", "typing", "pick"].includes(S.phase) && isClip(S.q) && S.clip.st === "ok") { if (!S.clip.votes.includes(p.id) && this.voters().includes(p)) { S.clip.votes.push(p.id); this.fx("poke", p.av); if (S.clip.votes.length >= this.need()) this.longer(); else this.changed(); } return true; }
    if (S.phase === "board" && S.b?.turn?.t === p.team) { if (m.t === "broll") { this.roll(); return true; } if (m.t === "bgift") { this.give(m.i); return true; } }
    if (m.t === "pick" && S.phase === "pick" && m.rid === S.rid) { const i = int(m.i, -1, -1, 3); if (i < 0 || g.picks[p.id]) return true; const now = Date.now(); g.picks[p.id] = { i, at: clamp(Number(m.at) || now, Math.max(g.t0, now - 400), now) }; this.fx("poke", p.av); if (S.players.every((x) => !x.on || g.picks[x.id])) this.endPick(); else this.changed(); return true; }
    if (m.t === "buzz" && S.phase === "seat") { if (g.pid === p.id && g.step === "find") { const now = Date.now(), at = clamp(Number(m.at) || now, now - 400, now); g.worth = this.seatWorth(at); g.step = "sing"; g.up = false; g.tot = S.set.startSecs * 1000; g.end = now + g.tot; this.fx("buzz"); this.changed(); } return true; }
    if (m.t === "guess" && S.phase === "typing" && m.rid === S.rid) {
      const text = String(m.text || "").replace(/\s+/g, " ").trim().slice(0, 80); if (!text || (g.teams && g.solved.includes(p.team)) || Date.now() - (p._gt || 0) < 700) return true; p._gt = Date.now();
      const r = guessCheck(text, S.q, this.lists(S.q.type === "movie" ? "movies" : "songs")), e = { n: ++g.n, pid: p.id, team: p.team, text, ok: r.ok, near: r.near && !r.ok }; g.log.push(e); if (g.log.length > 60) g.log.shift();
      if (r.ok) this.solve(p); else { this.fx("poke", p.av); this.changed(); } return true;
    }
    if (m.t === "write" && S.phase === "write" && m.rid === S.rid) { const r = g.pairs.find((x) => x.a === p.id || x.g === p.id); if (r) { const t = String(m.text || "").replace(/\s+/g, " ").trim().slice(0, 100); r[r.a === p.id ? "at" : "gt"] = t; if (t) this.fx("poke", p.av); const here = (id) => this.P(id)?.on; if (g.pairs.every((x) => (x.at || !here(x.a)) && (x.gt || !here(x.g)))) this.toReview(); else this.changed(); } return true; }
    return false;
  },
  endPick() { // everyone right scores, faster is worth more
    const S = this.S, g = S.g; if (S.phase !== "pick") return; this.snap(); let best = null;
    S.players.forEach((p) => { const k = g.picks[p.id]; if (!k || k.i !== g.ans) return; const left = clamp((g.end - k.at) / g.tot, 0, 1); k.d = this.add(p, Math.max(10, Math.round(S.q.pts * (.5 + .5 * left) / 10) * 10)); if (!best || k.at < best.at) best = { id: p.id, at: k.at, d: k.d }; });
    S.last = best ? { id: best.id, d: best.d, ok: true } : null; if (best) this.earn(this.P(best.id).team); this.fx(best ? "yes" : "no"); S.phase = "reveal"; this.changed();
  },
  startMovie() {
    const S = this.S, st = S.set.movieStyle; if (S.set.read) this.say(S.q.prompt); if (st === "buzz") return this.open(true);
    S.rid++; if (st === "pick") { const o = [S.q.title, ...S.q.wrong].sort(() => Math.random() - .5), n = Date.now(); S.phase = "pick"; S.g = { opts: o, ans: o.indexOf(S.q.title), picks: {}, t0: n, tot: S.set.movieSecs * 1000, end: n + S.set.movieSecs * 1000 }; this.lastTick = null; }
    else { S.phase = "typing"; S.g = { teams: st === "teams", log: [], solved: [], n: 0 }; } this.fx("open");
  },
  solve(p) {
    const S = this.S, g = S.g; this.snap(); const d = this.add(p, S.q.pts); S.last = { id: p.id, d, ok: true, team: g.teams }; this.earn(p.team); this.fx("yes"); this.say(g.teams ? `${S.teams[p.team].name} got it!` : `${p.name} got it!`);
    if (g.teams) { g.solved.push(p.team); const inPlay = S.teams.map((_, i) => i).filter((i) => S.players.some((x) => x.on && x.team === i)); if (!S.set.firstTeam && inPlay.some((i) => !g.solved.includes(i))) return this.changed(); }
    S.phase = "reveal"; this.changed();
  },
  // host commands; returns true when handled
  // Some games can't be played without teams. They turn teams on, and teams go back off when you leave.
  needTeams() { const S = this.S, t = S.set; return t.board && !!S.b && S.mode !== "partner" || S.mode === "feud" || (S.mode === "assoc" && t.assocStyle === "teams") || (S.mode === "song" && t.songStyle === "teams") || (S.mode === "movie" && t.movieStyle === "teams"); },
  autoTeams() { const S = this.S, need = this.needTeams(); if (need && !S.set.teams) { S.set.teams = true; S.autoT = true; } else if (!need && S.autoT && !S.set.board) { S.set.teams = false; S.autoT = false; } },
  modeHost(a, m) {
    const S = this.S, g = S.g, free = !LIVE.includes(S.phase), set = S.set;
    const go = {
      mode: () => { if (free && MODES[m.k]) { if (set.fresh && m.k !== S.mode && (S.players.some((p) => p.score) || S.teams.some((t) => t.adj))) this.zero(); S.mode = m.k; S.phase = "idle"; S.q = null; S.last = null; S.g = null; S.only = null; this.autoTeams(); } },
      party: () => { if (free) { this.fx("win"); this.onDance?.(S.players.filter((p) => p.on).map((p) => p.id), 12000); } },
      flt: () => { const f = S.flt[m.g]; if (!f) return; if (m.f === "clear") S.flt[m.g] = noFlt(); else if (m.f === "who" && FWHO.some(([v]) => v === m.v)) f.who = m.v; else if (["pick", "sea", "era", "kind", "lv"].includes(m.f) && (m.f === "lv" || FLT[m.g][m.f])) { const o = (m.f === "lv" ? FLV : FLT[m.g][m.f]).map(([v]) => v), v = o.find((x) => String(x) === String(m.v)); if (v === undefined) return; f[m.f] = f[m.f].includes(v) ? f[m.f].filter((x) => x !== v) : [...f[m.f], v]; if (m.f !== "pick" && f[m.f].length === o.length) f[m.f] = []; } },
      reroll: () => { if (["words", "songs", "movies", "partner", "feud", "puzzles"].includes(m.k)) this.upNext(m.k, true); },
      swap: () => { if (S.teams[m.i]) S.rep[m.i]++; },
      word: () => { if (!free) return; const w = this.take("words", m.id); if (!w) return; let only = null; if (set.assocStyle === "teams") { const r = this.reps(); only = r.filter(Boolean); r.forEach((id, i) => { if (id) S.rep[i]++; }); if (!only.length) only = null; } S.mode = "assoc"; this.live({ id: w.id, type: "word", prompt: w.w, answer: w.eg || "", pts: w.pts, secs: set.assocSecs }, only); },
      give: () => { const p = this.P(m.id); if (S.phase !== "decide" || !p || this.locked(p)) return; S.queue = [{ id: p.id, at: Date.now(), ms: null }]; this.call(); },
      seat: () => { const p = this.P(m.id); if (!free || !p) return; clearTimeout(this.settle); const lv = set.level ? null : [1, 1, 2, 2, 3, 3, 4], list = []; for (let i = 0; i < set.setN; i++) { let w = null; if (lv) { const want = lv[Math.floor(i / set.setN * lv.length)], o = this.lists("words").filter((x) => levelOf(x.pts) === want && !S.usedx.includes(x.id)); w = o.length ? pick1(o) : null; } w = w ? this.take("words", w.id) : this.take("words"); if (w) list.push(w); } if (!list.length) return; if (S.sat.includes(p.id)) S.sat = []; S.sat.push(p.id); Object.assign(S, { q: null, last: null, only: null, cur: null, queue: [], out: [], rid: S.rid + 1, phase: "seat", g: { pid: p.id, list, i: -1, step: "intro", end: Date.now() + 4000, log: [] } }); this.say(`${p.name}, you're up!`); },
      sres: () => { if (S.phase === "seat") this.seatScore(m.r === "yes", m.r === "skip"); },
      sstop: () => { if (["seat", "write", "review"].includes(S.phase)) { S.phase = "idle"; S.g = null; } },
      song: () => { if (!free) return; const s = this.take("songs", m.id); if (!s) return; S.mode = "song"; if (set.songStyle === "teams") set.teams = true; S.clip = { len: set.clip, votes: [], n: 0, st: "load" }; S.g = null; this.live({ id: s.id, type: "song", prompt: s.nx ? "Name that song" : "Name that Christmas song", answer: s.title, title: s.title, by: s.by, alt: s.alt || [], yt: s.yt, at: s.at, pts: set.songPts, secs: set.songSecs }); this.yt?.prime(S.q); },
      movie: () => { if (!free) return; const x = this.take("movies", m.id); if (!x) return; if (set.movieStyle === "teams") set.teams = true; const yt = x.yt && (set.peek || set.trailer) ? x.yt : "", all = this.lists("movies").map((y) => y.title).filter((t) => t !== x.title).sort(() => Math.random() - .5);
        S.clip = yt ? { len: 0, votes: [], n: 0, st: "load" } : null; this.live({ id: x.id, type: "movie", prompt: x.q, answer: x.title, title: x.title, by: "", alt: x.alt || [], wrong: (x.wrong?.length === 3 ? x.wrong : all.slice(0, 3)), meme: x.meme || null, pic: this.pics.has(x.id), yt, at: x.at, pts: set.moviePts, secs: set.movieAns }); if (yt) this.yt?.prime(S.q); },
      mgo: () => { if (S.phase === "ready" && S.q?.type === "movie") this.startMovie(); },
      mpic: () => { if (!this.lists("movies").some((x) => x.id === m.id)) return; if (m.img && !/^data:image\/(png|jpeg|webp|gif);base64,/.test(m.img)) return; Bank.pic(m.id, m.img || null).then(() => { m.img ? this.pics.add(m.id) : this.pics.delete(m.id); this.sendLists(); this.tell(m.img ? "Picture saved on the TV." : "Picture removed."); }).catch(() => this.tell("The TV couldn't save that picture.")); },
      clip: () => { if (S.q?.type === "movie") { if (S.clip?.st === "ok" && set.peek && ["open", "typing", "pick", "decide"].includes(S.phase)) S.clip.len ? this.yt?.play(S.clip.len) : this.longer(); return; } if (S.q?.type !== "song" || S.clip.st === "err") return; if (S.phase === "ready") { if (S.clip.st !== "ok") return; if (set.songStyle === "buzz") this.open(true); else { S.rid++; S.phase = "typing"; S.g = { teams: set.songStyle === "teams", log: [], solved: [], n: 0 }; } this.yt?.play(S.clip.len); } else if (["open", "typing", "decide"].includes(S.phase)) this.yt?.play(S.clip.len); },
      longer: () => { if (isClip(S.q) && S.clip.st === "ok" && (S.q.type === "song" || set.peek) && ["open", "typing", "pick"].includes(S.phase)) this.longer(); },
      pkend: () => this.endPick(),
      spot: () => { if (S.q?.type === "song" && S.phase === "ready") { S.clip.st = "load"; this.yt?.prime(S.q, true); } },
      gok: () => { const e = S.phase === "typing" && g.log.find((x) => x.n === m.n), p = e && this.P(e.pid); if (p && !(g.teams && g.solved.includes(p.team))) { e.ok = true; e.near = false; this.solve(p); } },
      pair: () => { if (this.P(m.p1) && this.P(m.p2) && m.p1 !== m.p2) { S.pairs = S.pairs.filter((x) => !x.includes(m.p1) && !x.includes(m.p2)); S.pairs.push([m.p1, m.p2]); } },
      unpair: () => S.pairs.splice(m.i, 1),
      shuffle: () => { const l = S.players.filter((p) => p.on && !S.pairs.some((x) => x.includes(p.id))).map((p) => p.id).sort(() => Math.random() - .5); while (l.length > 1) S.pairs.push([l.pop(), l.pop()]); },
      ask: () => { if (!free && !(S.phase === "review" && g.i >= g.pairs.length)) return; const pr = S.pairs.filter((x) => x.every((id) => this.P(id))); if (!pr.length) return; let q = m.q ? { q: String(m.q).trim().slice(0, 200), s: String(m.q).trim().slice(0, 200) } : this.take("partner", m.id); if (!q) return; S.flip = !S.flip; Object.assign(S, { mode: "partner", q: null, last: null, only: null, cur: null, queue: [], rid: S.rid + 1, phase: "write", g: { q: q.q, s: q.s || q.q, end: Date.now() + set.partSecs * 1000, i: 0, shown: false, pairs: pr.map(([x, y]) => S.flip ? { g: x, a: y, gt: "", at: "", r: null } : { g: y, a: x, gt: "", at: "", r: null }) } }); this.lastTick = null; this.fx("open"); if (set.read) this.say(q.q); },
      close: () => { if (S.phase === "write") this.toReview(); },
      show: () => { if (S.phase === "review" && g.pairs[g.i]) { g.shown = true; this.fx("open"); } },
      pres: () => { const r = S.phase === "review" && g.pairs[g.i]; if (!r || !g.shown || r.r !== null) return; this.snap(); r.r = !!m.ok; if (m.ok) { const same = set.teams && this.P(r.g)?.team === this.P(r.a)?.team; for (const id of same ? [r.g] : [r.g, r.a]) { const p = this.P(id); if (p) this.add(p, set.partPts); } } this.fx(m.ok ? "yes" : "no"); setTimeout(() => { if (S.phase === "review" && S.g === g) { g.i++; g.shown = false; this.changed(); } }, 1500); },
      ladd: () => { const k = m.k; let x = null; if (k === "movies") { const q = String(m.x?.q || "").trim().slice(0, 300), title = String(m.x?.title || "").trim().slice(0, 80), yt = (/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|^)([\w-]{11})(?![\w-])/.exec(String(m.x?.url || "").trim()) || [])[1] || ""; if (!q || !title) return this.tell("Add a clue and the movie's title."); x = { id: "xm" + rid(6), q, title, yt, alt: [] }; } if (k === "words" && String(m.x?.w || "").trim()) x = { id: "xw" + rid(6), w: String(m.x.w).trim().slice(0, 30), eg: String(m.x.eg || "").slice(0, 80), pts: int(m.x.pts, 200, 0, 1e5) }; if (k === "songs") { const yt = (/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|^)([\w-]{11})(?![\w-])/.exec(String(m.x?.url || "").trim()) || [])[1], title = String(m.x?.title || "").trim().slice(0, 100); if (!yt || !title) return this.tell("Add a YouTube link and the song's title."); x = { id: "xs" + rid(6), yt, title, by: String(m.x.by || "").trim().slice(0, 60), alt: [] }; } if (k === "feud") { const f = mkFeud("xf" + rid(6), String(m.x?.q || "").trim().slice(0, 160), m.x?.a); if (!f.q || f.ans.length < 2) return this.tell("Add a question and at least two answers, like: Tree 40, Lights 25"); x = f; } if (k === "puzzles") { const t = String(m.x?.t || "").replace(/\s+/g, " ").trim().slice(0, 60); if (!/[a-z]/i.test(t) || rowsOf(t).length > 4) return this.tell("That puzzle won't fit. Try a shorter one."); x = { id: "xz" + rid(6), t, cat: String(m.x.cat || "").trim().slice(0, 30) || "Phrase" }; } if (k === "partner" && String(m.x?.q || "").trim()) { const q = String(m.x.q).trim().slice(0, 200); x = { id: "xp" + rid(6), q, s: String(m.x.s || "").trim().slice(0, 200) || q }; } if (x) { this.mods.add[k].unshift(x); save("jb-lists", this.mods); this.sendLists(); } },
      ldel: () => { for (const k in this.mods.add) this.mods.add[k] = this.mods.add[k].filter((x) => x.id !== m.id); if (/^[wspmfz]/.test(m.id)) this.mods.del.push(m.id); save("jb-lists", this.mods); this.sendLists(); },
      lreset: () => { this.mods.del = []; save("jb-lists", this.mods); this.sendLists(); }
    }[a];
    if (!go) return this.boardHost(a, m) || this.showHost(a, m); go(); this.changed(); return true;
  },
  modeView(role) {
    const S = this.S, host = role === "host", g = S.g, v = { mode: S.mode, only: S.only, ...this.boardView(), ...this.showView(host) };
    if (S.phase === "seat" && g) v.seat = { pid: g.pid, step: g.step, i: g.i, n: g.list.length, end: g.end, tot: g.tot || 0, up: !!g.up, worth: g.worth || 0, w: g.i >= 0 ? g.list[g.i].w : "", pts: g.i >= 0 ? g.list[g.i].pts : 0, log: g.log, ...(host ? { eg: g.i >= 0 ? g.list[g.i].eg : "" } : {}) };
    if (S.phase === "pick") v.pk = { opts: g.opts, end: g.end, n: Object.keys(g.picks).length };
    if (isClip(S.q) && S.clip && (S.q.type === "song" || S.set.peek)) v.clip = { len: S.clip.len, votes: S.clip.votes, need: this.need(), n: S.clip.n, st: S.clip.st };
    if (S.phase === "typing") v.typ = { teams: g.teams, solved: g.solved, ...(host ? { log: g.log.slice(-25) } : {}) };
    if (g && (S.phase === "write" || S.phase === "review")) v.part = { q: g.q, s: g.s, end: g.end, i: g.i, shown: g.shown, pairs: g.pairs.map((r, i) => ({ g: r.g, a: r.a, gin: !!r.gt, ain: !!r.at, r: r.r, ...(host || (S.phase === "review" && (i < g.i || (i === g.i && g.shown))) ? { gt: r.gt, at: r.at } : {}) })) };
    if (host) { const n = (k) => { const x = this.upNext(k); return x && { ...x, pk: !!x.yt, yt: undefined, alt: undefined }; }; v.nx = { words: n("words"), songs: n("songs"), movies: n("movies"), feud: n("feud"), puzzles: n("puzzles"), partner: n("partner") }; v.sat = S.sat; v.flt = S.flt; v.fc = Object.fromEntries(Object.keys(FLT).map((k) => { const l = this.lists(k), h = l.filter((x) => fits(x, S.flt[k])); return [k, { n: h.length, all: l.length, left: h.filter((x) => !S.usedx.includes(x.id)).length }]; })); }
    v.reps = this.reps(); v.pairs = S.pairs; v.flip = !!S.flip;
    return v;
  },
  mine(id) { // what only this player may see
    const S = this.S, g = S.g, p = this.P(id); if (!p) return null;
    if (S.phase === "typing") return { log: g.log.filter((e) => g.teams ? e.team === p.team : e.pid === id).slice(-12).map((e) => ({ n: e.n, pid: e.pid, text: e.text, ok: e.ok, near: e.near })) };
    if (g?.picks && ["pick", "reveal"].includes(S.phase)) { const k = g.picks[id]; return { pick: k ? k.i : null, d: S.phase === "reveal" ? k?.d || 0 : null, ok: S.phase === "reveal" ? k?.i === g.ans : null }; }
    if (S.phase === "write") { const r = g.pairs.find((x) => x.a === id || x.g === id); return r ? { role: r.a === id ? "a" : "g", text: r.a === id ? r.at : r.gt } : { role: null }; }
    return null;
  }
};

// ---------- the hidden YouTube player on the TV ----------
const Yt = {
  st: "off", tok: 0,
  init(G) { this.G = G; this.box = document.createElement("div"); this.box.id = "ytbox"; this.box.innerHTML = '<div id="ytp"></div>'; app.append(this.box); addEventListener("resize", () => this.place());
    // Browsers won't start a player in a covered window unless it has already run once in view, so run it once right away.
    document.addEventListener("visibilitychange", () => { if (document.hidden) return; this.warm(); const c = G.S.clip; if (c?.st === "hid" && isClip(G.S.q)) { c.st = "load"; G.changed(); this.prime(G.S.q); } });
    this.warm().then(() => { const S = G.S; if (isClip(S.q) && S.clip?.st === "load" && this.primed !== S.q.id && !this.busy && S.phase !== "reveal") this.prime(S.q); }); },
  warm() {
    if (this.warmed || document.hidden) return Promise.resolve(); return this.w_ ||= (async () => {
      try { const p = await this.load(); if (!this.busy) { p.mute(); p.loadVideoById({ videoId: SONGS[1].yt }); const t0 = Date.now(); while (!this.busy && Date.now() - t0 < 9000 && !(p.getPlayerState() === 1 && p.getCurrentTime() > .2)) await new Promise((r) => setTimeout(r, 100)); if (!this.busy) { this.warmed = p.getCurrentTime() > .2; p.pauseVideo(); } } } catch (e) {}
      this.w_ = null; })();
  },
  load() {
    return this.p_ ||= new Promise((ok, no) => {
      const make = () => { this.p = new YT.Player("ytp", { width: "100%", height: "100%", playerVars: { playsinline: 1, controls: 0, rel: 0, disablekb: 1 }, events: { onReady: () => ok(this.p), onError: (e) => { this.err = e.data; } } }); };
      if (window.YT?.Player) return make(); window.onYouTubeIframeAPIReady = make; const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { this.p_ = null; no(new Error("blocked")); }; document.head.append(s); setTimeout(() => no(new Error("slow")), 15000);
    }).catch((e) => { if (!this.p) this.p_ = null; throw e; });
  },
  mark(st) { const S = this.G.S; if (S.clip && S.clip.st !== st) { S.clip.st = st; this.G.changed(); } },
  // Load muted and run until the song itself is moving, so any ad or buffering happens silently.
  async prime(q, elsewhere) {
    const t = ++this.tok; this.primed = null; const live = () => t === this.tok && this.G.S.q?.id === q.id, nap = (n) => new Promise((r) => setTimeout(r, n));
    try {
      this.busy = true; const p = await this.load(); if (!live()) return; let dur = 0, quiet = navigator.userActivation ? navigator.userActivation.hasBeenActive : false;
      // volume 0 keeps loading in a covered window, muted works before anyone has clicked: try one, then the other
      for (let go = 0; go < 4 && !dur && live(); go++, quiet = !quiet) {
        this.err = 0; if (quiet) { p.unMute(); p.setVolume(0); } else p.mute(); p.loadVideoById({ videoId: q.yt }); const t0 = Date.now();
        while (live() && Date.now() - t0 < (go ? 14000 : 7000)) { await nap(100); if (this.err) throw new Error("yt" + this.err); if (p.getVideoData?.().video_id === q.yt && p.getPlayerState() === 1 && p.getCurrentTime() > .15) { dur = p.getDuration(); break; } }
        if (!dur && document.hidden && go && live()) { p.stopVideo(); return this.mark("hid"); }
      }
      if (!live()) return; if (!dur) throw new Error("slow");
      this.pre = q.type === "movie" ? 5 : 0; const at = q.at && !elsewhere && q.at < dur - 8 ? q.at : Math.floor(dur * (elsewhere ? .22 + Math.random() * .55 : .42 + Math.random() * .12)); this.at = at; p.seekTo(at, true); const t1 = Date.now(); while (live() && Date.now() - t1 < 10000 && !(p.getPlayerState() === 1 && p.getCurrentTime() > at + .1 && p.getCurrentTime() < at + 5)) await nap(80);
      if (!live()) return; p.pauseVideo(); p.seekTo(at, true); this.primed = q.id; this.warmed = true; this.mark("ok");
    } catch (e) { if (live()) this.mark("err"); } finally { if (t === this.tok) this.busy = false; }
  },
  play(len) {
    const p = this.p, q = this.G.S.q; if (!p || this.primed !== q?.id) { if (q) this.prime(q).then(() => this.primed === q.id && this.play(len)); return; }
    clearInterval(this.iv); this.peek(false); const from = this.at - this.pre; p.seekTo(from, true); p.unMute(); p.setVolume(this.pre ? 0 : 100); p.playVideo(); this.on = true; document.body.classList.add("playing"); const t0 = Date.now(); let seen = !this.pre;
    this.iv = setInterval(() => { const c = p.getCurrentTime(); if (!seen && c >= this.at && c < this.at + len) { seen = true; p.setVolume(100); this.peek(true); } if (p.getCurrentTime() >= this.at + len - .06 && p.getPlayerState() === 1 || Date.now() - t0 > (len + this.pre) * 1000 + 6000) this.stop(); }, 30);
  },
  // trailers run unseen for a few seconds first, so YouTube's own title bar has faded before anyone can read it
  peek(on) { this.peeking = on; this.box.classList.toggle("show", on); if (on) this.place(); },
  stop() { clearInterval(this.iv); document.body.classList.remove("playing"); if (this.peeking) this.peek(false); if (this.on) { this.on = false; try { this.p.pauseVideo(); } catch (e) {} } },
  sync(S) { // show the video only once the round is over
    const show = isClip(S.q) && (S.q.type === "song" || S.set.trailer) && S.phase === "reveal" && this.primed === S.q.id;
    if (show || !isClip(S.q) || !["open", "typing", "pick", "decide"].includes(S.phase)) this.peeking = false; // a peek never outlives its round
    if (show && !this.shown) { this.shown = true; clearInterval(this.iv); this.on = false; document.body.classList.remove("playing"); this.p.unMute(); this.p.setVolume(80); this.p.seekTo(this.at, true); this.p.playVideo(); clearTimeout(this.rv); if (S.q.type === "movie") this.rv = setTimeout(() => { if (this.shown) this.p.pauseVideo(); }, 15000); }
    if (!show && this.shown) { this.shown = false; clearTimeout(this.rv); if (!isClip(S.q) || S.phase !== "ready") try { this.p.pauseVideo(); } catch (e) {} }
    if (!isClip(S.q) && this.on) this.stop(); if (isClip(S.q) && this.on && ["called", "answering"].includes(S.phase)) this.stop(); if (!isClip(S.q) && (this.primed || this.busy)) { this.tok++; this.primed = null; this.busy = false; try { this.p?.pauseVideo(); } catch (e) {} }
    this.box.classList.toggle("show", show || !!this.peeking); this.place();
  },
  place() { const s = $("#ytslot"); if (!s || !(this.shown || this.peeking)) return; const r = s.getBoundingClientRect(), b = app.getBoundingClientRect(); Object.assign(this.box.style, { left: r.left - b.left + "px", top: r.top - b.top + "px", width: r.width + "px", height: r.height + "px" }); }
};

// ---------- TV screens ----------
const EQ = `<div class="eq" aria-hidden="true">${"<i></i>".repeat(15)}</div>`;
function typeFeed(g, s, P) { const wrong = g.log.filter((e) => !e.ok).slice(-6).reverse(); return `${g.teams ? `<div class="tstat">${s.teams.map((t, i) => `<div style="--team:${TEAMC[i]}" class="${g.solved.includes(i) ? "ok" : ""}"><b>${esc(t.name)}</b><span>${g.solved.includes(i) ? "Got it" : (() => { const n = g.log.filter((e) => e.team === i).length; return n === 1 ? "1 guess" : n + " guesses"; })()}</span></div>`).join("")}</div>` : `<div class="feed">${wrong.map((e) => `<p class="${e.near ? "near" : ""}"><b>${esc(P(e.pid)?.name)}</b>${esc(e.text)}${e.near ? "<i>So close</i>" : ""}</p>`).join("")}</div>`}`; }
function modeTV(G, V) { // html for the stage, or null to use the normal screens
  const s = G.S, g = s.g, q = s.q, P = (id) => G.P(id), who = (id, c = "big") => { const p = P(id); return p ? `<div class="vsp">${ava(p.av, c)}<b>${esc(p.name)}</b>${s.set.teams ? `<i style="color:${TEAMC[p.team]}">${esc(s.teams[p.team].name)}</i>` : ""}</div>` : ""; };
  const votes = () => { const c = V.clip; return `<p class="votes">Want a longer clip? <b>${c.votes.length} of ${c.need}</b> ${c.need === 1 ? "vote" : "votes"} on your phones</p>`; }, songHead = (t) => `<div class="songb">${EQ}<h1>${t}</h1></div>`;
  if (s.phase === "feud" || s.phase === "wheel") return showTV(G, V);
  if (s.phase === "board" || (s.phase === "idle" && G.boardOn())) return boardHTML(G);
  if (s.phase === "idle" && s.mode !== "quiz") return `<div class="mid title"><h1>${MODES[s.mode][0]}</h1><p>${MODES[s.mode][1]}</p></div>`;
  if (q?.type === "word") {
    if (s.phase === "ready") return `<div class="mid"><p class="kind">Song association<b>${q.pts} points</b></p>${s.only ? `<div class="vs">${s.only.map((id) => who(id, "huge")).join('<em>vs</em>')}</div>` : "<h1>Everyone, get ready</h1>"}<p>Buzz, then sing a song with the word in it</p></div>`;
    if (s.phase === "open") return `<div class="mid"><p class="kind">${LEVELS[levelOf(q.pts)]}<b>${q.pts} points</b></p><h1 class="word" style="${fit(q.prompt, 84, 14)}">${esc(q.prompt)}</h1>${s.only ? `<div class="vs sm">${s.only.filter((id) => !s.out.includes(id)).map((id) => who(id)).join("")}</div>` : ""}<p class="status go">Buzz and sing</p></div>`;
    if (s.phase === "answering") { const c = P(s.cur); return `<div class="ans"><div class="who">${ava(c.av, "big")}<h1 style="${fit(c.name, 46, 6)}">${esc(c.name)}</h1></div><div class="clock ${s.up ? "up" : ""}"><b data-clock>${s.up ? "0" : ""}</b><span>${s.up ? "Time's up" : s.hold != null ? "Paused" : "seconds"}</span></div><div class="bar"><i data-bar></i></div><h1 class="word wide" style="${fit(q.prompt, 84, 9)}">${esc(q.prompt)}</h1></div>`; }
  }
  if (q?.type === "word" && s.phase === "reveal") { const l = s.last, p = l && P(l.id); return p && l.ok ? `<div class="mid cong"><p class="kind">Congratulations</p>${ava(p.av, "huge")}<h1 style="${fit(p.name, 84, 9)}">${esc(p.name)}!</h1><p class="big_">${CHEERS[s.rid % CHEERS.length]}</p><p class="delta yes"><b>${l.d ? signed(l.d) : "Correct"}</b></p></div>` : `<div class="mid"><h1>Nobody got that one</h1><p>Shake it off. Another word is coming</p></div>`; }
  if (q?.type === "movie") {
    const hint = V.clip ? `<div class="mhint"><div id="ytslot"><span>${V.clip.st === "ok" ? "?" : V.clip.st === "load" ? "..." : "No trailer"}</span></div>${V.clip.st === "ok" ? `<p class="votes">Need a peek? <b>${V.clip.votes.length} of ${V.clip.need}</b> ${V.clip.need === 1 ? "vote" : "votes"} on your phones</p>` : ""}</div>` : "", clue = `<div class="q"><div><p class="kind">Guess that Christmas movie<b>${q.pts} points</b></p><h1 class="${q.prompt.length > 90 ? "long" : ""}">${esc(q.prompt)}</h1></div></div>`, top = `<div class="mrow ${hint ? "" : "solo"}">${clue}${hint}</div>`;
    if (s.phase === "ready") return `<div class="mid title">${`<img class="reel" src="${spriteURL("star")}" alt="">`}<h1>Guess that Christmas movie</h1><p>${{ pick: "Four choices. Fast fingers score more", buzz: "Buzz in and say it out loud", type: "Type it first to win", teams: "Work it out with your team" }[s.set.movieStyle]}</p></div>`;
    if (s.phase === "open") return `${top}<p class="status go">Buzz if you know it</p>`;
    if (s.phase === "pick") return `${top}<div class="opts">${g.opts.map((o, i) => `<div class="o${i}">${esc(o)}</div>`).join("")}</div><div class="pkb"><b data-gclock></b><div class="bar"><i data-gbar></i></div><span>${Object.keys(g.picks).length} of ${s.players.filter((p) => p.on).length} in</span></div>`;
    if (s.phase === "typing") return `${top}${typeFeed(g, s, P)}`;
    if (s.phase === "reveal") { const l = s.last, p = l && P(l.id), m = q.meme, right = g?.picks ? s.players.filter((x) => g.picks[x.id]?.i === g.ans) : [], vid = isClip(q) && s.set.trailer && V.clip?.st !== "err";
      return `<div class="movrev ${vid ? "" : "solo"}">${vid ? `<div id="ytslot"></div>` : ""}<div class="mvt"><h1 class="answer ${q.title.length > 18 ? "long" : ""}">${esc(q.title)}</h1>${p && l.ok ? `<p class="delta yes">${ava(p.av, "big")}<span>${l.team ? esc(s.teams[p.team].name) : esc(p.name)}</span><b>${signed(l.d)}</b></p>` : `<p class="kind">Nobody got it</p>`}${right.length > 1 ? `<p class="also">Also right: ${right.filter((x) => x.id !== l?.id).map((x) => esc(x.name)).join(", ")}</p>` : ""}</div>${q.pic ? `<div class="meme"><img id="mpic" alt=""></div>` : m ? `<div class="meme"><b>${esc(m[1])}</b><img src="${spriteURL(m[0])}" alt=""><b>${esc(m[2])}</b></div>` : ""}</div>`; }
  }
  if (q?.type === "song") {
    if (s.phase === "ready") return `${songHead(s.q.prompt)}<p class="status wait">${V.clip.st === "ok" ? "Listen closely" : V.clip.st === "err" ? "This one won't play" : "Finding the record"}</p>`;
    if (s.phase === "open") return `${songHead(s.q.prompt)}<p class="status go">Buzz if you know it</p>${votes()}`;
    if (s.phase === "typing") { return `${songHead(g.teams ? "Work it out with your team" : "Type it first to win")}${votes()}${typeFeed(g, s, P)}`; }
    if (s.phase === "reveal") { const l = s.last, p = l && P(l.id); return `<div class="songrev"><div id="ytslot"></div><div>${p && l.ok ? `<p class="delta yes">${ava(p.av, "big")}<span>${l.team ? esc(s.teams[p.team].name) : esc(p.name)}</span><b>${signed(l.d)}</b></p>` : `<p class="kind">Nobody got it</p>`}<h1 class="answer ${q.title.length > 26 ? "long" : ""}">${esc(q.title)}</h1><p>${esc(q.by || "")}</p></div></div>`; }
  }
  if (s.phase === "seat" && g) {
    const p = P(g.pid); if (!p) return ""; const tot = g.log.reduce((a, x) => a + x.d, 0), w = g.list[Math.max(0, g.i)], last = g.log[g.log.length - 1];
    const dots = `<div class="dots">${g.list.map((_, i) => `<i class="${g.log[i] ? g.log[i].skip ? "sk" : g.log[i].ok ? "y" : "n" : i === g.i ? "c" : ""}"></i>`).join("")}</div>`, head = `<div class="seath"><div class="who">${ava(p.av)}<b>${esc(p.name)}</b></div>${dots}<b class="tot">${num(tot)}</b></div>`;
    if (g.step === "intro") return `<div class="mid">${ava(p.av, "huge")}<h1 style="${fit(p.name, 80, 8)}">${esc(p.name)}</h1><p>${g.list.length} words, one after another. Buzz when you have a song, then you get ${s.set.startSecs} seconds to start singing. Faster is worth more.</p></div>`;
    if (g.step === "find") return `${head}<h1 class="word" style="${fit(w.w, 84, 13)}">${esc(w.w)}</h1><p class="worth">Worth <b data-worth></b></p><div class="bar wide"><i data-gbar></i></div>`;
    if (g.step === "sing") return `${head}<h1 class="word" style="${fit(w.w, 84, 10)}">${esc(w.w)}</h1><p class="status go">${g.up ? "Did they make it?" : `Sing <b data-gclock></b>`}</p><p class="worth">Worth <b>${g.worth}</b></p>`;
    if (g.step === "res") return `${head}<h1 class="word" style="${fit(w.w, 84, 8)}">${esc(w.w)}</h1><p class="delta ${last.ok ? "yes" : "no"}"><b>${last.skip ? "Skipped" : last.d ? signed(last.d) : last.ok ? "Correct" : "Missed"}</b></p>`;
    return `<div class="mid">${ava(p.av, "huge")}<h1>${esc(p.name)}: ${num(tot)}</h1><div class="wl">${g.log.map((x) => `<span class="${x.skip ? "" : x.ok ? "y" : "n"}">${esc(x.w)}<b>${x.skip ? "-" : signed(x.d)}</b></span>`).join("")}</div></div>`;
  }
  const chip = (id, on, l) => { const p = P(id); return `<span class="${on ? "in" : ""}">${p ? ava(p.av) : ""}<b>${esc(p?.name || "Left")}</b><i>${on ? "Ready" : l}</i></span>`; };
  if (s.phase === "write" && g) return `<div class="part"><div class="q"><div><p class="kind">Do you know your partner?<b data-gclock></b></p><h1 class="${g.q.length > 70 ? "long" : ""}">${esc(g.q)}</h1></div></div><div class="prs">${g.pairs.map((r) => `<div>${chip(r.g, r.gt, "Guessing").replace("<span", '<span data-r="g"')}${chip(r.a, r.at, "Answering").replace("<span", '<span data-r="a"')}</div>`).join("")}</div></div>`;
  if (s.phase === "review" && g) {
    const r = g.pairs[g.i]; if (!r) return `<div class="part"><p class="kind">${esc(g.q)}</p><div class="rl">${g.pairs.map((x) => `<p class="${x.r ? "y" : "n"}"><b>${esc(P(x.g)?.name)} and ${esc(P(x.a)?.name)}</b><span>${esc(x.gt || "No guess")}</span><span>${esc(x.at || "No answer")}</span><em>${x.r ? "+" + s.set.partPts : "Miss"}</em></p>`).join("")}</div></div>`;
    const side = (id, t, l, d) => { const p = P(id); return `<div class="side ${g.shown && r.r === null ? "flip" : ""}" style="--d:${d}s"><div class="who">${p ? ava(p.av, "big") : ""}<div><b>${esc(p?.name || "Left")}</b><i>${l}</i></div></div><h1 class="${t.length > 24 ? "long" : ""}">${g.shown ? esc(t || "Nothing written") : "?"}</h1></div>`; };
    return `<div class="part"><p class="kind">${esc(g.q)}</p><div class="sides">${side(r.g, r.gt, "guessed", 0)}${side(r.a, r.at, "said", 1.1)}</div>${r.r === null ? "" : `<p class="status ${r.r ? "yes" : "nope"}">${r.r ? "Match! +" + s.set.partPts : "Not a match"}</p>`}</div>`;
  }
  return null;
}
function modeTVTick(G) { const s = G.S, g = s.g; if (s.phase === "board") syncBoard(G); syncShow(G); if (!g) return; const n = Date.now(), set = (q, t) => { const e = $(q); if (e && e.textContent !== t) e.textContent = t; };
  if (s.phase === "seat") { if (g.step === "find") { set("[data-worth]", String(G.seatWorth(n))); const b = $("[data-gbar]"); if (b) b.style.width = clamp((g.end - n) / g.tot * 100, 0, 100) + "%"; } if (g.step === "sing") set("[data-gclock]", String(Math.max(0, Math.ceil((g.end - n) / 1000)))); }
  if (s.phase === "pick") { set("[data-gclock]", String(Math.max(0, Math.ceil((g.end - n) / 1000)))); const b = $("[data-gbar]"); if (b) b.style.width = clamp((g.end - n) / g.tot * 100, 0, 100) + "%"; }
  if (s.phase === "write") set("[data-gclock]", Math.max(0, Math.ceil((g.end - n) / 1000)) + " seconds"); }
// what should be playing in the background right now
function tuneFor(S) {
  if (!S.set.music) return null; const p = S.phase, t = S.q?.type;
  if (p === "final" || p === "board") return "carols"; if (p === "feud") return ["face", "fans", "steal"].includes(S.g?.step) ? "tense" : "groove"; if (p === "wheel") return S.g?.step === "won" ? "carols" : "groove"; if (t === "movie") return p === "reveal" ? (isClip(S.q) && S.set.trailer ? null : "carols") : S.clip?.len ? null : p === "pick" || p === "open" || p === "typing" || p === "ready" ? "groove" : null; if (S.mode === "song" || t === "song") return p === "lobby" ? "carols" : p === "idle" ? "groove" : null;
  if (p === "lobby" || p === "idle") return S.mode === "partner" && p === "idle" ? "calm" : "carols"; if (p === "write" || p === "review") return "calm";
  if (p === "seat") return S.g?.step === "find" ? "tense" : S.g?.step === "sing" || S.g?.step === "res" ? null : "groove";
  if (p === "open" || p === "ready") return t === "word" && p === "open" ? "tense" : "groove"; if (p === "reveal") return "carols"; return null;
}

// ---------- player phones ----------
const phoneKind = (V) => V.fd || V.wh ? showKind(V) || "bz" : V.phase === "pick" ? "pick" : V.phase === "board" && V.b?.turn?.step === "gift" && V.players.find((p) => p.id === V.you)?.team === V.b.turn.t ? "gift" : V.phase === "typing" && !(V.typ.teams && V.typ.solved.includes(V.players.find((p) => p.id === V.you)?.team)) ? "type" : V.phase === "write" && V.mine?.role ? "write" : "bz";
function phoneExtra(V, me) { // under the buzzer: vote for a longer clip, or dance while there's nothing to do
  if (DANCE.includes(V.phase) && !(V.phase === "board" && V.b?.turn?.t === me.team && ["roll", "gift", "xroll"].includes(V.b.turn.step))) return `<button class="btn dbtn" data-a="dance">Dance on the TV</button>`;
  if (!V.clip || !["open", "typing", "pick"].includes(V.phase) || V.clip.st !== "ok" || (V.phase === "open" && me.lock) || (V.phase === "pick" && V.mine?.pick != null)) return ""; const v = V.clip.votes.includes(me.id);
  return `<button class="btn ${v ? "on" : ""}" data-a="vote" ${v ? "disabled" : ""}>${v ? "Voted" : V.q?.type === "movie" ? "Vote to show a peek of the movie" : "Vote to play more of it"} (${V.clip.votes.length} of ${V.clip.need})</button>`;
}
function phoneForm(kind, V) {
  const sf = showForm(kind, V); if (sf) return sf;
  if (kind === "pick") return `<div class="pkf"><div id="tl" class="pko"></div></div>`;
  if (kind === "gift") return `<div class="pkf"><div class="gifts ph_">${[0, 1, 2].map((i) => `<button data-a="gift" data-i="${i}" class="g${i}" aria-label="Gift ${i + 1}"><img src="${spriteURL("gift")}" alt=""><b>${i + 1}</b></button>`).join("")}</div><div id="tl"></div></div>`;
  if (kind === "type") return `<form class="typef" id="tf"><label for="ti">${V.q?.type === "movie" ? "Name of the movie" : "Name of the song"}</label><input id="ti" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="send" placeholder="Close spelling counts"><button class="btn red xl">Send guess</button></form><div id="tl" class="tl"></div>`;
  const a = V.mine.role === "a", r = V.part.pairs.find((x) => x.g === V.you), n = esc(V.players.find((x) => x.id === r?.a)?.name || "my partner"); return `<form class="typef ${a ? "ra" : "rg"}" id="tf"><label for="ti">${a ? "My own answer" : `I think ${n} will say`}</label><input id="ti" maxlength="100" autocomplete="off" enterkeyhint="send" value="${esc(V.mine.text)}"><button class="btn red xl">${a ? "Lock in my answer" : "Lock in my guess"}</button></form><div id="tl" class="tl"></div>`;
}
function phoneLog(kind, V) {
  if (V.fd || V.wh) return showLog(kind, V);
  if (kind === "pick") return V.pk.opts.map((o, i) => `<button data-a="pk4" data-i="${i}" class="o${i} ${V.mine?.pick === i ? "on" : V.mine?.pick != null ? "dim" : ""}" ${V.mine?.pick != null ? "disabled" : ""}>${esc(o)}</button>`).join("");
  if (kind === "gift") return "";
  if (kind === "write") return V.mine.text ? `<p class="ok">Locked in: ${esc(V.mine.text)}</p><p class="fine">You can still change it until everyone is in.</p>` : "";
  return (V.mine?.log || []).slice().reverse().map((e) => `<p class="${e.ok ? "ok" : e.near ? "near" : ""}">${V.typ.teams ? `<b>${esc(V.players.find((p) => p.id === e.pid)?.name)}</b>` : ""}${esc(e.text)}<i>${e.ok ? "Yes!" : e.near ? "So close" : "Nope"}</i></p>`).join("");
}

// ---------- host controls ----------
const CHEERS = ["Somebody call a record label!", "That one goes straight to number one!", "Sing it again for the people in the back!", "The choir just called. They need you!", "Give that person a microphone!", "The crowd goes wild!", "Mariah is shaking!", "Save some talent for the rest of us!"];
function hostFilter(g, V, what) { // which songs or movies can come up
  const f = V.flt[g], c = V.fc[g], on = f.pick.length + f.sea.length + f.era.length + f.kind.length + f.lv.length, chips = (k, o) => `<div class="chips">${o.map(([v, l]) => `<button data-a="flt" data-k="${g}" data-f="${k}" data-v="${v}" class="${f[k].includes(v) ? "on" : ""}" aria-pressed="${f[k].includes(v)}">${l}</button>`).join("")}</div>`;
  return `<p class="lab">Who should be able to get it?</p><div class="seg">${FWHO.map(([v, l]) => `<button data-a="flt" data-k="${g}" data-f="who" data-v="${v}" class="${f.who === v ? "on" : ""}">${l}</button>`).join("")}</div>
  <details class="box"><summary>Filters: favorites, eras, types and difficulty${on ? ` (${on} on)` : ""}</summary><p class="fine">Pick as many as you want. Nothing picked means all of them.</p><p class="lab">Favorites</p>${chips("pick", FLT[g].pick)}${FLT[g].sea ? `<p class="lab">Christmas or not</p>${chips("sea", FLT[g].sea)}` : ""}<p class="lab">Era</p>${chips("era", FLT[g].era)}<p class="lab">Type</p>${chips("kind", FLT[g].kind)}<p class="lab">How hard</p>${chips("lv", FLV)}</details>
  <p class="fcount ${c.n ? "" : "none"}"><b>${c.n} of ${c.all}</b> ${what} match${c.n === 1 ? "es" : ""}${c.n ? `, ${c.left} not played yet` : ". Pick fewer filters"}</p>${on || f.who ? `<button class="btn" data-a="flt" data-k="${g}" data-f="clear">Use all ${what}</button>` : ""}`;
}
const kb = (k) => `<kbd>${k}</kbd>`;
function hostModePanel(V, H) { // between rounds
  const s = V.set, n = V.nx, step = H.step, seg = (k, o) => `<div class="seg">${o.map(([v, l]) => `<button data-a="opt" data-k="${k}" data-v="${v}" class="${String(s[k]) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`, row = (l, k, by, u = "") => `<div class="stk"><span>${l}</span>${step(k, s[k] + u, by)}</div>`, on = V.players.filter((p) => p.on), nm = (id) => esc(V.players.find((p) => p.id === id)?.name || "Nobody yet");
  if (V.mode === "assoc") {
    const w = n.words, lv = `<p class="lab">Word difficulty</p>${seg("level", LEVELS.map((l, i) => [i, l]))}`, st = `<p class="lab">How to play</p>${seg("assocStyle", [["teams", "Teams"], ["seat", "Hot seat"], ["free", "Everyone"]])}`;
    if (s.assocStyle === "seat") { const nxt = on.find((p) => !V.sat.includes(p.id)) || on[0]; return `${st}${nxt ? `<button class="btn go xl" data-a="seat" data-id="${nxt.id}" data-key=" ">Start ${esc(nxt.name)}'s ${s.setN} words${kb("Space")}</button>` : `<p class="hs">Waiting for players</p>`}<p class="fine">Or pick someone:</p><div class="chips">${on.map((p) => `<button data-a="seat" data-id="${p.id}" class="${V.sat.includes(p.id) ? "dim" : ""}">${esc(p.name)}</button>`).join("")}</div><details class="box"><summary>Hot seat settings</summary>${lv}<p class="fine">Mixed starts easy and gets harder.</p>${row("Words in a set", "setN", 1)}${row("Seconds to find a song", "findSecs", 1)}${row("Seconds to start singing", "startSecs", 1)}${row("A miss costs", "missPts", 10)}</details>`; }
    const reps = V.reps.map((id, i) => id ? `<div class="stk"><span><b style="color:${TEAMC[i]}">${esc(V.teams[i].name)}</b> ${nm(id)}</span><button class="mini" data-a="swap" data-i="${i}">Swap</button></div>` : "").join("");
    return `${st}${s.assocStyle === "teams" ? (V.reps.filter(Boolean).length > 1 ? `<div class="box"><h2>Singing next</h2>${reps}</div>` : `<p class="warn">You need players on at least two teams. Move people in the Players tab.</p>`) : ""}${w ? `<div class="hq"><p class="kind">${LEVELS[levelOf(w.pts)]}<b>${w.pts} points</b></p><p class="hp">${esc(w.w)}</p>${w.eg ? `<p class="fine">One that works: ${esc(w.eg)}</p>` : ""}</div><div class="row"><button class="btn go xl" data-a="word" data-key=" ">Set up this word${kb("Space")}</button><button class="btn" data-a="reroll" data-k="words" data-key="d">Different word${kb("D")}</button></div>` : `<p class="hs">No words at this level</p>`}<details class="box"><summary>Song association settings</summary>${lv}${row("Seconds to sing", "assocSecs", 1)}<p class="fine">A miss costs the word's points. Settings has "Wrong answers cost half".</p></details>`;
  }
  if (V.mode === "song") { const x = n.songs; return `<p class="lab">How to play</p>${seg("songStyle", [["buzz", "Buzz in"], ["type", "Type it"], ["teams", "Team typing"]])}<p class="fine">${{ buzz: "First to buzz answers out loud. Wrong answers lose points.", type: "Everyone types. First correct title wins, and close spelling counts.", teams: "Teammates see each other's guesses. One right answer scores for the team." }[s.songStyle]}</p>${hostFilter("songs", V, "songs")}${x ? `<div class="hq"><p class="kind">Up next<b>${s.songPts} points</b></p><p class="hp">${esc(x.title)}</p><p class="fine">${esc(x.by || "")}</p></div><div class="row"><button class="btn go xl" data-a="song" data-key=" ">Load this song${kb("Space")}</button><button class="btn" data-a="reroll" data-k="songs" data-key="d">Different song${kb("D")}</button></div>` : `<p class="hs">No songs to play</p>`}<details class="box"><summary>Song game settings</summary>${row("First clip, seconds", "clip", 1)}${row("Each vote adds, seconds", "more", 1)}${row("Votes needed", "votePct", 10, "%")}${row("Points", "songPts", 50)}${row("Seconds to answer after a buzz", "songSecs", 1)}${H.tog("firstTeam", "Team typing ends at the first right answer", "Off: every team that gets it scores")}</details>`; }
  if (V.mode === "feud" || V.mode === "wheel") return hostShowPanel(V, H, seg, row);
  if (V.mode === "movie") { const x = n.movies; return `<p class="lab">How to play</p>${seg("movieStyle", [["pick", "Pick one"], ["buzz", "Buzz in"], ["type", "Type it"], ["teams", "Team typing"]])}<p class="fine">${{ pick: "Four choices on every phone. Everyone who's right scores, and faster scores more.", buzz: "First to buzz answers out loud. Wrong answers lose points.", type: "Everyone types. First correct title wins, and close spelling counts.", teams: "Teammates see each other's guesses. One right answer scores for the team." }[s.movieStyle]}</p>
    <p class="lab">Clues</p><div class="seg"><button data-a="set" data-k="peek" class="${s.peek ? "" : "on"}" ${s.peek ? "" : "disabled"}>Words only</button><button data-a="set" data-k="peek" class="${s.peek ? "on" : ""}" ${s.peek ? "disabled" : ""}>Words and trailer peeks</button></div>${s.peek ? `<p class="fine">${x && !x.pk ? "The next movie has no trailer, so it will be words only." : "Newer additions have no trailer and play as words only."}</p>` : ""}
    ${hostFilter("movies", V, "movies")}
    ${x ? `<div class="hq"><p class="kind">Up next<b>${s.moviePts} points</b></p><p class="ha">${esc(x.title)}</p><p class="fine">${esc(x.q)}</p></div><div class="row"><button class="btn go xl" data-a="movie" data-key=" ">Set up this movie${kb("Space")}</button><button class="btn" data-a="reroll" data-k="movies" data-key="d">Different movie${kb("D")}</button></div>` : `<p class="hs">No movies to play</p>`}<details class="box"><summary>Movie game settings</summary>${H.tog("trailer", "Play the trailer after the answer", "15 seconds of it. Off: just the title and the meme")}${row("Seconds to pick", "movieSecs", 5)}${row("Seconds to answer after a buzz", "movieAns", 1)}${row("Points", "moviePts", 50)}${row("Each peek adds, seconds", "more", 1)}${row("Votes needed", "votePct", 10, "%")}${H.tog("firstTeam", "Team typing ends at the first right answer", "Off: every team that gets it scores")}</details>`; }
  const used = V.pairs.flat(), left = V.players.filter((p) => !used.includes(p.id)), x = n.partner;
  return `<div class="box"><h2>Pairs</h2>${V.pairs.map((p, i) => `<div class="stk"><span>${nm(p[0])} and ${nm(p[1])}</span><button class="mini" data-a="unpair" data-i="${i}">Split</button></div>`).join("") || `<p class="fine">Tap two people to pair them.</p>`}${left.length ? `<div class="chips">${left.map((p) => `<button data-a="pk" data-id="${p.id}" class="${H.pk === p.id ? "on" : ""}">${esc(p.name)}</button>`).join("")}</div>` : ""}${left.length > 1 ? `<button class="btn" data-a="shuffle">Pair everyone left at random</button>` : ""}</div>
  ${V.pairs.length && x ? `<div class="hq"><p class="kind">Up next<b>${s.partPts} points each</b></p><p class="hp">${esc(x.q)}</p></div><div class="row"><button class="btn go xl" data-a="ask" data-key=" ">Ask this${kb("Space")}</button><button class="btn" data-a="reroll" data-k="partner" data-key="d">Different question${kb("D")}</button></div><div class="box"><h2>Ask your own</h2><input id="pq" maxlength="200" placeholder="What's your favorite...?" value="${esc(H.draft.pq || "")}" aria-label="Your own question"><button class="btn gold" data-a="askown">Ask it</button></div>` : ""}<details class="box"><summary>Partner game settings</summary>${row("Seconds to write", "partSecs", 15)}${row("Points for a match", "partPts", 50)}<p class="fine">Partners swap roles every question.</p></details>`;
}
function hostGuesses(V, nm) { return `<div class="box"><h2>Guesses</h2>${V.typ.log.slice().reverse().map((e) => `<div class="stk gs"><span><b>${nm(e.pid)}</b> ${esc(e.text)}</span>${e.ok ? "<i>Right</i>" : `<button class="mini" data-a="gok" data-n="${e.n}">Accept</button>`}</div>`).join("") || `<p class="fine">None yet. Close answers are accepted by themselves. Tap Accept if the game is too strict.</p>`}</div>`; }
function hostModeLive(V, H) { // during a round; null means the normal buzzer controls
  const nm = (id) => esc(V.players.find((p) => p.id === id)?.name || "Someone"), z = V.seat, stop = (t) => `<button class="btn" data-a="sstop">${t}</button>`;
  if (z) { const body = `<div class="hc">${ava(V.players.find((p) => p.id === z.pid)?.av || 0)}<b>${nm(z.pid)}</b><span class="t">${z.i + 1 > 0 ? `${z.i + 1}/${z.n}` : ""}</span></div>`;
    if (z.step === "done") return `${body}<p class="hs">Set finished: ${num(z.log.reduce((a, x) => a + x.d, 0))} points</p><button class="btn go xl" data-a="sstop" data-key=" ">Next person${kb("Space")}</button>`;
    return `${body}<div class="hq"><p class="kind">${z.w ? LEVELS[levelOf(z.pts)] : "Get ready"}${z.step === "sing" ? `<b>Worth ${z.worth}</b>` : ""}</p><p class="hp">${esc(z.w) || "The first word is coming"}</p>${z.eg ? `<p class="fine">One that works: ${esc(z.eg)}</p>` : ""}</div>${z.step === "find" ? `<p class="hs">Waiting for the buzz: <span data-hclock></span></p>` : z.step === "sing" ? `<p class="hs">${z.up ? "Time's up. Did they start in time?" : `Start singing in <span data-hclock></span>`}</p>` : ""}<button class="btn go xl" data-a="syes" data-key="y" ${z.step === "sing" ? "" : "disabled"}>They got it${kb("Y")}</button><button class="btn red xl" data-a="sno" data-key="n" ${z.step === "sing" || z.step === "find" ? "" : "disabled"}>Missed it ${signed(-V.set.missPts)}${kb("N")}</button><div class="row"><button class="btn" data-a="sskip" ${z.step === "sing" || z.step === "find" ? "" : "disabled"}>Skip word</button>${stop("Stop this set")}</div>`; }
  const bl = hostBoardLive(V) ?? hostShowLive(V, nm); if (bl !== null) return bl;
  if (V.q?.type === "movie" && ["ready", "open", "typing", "pick"].includes(V.phase)) { const c = V.clip, q = V.q, head = `<div class="hq"><p class="kind">Christmas movie<b>${q.pts} points</b></p><p class="ha">${esc(q.answer)}</p><p class="fine">${esc(q.prompt)}</p></div>`, peek = !c ? "" : c.st === "ok" ? `<button class="btn" data-a="longer" data-key="m">${c.len >= 6 ? "Show the peek again" : c.len ? "Show a longer peek" : "Show a peek of the trailer"}${kb("M")}</button><p class="fine">${c.votes.length} of ${c.need} votes for a peek.</p>` : c.st === "load" ? `<p class="fine">Loading the trailer. You can start without it.</p>` : `<p class="fine">The trailer won't load, so this one is words only.</p>`;
    if (V.phase === "ready") return `${head}<button class="btn go xl" data-a="mgo" data-key=" ">Show the clue${kb("Space")}</button><button class="btn" data-a="cancel">Pick another movie</button>${peek && c.st !== "ok" ? peek : ""}`;
    return `${head}${V.phase === "pick" ? `<p class="hs">${V.pk.n} of ${V.players.filter((p) => p.on).length} have picked</p>` : V.phase === "open" ? `<p class="hs">Waiting for a buzz</p>` : ""}${peek}${V.phase === "typing" ? hostGuesses(V, nm) : ""}<button class="btn" data-a="${V.phase === "pick" ? "pkend" : "end"}" data-key="e">${V.phase === "pick" ? "Stop and show the answer" : "Nobody knows, show the answer"}${kb("E")}</button>`; }
  const c = V.clip, q = V.q, song = c && `<div class="hq"><p class="kind">Christmas song<b>${q.pts} points</b></p><p class="ha">${esc(q.answer)}</p></div>`, more = c && `<div class="row"><button class="btn" data-a="clip" data-key="c">Play the clip again${kb("C")}</button><button class="btn" data-a="longer" data-key="m">Play ${V.set.more} more seconds${kb("M")}</button></div><p class="fine">Clip is ${c.len} seconds. ${c.votes.length} of ${c.need} votes for more.</p>`;
  if (c && V.phase === "ready") return `${song}${c.st === "err" ? `<p class="warn">This video won't play here. Pick another song.</p>` : c.st === "hid" ? `<p class="warn">Your browser paused the game window because it's covered. Bring it to the front for a moment and the song will load by itself.</p>` : `<button class="btn go xl" data-a="clip" data-key=" " ${c.st === "ok" ? "" : "disabled"}>${c.st === "ok" ? "Play the clip" + kb("Space") : "Loading the song"}</button>`}<div class="row"><button class="btn" data-a="spot" ${c.st === "ok" ? "" : "disabled"}>Use a different part</button><button class="btn" data-a="cancel">Pick another song</button></div>`;
  if (c && V.phase === "open") return `${song}<p class="hs">Waiting for a buzz</p>${more}<button class="btn" data-a="end" data-key="e">Nobody knows, show the song${kb("E")}</button>`;
  if (V.phase === "typing") return `${song}${more}${hostGuesses(V, nm)}<button class="btn" data-a="end" data-key="e">Nobody knows, show the song${kb("E")}</button>`;
  const g = V.part; if (g && V.phase === "write") return `<div class="hq"><p class="kind">Partners are writing<b data-hclock></b></p><p class="hp">${esc(g.q)}</p></div><div class="box">${g.pairs.map((r) => `<div class="stk"><span>${nm(r.g)} ${r.gin ? "is in" : "is guessing"}</span><span>${nm(r.a)} ${r.ain ? "is in" : "is answering"}</span></div>`).join("")}</div><button class="btn gold xl" data-a="close" data-key=" ">Stop writing and reveal${kb("Space")}</button>${stop("Cancel this question")}`;
  if (g && V.phase === "review") { const r = g.pairs[g.i]; if (!r) return `${stop("Done, next question").replace('class="btn"', 'class="btn go xl" data-key=" "')}`;
    return `<div class="hq"><p class="fine">${esc(g.q)}</p><p class="ha"><span>${nm(r.g)} guessed</span>${esc(r.gt || "Nothing written")}</p><p class="ha"><span>${nm(r.a)} said</span>${esc(r.at || "Nothing written")}</p></div>${!g.shown ? `<button class="btn go xl" data-a="show" data-key=" ">Reveal on the TV${kb("Space")}</button>` : r.r === null ? `<button class="btn go xl" data-a="pyes" data-key="y">Match +${V.set.partPts}${kb("Y")}</button><button class="btn red xl" data-a="pno" data-key="n">Not a match${kb("N")}</button>` : `<p class="hs">${r.r ? "Match" : "Not a match"}</p>`}<p class="fine">Pair ${g.i + 1} of ${g.pairs.length}</p>${stop("Stop here")}`; }
  return null;
}
function hostLists(k, L, H) { // the word, song and partner lists
  const f = { words: `<input id="l1" maxlength="30" placeholder="Word" aria-label="Word"><input id="l2" maxlength="80" placeholder="A song that works (optional)" aria-label="A song that works"><input id="l3" type="number" inputmode="numeric" step="50" min="0" value="${esc(H.draft.l3 ?? 200)}" aria-label="Points">`, songs: `<input id="l1" placeholder="YouTube link" aria-label="YouTube link"><input id="l2" maxlength="100" placeholder="Song title" aria-label="Song title"><input id="l3" maxlength="60" placeholder="Artist (optional)" aria-label="Artist">`, movies: `<input id="l1" maxlength="300" placeholder="Clue" aria-label="Clue"><input id="l2" maxlength="80" placeholder="Movie title" aria-label="Movie title"><input id="l3" placeholder="YouTube trailer link (optional)" aria-label="Trailer link">`, feud: `<input id="l1" maxlength="160" placeholder="Question" aria-label="Question"><input id="l2" maxlength="400" placeholder="Answers and points: Tree 40, Lights 25, Star 15" aria-label="Answers and points">`, puzzles: `<input id="l1" maxlength="60" placeholder="Puzzle" aria-label="Puzzle"><input id="l2" maxlength="30" placeholder="Category, like Phrase" aria-label="Category">`, partner: `<input id="l1" maxlength="200" placeholder="For the guesser: What's your partner's...?" aria-label="Question for the guesser"><input id="l2" maxlength="200" placeholder="For the partner: What's your...?" aria-label="Question for the partner">` }[k].replace(/id="(l[12])"/g, (m, i) => `${m} value="${esc(H.draft[i] || "")}"`);
  return `<div class="box"><h2>Add one</h2>${f}<button class="btn gold" data-a="ladd" data-k="${k}">Add it</button></div><ul class="list">${(L[k] || []).map((x) => `<li><button class="lp" data-a="${{ words: "word", songs: "song", movies: "movie", feud: "feud", puzzles: "wheel", partner: "ask" }[k]}" data-id="${x.id}">${k === "words" ? `<span class="kind">${LEVELS[levelOf(x.pts)]}<b>${x.pts}</b></span>${esc(x.w)}<i>${esc(x.eg || "")}</i>` : k === "feud" ? `${esc(x.q)}<i>${x.ans.map((a) => `${esc(a.t)} ${a.p}`).join(", ")}</i>` : k === "puzzles" ? `${esc(x.t)}<i>${esc(x.cat)}</i>` : k === "movies" ? `${esc(x.title)}<i>${esc(x.q)}</i>` : k === "songs" ? `${esc(x.title)}<i>${esc(x.by || "")}</i>` : esc(x.q)}</button>${k === "movies" ? `<label class="mini" for="mp${x.id}">${x.pic ? "Change picture" : "Add picture"}</label><input class="vh mpin" type="file" accept="image/*" id="mp${x.id}" data-id="${x.id}">${x.pic ? `<button class="mini" data-a="mpdel" data-id="${x.id}">Remove picture</button>` : ""}` : ""}<button class="mini" data-a="ldel" data-id="${x.id}">Remove</button></li>`).join("")}</ul><p class="fine">Tap one to use it now.${k === "movies" ? " A picture you add shows with the answer in place of the meme." : ""}</p><button class="btn" data-a="lreset">Bring back removed ones</button>`;
}
