// Two game-show style rounds with holiday rules of their own: Family Face-Off and the Christmas Wheel.
// The point values on the answers are made up for the game. They are not from a real survey.
"use strict";
const FEUD = `Name something that better be on the table at Christmas dinner|Mac and cheese 32,Ham 20,Turkey 16,Dressing 12,Sweet potatoes or yams 8,Greens 6,Rolls 4,Gumbo 2
Name something people do right after opening presents|Take a nap 27,Eat 24,Clean up the paper 18,Play with the toys 14,Take pictures 8,Call family 6,Try on clothes 3
Name a reason somebody shows up late to the Christmas party|Traffic 26,Getting dressed 22,Still cooking 18,Last-minute shopping 14,Overslept 10,That's just how they are 7,Kids 3
Name something people always run out of on Christmas Day|Batteries 30,Tape 20,Food 15,Ice 12,Patience 10,Wrapping paper 8,Chairs 5
Name a gift nobody really wants|Socks 34,Fruitcake 20,Underwear 16,Ugly sweater 12,Candle 8,A tie 6,Something homemade 4
Name something you'd find on top of a Christmas tree|Star 48,Angel 34,Bow 8,Santa hat 6,Lights 4
Name something Santa might be tired of|Cookies 26,Going down chimneys 22,The cold 18,Kids' long lists 14,The red suit 9,Reindeer 7,Milk 4
Name something the family argues about at Christmas|Money 22,Politics 20,Card or board games 18,Who's cooking 14,Football 12,Old stories 8,Who's hosting 6
Name something you hide from the kids before Christmas|Presents 52,The receipts 16,Candy 12,The elf 10,Yourself 6,The good snacks 4
Name something people put on the outside of the house for Christmas|Lights 44,Wreath 22,Inflatables 14,Nativity scene 10,Candy canes 6,A big bow 4
Name a dessert you'd fight a cousin over|Sweet potato pie 28,Pecan pie 18,Banana pudding 16,Pound cake 14,Red velvet cake 10,Peach cobbler 8,Cookies 6
Name something that gets broken every Christmas|Ornaments 38,New toys 24,Dishes 12,The diet 10,The lights 8,A promise 5,The bank 3
Name something you say when you don't like a gift|Thank you 30,It's nice 22,You shouldn't have 18,I love it 14,Did you keep the receipt? 9,Where did you find this? 7
Name somebody who falls asleep first after Christmas dinner|Grandpa 32,Dad 26,Uncle 18,Grandma 10,The baby 9,Me 5
Name something people wear on Christmas morning|Pajamas 46,Robe 18,Santa hat 14,Slippers 10,Sweater 8,Bonnet or headwrap 4
Name something you need to wrap a present|Paper 34,Tape 28,Scissors 18,Bow or ribbon 10,A box 6,A gift bag because you gave up 4
Name a sound you hear at Christmas|Bells 32,Music or carols 28,Kids yelling 14,Family laughing 12,Paper ripping 8,The oven timer 6
Name something people do to stay warm in winter|Blanket 26,Turn up the heat 22,Hot chocolate 18,Coat or layers 14,Fireplace 10,Cuddle 7,Stay in bed 3
Name something that's hard to do in an ugly Christmas sweater|Look cute 28,Be taken seriously 22,Stay cool 18,Sleep 12,Dance 10,Go on a date 7,Go to church 3
Name something you'd find in a Christmas stocking|Candy 40,Orange or fruit 16,Small toys 14,Gift card 12,Socks 8,Money 6,Coal 4
Name a job at the North Pole nobody wants|Cleaning up after the reindeer 40,Santa's laundry 18,Wrapping 14,Shoveling snow 12,Checking the list 9,Washing the sleigh 7
Name something people do at the last minute for Christmas|Shop 46,Wrap gifts 24,Cook 12,Clean the house 9,Decorate 6,Mail cards 3
Name something you'd see at a Christmas party|Food 24,Christmas tree 20,Dancing 16,Games 14,Drinks 12,Ugly sweaters 9,Somebody's new boyfriend or girlfriend 5
Name something your auntie brings to every family get-together|A dish or casserole 28,Gossip 22,Dessert 16,Foil plates to go 12,Advice 10,Her purse 8,A camera 4
Name something people leave out for Santa|Cookies 50,Milk 28,A note or letter 10,Carrots for the reindeer 8,Something stronger than milk 4
Name a word that comes after "Christmas"|Tree 34,Eve 20,Day 14,Carol 10,Present 8,Card 6,Lights 5,Dinner 3
Name something you'd do if you got snowed in with your family|Play games 28,Watch movies 24,Eat 18,Sleep 12,Argue 9,Build a snowman 6,Dig out 3
Name something kids do to stay on the nice list|Clean their room 28,Behave at school 22,Help with chores 18,Say please and thank you 12,Go to bed on time 10,Share 6,Write Santa 4`.split("\n").map((l, i) => mkFeud("f" + i, ...l.split("|")));
function mkFeud(id, q, list) { const ans = String(list || "").split(/(?<=\d)\s*[,;]\s*|\n/).map((x) => { const m = /^\s*(.+?)[\s:]+(\d+)\s*$/.exec(x); return m ? { t: m[1].slice(0, 44), p: clampN(+m[2], 1, 999) } : null; }).filter(Boolean).slice(0, 8).sort((a, b) => b.p - a.p); return { id, q, ans }; }
function clampN(n, a, b) { return Math.min(b, Math.max(a, n)); }

const PUZZLES = `Song title|Rockin' Around the Christmas Tree;All I Want for Christmas Is You;Rudolph the Red-Nosed Reindeer;Grandma Got Run Over by a Reindeer;Have Yourself a Merry Little Christmas;Santa Claus Is Coming to Town;Carol of the Bells;The Little Drummer Boy
Movie title|How the Grinch Stole Christmas;The Preacher's Wife;The Best Man Holiday;It's a Wonderful Life;Miracle on 34th Street;The Nightmare Before Christmas;Almost Christmas;The Polar Express
Phrase|You Better Watch Out;Dashing Through the Snow;Checking It Twice;Not a Creature Was Stirring;Home for the Holidays;Peace on Earth;Making a List;Do Not Open Until Christmas;Somebody's Getting Coal This Year;Who Made the Potato Salad?
Food and drink|Hot Chocolate with Marshmallows;Baked Macaroni and Cheese;Sweet Potato Pie;Honey Glazed Ham;Gingerbread Cookies;Peppermint Bark;Cornbread Dressing;A Tall Glass of Eggnog
Around the house|Ugly Christmas Sweater;Stockings by the Fireplace;Tangled Christmas Lights;Matching Family Pajamas;Presents Under the Tree;Mistletoe in the Doorway;Batteries Not Included;Last-Minute Gift Wrapping
Who is it?|Santa's Little Helper;Frosty the Snowman;The Ghost of Christmas Past;Mrs. Claus;Three Wise Men;The Neighbor with Too Many Lights
Things you do|Building a Snowman;Singing Christmas Carols;Opening Gifts at Midnight;Falling Asleep on the Couch;Licking the Spoon;Standing in Line for Santa;Hiding the Receipts`.split("\n").flatMap((l) => { const [cat, list] = l.split("|"); return list.split(";").map((t) => ({ id: "z" + t.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 26), cat, t })); });
// 16 spaces on the wheel
const WEDGE = [["50", "#c62f2b"], ["125", "#1b7a3f"], ["75", "#ffd23f"], ["200", "#2f62b5"], ["Coal", "#1c2230"], ["100", "#c62f2b"], ["150", "#1b7a3f"], ["50", "#ffd23f"], ["250", "#2f62b5"], ["Snowed in", "#dff3f6"], ["75", "#c62f2b"], ["175", "#1b7a3f"], ["100", "#ffd23f"], ["Gift +100", "#e9529b"], ["125", "#2f62b5"], ["300", "#f4fbff"]];
const VOW = "AEIOU", ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", isL = (c) => /[A-Z]/.test(c);
function rowsOf(t) { // break a puzzle into board rows
  const W = t.toUpperCase().split(" "); for (let max = 12; max <= 16; max++) { const R = [""]; for (const w of W) { const c = R[R.length - 1]; if (!c) R[R.length - 1] = w; else if ((c + " " + w).length <= max) R[R.length - 1] += " " + w; else R.push(w); } if (R.length <= 4) return R; } return [t.toUpperCase()];
}

const ShowEngine = {
  // ---- Family Face-Off ----
  feudStart(id) {
    const S = this.S, set = S.set; if (!set.teams) { set.teams = true; S.autoT = true; } const live = S.teams.map((_, i) => i).filter((i) => S.players.some((p) => p.on && p.team === i)); if (live.length < 2) return this.tell("You need players on at least two teams. Move people in the Players tab.");
    const x = this.take("feud", id); if (!x) return; S.frot = (S.frot || 0) + 1; const a = live.length > 2 ? live[S.frot % live.length] : live[0], b = live.length > 2 ? live[(S.frot + 1) % live.length] : live[1], r = this.reps(); S.rep[a]++; S.rep[b]++; clearTimeout(this.settle); this.settle = null;
    Object.assign(S, { mode: "feud", q: null, last: null, only: null, cur: null, queue: [], out: [], rid: S.rid + 1, phase: "feud", fprev: [], g: { q: x.q, ans: x.ans.map((y) => ({ ...y, open: false })), pair: [a, b], reps: [r[a], r[b]], step: "intro", first: null, cur: null, win: null, ctl: null, strikes: 0, bank: 0, mult: set.feudMult, ti: 0, end: 0, up: false, xt: 0 } });
  },
  fclock(s) { const g = this.S.g; g.end = Date.now() + s * 1000; g.up = false; this.lastTick = null; },
  fWho() { const S = this.S, g = S.g; if (g.step === "fans") return g.reps[g.cur]; if (g.step === "steal") { const t = this.fOther(), r = this.P(g.reps[g.pair.indexOf(t)]); return r?.on && r.team === t ? r.id : S.players.find((p) => p.team === t && p.on)?.id || null; } if (g.step !== "play") return null; const m = S.players.filter((p) => p.team === g.ctl && p.on); return m.length ? m[g.ti % m.length].id : null; },
  fNext() { const S = this.S, g = S.g, m = g.step === "play" ? S.players.filter((p) => p.team === g.ctl && p.on) : []; return m.length > 1 ? m[(g.ti + 1) % m.length].id : null; },
  fBuzz(p) { const S = this.S, g = S.g; if (g.step !== "face") return; const k = g.reps.indexOf(p.id); if (k < 0) return; g.cur = k; g.step = "fans"; this.fclock(S.set.feudSecs); this.fx("buzz"); this.say(p.name + "!"); this.changed(); },
  fSave() { const S = this.S; (S.fprev ||= []).push(JSON.stringify({ g: S.g, adj: S.teams.map((t) => t.adj), q: S.b?.q })); if (S.fprev.length > 12) S.fprev.shift(); },
  fTap(i) { // the host tapped an answer (i) or a miss (-1)
    const S = this.S, g = S.g, a = g.ans[i], ok = !!a; if (!["fans", "play", "steal"].includes(g.step) || (ok && a.open)) return; this.fSave(); this.say("");
    if (ok) { a.open = true; g.bank += a.p; this.fx("yes"); } else { this.fx("no"); g.xt = Date.now() + 1300; g.xn = g.step === "play" ? g.strikes + 1 : 1; }
    if (g.step === "fans") {
      if (i === 0) g.win = g.cur; else if (!g.first) { g.first = { k: g.cur, p: ok ? a.p : 0 }; g.cur = 1 - g.cur; return this.fclock(S.set.feudSecs); }
      else if (!ok && !g.first.p) { g.first = null; g.step = "face"; g.cur = null; S.rid++; return; } else g.win = ok && a.p > g.first.p ? g.cur : g.first.k;
      g.win = g.pair[g.win]; g.step = "choose"; g.cur = null; return;
    }
    if (g.step === "play") { if (g.ans.every((x) => x.open)) return this.fAward(g.ctl); if (!ok && ++g.strikes >= 3) { g.step = "steal"; this.say(`${S.teams[this.fOther()].name} can steal! ${this.P(this.fWho())?.name || ""}, what's your team's answer?`); return this.fclock(S.set.feudSecs * 2); } g.ti++; return this.fclock(S.set.feudSecs); }
    if (g.step === "steal") this.fAward(ok ? this.fOther() : g.ctl);
  },
  fOther() { const g = this.S.g; return g.pair[0] === g.ctl ? g.pair[1] : g.pair[0]; },
  fAward(t) { const S = this.S, g = S.g; this.snap(); g.wonBy = t; g.won = g.bank * g.mult; S.teams[t].adj += g.won; g.step = "done"; this.earn(t); this.fx("win"); this.say(`${S.teams[t].name} takes it!`); },
  fChoose(play) { const g = this.S.g; if (g.step !== "choose") return; g.ctl = play ? g.win : g.pair.find((x) => x !== g.win); g.step = "play"; g.ti = 0; this.fclock(this.S.set.feudSecs); this.fx("open"); this.changed(); },
  // ---- Christmas Wheel ----
  wheelStart(id) {
    const S = this.S, set = S.set, on = S.players.filter((p) => p.on); if (!on.length) return this.tell("Nobody has joined yet."); const z = this.take("puzzles", id); if (!z) return; clearTimeout(this.settle); this.settle = null; const t = z.t.toUpperCase(), toss = set.wheelStyle === "toss";
    const seats = set.teams ? S.teams.map((_, i) => ({ t: i })).filter((s) => on.some((p) => p.team === s.t)) : on.map((p) => ({ p: p.id })); S.wt = (S.wt ?? -1) + 1; S.wrep ||= [0, 0, 0, 0];
    Object.assign(S, { mode: "wheel", q: null, last: null, only: null, cur: null, queue: [], out: [], rid: S.rid + 1, phase: "wheel", g: { toss, cat: z.cat, t, got: [], pos: [], seats, turn: S.wt % seats.length, money: seats.map(() => 0), step: toss ? "ready" : "spin", ang: S.wang || 0, k: 0, val: 0, msg: toss ? "" : "Spin to start", end: 0, out: [], order: toss ? [...t].map((c, i) => isL(c) ? i : -1).filter((i) => i >= 0).sort(() => Math.random() - .5) : [] } });
  },
  wP() { const S = this.S, g = S.g; if (g.toss) return this.P(g.pid) || null; const s = g.seats[g.turn]; if (s.p) return this.P(s.p); const m = S.players.filter((p) => p.team === s.t && p.on); return m.length ? m[S.wrep[s.t] % m.length] : null; },
  wLeft(v) { const g = this.S.g; return [...ABC].filter((c) => VOW.includes(c) === v && !g.got.includes(c)); }, wHas(v) { const g = this.S.g; return this.wLeft(v).some((c) => g.t.includes(c)); },
  wPass(msg) { const S = this.S, g = S.g; const s = g.seats[g.turn]; if (s.t !== undefined) S.wrep[s.t]++; for (let i = 0; i < g.seats.length; i++) { g.turn = (g.turn + 1) % g.seats.length; if (this.wP()?.on) break; } g.step = "spin"; g.msg = msg || ""; g.end = 0; },
  wSpin() { const S = this.S, g = S.g; if (g.step !== "spin" || g.toss || !this.wHas(false)) return; g.k = Math.floor(Math.random() * 16); const want = 360 - (g.k * 22.5 + 11.25) + (Math.random() * 14 - 7), cur = ((g.ang % 360) + 360) % 360; g.ang += 360 * 5 + ((want - cur + 360) % 360); S.wang = g.ang; g.step = "spinning"; g.msg = ""; g.until = Date.now() + 4300; this.spinClick(); this.changed(); },
  spinClick() { for (let i = 0; i < 26; i++) setTimeout(() => this.S.g?.step === "spinning" && this.fx("tick"), 4000 * (1 - Math.pow(1 - i / 26, .45))); },
  wLand() { const g = this.S.g, w = WEDGE[g.k][0], who = this.wP()?.name || "They"; if (w === "Coal") { g.money[g.turn] = 0; this.fx("no"); return this.wPass(`Coal! ${who} loses this round's points`); } if (w === "Snowed in") { this.fx("no"); return this.wPass(`${who} is snowed in and misses a turn`); } if (/^Gift/.test(w)) { g.money[g.turn] += 100; g.step = "spin"; g.msg = `A gift! +100 and ${who} goes again`; return this.fx("yes"); } g.val = +w; g.step = "letter"; g.msg = `${w} points a letter`; g.end = Date.now() + this.S.set.wheelSecs * 1000; this.lastTick = null; this.fx("open"); },
  wLetter(c) {
    const S = this.S, g = S.g, v = VOW.includes(c); if (!ABC.includes(c) || c.length !== 1 || g.got.includes(c) || g.step !== (v ? "vowel" : "letter")) return; g.got.push(c); const n = [...g.t].filter((x) => x === c).length; if (v) g.money[g.turn] -= S.set.vowel; else g.money[g.turn] += n * g.val;
    if (!n) { this.fx("no"); this.wPass(`No ${c}`); } else { this.fx("yes"); g.step = "spin"; g.end = 0; g.msg = `${n} ${n === 1 ? c : c + "s"}!`; if (![...g.t].some((x) => isL(x) && !g.got.includes(x))) this.wWin(); } this.changed();
  },
  wAsk(k) { const S = this.S, g = S.g; if (g.step !== "spin" || g.toss) return; if (k === "vowel" && (g.money[g.turn] < S.set.vowel || !this.wLeft(true).length)) return; g.step = k; g.msg = ""; g.end = Date.now() + (k === "solve" ? S.set.wheelSecs * 1.5 : S.set.wheelSecs) * 1000; this.lastTick = null; this.changed(); },
  wJudge(ok) { const S = this.S, g = S.g; if (g.step === "solve") { if (ok) this.wWin(); else { this.fx("no"); this.wPass("Not quite"); } } else if (g.step === "tans") { const p = this.wP(); if (ok) this.wWin(); else { this.snap(); if (p) this.add(p, -S.set.missPts); g.out.push(g.pid); g.pid = null; g.step = "toss"; g.until = Date.now() + 1400; S.rid++; this.fx("no"); if (S.players.every((x) => !x.on || g.out.includes(x.id))) this.wEnd(); } } this.changed(); },
  wTry(text) { const g = this.S.g, a = norm(text), b = norm(g.t); if (!a) return; this.wJudge(a === b || lev(a, b) <= Math.floor(b.length / 9)); },
  wWorth() { const g = this.S.g; return Math.max(100, Math.round((1 - g.pos.length / Math.max(1, g.order.length)) * 40) * 10); },
  wWin() { const S = this.S, g = S.g, p = this.wP(), pts = g.toss ? this.wWorth() : Math.max(100, g.money[g.turn]); this.snap(); g.step = "won"; g.end = 0; g.solved = true; if (p) { const d = this.add(p, pts); g.win = { id: p.id, d }; this.earn(p.team); this.say(`${p.name} solved it!`); } this.fx("win"); },
  wEnd() { const g = this.S.g; g.step = "won"; g.solved = true; g.win = null; g.end = 0; this.fx("up"); },
  // ---- shared hooks ----
  left(id) { // the host removed someone: close up the space they leave in the round being played
    const S = this.S, g = S.g; if (!g) return; const quit = () => { S.phase = "idle"; S.g = null; this.tell("That round ended because of who left."); };
    if (S.phase === "wheel") {
      if (g.toss) { g.out = g.out.filter((x) => x !== id); if (g.pid === id) { g.pid = null; g.step = "toss"; g.until = Date.now() + 1400; S.rid++; } if (!S.players.length) quit(); return; }
      const here = (s) => s.p ? !!this.P(s.p) : S.players.some((p) => p.team === s.t); if (!g.seats.some(here)) return quit(); if (g.step !== "won" && !here(g.seats[g.turn])) this.wPass("");
      for (let i = g.seats.length - 1; i >= 0; i--) if (!here(g.seats[i])) { g.seats.splice(i, 1); g.money.splice(i, 1); if (g.turn > i) g.turn--; } g.turn %= g.seats.length;
    } else if (S.phase === "feud") {
      g.reps = g.reps.map((r, k) => r === id ? S.players.find((p) => p.on && p.team === g.pair[k])?.id || null : r); if (g.reps.includes(null) && g.step !== "done") quit();
    } else if (S.phase === "write" || S.phase === "review") {
      const bad = (r) => r.a === id || r.g === id; if (g.pairs[g.i] && bad(g.pairs[g.i])) g.shown = false; g.i -= g.pairs.slice(0, Math.max(0, g.i)).filter(bad).length; g.pairs = g.pairs.filter((r) => !bad(r)); if (!g.pairs.length) quit();
    }
  },
  showPlayer(p, m) {
    const S = this.S, g = S.g; if (!["feud", "wheel"].includes(S.phase) || !g) return false; const cur = S.phase === "wheel" ? this.wP() : null;
    if (S.phase === "feud") { if (m.t === "buzz" && m.rid === S.rid) this.fBuzz(p); if (m.t === "fch" && p.team === g.win) this.fChoose(!!m.play); return ["buzz", "fch"].includes(m.t); }
    if (m.t === "buzz" && g.toss && g.step === "toss" && m.rid === S.rid && !g.out.includes(p.id)) { g.pid = p.id; g.step = "tans"; g.end = Date.now() + S.set.wheelSecs * 1000; this.lastTick = null; this.fx("buzz"); this.say(p.name + "!"); this.changed(); return true; }
    if (cur && p.id === cur.id) { if (m.t === "wspin") this.wSpin(); if (m.t === "wask" && ["vowel", "solve"].includes(m.k)) this.wAsk(m.k); if (m.t === "wl") this.wLetter(String(m.c || "")); if (m.t === "wtry" && ["solve", "tans"].includes(g.step)) this.wTry(String(m.text || "").slice(0, 80)); }
    return /^w/.test(m.t) && m.t !== "write" || m.t === "buzz";
  },
  showHost(a, m) {
    const S = this.S, g = S.g, free = !LIVE.includes(S.phase), F = S.phase === "feud", W = S.phase === "wheel";
    const go = { feud: () => free && this.feudStart(m.id), wheel: () => free && this.wheelStart(m.id), fgo: () => { if (F && g.step === "intro") { g.step = "face"; S.rid++; this.fx("open"); this.say(g.q); } }, fbz: () => { const p = F && this.P(g.reps[m.i]); if (p) this.fBuzz(p); }, fa: () => F && this.fTap(m.i), fch: () => F && this.fChoose(!!m.play), frest: () => { if (F && g.step === "done") { g.ans.forEach((x) => { x.open = true; }); this.fx("open"); } },
      fundo: () => { const o = F && S.fprev?.pop(); if (!o) return; const x = JSON.parse(o); if (g.step === "done") S.hist.pop(); S.g = x.g; S.g.xt = 0; x.adj.forEach((v, i) => { if (S.teams[i]) S.teams[i].adj = v; }); if (S.b && x.q) S.b.q = x.q; if (S.g.end) this.fclock(S.set.feudSecs); },
      wspin: () => W && this.wSpin(), wask: () => W && ["vowel", "solve"].includes(m.k) && this.wAsk(m.k), wl: () => W && this.wLetter(String(m.c || "")), wj: () => W && this.wJudge(!!m.ok), wnext: () => { if (W && !g.toss && !["spinning", "won"].includes(g.step)) this.wPass(""); }, wtoss: () => { if (W && g.step === "ready") { g.step = "toss"; g.until = Date.now() + 900; S.rid++; this.fx("open"); } }, wend: () => W && g.step !== "won" && this.wEnd(), xstop: () => { if (F || W) { S.phase = "idle"; S.g = null; } } }[a];
    if (!go) return false; go(); this.changed(); return true;
  },
  showTick(now) {
    const S = this.S, g = S.g; if (!g) return; if (S.phase === "feud") { if (["fans", "play", "steal"].includes(g.step) && !g.up) { const l = Math.ceil((g.end - now) / 1000); if (l <= 0) { g.up = true; this.fx("up"); this.changed(); } else if (l <= 5 && l !== this.lastTick) { this.lastTick = l; this.fx("tick", l <= 3); } } return; }
    if (S.phase !== "wheel") return; if (g.step === "spinning" && now >= g.until) { this.wLand(); return this.changed(); }
    if (g.step === "toss" && now >= g.until) { if (g.pos.length >= g.order.length) this.wEnd(); else { g.pos.push(g.order[g.pos.length]); g.until = now + S.set.tossMs; this.fx("tick"); } return this.changed(); }
    if (["letter", "vowel", "solve", "tans"].includes(g.step)) { const l = Math.ceil((g.end - now) / 1000); if (l <= 0) { if (g.step === "solve" || g.step === "tans") return this.wJudge(false); this.fx("up"); this.wPass("Out of time"); return this.changed(); } if (l <= 5 && l !== this.lastTick) { this.lastTick = l; this.fx("tick", l <= 3); } }
  },
  showView(host) {
    const S = this.S, g = S.g; if (!g) return {};
    if (S.phase === "feud") return { fd: { q: g.step === "intro" && !host ? "" : g.q, step: g.step, ans: g.ans.map((a) => a.open || host ? { t: a.t, p: a.p, open: a.open } : { open: false }), pair: g.pair, reps: g.reps, who: this.fWho(), next: this.fNext(), win: g.win, ctl: g.ctl, other: g.ctl === null ? null : this.fOther(), strikes: g.strikes, bank: g.bank, mult: g.mult, end: g.end, up: g.up, won: g.won || 0, wonBy: g.wonBy ?? null, ...(host ? { undo: S.fprev?.length || 0 } : {}) } };
    if (S.phase !== "wheel") return {}; let i = -1; const vis = (c) => { i++; return !isL(c) || g.solved || g.got.includes(c) || g.pos.includes(i) ? c : "_"; };
    const rows = rowsOf(g.t).map((r, k) => { if (k) i++; return [...r].map(vis).join(""); });
    return { wh: { toss: g.toss, cat: g.cat, rows, step: g.step, who: this.wP()?.id || null, turn: g.turn, seats: g.seats, money: g.money, got: g.got, val: g.val, msg: g.msg, end: g.end, ang: g.ang, out: g.out, worth: g.toss ? this.wWorth() : 0, win: g.win || null, spin: this.wHas(false), vow: S.set.vowel, hasV: this.wLeft(true).length > 0, ...(host ? { t: g.t } : {}) } };
  }
};

// ---------- TV ----------
const WHEEL_SVG = (() => { const p = (r, a) => [50 + r * Math.sin(a * Math.PI / 180), 50 - r * Math.cos(a * Math.PI / 180)].map((x) => x.toFixed(2)).join(" "); return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49.5" fill="#0b2227"/>${WEDGE.map(([t, k], i) => { const a = i * 22.5, dark = /ffd23f|dff3|f4fb/.test(k); return `<path d="M50 50L${p(47, a)}A47 47 0 0 1 ${p(47, a + 22.5)}Z" fill="${k}" stroke="#0b2227" stroke-width=".7"/><text transform="rotate(${a + 11.25} 50 50) translate(50 7) rotate(90)" font-size="${t.length > 5 ? 4.6 : 6.6}" text-anchor="start" dominant-baseline="central" fill="${dark ? "#0b2227" : "#fff"}">${t}</text>`; }).join("")}${WEDGE.map((_, i) => `<circle cx="${p(48.3, i * 22.5).split(" ")[0]}" cy="${p(48.3, i * 22.5).split(" ")[1]}" r=".9" fill="${i % 2 ? "#ffd23f" : "#f04438"}"/>`).join("")}<circle cx="50" cy="50" r="9" fill="#f4fbff" stroke="#0b2227"/></svg>`; })();
function showTV(G, V) {
  const s = G.S, g = s.g; if (s.phase === "feud") return `<div class="fd" data-n="${g.ans.length}" data-r="${s.rid}"><div id="fq"></div><div class="fmid"><div id="fl"></div><div class="fgrid" style="--r:${Math.ceil(g.ans.length / 2)}">${g.ans.map((_, i) => `<div class="fa" id="fa${i}"></div>`).join("")}</div><div id="fr"></div></div><div id="fs"></div><div id="fxx"></div></div>`;
  if (s.phase === "wheel") return `<div class="wh ${g.toss ? "toss" : ""}">${g.toss ? "" : `<div class="whl"><i class="ptr"></i><div id="wsvg">${WHEEL_SVG}</div><img src="${spriteURL("tree")}" alt=""></div>`}<div class="wr"><div id="wpz"></div><p id="wcat"></p><div id="wmsg"></div><div id="wst"></div></div></div>`; return null;
}
function syncShow(G) {
  const s = G.S, g = s.g; if (!g || !["feud", "wheel"].includes(s.phase)) return; const V = G.showView(false), P = (id) => G.P(id), tn = (i) => `<span style="color:${TEAMC[i]}">${esc(s.teams[i].name)}</span>`, n = Date.now(), sec = Math.max(0, Math.ceil((g.end - n) / 1000)), face = (id, c = "") => { const p = P(id); return p ? `<div class="vsp ${c}">${ava(p.av, "big")}<b>${esc(p.name)}</b><i style="color:${TEAMC[p.team]}">${esc(s.teams[p.team].name)}</i></div>` : ""; };
  if (s.phase === "feud") {
    const f = V.fd; put($("#fq"), g.step === "intro" ? `<p class="kind">Family Face-Off<b>${g.mult > 1 ? `Points times ${g.mult}` : ""}</b></p><h1>${tn(g.pair[0])} and ${tn(g.pair[1])}, step up</h1>` : `<h1 class="${f.q.length > 62 ? "long" : ""}">${esc(f.q)}</h1>`);
    g.ans.forEach((a, i) => { const e = $("#fa" + i); if (put(e, a.open ? `<b>${esc(a.t)}</b><em>${a.p}</em>` : `<span>${i + 1}</span>`)) e.classList.toggle("on", a.open); });
    const side = (k) => { const t = g.pair[k], act = g.step === "done" ? g.wonBy === t : g.step === "steal" ? f.other === t : g.ctl === t || g.win === t; return ["intro", "face", "fans"].includes(g.step) ? face(g.reps[k], g.step === "fans" && g.cur === k ? "act" : "") : `<div class="ft ${act ? "act" : ""}"><b>${tn(t)}</b>${g.ctl === t ? `<div class="sx">${[0, 1, 2].map((i) => `<i class="${i < g.strikes ? "on" : ""}">X</i>`).join("")}</div>` : ""}</div>`; }; put($("#fl"), side(0)); put($("#fr"), side(1));
    const w = P(f.who); put($("#fs"), { intro: "", face: `<p class="status go">Buzz!</p>`, fans: `<p class="fst">${esc(w?.name)}, your answer?<b data-fsec></b></p>`, choose: `<p class="fst">${g.win === null ? "" : tn(g.win)} play or pass?</p>`, play: `<p class="fst"><em>${g.bank}</em>${esc(w?.name || "")}, you're up<b data-fsec></b></p>`, steal: `<p class="fst"><em>${g.bank}</em>${f.other === null ? "" : tn(f.other)} can steal! ${esc(w?.name || "")}, say your team's answer<b data-fsec></b></p>`, done: `<p class="fst big"><em>+${g.won || 0}</em>${g.wonBy == null ? "" : tn(g.wonBy)} takes the round</p>` }[g.step] || "");
    const e = $("[data-fsec]"), t = g.up ? "Time" : String(sec); if (e && e.textContent !== t) e.textContent = t; put($("#fxx"), n < (g.xt || 0) ? `<div>${"X".repeat(Math.min(3, g.xn || 1)).split("").map((x) => `<i>${x}</i>`).join("")}</div>` : ""); return;
  }
  const w = V.wh, c = P(w.who); const sv = $("#wsvg"); if (sv) { const tr = `rotate(${g.ang}deg)`; if (sv._a !== g.ang) { sv.style.transition = sv._a === undefined ? "none" : "transform 4.2s cubic-bezier(.12,.62,.16,1)"; sv.style.transform = tr; sv._a = g.ang; } }
  const L = Math.max(...w.rows.map((r) => r.length)); put($("#wpz"), `<div class="pz" style="--c:${Math.max(12, L)}">${w.rows.map((r) => `<div>${[...r].map((x) => x === " " ? "<u></u>" : `<i class="${x === "_" ? "" : "on"}">${x === "_" ? "" : esc(x)}</i>`).join("")}</div>`).join("")}</div>`); put($("#wcat"), `${esc(w.cat)}${g.toss && !g.solved && g.step !== "ready" ? `<b>Worth ${w.worth}</b>` : ""}`);
  const act = { ready: "Letters appear one by one. Buzz when you can solve it", toss: "Buzz when you know it!", tans: `${esc(c?.name)}, what is it?`, spin: `${esc(c?.name || "Next")}, ${w.spin ? "spin, buy a vowel or solve" : "buy a vowel or solve"}`, spinning: "Round and round it goes", letter: `${esc(c?.name)}, pick a letter`, vowel: `${esc(c?.name)}, pick a vowel`, solve: `${esc(c?.name)}, solve it!`, won: g.win ? `${esc(P(g.win.id)?.name)} solved it! +${g.win.d}` : "Nobody got that one" }[g.step];
  put($("#wmsg"), `${w.msg ? `<p class="wm">${esc(w.msg)}</p>` : ""}<p class="fst ${g.step === "won" ? "big" : ""}">${c && g.step !== "won" ? ava(c.av) : ""}${act}${["letter", "vowel", "solve", "tans"].includes(g.step) ? "<b data-fsec></b>" : ""}</p>`); const e = $("[data-fsec]"); if (e && e.textContent !== String(sec)) e.textContent = sec;
  put($("#wst"), g.toss ? "" : `<div class="seats">${g.seats.map((x, i) => `<span class="${i === g.turn && g.step !== "won" ? "on" : ""}" ${x.t !== undefined ? `style="--team:${TEAMC[x.t]}"` : ""}>${esc(x.t !== undefined ? s.teams[x.t].name : P(x.p)?.name || "Left")}<b>${g.money[i]}</b></span>`).join("")}</div>${g.got.length ? `<p class="used">Used ${[...g.got].sort().join(" ")}</p>` : ""}`);
}

// ---------- phones ----------
function showKind(V) { const f = V.fd, w = V.wh, me = V.players.find((p) => p.id === V.you); if (f && f.step === "choose" && me?.team === f.win) return "fch"; if (w && w.who === V.you) return { spin: "wspin", letter: "wlet", vowel: "wvow", solve: "wsol", tans: "wsol" }[w.step] || null; return null; }
const miniPz = (w) => `<div class="mpz">${w.rows.map((r) => `<div>${[...r].map((x) => x === " " ? "<u></u>" : `<i class="${x === "_" ? "" : "on"}">${x === "_" ? "" : esc(x)}</i>`).join("")}</div>`).join("")}</div>`;
const keys = (w, v) => `<div class="kys">${[...ABC].filter((c) => VOW.includes(c) === v).map((c) => `<button data-a="wl" data-c="${c}" ${w.got.includes(c) ? "disabled" : ""}>${c}</button>`).join("")}</div>`;
function showForm(kind, V) { if (kind === "fch") return `<div class="pkf"><p class="bigq">${esc(V.fd.q)}</p><button class="btn go xl two_" data-a="fch" data-i="1">Play it<small>Our team gives the answers</small></button><button class="btn gold xl two_" data-a="fch" data-i="0">Pass it to them<small>They have to give the answers</small></button><div id="tl"></div></div>`; if (kind === "wsol") return `<form class="typef" id="tf"><div id="tl"></div><label for="ti">The whole puzzle</label><input id="ti" maxlength="80" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="send"><button class="btn red xl">Solve it</button></form>`; if (["wspin", "wlet", "wvow"].includes(kind)) return `<div class="pkf"><div id="tl"></div></div>`; return null; }
function showLog(kind, V) { const w = V.wh; if (!w) return ""; const top = `${miniPz(w)}<p class="rolep">${esc(w.cat)}</p>`, m = w.money[w.turn] || 0; if (kind === "wsol") return top; if (kind === "wlet") return `${top}${keys(w, false)}`; if (kind === "wvow") return `${top}${keys(w, true)}`;
  return `${top}<p class="fine">This round: ${m} points</p>${w.spin ? `<button class="btn red xl spinb" data-a="wspin">Spin the wheel</button>` : ""}<button class="btn gold xl" data-a="wask" data-k="solve">Solve it</button><button class="btn" data-a="wask" data-k="vowel" ${m >= w.vow && w.hasV ? "" : "disabled"}>Buy a vowel for ${w.vow}</button>`; }

// ---------- host ----------
function hostShowPanel(V, H, seg, row) {
  const n = V.nx, two = new Set(V.players.filter((p) => p.on).map((p) => p.team)).size > 1;
  if (V.mode === "feud") { const x = n.feud; return `${two && V.set.teams ? "" : V.set.teams ? `<p class="warn">You need players on at least two teams. Move people in the Players tab.</p>` : ""}${x ? `<div class="hq"><p class="kind">Up next<b>${x.ans.length} answers</b></p><p class="hp">${esc(x.q)}</p><p class="fine">Top answer: ${esc(x.ans[0]?.t)}</p></div><div class="row"><button class="btn go xl" data-a="feud" data-key=" ">Set up this one${kb("Space")}</button><button class="btn" data-a="reroll" data-k="feud" data-key="d">Different one${kb("D")}</button></div>` : `<p class="hs">No questions in the list</p>`}<p class="fine">One person from each team faces off. The winners play or pass, answer one at a time, and get three strikes before the other team can steal.</p><details class="box"><summary>Face-off settings</summary><p class="lab">Points this round</p>${seg("feudMult", [[1, "Regular"], [2, "Double"], [3, "Triple"]])}${row("Seconds to answer", "feudSecs", 1)}</details>`; }
  const x = n.puzzles; return `<p class="lab">How to play</p>${seg("wheelStyle", [["spin", "Spin the wheel"], ["toss", "Speed round"]])}<p class="fine">${V.set.wheelStyle === "toss" ? "Letters pop up one by one. First to buzz and solve it wins, and sooner is worth more." : "Take turns spinning, picking letters and solving on phones. Works with teams or everyone solo."}</p>${x ? `<div class="hq"><p class="kind">Up next<b>${esc(x.cat)}</b></p><p class="ha">${esc(x.t)}</p></div><div class="row"><button class="btn go xl" data-a="wheel" data-key=" ">Set up this puzzle${kb("Space")}</button><button class="btn" data-a="reroll" data-k="puzzles" data-key="d">Different puzzle${kb("D")}</button></div>` : `<p class="hs">No puzzles in the list</p>`}<details class="box"><summary>Wheel settings</summary>${H.tog("teams", "Play in teams", "Off: every player gets their own turn")}${row("Seconds to pick or solve", "wheelSecs", 5)}${row("A vowel costs", "vowel", 50)}${row("A wrong speed-round answer costs", "missPts", 10)}</details>`;
}
function hostShowLive(V, nm) {
  const f = V.fd, w = V.wh, T = (i) => esc(V.teams[i]?.name || ""), stop = `<button class="btn" data-a="xstop">Leave this round</button>`;
  if (f) { const tap = ["fans", "play", "steal"].includes(f.step), un = f.undo ? `<button class="btn" data-a="fundo">Take back my last tap</button>` : "";
    const st = { intro: `${nm(f.reps[0])} and ${nm(f.reps[1])}, step up`, face: "Read it out loud. Waiting for a buzz", fans: `${nm(f.who)} is answering`, choose: `${T(f.win)}: play or pass?`, play: `${f.who ? nm(f.who) + ` for ${T(f.ctl)}` : T(f.ctl)}`, steal: `${nm(f.who)} gives ${T(f.other)}'s one guess to steal`, done: `${T(f.wonBy)} wins ${f.won} points` }[f.step];
    return `<div class="hq"><p class="kind">Family Face-Off<b>${f.bank} in the pot${f.mult > 1 ? ` x${f.mult}` : ""}</b></p><p class="hp">${esc(f.q)}</p></div><p class="hs">${st}${tap ? ` <span>${f.up ? "Time's up" : "<span data-hclock></span>"}</span>` : ""}${f.step === "play" ? ` Strikes: ${f.strikes}` : ""}</p>
    ${f.step === "intro" ? `<button class="btn go xl" data-a="fgo" data-key=" ">Show the question${kb("Space")}</button>` : ""}${f.step === "face" ? `<div class="row">${f.reps.map((id, i) => `<button class="btn" data-a="fbz" data-i="${i}">${nm(id)} was first</button>`).join("")}</div>` : ""}${f.step === "choose" ? `<div class="row"><button class="btn go xl" data-a="fch" data-i="1" data-key=" ">Play${kb("Space")}</button><button class="btn gold xl" data-a="fch" data-i="0">Pass</button></div>` : ""}
    ${f.step === "intro" ? "" : `<p class="lab">${tap ? "Tap the answer they said" : "Answers"}</p><div class="fk">${f.ans.map((a, i) => `<button data-a="fa" data-i="${i}" data-key="${i + 1}" ${tap && !a.open ? "" : "disabled"} class="${a.open ? "on" : ""}"><span>${i + 1}. ${esc(a.t)}</span><b>${a.p}</b></button>`).join("")}</div>`}${tap ? `<button class="btn red xl" data-a="fa" data-i="-1" data-key="x">${f.step === "play" ? "Strike" : "Not up there"}${kb("X")}</button>` : ""}${f.step === "done" ? `${f.ans.some((a) => !a.open) ? `<button class="btn gold xl" data-a="frest" data-key="r">Show the rest of the answers${kb("R")}</button>` : ""}<button class="btn go xl" data-a="xstop" data-key=" ">Done${kb("Space")}</button>` : ""}${un}${f.step === "done" ? "" : stop}`; }
  if (w) { const c = w.who ? nm(w.who) : "", judge = `<button class="btn go xl" data-a="wj" data-i="1" data-key="y">They solved it${kb("Y")}</button><button class="btn red xl" data-a="wj" data-i="0" data-key="n">Not it${kb("N")}</button>`;
    return `<div class="hq"><p class="kind">${esc(w.cat)}${w.toss ? `<b>Worth ${w.worth}</b>` : ""}</p><p class="ha">${esc(w.t)}</p></div><p class="hs">${{ ready: "Ready when you are", toss: "Waiting for a buzz", tans: `${c} is solving <span data-hclock></span>`, spin: `${c}'s turn`, spinning: "Spinning", letter: `${c} is picking a letter <span data-hclock></span>`, vowel: `${c} is picking a vowel <span data-hclock></span>`, solve: `${c} is solving <span data-hclock></span>`, won: w.win ? `${nm(w.win.id)} won ${w.win.d} points` : "Nobody got it" }[w.step]}</p>
    ${w.step === "ready" ? `<button class="btn go xl" data-a="wtoss" data-key=" ">Start the letters${kb("Space")}</button>` : ""}${w.step === "spin" ? `<p class="fine">They can do this on their phone, or you can do it for them.</p>${w.spin ? `<button class="btn go xl" data-a="wspin" data-key=" ">Spin for them${kb("Space")}</button>` : ""}<div class="row"><button class="btn" data-a="wask" data-k="solve">They want to solve</button><button class="btn" data-a="wask" data-k="vowel" ${w.money[w.turn] >= w.vow && w.hasV ? "" : "disabled"}>Buy a vowel</button></div>` : ""}${w.step === "letter" ? keys(w, false) : w.step === "vowel" ? keys(w, true) : ""}${["solve", "tans"].includes(w.step) ? judge : ""}${w.step === "won" ? `<button class="btn go xl" data-a="xstop" data-key=" ">Done${kb("Space")}</button>` : `${w.toss || w.step === "spinning" ? "" : `<button class="btn" data-a="wnext">Skip to the next player</button>`}<div class="row"><button class="btn" data-a="wend">Show the answer</button>${stop}</div>`}`; }
  return null;
}
