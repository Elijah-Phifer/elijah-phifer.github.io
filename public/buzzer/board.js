// The winter wonderland board. It sits on top of the quiz, song association, song and movie games:
// win a round, roll the die, walk the path, and open a surprise gift at every gift stop.
"use strict";
Object.assign(SPR, {
  sleigh: ["............","..........y.","yy.......yy.","yrr.....rr..",".rrr...rrr..",".rrrrrrrrr..",".RyyyyyyyR..",".rrrrrrrrr..","..rrrrrrr...","..s.....s..s",".sssssssssss","............"],
  snowball: ["............","....ssss....","..sswwwwss..","..swwwwwws..",".swwwwwwwws.",".swwwwwwwss.",".swwwwwwwss.",".swwwwwwsss.","..swwwwsss..","..sssssss...","....ssss....","............"],
  coal: ["............","............","....kkkk....","...kksskkk..","..kkskkkkkk.","..kkkkkkskk.",".kkkskkkkkk.",".kkkkkkkkkkk",".kkskkkkskkk","..kkkkkkkkk.","............","............"],
  lodge: ["......y.....",".....www....","....wwwww...","...wwrrrww..","..wwrrrrrww.",".wwrrrrrrrww","..rryyryyr..","..rryyryyr..","..rrrrrrrr..","..rryyRRrr..","..rryyRRrr..","wwwwwwwwwwww"],
  ice: ["............","...cccccc...","..cwwccccc..",".cwwcccccc..",".cwccccccccc",".ccccccwccc.",".cccccwwccc.","..ccccwcccc.","..cccccccc..","...ccccc....","............","............"]
});
const PIECES = ["penguin", "reindeer", "snowman", "ginger"];
const TILES = { gift: ["gift", "Gift stop"], fwd: ["sleigh", "Sleigh ride: ahead 3"], ice: ["ice", "Slippery ice: back 2"], pts: ["cane", "Candy cane: +100"], push: ["snowball", "Snowball fight: rivals back 2"], again: ["star", "Lucky star: roll again"] };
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
Sing for Your Supper|The whole team sings a line of any Christmas song for 200 points|bell|dare 200
Freeze Dance|The whole team holds a pose for 10 seconds without laughing for 200 points|snowman|dare 200
Carol Karaoke|One teammate sings, the rest are backup dancers, for 250 points|candle|dare 250
Best Santa Laugh|Your best "ho ho ho" for 150 points. The room decides|bell|dare 150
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
  newBoard() {
    const S = this.S, n = S.set.boardLen, ev = Math.max(3, Math.round(n / 7)), lay = Array(n + 1).fill(""), bag = ["fwd", "ice", "pts", "push", "again", "pts", "fwd", "ice", "push"].sort(() => Math.random() - .5);
    for (let i = ev; i < n - 1; i += ev) lay[i] = "gift"; let k = 0; for (let i = 2; i < n - 1; i++) if (!lay[i] && i % ev === (Math.floor(i / ev) % 2 ? 2 : Math.max(1, ev - 2))) lay[i] = bag[k++ % bag.length];
    const z = () => [0, 0, 0, 0]; S.b = { n, lay, pos: z(), got: [[], [], [], []], skip: z(), dbl: z(), shield: z(), hi: z(), half: z(), q: [], turn: null, won: null }; S.set.teams = true;
  },
  earn(t) { if (this.boardOn() && S_ok(this.S.b) && this.S.teams[t]) this.S.b.q.push(t); },
  rival(t, by) { const S = this.S, o = S.teams.map((_, i) => i).filter((i) => i !== t); return o.sort((a, b) => by === "pos" ? S.b.pos[b] - S.b.pos[a] : this.tscore(b) - this.tscore(a))[0]; },
  others(t) { return this.S.teams.map((_, i) => i).filter((i) => i !== t); },
  guard(i, T) { const b = this.S.b; if (b.shield[i] > 0) { b.shield[i]--; T.tasks.unshift(["msg", `${this.S.teams[i].name}'s warm coat blocked it!`, "mitten"]); return true; } return false; },
  startTurn() { const S = this.S, b = S.b; if (!this.boardOn() || b.turn || !b.q.length || b.won !== null) return; const t = b.q.shift(); this.say(""); Object.assign(S, { phase: "board", q: null, last: null, only: null, g: null, cur: null, queue: [], out: [], rid: S.rid + 1 });
    b.turn = { t, step: "roll", tasks: [], until: 0, die: 1 }; if (b.skip[t] > 0) { b.skip[t]--; b.turn.step = "run"; b.turn.tasks = [["msg", `${S.teams[t].name} skips this roll`, "snowman"]]; } else this.say(`${S.teams[t].name}, roll!`); },
  roll() { const S = this.S, T = S.b?.turn; if (S.phase !== "board" || T?.step !== "roll") return; T.die = 1 + Math.floor(Math.random() * 6); T.step = "rolling"; T.until = Date.now() + 1300; this.fx("poke", 5); this.changed(); },
  give(k) { const S = this.S, T = S.b?.turn; if (S.phase !== "board" || T?.step !== "gift" || !(k >= 0 && k < 3)) return; T.pick = k; const p = PERKS[T.opts[k]]; T.step = "open"; T.until = Date.now() + 4200; this.fx("yes"); this.say(`${p.n}. ${p.d}`); this.changed(); },
  dare(ok) { const T = this.S.b?.turn; if (T?.step !== "dare") return; if (ok) { this.S.teams[T.t].adj += T.worth; T.tasks.unshift(["msg", `+${T.worth} for ${this.S.teams[T.t].name}`, "star"]); } this.fx(ok ? "yes" : "no"); T.step = "run"; T.until = 0; this.changed(); },
  runOps(ops) { // turn a perk or a space into things that happen, in order
    const S = this.S, b = S.b, T = b.turn, t = T.t, A = S.teams, out = [], hit = (f) => this.others(t).forEach((i) => { if (!this.guard(i, T)) f(i); });
    for (const [k, v] of ops) {
      if (k === "pts") A[t].adj += v;
      if (k === "steal") { const r = this.rival(t); if (r !== undefined && (v < 0 || !this.guard(r, T))) { A[r].adj -= v; A[t].adj += v; } }
      if (k === "tax") hit((i) => { A[i].adj -= v; }); if (k === "give") this.others(t).forEach((i) => { A[i].adj += v; });
      if (k === "walk") out.push(["walk", t, v]); if (k === "push") hit((i) => out.push(["walk", i, -v]));
      if (k === "swap") { const r = this.rival(t, "pos"); if (r === undefined || b.pos[r] <= b.pos[t]) out.push(["walk", t, 2]); else if (!this.guard(r, T)) [b.pos[r], b.pos[t]] = [b.pos[t], b.pos[r]]; }
      if (k === "catch") { const r = this.rival(t, "pos"); if (r === undefined || b.pos[r] <= b.pos[t]) A[t].adj += 200; else b.pos[t] = b.pos[r]; }
      if (k === "again") b.q.unshift(t); if (k === "skip") hit((i) => { b.skip[i]++; }); if (k === "self") b.skip[t]++; if (k === "half") hit((i) => { b.half[i]++; });
      if (k === "dbl" || k === "shield" || k === "hi") b[k][t]++; if (k === "gift") out.push(["gift"]); if (k === "dare") out.push(["dare", v]);
      if (k === "reset") A.forEach((_, i) => { b.pos[i] = b.lay.lastIndexOf("gift", b.pos[i]) > 0 ? b.lay.lastIndexOf("gift", b.pos[i]) : 0; });
    }
    T.tasks.unshift(...out);
  },
  boardTick(now) {
    const S = this.S, b = S.b, T = b?.turn; if (S.phase !== "board" || !T || ["roll", "gift", "dare", "won"].includes(T.step) || now < T.until) return;
    if (T.step === "rolling") { let n = T.die; if (b.hi[T.t]) { b.hi[T.t]--; n *= 2; } if (b.half[T.t]) { b.half[T.t]--; n = Math.max(1, Math.floor(n / 2)); } T.n = n; T.step = "run"; T.tasks = [["walk", T.t, n], ["land"]]; T.until = now + 700; return this.changed(); }
    if (T.step === "open") { const p = PERKS[T.opts[T.pick]]; T.step = "run"; T.opts = null; T.msg = null; this.runOps(p.ops); T.until = now + 200; return this.changed(); }
    const k = T.tasks[0]; T.msg = null;
    if (!k) { b.turn = null; S.phase = "idle"; return this.changed(); }
    if (k[0] === "walk") {
      const i = k[1], d = Math.sign(k[2]); if (!k[2] || (d < 0 && b.pos[i] <= 0)) { T.tasks.shift(); T.until = now + 250; return this.changed(); }
      b.pos[i] += d; k[2] -= d; T.until = now + 420; this.fx("tone", 300 + b.pos[i] * 18);
      if (b.pos[i] >= b.n) { b.pos[i] = b.n; b.won = i; T.t = i; T.step = "won"; S.teams[i].adj += S.set.boardBonus; this.fx("win"); this.say(`${S.teams[i].name} made it to the lodge!`); return this.changed(); }
      if (d > 0 && b.lay[b.pos[i]] === "gift" && !b.got[i].includes(b.pos[i]) && i === T.t) { b.got[i].push(b.pos[i]); T.tasks.push(["gift"]); }
      return this.changed();
    }
    T.tasks.shift();
    if (k[0] === "land") { const s = b.lay[b.pos[T.t]]; if (s && s !== "gift") { T.msg = TILES[s][1]; T.pic = TILES[s][0]; T.until = now + 1900; this.fx("open"); this.runOps({ fwd: [["walk", 3]], ice: [["walk", -2]], pts: [["pts", 100]], push: [["push", 2]], again: [["again", 0]] }[s]); } }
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
  boardView() { const S = this.S, b = S.b, T = b?.turn; if (!S.set.board || !b) return { b: null }; return { b: { n: b.n, pos: b.pos, q: b.q, won: b.won, skip: b.skip, dbl: b.dbl, shield: b.shield, turn: T && { t: T.t, step: T.step, die: T.die, msg: T.msg || "", worth: T.worth || 0, pick: T.pick ?? null, ...(["open", "dare"].includes(T.step) && T.opts && PERKS[T.opts[T.pick]] ? { perk: PERKS[T.opts[T.pick]].n, desc: PERKS[T.opts[T.pick]].d } : { perk: "", desc: "" }) } } }; }
};
const S_ok = (b) => b.won === null;

// ---------- where every space sits: a winding path, spaced evenly ----------
const BPATH = (() => { const P = [], xl = 11, xr = 89, ys = [37, 23, 9], line = (x0, x1, y) => { const d = Math.sign(x1 - x0); for (let x = x0; d > 0 ? x <= x1 : x >= x1; x += d * .5) P.push([x, y + 1.3 * Math.sin(x / 7.5)]); }, arc = (x, y0, y1, side) => { for (let a = 0; a <= Math.PI; a += .06) P.push([x + side * Math.sin(a) * 7, (y0 + y1) / 2 + Math.cos(a) * (y0 - y1) / 2 + 1.3 * Math.sin(x / 7.5)]); }; line(xl, xr, ys[0]); arc(xr, ys[0], ys[1], 1); line(xr, xl, ys[1]); arc(xl, ys[1], ys[2], -1); line(xl, xr, ys[2]); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, L, len: L[L.length - 1] }; })();
const bxy = (i, n) => { const d = i / n * BPATH.len; let k = BPATH.L.findIndex((x) => x >= d); if (k < 0) k = BPATH.P.length - 1; return BPATH.P[k]; };
function boardHTML(G) { const b = G.S.b; // the still part; pieces and pop-ups are updated in place
  return `<div class="bd"><canvas id="bdc" width="400" height="184"></canvas>${b.lay.map((t, i) => { const [x, y] = bxy(i, b.n); return `<div class="tl_ ${t || "pl_"} ${i === 0 ? "st_" : i === b.n ? "fi_" : ""}" style="left:${x}%;top:${y / 46 * 100}%">${i === b.n ? `<img src="${spriteURL("lodge")}" alt="Finish">` : t ? `<img src="${spriteURL(TILES[t][0])}" alt="">` : i === 0 ? "Go" : `<b>${i}</b>`}</div>`; }).join("")}${G.S.teams.map((_, i) => `<div class="pc" id="pc${i}" style="--team:${TEAMC[i]}"><img src="${spriteURL(PIECES[i])}" alt=""></div>`).join("")}<div id="bov"></div></div>`; }
function drawBoard(c) { // winter wonderland, in pixels
  const x = c.getContext("2d"), W = 400, H = 184, R = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242), far = (px, py) => BPATH.P.every(([a, b], i) => i % 6 || Math.hypot(a * 4 - px, b * 4 - py) > 17);
  x.fillStyle = "#d9eff1"; x.fillRect(0, 0, W, H); x.fillStyle = "#c5e4e8"; for (let i = 0; i < 60; i++) { const a = R() * W | 0, b = R() * H | 0, w = 14 + R() * 40 | 0; x.fillRect(a, b, w, 2); x.fillRect(a + 4, b + 2, w - 8, 1); }
  x.fillStyle = "#fff"; for (let i = 0; i < 160; i++) x.fillRect(R() * W | 0, R() * H | 0, 2, 1);
  const pond = (a, b, r) => { for (let i = -r; i <= r; i++) { const w = Math.sqrt(1 - (i / r) ** 2) * r * 2.6 | 0; x.fillStyle = "#8fd0dc"; x.fillRect(a - w, b + i, w * 2, 1); if (i % 4 === 0) { x.fillStyle = "#c4edf2"; x.fillRect(a - w / 2 | 0, b + i, w * .6 | 0, 1); } } }; pond(210, 64, 8); pond(120, 121, 7);
  x.lineJoin = x.lineCap = "round"; const path = (w, k) => { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); BPATH.P.forEach(([a, b], i) => i ? x.lineTo(a * 4, b * 4) : x.moveTo(a * 4, b * 4)); x.stroke(); }; path(26, "#9cc9d2"); path(22, "#fff"); path(18, "#eef8fa");
  const tree = (a, b, s) => { x.fillStyle = "#7a4526"; x.fillRect(a - 1, b, 3, 3); for (let i = 0; i < s; i++) { const w = 1 + (i % 5) + Math.floor(i / 5) * 2; x.fillStyle = i % 5 === 0 ? "#fff" : i % 2 ? "#1c7a43" : "#22894c"; x.fillRect(a - w, b - s + i, w * 2 + 1, 1); } };
  const pts = []; for (let i = 0; i < 900 && pts.length < 46; i++) { const a = 6 + R() * (W - 12) | 0, b = 14 + R() * (H - 18) | 0; if (far(a, b) && far(a, b - 10) && Math.hypot((a - 210) / 2.6, b - 64) > 13 && Math.hypot((a - 120) / 2.6, b - 121) > 12 && pts.every((p) => Math.hypot(p[0] - a, p[1] - b) > 11)) pts.push([a, b, 12 + R() * 9 | 0]); } pts.sort((a, b) => a[1] - b[1]).forEach((p) => tree(...p));
  const put_ = (n, a, b, u = 1) => SPR[n].forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(a + i * u, b + j * u, u, u); } })); put_("snowman", 160, 118); put_("snowman", 268, 58); put_("penguin", 204, 55); put_("candle", 300, 118);
}
const DIE = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], die = (n, cls = "") => `<div class="die ${cls}">${Array.from({ length: 9 }, (_, i) => `<i class="${DIE[n - 1].includes(i) ? "on" : ""}"></i>`).join("")}</div>`;
function syncBoard(G) { // pieces walk and pop-ups change without redrawing the board
  const S = G.S, b = S.b, c = $("#bdc"); if (!c || !b) return; if (!c._d) { c._d = 1; drawBoard(c); }
  S.teams.forEach((_, i) => { const e = $("#pc" + i); if (!e) return; const same = S.teams.map((_, j) => j).filter((j) => b.pos[j] === b.pos[i]), k = same.indexOf(i), [x, y] = bxy(b.pos[i], b.n); if (e._p !== undefined && e._p !== b.pos[i]) { e.classList.remove("hop"); void e.offsetWidth; e.classList.add("hop"); } e._p = b.pos[i]; e.style.left = x + (k - (same.length - 1) / 2) * 4.7 + "%"; e.style.top = y / 46 * 100 + "%"; e.classList.toggle("act", b.turn?.t === i); });
  const T = b.turn, nm = (i) => `<span style="color:${TEAMC[i]}">${esc(S.teams[i].name)}</span>`; let h = "";
  if (S.phase === "idle") h = `<div class="cap">${esc(MODES[S.mode][0])}${b.q.length ? `<b>${esc(S.teams[b.q[0]].name)} rolls next</b>` : ""}</div>`;
  else if (T) {
    if (T.step === "roll") h = `<div class="pop"><h2>${nm(T.t)}</h2>${die(6)}<p>Roll the die on your phone</p></div>`;
    else if (T.step === "rolling") h = `<div class="pop"><h2>${nm(T.t)}</h2>${die(T.die, "spin")}</div>`;
    else if (T.step === "gift") h = `<div class="pop wide"><h2>${nm(T.t)}, pick a gift</h2><div class="gifts">${[0, 1, 2].map((i) => `<div class="gb g${i}"><img src="${spriteURL("gift")}" alt=""><b>${i + 1}</b></div>`).join("")}</div></div>`;
    else if (T.step === "open" && T.opts) { const p = PERKS[T.opts[T.pick]]; h = `<div class="pop wide open"><img src="${spriteURL(p.pic)}" alt=""><h2>${esc(p.n)}</h2><p>${esc(p.d)}</p><p class="missed">In the other boxes: ${T.opts.filter((_, i) => i !== T.pick).map((i) => esc(PERKS[i].n)).join(" and ")}</p></div>`; }
    else if (T.step === "dare") h = `<div class="pop"><img src="${spriteURL("bell")}" alt=""><h2>${nm(T.t)}, go!</h2><p>${T.worth} points if the host says you did it</p></div>`;
    else if (T.step === "won") h = `<div class="pop wide open"><img src="${spriteURL("lodge")}" alt=""><h2>${nm(T.t)} made it to the lodge!</h2><p>+${S.set.boardBonus} points</p></div>`;
    else if (T.msg) h = `<div class="pop"><img src="${spriteURL(T.pic || "star")}" alt=""><h2>${esc(T.msg)}</h2></div>`;
    else if (T.n && T.tasks[0]?.[0] === "walk") h = `<div class="cap">${nm(T.t)}</div>`;
  }
  put($("#bov"), h);
}
function hostBoardBar(V) { // between rounds
  const b = V.b; if (!b || V.mode === "partner") return ""; const nm = (i) => esc(V.teams[i].name);
  return `${b.won !== null ? `<p class="hs">${nm(b.won)} won the board</p><button class="btn gold" data-a="bnew">Start a new board</button>` : b.q.length ? `<button class="btn gold xl" data-a="bgo" data-key=" ">${b.skip[b.q[0]] ? `Board: ${nm(b.q[0])} skips` : `To the board: ${nm(b.q[0])} rolls`}${kb("Space")}</button>` : ""}`;
}
function hostBoardSettings(V, H) { const b = V.b; return `<details class="box"><summary>Christmas board${b ? "" : " (off)"}</summary>${H.tog("board", "Play on the Christmas board", "Win a round, roll, and open surprise gifts. Works with every game but partners")}${b ? `<p class="lab">Length</p><div class="seg">${[[20, "Short"], [30, "Medium"], [40, "Long"]].map(([v, l]) => `<button data-a="blen" data-v="${v}" class="${b.n === v ? "on" : ""}">${l}</button>`).join("")}</div><p class="fine">Changing the length starts a new board.</p>${V.teams.map((t, i) => `<div class="stk"><span><b style="color:${TEAMC[i]}">${esc(t.name)}</b> space ${b.pos[i]}</span><span><button class="mini" data-a="bmove" data-i="${i}" data-v="-1">Back</button> <button class="mini" data-a="bmove" data-i="${i}" data-v="1">Ahead</button> <button class="mini" data-a="bturn" data-i="${i}">Give a roll</button></span></div>`).join("")}<button class="btn" data-a="bnew">New board</button>` : ""}</details>`; }
function hostBoardLive(V) { const b = V.b, T = b?.turn; if (V.phase !== "board" || !T) return null; const nm = esc(V.teams[T.t].name), stop = `<button class="btn" data-a="bstop">End this turn</button>`;
  return `<div class="hq"><p class="kind">Christmas board<b>${nm}</b></p><p class="hp">${{ roll: "Waiting for the roll", rolling: "Rolling", gift: "Picking a gift", open: esc(T.perk), dare: "Did they do it?", won: "Made it to the lodge!" }[T.step] || esc(T.msg) || "Walking"}</p></div>${T.step === "roll" ? `<button class="btn go xl" data-a="broll" data-key=" ">Roll for them${kb("Space")}</button>` : T.step === "gift" ? `<p class="fine">${nm} can tap a box on their phones, or pick for them.</p><div class="row">${[0, 1, 2].map((i) => `<button class="btn gold xl" data-a="bgift" data-i="${i}" data-key="${i + 1}">Box ${i + 1}</button>`).join("")}</div>` : T.step === "dare" ? `<button class="btn go xl" data-a="bdare" data-v="1" data-key="y">They did it +${T.worth}${kb("Y")}</button><button class="btn red xl" data-a="bdare" data-v="0" data-key="n">Nope${kb("N")}</button>` : T.step === "won" ? `<button class="btn go xl" data-a="bstop" data-key=" ">Show the final scores${kb("Space")}</button>` : ""}${T.step === "won" ? "" : stop}`; }
