// What each player's phone says: one "what to do now" panel for every moment of every game.
// If there is something to press, guide() returns btn. If not, the big area is a flat message that says so.
"use strict";
const RULES = (V) => {
  const s = V.set, m = V.mode, lose = "A wrong answer costs points.", board = s.board && m !== "partner" ? ["Winning a round earns your team a roll on the Christmas board.", `Everyone stops on the last space before the lodge. Roll a 4, 5 or 6 there or you go back to space ${V.b?.back || 25}.`] : [];
  const say = "Say your answer out loud before the clock runs out.", r = {
    quiz: ["A question goes up on the TV and on this phone.", "Tap Buzz if you know it. The first one in gets the turn.", say, lose],
    assoc: s.assocStyle === "seat" ? [`One person takes the hot seat and gets ${s.setN} words.`, "When you know a song with the word in it, tap Buzz.", `Start singing within ${s.startSecs} seconds.`, "The faster you buzz, the more it's worth."] : [s.assocStyle === "teams" ? "One person from each team plays at a time. This phone tells you when it's you." : "Everybody plays at once.", "A word goes up. Think of a song with that word in the title or lyrics.", "Tap Buzz first, then sing that part out loud.", "The host decides if it counts. A miss costs points."],
    song: s.songStyle === "buzz" ? ["A short piece of a song plays on the TV.", "Need to hear more? Tap the vote button.", "Tap Buzz if you know it, then say the name of the song.", lose] : ["A short piece of a song plays on the TV.", "Need to hear more? Tap the vote button.", "Type the name of the song and send it. Close spelling counts.", s.songStyle === "teams" ? "You can see your teammates' guesses. One right answer scores for the whole team." : "Guess as many times as you like. The first right answer wins."],
    movie: ["Read the clue about a Christmas movie.", { pick: "Tap the right movie out of four. You only get one pick.", buzz: "Tap Buzz if you know it, then say the name of the movie.", type: "Type the name of the movie. The first right answer wins.", teams: "Type the name of the movie. One right answer scores for the whole team." }[s.movieStyle], { pick: "Everyone who's right scores. Faster is worth more.", buzz: lose, type: "Guess as many times as you like.", teams: "You can see your teammates' guesses." }[s.movieStyle], ...(s.peek ? ["Need help? Vote to see a peek of the movie."] : [])],
    feud: ["Two people face off. Buzz, then say the most popular answer.", "The winning team picks play or pass.", "The team playing takes turns saying one answer each.", "Three wrong answers and the other team gets one chance to steal all the points."],
    wheel: s.wheelStyle === "toss" ? ["Letters pop up one at a time.", "Tap Buzz when you can solve the puzzle.", "Type the whole puzzle, or say it out loud.", "Solving sooner is worth more."] : ["On your turn, tap Spin the wheel.", "Pick a letter. You score for every one in the puzzle.", "Keep going until you miss, or hit Coal or Snowed in.", `Vowels cost ${s.vowel}. Tap Solve it when you know the whole thing.`],
    partner: ["You and your partner get the same question on your phones.", "One of you ANSWERS about yourself.", "The other one GUESSES what their partner will say.", `If they match, you score ${s.partPts} points. Then you swap jobs.`]
  };
  return [...r[m], ...board];
};
const rulesHTML = (V) => `<ol class="rules">${RULES(V).map((x) => `<li>${x}</li>`).join("")}</ol>`;
const partnerQ = (q, n) => esc(q).replace(/your partner(&#39;|')s/g, `${n}'s`).replace(/your partner/g, n);

function guide(V, p, o = {}) {
  const P = (id) => V.players.find((x) => x.id === id), nm = (id) => esc(P(id)?.name || "Someone"), T = (i) => esc(V.teams[i]?.name || ""), tm = V.set.teams, mine = T(p.team), all = (ids) => ids.filter(Boolean).map(nm).join(" and ");
  const g = (tone, tag, head, body = "", x = {}) => ({ tone, tag, head, body, ...x }), clk = "<span data-clock></span>", end = "<span data-gend></span>", q = V.q, w = q?.type === "word", song = q?.type === "song", mov = q?.type === "movie", ph = V.phase;
  const watch = (head, body, x) => g("wait", "Just watch", head, body, x);

  if (ph === "lobby") return g("good", "You're in!", "Wait for the host to start", "Tap the big button to jump on the TV, or tap Dance to show off. Tap your name to change it.", { btn: ["test", "Tap me"] });
  if (ph === "final") { const s = tm ? V.teams.map((t) => t.score) : V.players.map((x) => x.score), me = tm ? V.teams[p.team].score : p.score, r = s.filter((x) => x > me).length; return g(r ? "wait" : "good", "Game over", r ? "Thanks for playing!" : tm ? `Team ${mine} wins!` : "You win!", r ? "Look at the TV to see who won." : "Take a bow.", { zone: `<b class="bigz">${["1st", "2nd", "3rd"][r] || r + 1 + "th"} place</b>` }); }

  if (V.b?.turn && ph === "board") {
    const t = V.b.turn, us = p.team === t.t, tn = T(t.t);
    if (t.step === "roll") return us ? g("go", "Your team's turn", "Tap to roll the die", `Anyone on ${tn} can tap it.`, { btn: ["go", "Roll"] }) : watch(`${tn} is rolling`, "Your team rolls when you win a round.");
    if (t.step === "xroll") return us ? g("go", "Back to Christmas", "Roll a 4, 5 or 6 to stay!", `Roll a 1, 2 or 3 and you go back to space ${V.b.back}.`, { btn: ["go", "Roll"] }) : watch(`${tn} has to roll a 4, 5 or 6`, `Anything lower sends them back to space ${V.b.back}.`);
    if (t.step === "rolling") return watch(us ? "The die is rolling" : `${tn} is rolling`, "Look at the TV.");
    if (t.step === "rolled") return watch(us ? `You rolled a ${t.die}!` : `${tn} rolled a ${t.die}`, esc(t.note) + ".", { zone: `<b class="bigz">${t.die}</b>` });
    if (t.step === "gift") return us ? g("go", "Your team's turn", "Tap one gift to open it", "Talk it over with your team. The first tap counts.") : watch(`${tn} is picking a gift`, "Watch the TV to see what they get.");
    if (t.step === "dare") return us ? g("go", "Your team's turn", "Do the dare on the TV!", `${t.worth} points if you pull it off.`, { zone: `<b class="bigz">${esc(t.perk)}</b><span>${esc(t.desc)}</span>` }) : watch(`${tn} has a dare`, "Watch closely. The host decides if they did it.");
    return watch(us ? "Your piece is moving" : `${tn} is moving`, "Look at the TV.", t.perk ? { zone: `<b class="bigz">${esc(t.perk)}</b><span>${esc(t.desc)}</span>` } : {});
  }

  const z = V.seat;
  if (z) {
    const tot = z.log.reduce((a, x) => a + x.d, 0), last = z.log[z.log.length - 1], you = z.pid === p.id;
    if (!you) return z.step === "done" ? watch(`${nm(z.pid)} is done`, "Someone else is up next. It could be you.") : watch(`${nm(z.pid)} is in the hot seat`, "It's not your turn. No helping!", z.w ? { zone: `<span>The word is</span><b class="bigz">${esc(z.w)}</b>` } : {});
    if (z.step === "intro") return g("go", "Your turn", "You're in the hot seat!", `You'll get ${z.n} words. When you know a song with the word in it, tap Buzz and start singing.`, { zone: `<b class="bigz">Get ready</b>` });
    if (z.step === "find") return g("go", "Your turn", `Your word is <em>${esc(z.w)}</em>`, "Think of a song with that word. Tap Buzz as soon as you have one.", { btn: ["go", "Buzz"] });
    if (z.step === "sing") return z.up ? g("wait", "Time's up", "The host is deciding", "Did you start in time?") : g("go", "Your turn", "Start singing now!", `Sing the part with <em>${esc(z.w)}</em> in it.`, { zone: `<b class="clock_">${end}</b>` });
    if (z.step === "res") return last?.ok ? g("good", "Got it!", `+${last.d} points`, "The next word is coming.") : g("bad", last?.skip ? "Skipped" : "Missed it", last?.d ? `${last.d} points` : "No points", "Shake it off. The next word is coming.");
    return g("good", "All done", `You scored ${tot} points`, "Someone else is up next.");
  }

  if (ph === "pick") return V.mine?.pick == null ? g("go", "Your turn", "Tap the right movie", esc(q.prompt)) : g("good", "Locked in", "You picked one. Now wait", "The answer goes up when everyone has picked.");
  if (ph === "typing") {
    const s = V.typ.teams, what = mov ? "movie" : "song"; if (s && V.typ.solved.includes(p.team)) return g("good", "Got it!", `Team ${mine} got it!`, "Wait for the other teams to finish.");
    return g("guess", s ? `Guess for team ${mine}` : "Everybody guess", mov ? esc(q.prompt) : "Listen, then type the song's name", s ? `Type the name of the ${what} below. Your team can see every guess, and one right answer scores for all of you.` : `Type the name of the ${what} below. The first right answer wins, and you can guess again.`);
  }

  if (ph === "write" && V.part) {
    const r = V.part.pairs.find((x) => x.a === p.id || x.g === p.id); if (!r || !V.mine?.role) return watch("You don't have a partner this round", "Ask the host to pair you up for the next one.");
    const a = V.mine.role === "a", n = nm(a ? r.g : r.a), done = !!V.mine.text;
    return a ? g("answer", "You are ANSWERING", partnerQ(V.part.s, n), done ? `Locked in! Waiting for ${n} and everyone else.` : `Write the truth about YOURSELF. ${n} is trying to guess what you'll say. Don't tell them!`)
      : g("guess", "You are GUESSING", partnerQ(V.part.q, n), done ? `Locked in! Waiting for ${n} and everyone else.` : `Write what you think ${n.toUpperCase()} will say. This is about ${n}, not you.`);
  }
  if (ph === "review" && V.part) {
    const r = V.part.pairs[V.part.i], us = r && (r.a === p.id || r.g === p.id); if (!r) return g("wait", "Round over", "Another question is coming", "You and your partner swap jobs next time.");
    if (!us) return watch(`${nm(r.g)} and ${nm(r.a)} are up`, `${nm(r.g)} guessed what ${nm(r.a)} would say. Look at the TV.`);
    if (r.r === null) return g("go", "You two are up!", "Look at the TV", r.a === p.id ? `Did ${nm(r.g)} guess your answer?` : `Did you guess ${nm(r.a)}'s answer?`);
    return r.r ? g("good", "Match!", `+${V.set.partPts} points`, `You and ${nm(r.a === p.id ? r.g : r.a)} know each other.`) : g("bad", "Not a match", "No points this time", "You'll get another question soon.");
  }

  const f = V.fd;
  if (f) {
    const rep = f.reps.includes(p.id), vs = `${all(f.reps)}`, who = nm(f.who), you = f.who === p.id, mt = (i) => p.team === i, x3 = `<b class="xs">${[0, 1, 2].map((i) => `<i class="${i < f.strikes ? "on" : ""}">X</i>`).join("")}</b>`, time = f.up ? `<b class="clock_">0</b>` : `<b class="clock_">${end}</b>`;
    if (f.step === "intro") return rep ? g("go", `You're up for ${mine}`, "Get ready to buzz", "A question is coming. Tap Buzz when you know a popular answer, then say it out loud.", { zone: `<b class="bigz">Don't tap yet</b>` }) : watch(`${vs} are facing off`, "It's not your turn to buzz. Your team is next if they win.");
    if (f.step === "face") return rep ? g("go", "Your turn", esc(f.q), "Tap Buzz first. Then say ONE answer out loud.", { btn: ["go", "Buzz"] }) : watch(esc(f.q), `Only ${vs} can buzz right now.`);
    if (f.step === "fans") return you ? g("go", "Your turn", "Say one answer out loud now!", esc(f.q), { zone: time }) : rep ? g("wait", "Get ready", `${who} is answering`, "If it's not the top answer, you get a try. Think of a better one.") : watch(`${who} is answering`, esc(f.q));
    if (f.step === "choose") return mt(f.win) ? g("go", "Your team won the face-off", "Do you want to play or pass?", "Talk it over. The first tap counts.") : watch(`${T(f.win)} is choosing`, "They can play this question or pass it to your team.");
    if (f.step === "play") {
      if (you) return g("go", "Your turn", "Say one answer out loud now!", esc(f.q), { zone: `${time}${x3}` });
      if (mt(f.ctl)) return g("wait", f.next === p.id ? "You're next" : `Team ${mine} is playing`, `${who} is answering`, f.next === p.id ? "Think of an answer now. You go right after this." : "Your turn is coming. Think of an answer that's not up there yet.", { zone: `<span>Strikes</span>${x3}` });
      return g("wait", "Get ready to steal", `${T(f.ctl)} is playing`, `If they get three strikes, your team can steal. Whisper about one good answer.`, { zone: `<span>Their strikes</span>${x3}` });
    }
    if (f.step === "steal") {
      if (you) return g("steal", "You are STEALING", `${esc(p.name)}, say your team's answer out loud!`, `There's no button. Ask your team, then YOU say one answer. You get one chance.`, { zone: time });
      if (mt(f.other)) return g("steal", "Your team is STEALING", `Help ${who} pick one answer`, `Only ${who} says it out loud. There's no button to press.`, { zone: `<span>${who} is answering for ${mine}</span>${time}` });
      return watch(`${T(f.other)} is trying to steal`, `${who} gets one guess. If it's wrong, your points are safe.`);
    }
    return mt(f.wonBy) ? g("good", "Your team won it", `+${f.won} points for ${mine}`, "Another question is coming.") : g("wait", "Round over", `${T(f.wonBy)} won ${f.won} points`, "Another question is coming.");
  }

  const h = V.wh;
  if (h) {
    const you = h.who === p.id, who = nm(h.who), sm = tm && P(h.who)?.team === p.team;
    if (h.step === "won") return h.win?.id === p.id ? g("good", "You solved it!", `+${h.win.d} points`, "Another puzzle is coming.") : g("wait", "Puzzle over", h.win ? `${nm(h.win.id)} solved it` : "Nobody got that one", "Another puzzle is coming.");
    if (h.toss) {
      if (h.step === "ready") return g("wait", "Get ready", "Letters are about to pop up", "The Buzz button shows up here when it starts. Tap it when you can solve the puzzle.");
      if (h.out.includes(p.id)) return g("bad", "You're out", "Wait for the next puzzle", "You already tried this one.");
      if (h.step === "toss") return g("go", "Everybody play", "Tap Buzz when you can solve it", `It's a ${esc(h.cat.toLowerCase())}. Look at the TV.`, { btn: ["go", "Buzz"] });
      return you ? g("go", "Your turn", "Solve the puzzle now!", "Type the whole thing, or say it out loud to the host.") : watch(`${who} is solving it`, "If they miss, the letters keep going.");
    }
    if (h.step === "spinning") return you ? g("go", "Your turn", "Here it goes!", "Watch the wheel on the TV.") : watch(`${who} is spinning`, "Watch the wheel on the TV.");
    if (you) return { spin: g("go", "Your turn", h.msg ? esc(h.msg) : "Tap a button to play", h.spin ? "Spin to win a letter, buy a vowel, or solve it if you know it." : "No consonants are left. Buy a vowel or solve it."), letter: g("go", "Your turn", "Tap one letter", `You score ${h.val} for every one in the puzzle.`), vowel: g("go", "Your turn", "Tap one vowel", `It costs you ${h.vow} points.`), solve: g("go", "Your turn", "Solve the puzzle now!", "Type the whole thing, or say it out loud to the host.") }[h.step];
    return g("wait", sm ? `Team ${mine} is playing` : "Just watch", `It's ${who}'s turn`, sm ? "You can help your teammate. Your turn will come." : "Your phone will tell you when it's your turn.", { zone: `${miniPz(h)}<span>${esc(h.cat)}</span>` });
  }

  // ---- buzzer rounds
  const only = V.only && !V.only.includes(p.id), n = V.queue.findIndex((x) => x.id === p.id), cur = V.players.find((x) => x.id === V.cur), l = V.last, do_ = w ? `Sing a song with <em>${esc(q.prompt)}</em> in it` : song ? "Say the name of the song out loud" : mov ? "Say the name of the movie out loud" : q?.type === "challenge" ? "Do the challenge now" : "Say your answer out loud";
  if (only && ["ready", "open", "called", "answering", "decide"].includes(ph)) return watch(cur ? `${esc(cur.name)} is singing` : `${all(V.only)} ${V.only.length > 1 ? "are" : "is"} up`, "It's not your turn, so you don't have a button this time.", w && ph !== "ready" ? { zone: `<span>The word is</span><b class="bigz">${esc(q.prompt)}</b>` } : {});
  if (V.cur === p.id && ph !== "decide") return V.up ? g("wait", "Time's up", "The host is deciding", "Hang tight.") : g("go", "Your turn", `${do_}!`, w ? "Start right now, before the clock runs out." : "You buzzed first. Go before the clock runs out.", { zone: V.hold != null ? `<b class="bigz">Paused</b>` : ph === "called" ? `<b class="bigz">Go!</b>` : `<b class="clock_">${clk}</b>` });
  if (p.lock && !["reveal", "idle", "ready"].includes(ph)) return g("bad", "You're out", "Sit this one out", V.out.includes(p.id) ? "You already answered. You're back in next round." : "Your team already missed this one. You're back in next round.");
  if (n >= 0 && ph !== "open") return g("guess", `You're ${["1st", "2nd", "3rd"][n] || n + 1 + "th"} in line`, `Wait. ${cur ? esc(cur.name) : "Someone"} is answering`, "If they miss, the host can call on you. Have your answer ready.");
  if (ph === "ready") {
    if (o.frozen) return g("bad", "Too early", "You tapped too soon", "Wait one second.", { zone: `<b class="bigz">Frozen</b>` });
    const typ = (song && V.set.songStyle !== "buzz") || (mov && ["type", "teams"].includes(V.set.movieStyle)), pk = mov && V.set.movieStyle === "pick";
    if (typ || pk) return g("wait", "Get ready", song ? "A song is about to play" : "A clue is coming", pk ? "Four movies will show up here. Tap the right one." : `A box will show up here. Type the name of the ${song ? "song" : "movie"}.`);
    return g(V.only ? "go" : "wait", V.only ? `You're up${tm ? ` for ${mine}` : ""}` : "Get ready", w ? "A word is about to go up" : song ? "A song is about to play" : mov ? "A clue is coming" : "Read the question on the TV", w ? "Think of a song with that word in the title or lyrics. Tap Buzz first, then sing it." : "The Buzz button shows up here when it's time. Tap it if you know the answer.", { zone: `<b class="bigz">Don't tap yet</b>${V.set.early ? "<span>Tapping early freezes you for a second</span>" : ""}` });
  }
  if (ph === "open") {
    if (o.pressed) return g("guess", "You buzzed", "Checking who was first", "Get your answer ready.");
    if (o.frozen) return g("bad", "Too early", "You tapped too soon", "Your button comes back in a second.", { zone: `<b class="bigz">Frozen</b>` });
    return g("go", V.only ? "Your turn" : "Everybody play", w ? `The word is <em>${esc(q.prompt)}</em>` : song ? "Do you know this song?" : esc(q?.prompt || "") || "Listen to the host", w ? "Know a song with that word? Tap Buzz, then sing it." : song ? "Tap Buzz, then say its name out loud." : q?.type === "challenge" ? "Want to do it? Tap Buzz." : "Know it? Tap Buzz, then say it out loud.", { btn: ["go", "Buzz"] });
  }
  if (["called", "answering"].includes(ph) && cur) return g("guess", "Want to be next?", `${esc(cur.name)} is answering`, "Tap to get in line. You get a turn only if they miss.", { btn: ["late", "Get in line"] });
  if (ph === "decide") return g("wait", "Hold on", `${esc(P(l?.id)?.name || "They")} missed it`, "The host may open the buzzers again. Your button will come back if they do.");
  if (ph === "reveal") {
    const nx = "Wait for the host to start the next one.";
    if (V.mine?.pick !== undefined) return V.mine.pick === null ? g("bad", "Too late", "You didn't pick one", nx) : V.mine.ok ? g("good", "You got it!", `+${V.mine.d} points`, `It was ${esc(q.answer)}. ${nx}`) : g("bad", "Not that one", "No points this time", `It was ${esc(q.answer)}. ${nx}`);
    if (l?.ok) { const us = l.id === p.id || (l.team && P(l.id)?.team === p.team); return us ? g("good", l.id === p.id ? w ? "Congratulations!" : "You got it!" : "Your team got it!", l.d ? `+${l.d} points` : "Nice one!", w ? `That one counts. ${nx}` : nx) : g("wait", "Round over", `${nm(l.id)} got it`, (song || mov) ? `It was ${esc(q.answer)}. ${nx}` : nx); }
    return g(l?.id === p.id ? "bad" : "wait", "Round over", l?.id === p.id && l.d ? `${l.d} points` : "Nobody got that one", (song || mov) && q.answer ? `It was ${esc(q.answer)}. ${nx}` : nx);
  }

  // ---- between rounds
  const gname = MODES[V.mode][0]; let head = `Up next: ${gname}`, body = "Wait for the host to start.", tone = "wait", tag = "Get ready";
  if (V.mode === "partner") { const pr = (V.pairs || []).find((x) => x.includes(p.id)); if (pr) { const o_ = nm(pr[0] === p.id ? pr[1] : pr[0]), gs = (pr[0] === p.id) === !V.flip; head = `Your partner is ${o_}`; body = gs ? `Next question: you'll be GUESSING what ${o_} says.` : `Next question: you'll be ANSWERING about yourself.`; tone = gs ? "guess" : "answer"; tag = gs ? "You'll be guessing" : "You'll be answering"; } else body = "Tell the host who your partner is."; }
  if ((V.mode === "feud" || (V.mode === "assoc" && V.set.assocStyle === "teams")) && tm) { if ((V.reps || []).includes(p.id)) { tone = "go"; tag = "You're up next"; head = V.mode === "feud" ? `You're facing off for ${mine}` : `You're singing for ${mine}`; } else if ((V.reps || []).filter(Boolean).length > 1) body = `${all(V.reps)} are up next.`; }
  return g(tone, tag, head, body, { zone: `<span>How to play</span>${rulesHTML(V)}`, rules: true });
}
