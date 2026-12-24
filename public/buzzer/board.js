// The winter wonderland board. It sits on top of the quiz, song association, song and movie games:
// win a round, roll the die, walk the path, and open a surprise gift at every gift stop.
"use strict";
Object.assign(SPR, {
  sleigh: ["............","..........y.","yy.......yy.","yrr.....rr..",".rrr...rrr..",".rrrrrrrrr..",".RyyyyyyyR..",".rrrrrrrrr..","..rrrrrrr...","..s.....s..s",".sssssssssss","............"],
  snowball: ["............","....ssss....","..sswwwwss..","..swwwwwws..",".swwwwwwwws.",".swwwwwwwss.",".swwwwwwwss.",".swwwwwwsss.","..swwwwsss..","..sssssss...","....ssss....","............"],
  coal: ["............","............","....kkkk....","...kksskkk..","..kkskkkkkk.","..kkkkkkskk.",".kkkskkkkkk.",".kkkkkkkkkkk",".kkskkkkskkk","..kkkkkkkkk.","............","............"],
  lodge: ["......y.....",".....www....","....wwwww...","...wwrrrww..","..wwrrrrrww.",".wwrrrrrrrww","..rryyryyr..","..rryyryyr..","..rrrrrrrr..","..rryyRRrr..","..rryyRRrr..","wwwwwwwwwwww"],
  ice: ["............","...cccccc...","..cwwccccc..",".cwwcccccc..",".cwccccccccc",".ccccccwccc.",".cccccwwccc.","..ccccwcccc.","..cccccccc..","...ccccc....","............","............"],
  cal25: ["..s......s..",".rrrrrrrrrr.",".rrrrrrrrrr.",".wwwwwwwwww.",".wkkkwkkkww.",".wwwkwkwwww.",".wkkkwkkkww.",".wkwwwwwkww.",".wkkkwkkkww.",".wwwwwwwwww.",".wwwwwwwwww.","............"],
  gator: ["...rr.......","..rrrr......",".wrrrrw.....","..gggg......",".gwkggggg...",".gggggggggg.",".ggggggggggg",".gwgwgwgwgg.","..rrrrrrrr..",".gggggggggg.","..gg....gg..","............"],
  craw: ["rr........rr","r.r......r.r","rr........rr",".r..r..r..r.",".rr.rrrr.rr.","..rrkrrkrr..","....rrrr....","..r.RRRR.r..","....rrrr....","..r.RRRR.r..","....rrrr....","...rr..rr..."]
});
const PIECES = ["penguin", "reindeer", "snowman", "ginger"];
const TILES = { gift: ["gift", "Gift stop"], fwd: ["sleigh", "Sleigh ride: ahead 3"], ice: ["ice", "Slippery ice: back 2"], pts: ["cane", "Candy cane: +100"], push: ["snowball", "Snowball fight: rivals back 2"], again: ["star", "Lucky star: roll again"], back: ["cal25", "Back to Christmas"] };
const MAPS = { wonder: "Winter Wonderland", candy: "Candy Cane Lane", night: "Northern Lights", shop: "Santa's Workshop", bayou: "Bayou Christmas" };
const BAGS = { wonder: "fwd ice pts push again pts fwd ice push", candy: "pts again pts fwd push pts ice fwd again", night: "ice push ice fwd pts push again ice fwd", shop: "fwd again pts fwd push pts again ice fwd", bayou: "push ice pts fwd again push pts ice fwd" };
// name | what it does | picture | steps. Steps: pts, steal, give, tax (rivals lose), walk, push (rivals back), swap, again, skip, dbl, shield, hi, half, gift, dare, catch, reset
const PERKS = `Candy Cane Cash|Gain 100 points|cane|pts 100
Stocking Stuffer|Gain 150 points|stocking|pts 150
Santa's Bonus Check|Gain 200 points|bell|pts 200
Christmas Miracle|Gain 300 points|star|pts 300
Rich Auntie Energy|Gain 400 points|gift|pts 400
Cookies for Santa|Gain 100 points and walk ahead 1|ginger|pts 100,walk 1
Sticky Fingers|Steal 100 points from the leading rival|mitten|steal 100
Regifted!|Steal 150 points from the leading rival|gift|steal 150
Porch Pirate|Steal 200 points from the leading rival|sleigh|steal 200
Grand Heist|Steal 300 points from the leading rival|coal|steal 300
Coal for Everybody Else|Every other team loses 100 points|coal|tax 100
Light Bill Is Due|Every other team loses 150 points|bauble|tax 150
Fresh Powder|Walk ahead 2 spaces|skate|walk 2
Sleigh Ride|Walk ahead 3 spaces|sleigh|walk 3
Reindeer Express|Walk ahead 4 spaces|reindeer|walk 4
Shortcut Through the Woods|Walk ahead 5 spaces|tree|walk 5
Snowball Fight|Every other team slides back 2|snowball|push 2
Avalanche!|Every other team slides back 3|snowball|push 3
Black Ice|Every other team slides back 1 and loses 50 points|ice|push 1,tax 50
Musical Chairs|Trade places with the team ahead. If you're in front, walk ahead 2|bell|swap
Second Helping|Roll again right now|cocoa|again
Extra Turn, Extra Cheese|Gain 50 points and roll again|star|pts 50,again
Food Coma|Every other team skips its next roll|cocoa|skip
Snowed In|Every other team skips its next roll|snowman|skip
Fuzzy Slippers|Every other team's next roll is cut in half|mitten|half
Double Marshmallows|Your next right answer is worth double|cocoa|dbl
Holiday Overtime|Your next two right answers are worth double|candle|dbl,dbl
Warm Coat|You're protected from the next bad thing a rival does|mitten|shield
Rocket Skates|Your next roll counts double|skate|hi
One More Under the Tree|Open another gift|gift|gift
Catch-Up Cocoa|Jump to the leader's space. If you're the leader, gain 200 points|cocoa|catch
Lump of Coal|Lose 100 points. Somebody was naughty|coal|pts -100
Ugly Sweater Fine|Lose 150 points for that outfit|stocking|pts -150
Slipped on the Driveway|Slide back 2 spaces|ice|walk -2
Tangled Lights|You skip your next roll|bauble|self
The Giving Spirit|Every other team gains 100 points. How sweet|gift|give 100
Secret Santa|Give 100 points to the leading rival, then walk ahead 3|gift|steal -100,walk 3
Back to the Workshop|Everybody goes back to their last gift stop|snowball|reset`.split("\n").map((l) => { const [n, d, pic, ops] = l.split("|"); return { n, d, pic, ops: ops.split(",").map((o) => { const [k, v] = o.split(" "); return [k, +v || 0]; }) }; });

const BoardEngine = {
  boardOn() { return this.S.set.board && this.S.mode !== "partner" && !!this.S.b; },
  pickMap() { const S = this.S, l = Object.keys(MAPS); return MAPS[S.set.boardMap] ? S.set.boardMap : l.filter((k) => k !== S.b?.map)[Math.floor(Math.random() * (l.length - (S.b?.map ? 1 : 0)))]; },
  xback() { const n = this.S.b.n; return n > 26 ? 25 : Math.round(n * .75); }, // the 25th, or most of the way along a short board
  newBoard() {
    const S = this.S, n = S.set.boardLen, ev = Math.max(3, Math.round(n / 7)), lay = Array(n + 1).fill(""), map = this.pickMap(), bag = BAGS[map].split(" ").sort(() => Math.random() - .5);
    for (let i = ev; i < n - 1; i += ev) lay[i] = "gift"; let k = 0; for (let i = 2; i < n - 1; i++) if (!lay[i] && i % ev === (Math.floor(i / ev) % 2 ? 2 : Math.max(1, ev - 2))) lay[i] = bag[k++ % bag.length]; lay[n - 1] = "back";
    const z = () => [0, 0, 0, 0]; S.b = { n, map, lay, pos: z(), got: [[], [], [], []], skip: z(), dbl: z(), shield: z(), hi: z(), half: z(), q: [], turn: null, won: null }; S.set.teams = true;
  },
  earn(t) { if (this.boardOn() && S_ok(this.S.b) && this.S.teams[t]) this.S.b.q.push(t); },
  rival(t, by) { const S = this.S, o = S.teams.map((_, i) => i).filter((i) => i !== t); return o.sort((a, b) => by === "pos" ? S.b.pos[b] - S.b.pos[a] : this.tscore(b) - this.tscore(a))[0]; },
  others(t) { return this.S.teams.map((_, i) => i).filter((i) => i !== t); },
  guard(i, T) { const b = this.S.b; if (b.shield[i] > 0) { b.shield[i]--; T.tasks.unshift(["msg", `${this.S.teams[i].name}'s warm coat blocked it!`, "mitten"]); return true; } return false; },
  startTurn() { const S = this.S, b = S.b; if (!this.boardOn() || b.turn || !b.q.length || b.won !== null) return; const t = b.q.shift(); this.say(""); Object.assign(S, { phase: "board", q: null, last: null, only: null, g: null, cur: null, queue: [], out: [], rid: S.rid + 1 });
    b.turn = { t, step: "roll", tasks: [], until: 0, die: 1 }; if (b.skip[t] > 0) { b.skip[t]--; b.turn.step = "run"; b.turn.tasks = [["msg", `${S.teams[t].name} skips this roll`, "snowman"]]; } else this.say(`${S.teams[t].name}, roll!`); },
  roll() { const S = this.S, T = S.b?.turn; if (S.phase !== "board" || !["roll", "xroll"].includes(T?.step)) return; T.die = 1 + Math.floor(Math.random() * 6); T.x = T.step === "xroll"; T.step = "rolling"; T.msg = null; T.until = Date.now() + 1750; this.say(""); this.changed(); },
  give(k) { const S = this.S, T = S.b?.turn; if (S.phase !== "board" || T?.step !== "gift" || !(k >= 0 && k < 3)) return; T.pick = k; const p = PERKS[T.opts[k]]; T.step = "open"; T.until = Date.now() + 4200; this.fx("yes"); this.say(`${p.n}. ${p.d}`); this.changed(); },
  dare(ok) { const T = this.S.b?.turn; if (T?.step !== "dare") return; if (ok) { this.S.teams[T.t].adj += T.worth; T.tasks.unshift(["msg", `+${T.worth} for ${this.S.teams[T.t].name}`, "star"]); } this.fx(ok ? "yes" : "no"); T.step = "run"; T.until = 0; this.changed(); },
  runOps(ops) { // turn a perk or a space into things that happen, in order
    const S = this.S, b = S.b, T = b.turn, t = T.t, A = S.teams, out = [], hit = (f) => this.others(t).forEach((i) => { if (!this.guard(i, T)) f(i); });
    for (const [k, v] of ops) {
      if (k === "pts") A[t].adj += v;
      if (k === "steal") { const r = this.rival(t); if (r !== undefined && (v < 0 || !this.guard(r, T))) { A[r].adj -= v; A[t].adj += v; } }
      if (k === "tax") hit((i) => { A[i].adj -= v; }); if (k === "give") this.others(t).forEach((i) => { A[i].adj += v; });
      if (k === "walk") out.push(["walk", t, v]); if (k === "push") hit((i) => out.push(["walk", i, -v]));
      if (k === "swap") { const r = this.rival(t, "pos"); if (r === undefined || b.pos[r] <= b.pos[t]) out.push(["walk", t, 2]); else if (!this.guard(r, T)) { [b.pos[r], b.pos[t]] = [b.pos[t], b.pos[r]]; if (b.lay[b.pos[t]] === "back") out.push(["xmas"]); } }
      if (k === "catch") { const r = this.rival(t, "pos"); if (r === undefined || b.pos[r] <= b.pos[t]) A[t].adj += 200; else { b.pos[t] = b.pos[r]; if (b.lay[b.pos[t]] === "back") out.push(["xmas"]); } }
      if (k === "again") b.q.unshift(t); if (k === "skip") hit((i) => { b.skip[i]++; }); if (k === "self") b.skip[t]++; if (k === "half") hit((i) => { b.half[i]++; });
      if (k === "dbl" || k === "shield" || k === "hi") b[k][t]++; if (k === "gift") out.push(["gift"]); if (k === "dare") out.push(["dare", v]);
      if (k === "reset") A.forEach((_, i) => { b.pos[i] = b.lay.lastIndexOf("gift", b.pos[i]) > 0 ? b.lay.lastIndexOf("gift", b.pos[i]) : 0; });
    }
    T.tasks.unshift(...out);
  },
  boardTick(now) {
    const S = this.S, b = S.b, T = b?.turn; if (S.phase === "board" && T?.step === "rolling" && now < T.until - 200 && now > (T.tk || 0)) { T.tk = now + 130; this.fx("tone", 170 + Math.random() * 240); }
    if (S.phase !== "board" || !T || ["roll", "xroll", "gift", "dare", "won"].includes(T.step) || now < T.until) return;
    if (T.step === "xrolling") { T.x = true; T.step = "rolling"; }
    if (T.step === "rolling") { // it has landed: hold the number up so everybody can read it, and say how far the piece goes
      let n = T.die, why = ""; const at = b.pos[T.t], last = b.n - 1; T.step = "rolled"; T.until = now + 2600; this.fx(T.x ? (n > 3 ? "yes" : "no") : "open"); this.say(["One", "Two", "Three", "Four", "Five", "Six"][n - 1] + "!"); T.n = 0; T.note = "";
      if (T.x) { T.note = n > 3 ? "Safe! You stay" : `Back to space ${this.xback()}`; return this.changed(); }
      if (b.hi[T.t]) { b.hi[T.t]--; n *= 2; why = `Rocket Skates double it to ${n}`; } if (b.half[T.t]) { b.half[T.t]--; n = Math.max(1, Math.floor(n / 2)); why = `Fuzzy Slippers cut it to ${n}`; }
      T.n = n; const go = at < last ? Math.min(n, last - at) : 1; T.note = (why ? why + ". " : "") + (at >= last ? "Into the lodge!" : `Move ${go} space${go === 1 ? "" : "s"}${go < n ? " and stop at Back to Christmas" : ""}`); if (why || go < n) T.until += 1400; return this.changed(); }
    if (T.step === "rolled") { T.step = "run"; T.until = now + 250;
      if (T.x) { const ok = T.die > 3, nm = S.teams[T.t].name; T.x = false; T.tasks.unshift(...(ok ? [["msg", `${nm} stays. Any roll wins it from here`, "lodge"]] : [["msg", `${nm} goes back to Christmas!`, "cal25"], ["warp", T.t, this.xback()]])); } else T.tasks = [["walk", T.t, T.n, 1], ["land"]];
      return this.changed(); }
    if (T.step === "open") { const p = PERKS[T.opts[T.pick]]; T.step = "run"; T.opts = null; T.msg = null; this.runOps(p.ops); T.until = now + 200; return this.changed(); }
    const k = T.tasks[0]; T.msg = null;
    if (!k) { b.turn = null; S.phase = "idle"; return this.changed(); }
    if (k[0] === "walk") {
      const i = k[1], d = Math.sign(k[2]); if (!k[2] || (d < 0 && b.pos[i] <= 0)) { T.tasks.shift(); T.until = now + 300; return this.changed(); }
      b.pos[i] += d; k[2] -= d; T.until = now + (k[2] ? 460 : 950); this.fx("tone", 300 + b.pos[i] * 18);
      if (b.pos[i] >= b.n) { b.pos[i] = b.n; b.won = i; T.t = i; T.step = "won"; S.teams[i].adj += S.set.boardBonus; this.fx("win"); this.say(`${S.teams[i].name} made it to the lodge!`); return this.changed(); }
      if (d > 0 && i === T.t && b.lay[b.pos[i]] === "back") { T.tasks = [["xmas"], ...T.tasks.slice(1).filter((x) => x[0] !== "land" && !(x[0] === "walk" && x[1] === i))]; T.until = now + 700; return this.changed(); } // everybody stops here
      if (d > 0 && b.lay[b.pos[i]] === "gift" && !b.got[i].includes(b.pos[i]) && i === T.t) { b.got[i].push(b.pos[i]); T.tasks.push(["gift"]); }
      return this.changed();
    }
    T.tasks.shift();
    if (k[0] === "land") { const s = b.lay[b.pos[T.t]]; if (s && s !== "gift" && s !== "back") { T.msg = TILES[s][1]; T.pic = TILES[s][0]; T.until = now + 1900; this.fx("open"); this.runOps({ fwd: [["walk", 3]], ice: [["walk", -2]], pts: [["pts", 100]], push: [["push", 2]], again: [["again", 0]] }[s]); } }
    if (k[0] === "xmas") { T.step = "xroll"; T.n = 0; this.fx("open"); this.say(`Back to Christmas! ${S.teams[T.t].name}, roll a four, five or six to stay!`); }
    if (k[0] === "warp") { b.pos[k[1]] = k[2]; T.until = now + 900; }
    if (k[0] === "msg") { T.msg = k[1]; T.pic = k[2]; T.until = now + 2000; }
    if (k[0] === "gift") { const l = PERKS.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 3); T.opts = l; T.pick = null; T.step = "gift"; this.fx("open"); this.say(`${S.teams[T.t].name}, pick a gift!`); }
    if (k[0] === "dare") { T.step = "dare"; T.worth = k[1]; T.perk = T.pick; }
    this.changed();
  },
  boardHost(a, m) {
    const S = this.S, b = S.b, free = !LIVE.includes(S.phase);
    const go = { bgo: () => free && this.startTurn(), broll: () => this.roll(), bgift: () => this.give(m.i), bdare: () => this.dare(!!m.ok), bnew: () => { if (free) { this.newBoard(); S.phase = "idle"; S.q = null; S.last = null; } }, blen: () => { if (free && [20, 30, 40].includes(m.v)) { S.set.boardLen = m.v; this.newBoard(); } }, bmove: () => { if (b && free && S.teams[m.i]) b.pos[m.i] = clamp(b.pos[m.i] + Math.sign(m.v), 0, b.n - 1); }, bpass: () => { if (b && free) b.q.shift(); }, bturn: () => { if (b && free && S.teams[m.i]) b.q.push(m.i); }, bstop: () => { if (S.phase === "board") { b.turn = null; S.phase = b.won !== null ? "final" : "idle"; if (b.won !== null) this.fx("win"); } } }[a];
    if (!go) return false; go(); this.changed(); return true;
  },
  boardView() { const S = this.S, b = S.b, T = b?.turn; if (!S.set.board || !b) return { b: null }; return { b: { n: b.n, map: b.map || "wonder", back: this.xback(), pos: b.pos, q: b.q, won: b.won, skip: b.skip, dbl: b.dbl, shield: b.shield, turn: T && { t: T.t, step: T.step, die: T.step === "rolling" ? 0 : T.die, note: T.step === "rolled" ? T.note : "", msg: T.msg || "", worth: T.worth || 0, pick: T.pick ?? null, ...(["open", "dare"].includes(T.step) && T.opts && PERKS[T.opts[T.pick]] ? { perk: PERKS[T.opts[T.pick]].n, desc: PERKS[T.opts[T.pick]].d } : { perk: "", desc: "" }) } } }; }
};
const S_ok = (b) => b.won === null;

// ---------- where every space sits: a winding path, spaced evenly ----------
// Each board has its own path. Corners are rounded, and the bayou path wobbles.
const PATHS = (() => {
  const make = (pts, r = 5, wob = 0) => { const P = [], line = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5)); for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }; let at = pts[0];
    for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], cut = (t) => { const d = Math.hypot(t[0] - p[0], t[1] - p[1]), k = Math.min(r, d / 2) / d; return [p[0] + (t[0] - p[0]) * k, p[1] + (t[1] - p[1]) * k]; }, a = cut(at), b = cut(q); line(at, a); for (let j = 0; j < 16; j++) { const t = j / 16, u = 1 - t; P.push([u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]); } at = b; }
    line(at, pts[pts.length - 1]); P.push(pts[pts.length - 1]); if (wob) P.forEach((p) => { p[1] += wob * Math.sin(p[0] / 6); }); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, L, len: L[L.length - 1] }; };
  const lane = []; for (let i = 0; i < 6; i++) { const x = 8 + i * 16.8; lane.push(...(i % 2 ? [[x, 10], [x, 39]] : [[x, 39], [x, 10]])); }
  return {
    wonder: make([[11, 37], [95, 37], [95, 23], [5, 23], [5, 9], [89, 9]], 7, 1.3),
    candy: make(lane, 7),
    night: make([[7, 40.5], [93, 40.5], [93, 30.5], [17, 30.5], [17, 20.5], [80, 20.5], [80, 11], [46, 11]], 5),
    shop: make([[7, 40], [94, 40], [94, 9], [8, 9], [8, 29.5], [80, 29.5], [80, 19.5], [25, 19.5]], 5),
    bayou: make([[8, 10], [94, 10], [94, 25], [6, 25], [6, 39], [90, 39]], 7, 1.8)
  };
})();
const bxy = (i, n, map) => { const B = PATHS[map] || PATHS.wonder, gap = Math.max(8.4, B.len / n), d = i >= n ? B.len : i / (n - 1) * (B.len - gap); let k = B.L.findIndex((x) => x >= d); if (k < 0) k = B.P.length - 1; return B.P[k]; };
function boardHTML(G) { const b = G.S.b; // the still part; pieces and pop-ups are updated in place
  return `<div class="bd m_${b.map || "wonder"}"><canvas id="bdc" width="400" height="184"></canvas>${b.lay.map((t, i) => { const [x, y] = bxy(i, b.n, b.map); return `<div class="tl_ ${t || "pl_"} ${i === 0 ? "st_" : i === b.n ? "fi_" : ""}" style="left:${x}%;top:${y / 46 * 100}%">${i === b.n ? `<img src="${spriteURL("lodge")}" alt="Finish">` : t ? `<img src="${spriteURL(TILES[t][0])}" alt="">` : i === 0 ? "Go" : `<b>${i}</b>`}</div>`; }).join("")}${G.S.teams.map((_, i) => `<div class="pc" id="pc${i}" style="--team:${TEAMC[i]}"><img src="${spriteURL(PIECES[i])}" alt=""></div>`).join("")}<div id="bov"></div></div>`; }
function drawBoard(c, map) { // the scenery, in pixels
  if (!PATHS[map]) map = "wonder"; const x = c.getContext("2d"), W = 400, H = 184, R = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242), P = PATHS[map].P, far = (px, py, d = 17) => P.every(([a, b], i) => i % 6 || Math.hypot(a * 4 - px, b * 4 - py) > d);
  const box = (k, a, b, w, h) => { x.fillStyle = k; x.fillRect(a | 0, b | 0, w, h); };
  const pond = (a, b, r) => { for (let i = -r; i <= r; i++) { const w = Math.sqrt(1 - (i / r) ** 2) * r * 2.6 | 0; box("#8fd0dc", a - w, b + i, w * 2, 1); if (i % 4 === 0) box("#c4edf2", a - w / 2, b + i, w * .6 | 0, 1); } };
  const path = (w, k, dash) => { x.lineJoin = x.lineCap = dash ? "butt" : "round"; if (dash) x.lineJoin = "round"; x.setLineDash(dash || []); x.strokeStyle = k; x.lineWidth = w; x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a * 4, b * 4) : x.moveTo(a * 4, b * 4)); x.stroke(); x.setLineDash([]); };
  const tree = (a, b, s, g1 = "#1c7a43", g2 = "#22894c", tip = "#fff") => { box("#7a4526", a - 1, b, 3, 3); for (let i = 0; i < s; i++) { const w = 1 + (i % 5) + Math.floor(i / 5) * 2; box(i % 5 === 0 ? tip : i % 2 ? g1 : g2, a - w, b - s + i, w * 2 + 1, 1); } };
  const put_ = (n, a, b, u = 1) => SPR[n].forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) box(PAL[ch], a + i * u, b + j * u, u, u); }));
  const disc = (a, b, r, k) => { for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(r * r - i * i)); box(k, a - w, b + i, w * 2 + 1, 1); } };
  const scatter = (n, gap, d, f, up = 10) => { const pts = []; for (let i = 0; i < 1600 && pts.length < n; i++) { const a = 9 + R() * (W - 18) | 0, b = 15 + R() * (H - 21) | 0; if (far(a, b, d) && far(a, b - up, d) && pts.every((p) => Math.hypot(p[0] - a, p[1] - b) > gap)) pts.push([a, b]); } pts.sort((a, b) => a[1] - b[1]).forEach((p, i) => f(p[0], p[1], i)); };
  if (map === "wonder") {
    box("#d9eff1", 0, 0, W, H); for (let i = 0; i < 60; i++) { const a = R() * W | 0, b = R() * H | 0, w = 14 + R() * 40 | 0; box("#c5e4e8", a, b, w, 2); box("#c5e4e8", a + 4, b + 2, w - 8, 1); } for (let i = 0; i < 160; i++) box("#fff", R() * W, R() * H, 2, 1);
    pond(210, 64, 8); pond(120, 121, 7); path(26, "#9cc9d2"); path(22, "#fff"); path(18, "#eef8fa");
    const dry = far; scatter(46, 11, 17, (a, b) => { if (Math.hypot((a - 210) / 2.6, b - 64) > 13 && Math.hypot((a - 120) / 2.6, b - 121) > 12 && dry(a, b)) tree(a, b, 12 + R() * 9 | 0); });
    put_("snowman", 160, 118); put_("snowman", 268, 58); put_("penguin", 204, 55); put_("candle", 300, 118);
  } else if (map === "candy") { // pink frosting, a striped candy cane road, lollipops and gumdrops
    box("#ffdbe6", 0, 0, W, H); for (let i = 0; i < 70; i++) box("#ffc9da", R() * W, R() * H, 10 + R() * 26 | 0, 3); for (let i = 0; i < 260; i++) box(["#e9529b", "#3d7be0", "#35b45a", "#ffd23f", "#fff"][R() * 5 | 0], R() * W, R() * H, R() > .5 ? 3 : 1, R() > .5 ? 1 : 2);
    path(28, "#fff"); path(28, "#e2342f", [7, 7]); path(21, "#fff6ea");
    const lolly = (a, b, k) => { box("#fff", a, b - 8, 2, 12); disc(a, b - 13, 7, k); disc(a, b - 13, 5, "#fff"); disc(a, b - 13, 3, k); box("#fff", a - 1, b - 14, 2, 2); }, drop = (a, b, k) => { for (let i = 0; i < 9; i++) { const w = 2 + Math.sqrt(i * 5.5) | 0; box(k, a - w, b - 9 + i, w * 2 + 1, 1); } box("#fff", a - 2, b - 6, 2, 2); }, C = ["#e9529b", "#8d3bb0", "#35b45a", "#ff8a2b", "#3d7be0"];
    scatter(34, 20, 19, (a, b, i) => { if (i % 5 === 4) put_("ginger", a - 6, b - 11); else if (i % 5 === 2) put_("cane", a - 6, b - 11); else if (i % 2) drop(a, b, C[i % 5]); else lolly(a, b, C[i % 5]); }, 13);
  } else if (map === "night") { // up the mountain under the northern lights
    for (let j = 0; j < H; j++) box(["#0c1638", "#101d47", "#152656", "#1b3066", "#223b75"][j / H * 5 | 0], 0, j, W, 1);
    for (let i = 0; i < W; i += 2) { const h = 16 + Math.sin(i / 23) * 8 + Math.sin(i / 9) * 4, y = 30 + Math.sin(i / 40) * 14; for (let j = 0; j < h; j++) { x.globalAlpha = .5 * (1 - j / h); box(i % 90 < 45 ? "#4be08d" : "#5fd6c6", i, y - j, 2, 1); x.globalAlpha = .4 * (1 - j / h); box("#b264e0", i, y + 62 + Math.sin(i / 27) * 10 - j, 2, 1); } } x.globalAlpha = 1;
    for (let i = 0; i < 170; i++) box(R() > .8 ? "#ffe9a8" : "#cfe2f7", R() * W, R() * H, 1, 1); disc(24, 26, 11, "#fff3c4"); disc(29, 23, 9, "#101d47");
    path(28, "#0a1230"); path(24, "#6f9ad0"); path(20, "#dcebfa");
    scatter(38, 13, 18, (a, b, i) => { if (i % 9 === 4) put_("penguin", a - 6, b - 9); else if (i % 13 === 7) put_("snowman", a - 6, b - 9); else tree(a, b, 12 + R() * 9 | 0, "#0f4d46", "#146058", "#dcebfa"); });
  } else if (map === "shop") { // a wooden floor, a conveyor belt and piles of presents
    box("#b57c4a", 0, 0, W, H); for (let j = 0; j < H; j += 12) { box("#96623a", 0, j, W, 1); for (let i = (j / 12 % 3) * 30; i < W; i += 90) box("#96623a", i, j, 1, 12); for (let i = 0; i < 9; i++) box("#a87043", R() * W, j + 2 + R() * 8, 12 + R() * 20 | 0, 1); }
    path(28, "#2b3040"); path(23, "#5d667a"); path(21, "#79839a", [3, 6]);
    const gear = (a, b, r) => { for (let k = 0; k < 8; k++) box("#9fb0c3", a + Math.cos(k * Math.PI / 4) * r - 2, b + Math.sin(k * Math.PI / 4) * r - 2, 4, 4); disc(a, b, r - 1, "#9fb0c3"); disc(a, b, r - 5 > 1 ? r - 5 : 2, "#5d667a"); }, present = (a, b, k, k2) => { box(k, a - 6, b - 9, 13, 10); box(k2, a - 1, b - 9, 3, 10); box(k2, a - 6, b - 6, 13, 2); box(k2, a - 4, b - 12, 3, 3); box(k2, a + 2, b - 12, 3, 3); }, C = [["#e2342f", "#ffd23f"], ["#1c7a43", "#fff"], ["#3d7be0", "#ffd23f"], ["#8d3bb0", "#fff"], ["#fff", "#e2342f"]];
    scatter(40, 18, 19, (a, b, i) => { if (i % 7 === 3) gear(a, b - 5, 8); else if (i % 7 === 5) put_(["bell", "mitten", "star", "bauble", "stocking", "ginger"][i % 6], a - 6, b - 10); else present(a, b, ...C[i % 5]); }, 9);
  } else { // a boardwalk over the bayou, with gators in Santa hats
    box("#2c6a63", 0, 0, W, H); for (let i = 0; i < 90; i++) box(i % 3 ? "#256058" : "#3a7d74", R() * W, R() * H, 12 + R() * 34 | 0, 2); for (let i = 0; i < 90; i++) box("#8fd3c4", R() * W, R() * H, 3 + R() * 5 | 0, 1);
    path(28, "#1c4a45"); path(24, "#6b4527"); path(21, "#c08f5a"); path(21, "#9a6b3e", [1.5, 6]);
    const lily = (a, b) => { for (let i = -2; i <= 2; i++) box("#5fbf5a", a - 6 + Math.abs(i), b + i, 12 - Math.abs(i) * 2, 1); box("#2c6a63", a, b - 1, 4, 1); if (a % 2) { box("#f7b6c8", a - 3, b - 3, 4, 3); box("#fff", a - 2, b - 4, 2, 1); } }, cyp = (a, b, s) => { for (let i = 0; i < s; i++) box(i % 4 ? "#6d4a33" : "#5a3b28", a - 1 - (i > s - 5 ? i - s + 5 : 0), b - s + i, 3 + (i > s - 5 ? (i - s + 5) * 2 : 0), 1); disc(a, b - s, 6, "#2f7a45"); disc(a - 6, b - s + 3, 4, "#27693b"); disc(a + 6, b - s + 3, 4, "#27693b"); for (let i = -8; i <= 8; i += 4) box("#a9b98a", a + i, b - s + 5, 1, 4 + (i & 3) + R() * 4 | 0); ["#f04438", "#ffd23f", "#8fe3ea"].forEach((k, i) => box(k, a - 5 + i * 5, b - s + (i & 1), 2, 2)); };
    scatter(40, 17, 18, (a, b, i) => { if (i % 8 === 2) put_("gator", a - 6, b - 9); else if (i % 8 === 6) put_("craw", a - 6, b - 9); else if (i % 3 === 0) cyp(a, b, 14 + R() * 5 | 0); else lily(a, b); }, 13);
  }
}
const DIE = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], die = (n, cls = "") => `<div class="die ${cls}">${Array.from({ length: 9 }, (_, i) => `<i class="${DIE[n - 1].includes(i) ? "on" : ""}"></i>`).join("")}</div>`;
const CUBE = [[0, 0], [0, -90], [-90, 0], [90, 0], [0, 90], [0, 180]], cube = (n, cls) => `<div class="cbw ${cls}"><div class="cbs"></div><div class="cbt"><div class="cb" style="--rx:${CUBE[n - 1][0]}deg;--ry:${CUBE[n - 1][1]}deg">${[1, 2, 3, 4, 5, 6].map((k) => die(k, "f" + k)).join("")}</div></div></div>`; // six faces, turned so face n looks at the room
function syncBoard(G) { // pieces walk and pop-ups change without redrawing the board
  const S = G.S, b = S.b, c = $("#bdc"); if (!c || !b) return; if (!c._d) { c._d = 1; drawBoard(c, b.map); }
  S.teams.forEach((_, i) => { const e = $("#pc" + i); if (!e) return; const same = S.teams.map((_, j) => j).filter((j) => b.pos[j] === b.pos[i]), k = same.indexOf(i), [x, y] = bxy(b.pos[i], b.n, b.map); if (e._p !== undefined && e._p !== b.pos[i]) { e.classList.remove("hop"); void e.offsetWidth; e.classList.add("hop"); } e._p = b.pos[i]; e.style.left = x + (k - (same.length - 1) / 2) * 4.7 + "%"; e.style.top = y / 46 * 100 + "%"; e.classList.toggle("act", b.turn?.t === i); });
  const T = b.turn, nm = (i) => `<span style="color:${TEAMC[i]}">${esc(S.teams[i].name)}</span>`; let h = "";
  if (S.phase === "idle") h = `<div class="cap">${esc(MODES[S.mode][0])}${b.q.length ? `<b>${esc(S.teams[b.q[0]].name)} rolls next</b>` : ""}</div>`;
  else if (T) {
    if (T.step === "roll") h = `<div class="pop"><h2>${nm(T.t)}</h2><div class="die ask">?</div><p>Roll the die on your phone</p></div>`;
    else if (T.step === "xroll") h = `<div class="pop wide open"><img src="${spriteURL("cal25")}" alt=""><h2>Back to Christmas!</h2><p>${nm(T.t)}, roll a <b>4, 5 or 6</b> to stay</p><p class="missed">A 1, 2 or 3 sends you back to space ${G.xback()}</p></div>`;
    else if (T.step === "rolling" || T.step === "rolled") { const up = T.step === "rolled"; h = `<div class="pop rl_ ${up ? "still" : ""} ${up && T.x ? (T.die > 3 ? "good" : "bad") : ""}"><h2>${T.x ? "4, 5 or 6 to stay" : nm(T.t)}</h2>${cube(T.die, up ? "down" : "toss")}<p class="rn">${up ? `Rolled a ${T.die}` : "Rolling"}</p><p>${up ? esc(T.note) : "&nbsp;"}</p></div>`; }
    else if (T.step === "gift") h = `<div class="pop wide"><h2>${nm(T.t)}, pick a gift</h2><div class="gifts">${[0, 1, 2].map((i) => `<div class="gb g${i}"><img src="${spriteURL("gift")}" alt=""><b>${i + 1}</b></div>`).join("")}</div></div>`;
    else if (T.step === "open" && T.opts) { const p = PERKS[T.opts[T.pick]]; h = `<div class="pop wide open"><img src="${spriteURL(p.pic)}" alt=""><h2>${esc(p.n)}</h2><p>${esc(p.d)}</p><p class="missed">In the other boxes: ${T.opts.filter((_, i) => i !== T.pick).map((i) => esc(PERKS[i].n)).join(" and ")}</p></div>`; }
    else if (T.step === "dare") h = `<div class="pop"><img src="${spriteURL("bell")}" alt=""><h2>${nm(T.t)}, go!</h2><p>${T.worth} points if the host says you did it</p></div>`;
    else if (T.step === "won") h = `<div class="pop wide open"><img src="${spriteURL("lodge")}" alt=""><h2>${nm(T.t)} made it to the lodge!</h2><p>+${S.set.boardBonus} points</p></div>`;
    else if (T.msg) h = `<div class="pop"><img src="${spriteURL(T.pic || "star")}" alt=""><h2>${esc(T.msg)}</h2></div>`;
    else if (T.tasks[0]?.[0] === "walk") { const w = T.tasks[0], left = Math.abs(w[2]); h = `<div class="cap wk">${nm(w[1])}${w[3] ? die(T.die, "sm") : ""}<b>${left ? `${left} to go` : `Space ${b.pos[w[1]]}`}</b></div>`; }
  }
  put($("#bov"), h);
}
function hostBoardBar(V) { // between rounds
  const b = V.b; if (!b || V.mode === "partner") return ""; const nm = (i) => esc(V.teams[i].name);
  return `${b.won !== null ? `<p class="hs">${nm(b.won)} won the board</p><button class="btn gold" data-a="bnew">Start a new board</button>` : b.q.length ? `<button class="btn gold xl" data-a="bgo" data-key=" ">${b.skip[b.q[0]] ? `Board: ${nm(b.q[0])} skips` : `To the board: ${nm(b.q[0])} rolls`}${kb("Space")}</button>` : ""}`;
}
function hostBoardSettings(V, H) { const b = V.b; return `<details class="box"><summary>Christmas board${b ? "" : " (off)"}</summary>${H.tog("board", "Play on the Christmas board", "Win a round, roll, and open surprise gifts. Works with every game but partners")}${b ? `<p class="lab">Length</p><div class="seg">${[[20, "Short"], [30, "Medium"], [40, "Long"]].map(([v, l]) => `<button data-a="blen" data-v="${v}" class="${b.n === v ? "on" : ""}">${l}</button>`).join("")}</div><p class="fine">Changing the length starts a new board.</p><p class="lab">Which board</p><div class="chips">${[["mix", "Surprise me"], ...Object.entries(MAPS)].map(([v, l]) => `<button data-a="opt" data-k="boardMap" data-v="${v}" class="${V.set.boardMap === v ? "on" : ""}">${l}</button>`).join("")}</div><p class="fine">On now: ${MAPS[b.map]}. Switching the look keeps everyone's place.</p>${V.teams.map((t, i) => `<div class="stk"><span><b style="color:${TEAMC[i]}">${esc(t.name)}</b> space ${b.pos[i]}</span><span><button class="mini" data-a="bmove" data-i="${i}" data-v="-1">Back</button> <button class="mini" data-a="bmove" data-i="${i}" data-v="1">Ahead</button> <button class="mini" data-a="bturn" data-i="${i}">Give a roll</button></span></div>`).join("")}<button class="btn" data-a="bnew">New board</button>` : ""}</details>`; }
function hostBoardLive(V) { const b = V.b, T = b?.turn; if (V.phase !== "board" || !T) return null; const nm = esc(V.teams[T.t].name), stop = `<button class="btn" data-a="bstop">End this turn</button>`;
  return `<div class="hq"><p class="kind">Christmas board<b>${nm}</b></p><p class="hp">${{ roll: "Waiting for the roll", rolling: "Rolling", xroll: `Back to Christmas: needs a 4, 5 or 6, or it's back to space ${b.back}`, rolled: `Rolled a ${T.die}. ${esc(T.note)}`, gift: "Picking a gift", open: esc(T.perk), dare: "Did they do it?", won: "Made it to the lodge!" }[T.step] || esc(T.msg) || "Walking"}</p></div>${T.step === "roll" || T.step === "xroll" ? `<button class="btn go xl" data-a="broll" data-key=" ">Roll for them${kb("Space")}</button>` : T.step === "gift" ? `<p class="fine">${nm} can tap a box on their phones, or pick for them.</p><div class="row">${[0, 1, 2].map((i) => `<button class="btn gold xl" data-a="bgift" data-i="${i}" data-key="${i + 1}">Box ${i + 1}</button>`).join("")}</div>` : T.step === "dare" ? `<button class="btn go xl" data-a="bdare" data-v="1" data-key="y">They did it +${T.worth}${kb("Y")}</button><button class="btn red xl" data-a="bdare" data-v="0" data-key="n">Nope${kb("N")}</button>` : T.step === "won" ? `<button class="btn go xl" data-a="bstop" data-key=" ">Show the final scores${kb("Space")}</button>` : ""}${T.step === "won" ? "" : stop}`; }
