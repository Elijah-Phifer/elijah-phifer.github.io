// Karaoke night, and the end-of-party recap. Mixed into Jukebox (the TV), plus the phones' karaoke panels.
// Loaded before app.js. S.K = { ph, cur, q, round, last, done, auto }. ph is wait (music between singers), call, or sing.
"use strict";
const PICKS = [["Sweet Caroline", "Neil Diamond"], ["My Girl", "The Temptations"], ["Before He Cheats", "Carrie Underwood"], ["I Wanna Dance with Somebody", "Whitney Houston"], ["Bohemian Rhapsody", "Queen"], ["Santa Baby", "Eartha Kitt"], ["Don't Stop Believin'", "Journey"], ["Friends in Low Places", "Garth Brooks"], ["All I Want for Christmas Is You", "Mariah Carey"], ["Respect", "Aretha Franklin"], ["Livin' on a Prayer", "Bon Jovi"], ["Last Christmas", "Wham!"], ["Dancing Queen", "ABBA"], ["Tennessee Whiskey", "Chris Stapleton"], ["Let It Go", "Idina Menzel"], ["This Christmas", "Donny Hathaway"]];
const MAX_SING = 3; // songs one phone can have waiting
const AUTO = [[0, "When I press start"], [5, "5 seconds after the call"], [10, "10 seconds after the call"], [20, "20 seconds after the call"], [30, "30 seconds after the call"]];
const newK = (auto = 10) => ({ ph: "wait", cur: null, q: [], round: 0, last: {}, done: [], auto });
const KARA = /karaoke|sing[ -]?along|instrumental|backing track|minus one/i;
// "Let It Go - Frozen (Karaoke Version)" becomes "Let It Go - Frozen"
const kTitle = (s) => clip(s, 200).replace(/\s*[([][^)\]]*\b(karaoke|instrumental|lyrics?|sing[ -]?along|backing|official|video|audio)\b[^)\]]*[)\]]/gi, "").replace(/\s*[|•]\s*[^|•]*karaoke[^|•]*/gi, "").replace(/\b(karaoke( version| video)?|with lyrics)\b/gi, "").replace(/^[\s\-–—:|•]+|[\s\-–—:|•]+$/g, "").replace(/\s{2,}/g, " ").slice(0, 110) || clip(s, 110);

// ---------- applause, made from a few hundred separate claps so there is no sound file to load
const Crowd = {
  buf(ctx) {
    if (this.b) return this.b; const R = ctx.sampleRate, len = 5.5, n = Math.floor(R * len), b = this.b = ctx.createBuffer(2, n, R);
    for (let ch = 0; ch < 2; ch++) {
      const o = b.getChannelData(ch);
      for (let p = 0; p < 34; p++) { // one person: a steady clapper with their own pitch, distance and timing
        const f = 700 + Math.random() * 1500, gain = 0.25 + Math.random() * 0.75, gap = 0.17 + Math.random() * 0.12, stop = len - 1.6 + Math.random() * 1.4;
        for (let t = Math.random() * 0.5; t < stop; t += gap * (0.85 + Math.random() * 0.3)) {
          const w = 2 * Math.PI * f * (0.9 + Math.random() * 0.2) / R, r = 0.965, a1 = 2 * r * Math.cos(w), a2 = -r * r, at = Math.floor(t * R), m = Math.min(n - at, Math.floor(R * 0.035)); let y1 = 0, y2 = 0;
          for (let i = 0; i < m; i++) { const x = (Math.random() * 2 - 1) * Math.exp(-i / (R * 0.004)), y = x + a1 * y1 + a2 * y2; y2 = y1; y1 = y; o[at + i] += y * gain; }
        }
      }
      for (const [d, g] of [[0.031, 0.35], [0.067, 0.22], [0.113, 0.13]]) { const k = Math.floor(R * d); for (let i = n - 1; i >= k; i--) o[i] += o[i - k] * g; } // the room
      let top = 0; for (let i = 0; i < n; i++) { const t = i / R; o[i] *= Math.min(1, t / 0.35) * Math.min(1, (len - t) / 1.5); top = Math.max(top, Math.abs(o[i])); }
      for (let i = 0; i < n; i++) o[i] = Math.tanh((o[i] / top) * 2.2) * 0.8;
    }
    return b;
  },
  clap(vol, duck) { // duck: stay lower at first so a spoken name is heard
    try {
      const c = this.c ||= new AudioContext(); c.resume(); const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = this.buf(c); s.connect(g).connect(c.destination);
      g.gain.setValueAtTime(vol * (duck ? 0.35 : 0.9), t); if (duck) { g.gain.setValueAtTime(vol * 0.35, t + 2.3); g.gain.linearRampToValueAtTime(vol * 0.9, t + 2.9); } s.start(); this.n = (this.n || 0) + 1;
    } catch (e) {}
  },
  say(text, vol) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.volume = Math.min(1, vol * 1.25); u.rate = 0.98; speechSynthesis.speak(u); this.said = text; } catch (e) {} },
};

const Karaoke = {
  get kara() { return this.S.mode === "kara"; },
  setMode(mode) { // juke, kara or over
    const S = this.S, was = S.mode; if (mode === was || !["juke", "kara", "over"].includes(mode)) return;
    const sang = S.K && S.K.ph !== "wait"; clearTimeout(this.kt); this.kAt = 0; if (sang) this.unCall();
    S.mode = mode; if (mode === "kara") S.K ||= newK();
    if (mode === "over") { this.playing = false; clearTimeout(this.dog); this.note(""); try { this.p?.stopVideo(); speechSynthesis.cancel(); } catch (e) {} Crowd.clap(S.vol / 100); return this.changed(); }
    if (was === "over" || sang) return this.advance();
    this.changed();
  },
  unCall() { const K = this.S.K; if (K.cur) K.q.unshift(K.cur); K.cur = null; K.ph = "wait"; }, // put an interrupted singer back at the front
  addSinger(m, g) {
    if (!isId(m.v)) return "That link doesn't look like a YouTube video.";
    const S = this.S, K = S.K, by = clip(m.by, 40) || g.name, pid = g.local ? "n:" + by.toLowerCase() : g.id;
    if (S.bad.includes(m.v)) return "YouTube won't let that one play here. Try another version.";
    if (K.q.some((q) => q.pid === pid && q.v === m.v)) return "That song is already in line for you.";
    if (!g.host && K.q.filter((q) => q.pid === pid).length >= MAX_SING) return `You have ${MAX_SING} songs in line. Add more after you sing one.`;
    if (K.q.length >= 200) return "The line is full. Try again soon.";
    // fair turns: a person's next song goes one round after their last, and everyone in a round sings before the next round
    const rs = [K.last[pid], ...K.q.filter((q) => q.pid === pid).map((q) => q.r)].filter((x) => x != null), r = Math.max(K.round, rs.length ? Math.max(...rs) + 1 : 0);
    const it = { u: ++S.n, v: m.v, t: kTitle(m.t) || "A karaoke song", a: clip(m.a, 60), by, pid, r }; let at = K.q.length;
    if (K.first === pid) { at = 0; it.r = K.round; K.first = null; } else while (at > 0 && K.q[at - 1].r > r) at--;
    K.q.splice(at, 0, it); this.changed(); toast(`${by} signed up to sing`);
    return at ? `You're in. ${at} ${at > 1 ? "singers are" : "singer is"} ahead of you.` : "You're in, and you're up next!";
  },
  karaHost(m, c) {
    const S = this.S, K = S.K, i = K.q.findIndex((q) => q.u === m.u);
    if (m.c === "call") this.callUp();
    else if (m.c === "ksing" && K.ph === "call") this.sing();
    else if (m.c === "khold" && K.ph === "call") this.kAt = 0;
    else if (m.c === "klater" && K.ph === "call") { const it = K.cur; K.cur = null; K.ph = "wait"; this.kAt = 0; K.q.splice(1, 0, it); this.advance(); }
    else if (m.c === "kagain" && K.ph === "sing") this.load();
    else if (m.c === "kend" && K.ph === "sing") this.finish();
    else if (m.c === "kauto" && AUTO.some((a) => a[0] === m.x)) K.auto = m.x;
    else if (m.c === "kremove" && i >= 0) K.q.splice(i, 1);
    else if (m.c === "ktop" && i >= 0) K.q.unshift(...K.q.splice(i, 1));
    this.changed();
  },
  callUp() {
    const S = this.S, K = S.K; if (K.ph !== "wait" || !K.q.length) return;
    clearTimeout(this.kt); clearTimeout(this.dog); const it = K.cur = K.q.shift(); K.ph = "call"; K.round = Math.max(K.round, it.r); K.last[it.pid] = Math.max(it.r, K.last[it.pid] ?? 0);
    this.playing = false; this.note(""); try { this.p?.pauseVideo(); } catch (e) {}
    this.kAt = K.auto ? Date.now() + K.auto * 1000 : 0; Crowd.clap(S.vol / 100, true); Crowd.say(`Give it up for ${it.by}!`, S.vol / 100); this.changed();
  },
  sing() { const S = this.S, K = S.K; this.kAt = 0; K.ph = "sing"; S.now = { v: K.cur.v, k: 1 }; S.meta[K.cur.v] = { t: K.cur.t, a: K.cur.a }; this.playing = false; this.load(); this.changed(); },
  finish() { // applause, a short breath, then music until the host calls the next singer
    const S = this.S, K = S.K; if (K.ph !== "sing") return; K.done.push({ by: K.cur.by, t: K.cur.t }); K.cur = null; K.ph = "wait"; this.playing = false;
    try { this.p?.pauseVideo(); } catch (e) {} Crowd.clap(S.vol / 100); clearTimeout(this.kt); this.kt = setTimeout(() => this.advance(), 5000); this.changed();
  },
  singFail() { // YouTube refused the singer's video: they keep their spot and pick another version
    if (this.failing) return; this.failing = true; const S = this.S, K = S.K, it = K.cur; S.bad.push(it.v); K.cur = null; K.ph = "wait"; K.first = it.pid; this.playing = false;
    this.note(`YouTube won't play that version. ${it.by}, pick another one and you'll go next.`);
    for (const [c, g] of this.conns) if (g.id === it.pid || g.host) this.tell(c, { k: "toast", m: `YouTube won't play that version. ${g.id === it.pid ? "Pick another one and you'll go next." : it.by + " can pick another and goes next."}` });
    clearTimeout(this.kt); this.kt = setTimeout(() => this.advance(), 6000); this.changed();
  },
  tickKara() { if (this.kara && this.S.K.ph === "call" && this.kAt && Date.now() >= this.kAt) this.sing(); },
  karaView() { const K = this.S.K; if (!K) return null; const pub = (q) => q && { u: q.u, t: q.t, a: q.a, by: q.by }; return { ph: K.ph, cur: pub(K.cur), q: K.q.map(pub), auto: K.auto, left: this.kAt ? Math.max(0, this.kAt - Date.now()) : 0, sung: K.done }; },
  mySongs(id) { const K = this.S.K; return this.kara ? [K.cur, ...K.q].filter((q) => q && q.pid === id).map((q) => q.u) : []; },
  drawKara(V) { // the TV
    const tv = $(".tv"), k = V.kara, on = V.mode === "kara", over = V.mode === "over"; tv.classList.toggle("kar", on); tv.classList.toggle("singing", on && k.ph !== "wait"); tv.classList.toggle("over", over);
    $(".kbar").hidden = $(".klist").hidden = !on; $(".kcall").hidden = !(on && k.ph === "call"); $(".recap").hidden = !over; $("#joinsay").textContent = on ? "Scan to sign up and sing" : "Scan to queue songs and vote";
    if (over) { $("h1").textContent = "That's a wrap!"; put($(".recap"), recap(V) + '<button id="again">Start a new party</button>'); return; }
    if (!on) return; const nx = k.q[0], who = (q) => `<div><b>${esc(q.by)}</b><span>${esc(q.t)}</span></div>`;
    $("h1").textContent = k.ph === "wait" ? "Karaoke time!" : k.cur.by;
    put($(".kbar"), k.ph === "sing" ? `<div class="kc">${MIC}${who(k.cur)}</div>${nx ? `<div class="kc dim"><em>Next</em>${who(nx)}</div>` : ""}` : k.ph === "call" ? "" : nx ? `<div class="kc up"><em>Up next</em>${who(nx)}</div>` : `<div class="kc up">${MIC}<div><b>Who's singing first?</b><span>Scan the code to sign up</span></div></div>`);
    if (k.ph === "call") put($(".kcall"), `<p>Give it up for</p><strong>${esc(k.cur.by)}</strong><p>singing ${esc(k.cur.t)}</p>${k.left ? '<p class="go">Starting in <span class="secs"></span></p>' : '<p class="go">Come on up!</p>'}`);
    const list = k.ph === "wait" ? k.q.slice(1) : k.q;
    put($(".klist"), (list.length ? `<h2>${k.ph === "wait" ? "After that" : "Up next"}</h2><ol class="stack">${list.slice(0, 14).map((q) => `<li class="strip one">${thumb(q.v)}<div><b>${esc(q.by)}</b><span>${esc(q.t)}</span></div></li>`).join("")}</ol>` : "") + (list.length > 4 ? "" : `<div class="empty">${MIC}<b>${nx ? "Room for more" : "The mic is open"}</b><p>Scan the code, pick any song and get in line.</p></div>`) + (k.ph === "wait" ? `<p class="say2">Playing ${esc(V.now.t)} by ${esc(V.now.a)}</p>` : ""));
    clock(k.left);
  },
};
const MIC = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4zM5 11h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.900V20h3v2H8v-2h3v-2.100A7 7 0 0 1 5 11z"/></svg>';

// the end of the night, on the TV and phones
function recap(V) {
  const R = results(V.rank), sung = V.kara?.sung || [], names = [...new Set(sung.map((s) => s.by))], tie = R.win.length > 1, place = ["", "Second place", "Third place"];
  const lows = R.torn ? 1 : 2, of = (l, n) => l.length > n ? ` (${l.length} songs)` : "";
  const card = (h, s, cls, ic, say) => `<li class="strip ${cls}">${ic}${thumb(s.v)}<div><small>${h}</small><b>${esc(s.t)}</b><span>${esc(s.a)}</span><small class="sl">${say || scoreLine(s)}</small></div></li>`;
  const next = R.next.map((s, i) => card(place[R.win.length + i], s, "", TROPHY)).join("");
  const end = (R.torn ? card("Most controversial", R.torn, "torn", SPLIT, `${R.torn.hi} loved it, ${R.torn.lo} didn't`) : "") + R.low.slice(0, lows).map((s) => card(R.low.length > 1 ? "Tied for lowest rated" + of(R.low, lows) : "Lowest rated", s, "low", STAR)).join("");
  return (R.win.length ? `<ul class="${tie ? "duo" : "stack"}">${R.win.slice(0, 4).map((s) => card(tie ? "Tied for song of the night" + of(R.win, 4) : "Song of the night", s, "gold", CROWN)).join("")}</ul>${next ? `<ul class="duo">${next}</ul>` : ""}${end ? `<ul class="duo">${end}</ul>` : ""}${R.all.length > 2 && !R.torn ? '<p class="agree">No song split the room tonight.</p>' : ""}` : "")
    + (names.length ? `<div class="sang">${MIC}<div><b>${sung.length} karaoke song${sung.length > 1 ? "s" : ""}</b><span>Take a bow, ${esc(names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.at(-1) : names[0])}!</span></div></div>` : "")
    + (R.win.length || names.length ? "" : "<p>Thanks for coming!</p>");
}

// what a guest sees at the top of the phone during karaoke
function singPanel(k, mine) {
  const i = k.q.findIndex((q) => mine.includes(q.u)), me = k.cur && mine.includes(k.cur.u);
  const top = k.ph === "call" ? (me ? `<div class="big won"><b>You're up, ${esc(k.cur.by)}!</b><span>Head to the mic for ${esc(k.cur.t)}</span></div>` : `<div class="big"><b>${esc(k.cur.by)}</b><span>is on the way up to sing ${esc(k.cur.t)}</span></div>`)
    : k.ph === "sing" ? `<div class="big"><small>Singing now</small><b>${esc(k.cur.by)}</b><span>${esc(k.cur.t)}</span></div>` : k.q[0] ? `<div class="big${i === 0 ? " won" : ""}"><small>Up next</small><b>${i === 0 ? "You're next, " + esc(k.q[0].by) + "!" : esc(k.q[0].by)}</b><span>${esc(k.q[0].t)}</span></div>` : '<div class="big"><b>Karaoke time!</b><span>Nobody is in line yet. Go first!</span></div>';
  const n = i < 0 ? 0 : i + (k.cur ? 1 : 0); return top + (n ? `<p>${n} singer${n > 1 ? "s go" : " goes"} before you.</p>` : "");
}
// the host's karaoke buttons
function singControls(k) {
  const nx = k.q[0], who = (q) => `<p><b>${esc(q.by)}</b><br>${esc(q.t)}</p>`;
  return `<h2>${k.ph === "wait" ? (nx ? "Next singer" : "Nobody is in line yet") : k.ph === "call" ? "Coming up to the mic" : "Singing now"}</h2>` + (k.ph === "wait" ? (nx ? who(nx) + `<button class="go1" data-h="call">Call up ${esc(clip(nx.by, 24))}</button>` : '<p class="hint">Guests sign up from their phones. You can add people too.</p>')
    : k.ph === "call" ? who(k.cur) + `<button class="go1" data-h="ksing">Start the song now</button><div class="row">${k.left ? '<button class="quiet" data-h="khold">Hold for me (<span class="secs"></span>)</button>' : ""}<button class="quiet" data-h="klater">Not here, try later</button></div>`
    : who(k.cur) + '<button class="go1" data-h="kend">End the song</button><div class="row"><button class="quiet" data-h="kagain">Start it over</button></div>')
    + `<label for="kauto">Song starts</label><select id="kauto">${AUTO.map(([n, t]) => `<option value="${n}"${n === k.auto ? " selected" : ""}>${t}</option>`).join("")}</select>`;
}
