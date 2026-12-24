// Pixel art, starter questions and 8-bit sound for Jingle Buzz.
"use strict";
const PAL = { r:"#f04438", R:"#a81e2b", g:"#35b45a", G:"#1c7a43", w:"#ffffff", y:"#ffd23f", b:"#c98243", B:"#7a4526", k:"#1c2230", o:"#ff8a2b", c:"#8fe3ea", s:"#9fb0c3", p:"#e9529b", u:"#3d7be0" };
const SPR = {
tree:[".....yy.....",".....yy.....",".....gg.....","....gggg....","...grgggg...","....gggg....","...ggggyg...","..grgggggg..","...gggggg...","..gygggrgg..",".gggggggggg.",".....bb....."],
snowman:["....kkkk....","....kkkk....","...kkkkkk...","....wwww....","...wkwwkw...","...wwooww...","...rrrrrr...","..wwwwwwrw..",".wwwwkkwwww.",".wwwwwwwwww.",".wwwwkkwwww.","..wwwwwwww.."],
cane:["....rrww....","...rrwwrr...","..rr....ww..","..ww....ww..","..ww....rr..","........rr..","........ww..","........ww..","........rr..","........rr..","........ww..","........ww.."],
gift:["...yy..yy...","..y..yy..y..","...yyyyyy...",".rrrryyrrrr.",".rrrryyrrrr.",".RRRRyyRRRR.",".rrrryyrrrr.",".rrrryyrrrr.",".yyyyyyyyyy.",".rrrryyrrrr.",".rrrryyrrrr.",".rrrryyrrrr."],
ginger:["....bbbb....","...bbbbbb...","...bkbbkb...","...bbwwbb...","....bbbb....",".bbbbrrbbbb.",".wbbbbbbbbw.","....brrb....","....bbbb....","...bbbbbb...","..bbb..bbb..","..www..www.."],
reindeer:[".B.B....B.B.",".BBB....BBB.","...BB..BB...","..bbbbbbbb..",".bbbbbbbbbb.",".bbkbbbbkbb.","..bbbbbbbb..","...bbbbbb...","...bbkkbb...","....bbbb....","...rrrrrr...",".....yy....."],
bell:[".....rr.....","....ryyr....","....yyyy....","...yyyyyy...","...ywyyyy...","...ywyyyy...","...yyyyyy...","..yyyyyyyy..","..oooooooo..",".yyyyyyyyyy.",".....oo.....",".....oo....."],
star:[".....yy.....",".....yy.....","....yyyy....","....ywyy....","yyyyywyyyyyy",".yyyyyyyyyy.","..yykyykyy..","...yyyyyy...","...yyyyyy...","..yyyyyyyy..","..yyy..yyy..",".yy......yy."],
cocoa:["...w..w.....","..w..w......","...w..w.....",".wwwwwwww...",".wBBBBBBw...",".rrrrrrrrrr.",".rrwrrwrr.r.",".rrrrrrrr.r.",".rrwrrwrrrr.",".rrrrrrrr...",".rrrrrrrr...","..RRRRRR...."],
penguin:["....kkkk....","...kkkkkk...","...kwkkwk...","...wwooww...","...kwwwwk...","..rrrrrrrr..","..kkwwwwrk..",".kkwwwwrwkk.",".kkwwwwwwkk.","..kwwwwwwk..","..kkwwwwkk..","..ooo..ooo.."],
mitten:["...uuuu.....","..uuuuuu....","..uuuuuu....","..uwuuwu.uu.","..uuwwuuuuu.","..uwuuwuuuu.","..uuuuuuuu..","..uuuuuu....","..wwwwww....",".wwwwwwww...",".wwwwwwww...","..ssssss...."],
bauble:[".....ss.....","....s..s....","....yyyy....","...pppppp...","..pwpppppp..",".ppwppppppp.",".wywywywywy.",".yyyyyyyyyy.",".wywywywywy.",".pppppppppp.","..pppppppp..","...pppppp..."],
// picture-round only
candle:[".....yy.....","....yooy....","....yooy....",".....yy.....",".....kk.....","....wwww....","....wrrw....","....wwww....","....wrrw....","....wwww....","..ssssssss..","...ssssss..."],
stocking:["..wwwwww....","..wwwwww....","...rrrr.....","...ryyr.....","...rrrr.....","...rggr.....","...rrrr.....","...rrrrr....","...rrrrrrr..","...rrrrrrrr.","....rrrrrrw.",".....rrrrww."],
skate:[".uuuu.......",".uuuu.......",".uwwu.......",".uuuuu......",".uwwuuu.....",".uuuuuuuuu..",".uuuuuuuuuu.",".uuuuuuuuuu.","..s.....s...","..s.....s...","ssssssssssss",".ssssssssss."]
};
const AVS = ["tree","snowman","cane","gift","ginger","reindeer","bell","star","cocoa","penguin","mitten","bauble"];
const TILE = ["#c9f0d2","#4aa3df","#1f8f5f","#bfe9f5","#ffe08a","#f7b6c8","#8d3bb0","#3557c9","#ffd9a0","#ff9d8a","#ffe9f0","#a6e3cf"];
const _sc = {};
function spriteURL(name, px = 12) {
  const k = name + px; if (_sc[k]) return _sc[k];
  const c = document.createElement("canvas"), pad = px > 12 ? 2 : 0, u = px > 12 ? Math.floor(px / 16) : 1;
  c.width = c.height = px; const x = c.getContext("2d");
  if (pad) { x.fillStyle = "#cfeef2"; x.fillRect(0, 0, px, px); }
  (SPR[name] || SPR.star).forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect((i + pad) * u, (j + pad) * u, u, u); } }));
  return _sc[k] = c.toDataURL();
}
const STARTER = [
  { type:"trivia", prompt:"Add up every gift in \"The Twelve Days of Christmas\". How many is that?", answer:"364", pts:200, secs:20 },
  { type:"trivia", prompt:"Which country gives London a Christmas tree for Trafalgar Square every year?", answer:"Norway", pts:100, secs:10 },
  { type:"trivia", prompt:"How many sides does a snowflake usually have?", answer:"Six", pts:100, secs:10 },
  { type:"trivia", prompt:"Which company released Space Invaders in 1978?", answer:"Taito", pts:200, secs:10 },
  { type:"trivia", prompt:"What plant do people stand under for a holiday kiss?", answer:"Mistletoe", pts:100, secs:10 },
  { type:"trivia", prompt:"In A Christmas Carol, what is Scrooge's first name?", answer:"Ebenezer", pts:100, secs:10 },
  { type:"picture", prompt:"What is this?", answer:"Stocking", pts:200, secs:10, img:"sprite:stocking", sharpen:true },
  { type:"picture", prompt:"What is this?", answer:"Ice skate", pts:200, secs:10, img:"sprite:skate", sharpen:true },
  { type:"picture", prompt:"What is this?", answer:"Candle", pts:200, secs:10, img:"sprite:candle", sharpen:true },
  { type:"challenge", prompt:"Name five holiday movies", answer:"Host counts out loud", pts:200, secs:15 },
  { type:"challenge", prompt:"Balance on one foot and name six reindeer", answer:"Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner, Blitzen, Rudolph", pts:300, secs:20 },
  { type:"challenge", prompt:"Do your best impression of an arcade machine starting up", answer:"The room decides", pts:100, secs:15 },
  { type:"challenge", prompt:"Keep a straight face while everyone tries to make you laugh", answer:"One smile and it's over", pts:200, secs:20 },
  { type:"challenge", prompt:"Name six arcade games", answer:"Host counts out loud", pts:200, secs:15 }
];

// ---- sound: square waves only
const Sfx = {
  ac: null,
  // Big buffers ("playback") ride out the CPU spikes that casting causes. Everything goes through one gentle
  // low-pass and limiter, because raw square waves turn harsh once a cast compresses them.
  wake() {
    try {
      if (!this.ac) {
        const a = this.ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "playback" }), lp = a.createBiquadFilter(), lim = a.createDynamicsCompressor(); this.out = a.createGain();
        lp.type = "lowpass"; lp.frequency.value = 6500; lp.Q.value = .5; lim.threshold.value = -9; lim.ratio.value = 14; lim.knee.value = 6; lim.attack.value = .003; lim.release.value = .12;
        this.out.connect(lp).connect(lim).connect(a.destination);
        // TVs and cast devices go to sleep in silence and swallow the start of the next sound. A hiss far too quiet to hear keeps them awake.
        const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * .0006;
        const n = a.createBufferSource(); n.buffer = b; n.loop = true; n.connect(a.destination); n.start();
      }
      this.ac.resume(); if (typeof Band !== "undefined" && Band.mode && !Band.on && !Band.making) Band.start();
    } catch (e) {}
  },
  tone(f, t = 0, d = .1, v = .08, type = "square", to) {
    const a = this.ac; if (!a || a.state !== "running") return;
    const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .005); g.gain.setValueAtTime(v, s + Math.max(.006, d * .7)); g.gain.linearRampToValueAtTime(0.0001, s + d);
    o.connect(g).connect(this.out); o.start(s); o.stop(s + d + .02);
  },
  seq(a, step, d, v, ty) { a.forEach((f, i) => f && this.tone(f, i * step, d || step, v, ty)); },
  join(i) { const b = 392 * Math.pow(2, (i % 12) / 12); this.seq([b, b * 1.25, b * 1.5], .07); },
  poke(i) { this.tone(330 * Math.pow(2, (i % 12) / 12), 0, .12, .07, "square", 660); },
  open() { this.seq([523, 659, 784, 1047], .06, .08, .07); },
  buzz() { this.tone(160, 0, .4, .14, "sawtooth"); this.tone(120, 0, .4, .12); },
  tick(hot) { this.tone(hot ? 1100 : 760, 0, .05, .06); },
  up() { this.seq([392, 330, 262, 196], .16, .18, .1); },
  yes() { this.seq([523, 659, 784, 1047, 784, 1047, 1319], .08, .1, .09); },
  no() { this.tone(196, 0, .22, .12, "sawtooth", 150); this.tone(147, .25, .45, .12, "sawtooth", 80); },
  win() { this.seq([523,523,523,698,880,0,698,880,1047,0,1047,1175,1397], .13, .16, .09); }
};
