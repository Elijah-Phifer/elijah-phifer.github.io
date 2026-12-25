// Voting: every phone gives each song 1 to 5 stars, and has one trophy for its song of the night. Loaded before karaoke.js and app.js.
"use strict";
// A song's score is its average with two make-believe 3-star ratings mixed in, so one lone 5-star can't win the night.
const MIDDLE = 3, WEIGHT = 2;
function tallyOf(votes, trophies, v) {
  const a = Object.values(votes[v] || {}), n = a.length, sum = a.reduce((x, y) => x + y, 0), avg = n ? sum / n : 0;
  return { n, avg, sc: Math.round(((sum + MIDDLE * WEIGHT) / (n + WEIGHT)) * 1e6) / 1e6, tr: Object.values(trophies).filter((x) => x === v).length, five: a.filter((x) => x === 5).length, hi: a.filter((x) => x >= 4).length, lo: a.filter((x) => x <= 2).length, split: a.reduce((x, y) => x + (y - avg) ** 2, 0) / (n + 1) };
}
// score, then trophies, then 5-star ratings, then how many people rated it. 0 means a true tie.
const better = (x, y) => y.sc - x.sc || y.tr - x.tr || y.five - x.five || y.n - x.n;
const rated = (rank) => rank.filter((s) => s.n || s.tr).sort(better);
function results(rank) {
  const all = rated(rank), win = all.filter((s) => better(s, all[0]) === 0), rest = all.slice(win.length), others = rest.filter((s) => s.n);
  const low = others.length ? others.filter((s) => better(s, others.at(-1)) === 0).slice(-2) : [];
  // most controversial: some people loved it and some didn't. More people on both sides counts for more.
  const torn = (l) => l.filter((s) => s.hi && s.lo).sort((x, y) => y.split - x.split || y.n - x.n || Math.abs(x.avg - 3) - Math.abs(y.avg - 3))[0];
  return { all, win, next: rest.filter((s) => !low.includes(s)).slice(0, Math.max(0, 3 - win.length)), low, torn: torn(others.filter((s) => !low.includes(s))) };
}
const STAR = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.700 7.300.9-5.400 5 1.400 7.200L12 18l-6.400 3.600L7 14.400l-5.400-5 7.300-.9z"/></svg>';
const TROPHY = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12v2h4v3a5 5 0 0 1-4.600 5A6 6 0 0 1 13 15.900V19h4v3H7v-3h4v-3.100A6 6 0 0 1 6.600 12 5 5 0 0 1 2 7V4h4zm0 4H4v1a3 3 0 0 0 2 2.800zm12 0v3.800A3 3 0 0 0 20 7V6z"/></svg>';
const CROWN = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7l5 4 5-8 5 8 5-4-2 11H4zM4 19.500h16v2H4z"/></svg>';
const SPLIT = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 1L4 13h6l-2 10L20 9h-7z"/></svg>';
const many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`, trophies = (n) => (n === 1 ? "1 trophy" : `${n} trophies`);
const starBar = (avg) => `<i class="bar" aria-hidden="true"><i>${STAR.repeat(5)}</i><i style="width:${(20 * avg).toFixed(1)}%">${STAR.repeat(5)}</i></i>`;
const scoreLine = (s) => `${s.sc.toFixed(2)} from ${many(s.n, "rating")}${s.tr ? `, ${trophies(s.tr)}` : ""}`;
// the buttons on phones
const starButtons = (s, mine, tro) => `<div class="stars" role="group" aria-label="Rate ${esc(s.t)}">${[1, 2, 3, 4, 5].map((k) => `<button data-rate="${k}" data-v="${s.v}" class="${k <= (mine || 0) ? "lit" : ""}" aria-pressed="${mine === k}" aria-label="${many(k, "star")}">${STAR}</button>`).join("")}<button class="tro" data-trophy="${s.v}" aria-pressed="${tro === s.v}" aria-label="Song of the night">${TROPHY}</button></div>`;

let clockEnd = 0; const clock = (left) => { clockEnd = left ? Date.now() + left : 0; tock(); }; // karaoke countdown
const tock = () => { for (const e of document.querySelectorAll(".secs")) e.textContent = clockEnd ? `${Math.max(0, Math.ceil((clockEnd - Date.now()) / 1000))}s` : ""; };
setInterval(tock, 250);
