/* EP·PAD sound: UI clicks and a generative lofi loop, all synthesized with Web Audio.
   No audio files, so nothing to license and nothing heavy to download.
   Browsers only allow audio after a click or key press, so nothing plays until then. */
(function () {
  "use strict";
  var ctx = null, master = null, musicBus = null, sfxBus = null;
  // Storage can be blocked (private mode, sandboxed frames); sounds still work, the choice just isn't remembered.
  function getPref(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function setPref(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  var musicWanted = getPref("ep-music") !== "off";
  var sfxWanted = getPref("ep-sfx") !== "off";
  var halted = false;
  var playing = false;
  var listeners = [];

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -18; master.ratio.value = 3;
    master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0;
    var tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 3200;
    musicBus.connect(tone); tone.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.22; sfxBus.connect(master);
    return ctx;
  }

  // ---- UI clicks --------------------------------------------------------------------------
  function blip(freqs, dur, type, vol) {
    if (!sfxWanted || halted || !ensure() || ctx.state !== "running") return;
    var t = ctx.currentTime;
    freqs.forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "sine";
      var start = t + i * dur * 0.6;
      o.frequency.setValueAtTime(f, start);
      o.frequency.exponentialRampToValueAtTime(f * 0.92, start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol || 0.5, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g); g.connect(sfxBus);
      o.start(start); o.stop(start + dur + 0.02);
    });
  }
  var sfx = {
    tick: function () { blip([1320], 0.035, "sine", 0.25); },
    press: function () { blip([880], 0.06, "triangle", 0.4); },
    open: function () { blip([784, 1175], 0.12, "sine", 0.45); },
    back: function () { blip([1047, 698], 0.11, "sine", 0.4); },
    start: function () { blip([523, 659, 784, 1047], 0.16, "sine", 0.35); },
    stop: function () {
      if (!ensure() || ctx.state !== "running" || !sfxWanted) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "square"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.25);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.32);
    },
  };

  // ---- Lofi -------------------------------------------------------------------------------
  var BPM = 72, STEP = 60 / BPM / 4, SWING = STEP * 0.32;
  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  // Fmaj9 → Em7 → Dm9 → Cmaj9 : the classic calm, descending lofi walk.
  var CHORDS = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 69], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]];
  var BASS = [41, 40, 38, 36];
  var SCALE = [72, 74, 76, 79, 81, 84]; // C major pentatonic, up top
  var timer = null, nextTime = 0, step = 0, bar = 0;
  var keysBus, drumBus, delay, wow, noiseBuf, crackleSrc, hissSrc;

  function makeNoise(seconds, crackle) {
    var len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = crackle ? (Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.9 : 0) : Math.random() * 2 - 1;
    return buf;
  }

  function buildGraph() {
    keysBus = ctx.createGain(); keysBus.gain.value = 0.5;
    var keysLp = ctx.createBiquadFilter(); keysLp.type = "lowpass"; keysLp.frequency.value = 1500; keysLp.Q.value = 0.4;
    var trem = ctx.createGain(); trem.gain.value = 0.85;
    var tremLfo = ctx.createOscillator(), tremDepth = ctx.createGain();
    tremLfo.frequency.value = 3.2; tremDepth.gain.value = 0.15; tremLfo.connect(tremDepth); tremDepth.connect(trem.gain); tremLfo.start();
    keysBus.connect(keysLp); keysLp.connect(trem); trem.connect(musicBus);

    delay = ctx.createDelay(1); delay.delayTime.value = STEP * 6;
    var fb = ctx.createGain(); fb.gain.value = 0.32; var wet = ctx.createGain(); wet.gain.value = 0.28;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(musicBus);

    // Tape "wow": a slow wobble on every pitched voice.
    wow = ctx.createGain(); wow.gain.value = 7;
    var wowLfo = ctx.createOscillator(); wowLfo.frequency.value = 0.45; wowLfo.connect(wow); wowLfo.start();

    drumBus = ctx.createGain(); drumBus.gain.value = 0.55;
    var drumLp = ctx.createBiquadFilter(); drumLp.type = "lowpass"; drumLp.frequency.value = 2400;
    drumBus.connect(drumLp); drumLp.connect(musicBus);

    noiseBuf = makeNoise(1.5, false);
    // Vinyl: soft hiss + sparse crackle, looped.
    hissSrc = ctx.createBufferSource(); hissSrc.buffer = makeNoise(2, false); hissSrc.loop = true;
    var hissBp = ctx.createBiquadFilter(); hissBp.type = "bandpass"; hissBp.frequency.value = 1200; hissBp.Q.value = 0.6;
    var hissG = ctx.createGain(); hissG.gain.value = 0.012;
    hissSrc.connect(hissBp); hissBp.connect(hissG); hissG.connect(musicBus); hissSrc.start();
    crackleSrc = ctx.createBufferSource(); crackleSrc.buffer = makeNoise(3.3, true); crackleSrc.loop = true;
    var crHp = ctx.createBiquadFilter(); crHp.type = "highpass"; crHp.frequency.value = 900;
    var crG = ctx.createGain(); crG.gain.value = 0.09;
    crackleSrc.connect(crHp); crHp.connect(crG); crG.connect(musicBus); crackleSrc.start();
  }

  function wobble(o) {
    wow.connect(o.detune);
    o.onended = function () { try { wow.disconnect(o.detune); } catch (e) {} };
  }
  function keyNote(midi, t, dur, vel) {
    var f = mtof(midi), g = ctx.createGain();
    [[1, "sine", 1], [2, "triangle", 0.18], [3.01, "sine", 0.05]].forEach(function (p) {
      var o = ctx.createOscillator(), og = ctx.createGain();
      o.type = p[1]; o.frequency.value = f * p[0]; og.gain.value = p[2];
      wobble(o);
      o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 1.6);
    });
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.025);
    g.gain.exponentialRampToValueAtTime(vel * 0.45, t + 0.9);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.45);
    g.connect(keysBus);
    return g;
  }
  function bassNote(midi, t, dur) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = mtof(midi); wobble(o);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.03); g.gain.setTargetAtTime(0.0001, t + dur, 0.2);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 1);
  }
  function lead(midi, t) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = mtof(midi); wobble(o);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.04); g.gain.setTargetAtTime(0.0001, t + 0.25, 0.25);
    o.connect(g); g.connect(keysBus); g.connect(delay); o.start(t); o.stop(t + 1.6);
  }
  function kick(t) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(drumBus); o.start(t); o.stop(t + 0.4);
  }
  function noiseHit(t, type, freq, vol, dur) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(drumBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  function schedule(s, t) {
    var chord = CHORDS[bar % 4], swung = s % 4 === 2 ? t + SWING : t;
    if (s === 0) { chord.forEach(function (m, i) { keyNote(m, t + i * 0.018, STEP * 9, 0.09); }); bassNote(BASS[bar % 4] , t, STEP * 7); }
    if (s === 10) { chord.slice(1, 4).forEach(function (m, i) { keyNote(m, swung + i * 0.015, STEP * 5, 0.05); }); bassNote(BASS[bar % 4] + 7, swung, STEP * 3); }
    if (s === 0 || s === 8 || (s === 11 && bar % 2 === 1)) kick(s === 11 ? swung : t);
    if (s === 4 || s === 12) { noiseHit(t, "bandpass", 1800, 0.35, 0.18); noiseHit(t, "lowpass", 400, 0.25, 0.1); }
    if (s % 2 === 0 && Math.random() > 0.15) noiseHit(swung, "highpass", 7000, s % 4 === 0 ? 0.12 : 0.07, 0.04);
    if (s % 2 === 0 && bar % 8 >= 2 && Math.random() < 0.16) lead(SCALE[Math.floor(Math.random() * SCALE.length)], swung);
  }
  function tick() {
    while (nextTime < ctx.currentTime + 0.15) {
      schedule(step, nextTime);
      nextTime += STEP; step = (step + 1) % 16; if (step === 0) bar++;
    }
  }

  function startMusic() {
    if (!ensure() || playing || halted || !musicWanted) return;
    if (ctx.state !== "running") return;
    if (!keysBus) buildGraph();
    playing = true;
    nextTime = ctx.currentTime + 0.1; step = 0;
    timer = setInterval(tick, 25);
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(0.75, ctx.currentTime, 1.2);
    notify();
  }
  function stopMusic(fast) {
    if (!playing) return;
    playing = false;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(0, ctx.currentTime, fast ? 0.05 : 0.4);
    var t = timer; setTimeout(function () { if (!playing) clearInterval(t); }, fast ? 200 : 1500);
    notify();
  }
  function notify() { listeners.forEach(function (fn) { fn(api.state()); }); }

  /** Call from any click/key handler: unlocks audio and starts music if it's wanted. */
  function unlock() {
    if (!ensure()) return;
    if (ctx.state !== "running") ctx.resume().then(function () { startMusic(); });
    else startMusic();
  }

  var api = {
    sfx: sfx,
    unlock: unlock,
    state: function () { return { music: musicWanted, playing: playing, sfx: sfxWanted }; },
    onChange: function (fn) { listeners.push(fn); },
    setMusic: function (on) {
      musicWanted = on; setPref("ep-music", on ? "on" : "off");
      if (on) unlock(); else stopMusic();
      notify();
    },
    setSfx: function (on) { sfxWanted = on; setPref("ep-sfx", on ? "on" : "off"); notify(); },
    halt: function (on) { halted = on; if (on) stopMusic(true); else unlock(); notify(); },
  };
  window.EPSound = api;
  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    if (document.hidden) { stopMusic(true); } else if (musicWanted && !halted) { unlock(); }
  });
})();
