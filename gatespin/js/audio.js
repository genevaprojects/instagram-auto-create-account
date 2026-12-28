// All sound is synthesised: no audio files to load.
(() => {
const MM = globalThis.MM;
let ac, sfx, mus, on = { sound: true, music: true }, mode = 'calm', next = 0, stepN = 0, timer = 0, root = 0;
const f = n => 220 * Math.pow(2, n / 12);
const SC = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24]; // minor pentatonic

function boot() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  try {
    ac = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    const lim = ac.createDynamicsCompressor(); lim.connect(ac.destination);
    sfx = ac.createGain(); sfx.connect(lim); mus = ac.createGain(); mus.connect(lim); level();
    ac.resume().catch(() => {}); next = ac.currentTime + .1; timer = setInterval(tick, 60);
  } catch { ac = null; }
}
function level() { if (!ac) return; sfx.gain.value = on.sound ? .5 : 0; mus.gain.value = on.music ? .16 : 0; }
function tone(fr, t = 0, d = .15, type = 'triangle', v = .3, to, out) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = Math.max(ac.currentTime, (t > 1e3 ? t - 1e3 : ac.currentTime + t));
  o.type = type; o.frequency.setValueAtTime(fr, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.001, s + d);
  o.connect(g); g.connect(out || sfx); o.start(s); o.stop(s + d + .03);
}
let nb;
function noise(t = 0, d = .1, v = .2, fr = 1800, q = 1, out) {
  if (!ac) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(), a = t > 1e3 ? t - 1e3 : ac.currentTime + t;
  s.buffer = nb; b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.001, a + d);
  s.connect(b); b.connect(g); g.connect(out || sfx); s.start(a, Math.random() * .5); s.stop(a + d + .02);
}
const last = {};
const lim = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return true; last[k] = n; return false; };
const P = {
  tap: () => tone(620, 0, .06, 'square', .08), hold: () => { tone(520, 0, .07, 'square', .1); tone(780, .05, .08, 'square', .1); },
  lever: () => { noise(0, .12, .35, 700); tone(180, 0, .16, 'sawtooth', .14, 90); }, tickr: () => { if (!lim('r', 45)) tone(900, 0, .025, 'square', .05); },
  stop: i => { tone(150 + i * 35, 0, .09, 'square', .18, 90); noise(0, .05, .22, 1200); }, hot: () => { for (let i = 0; i < 9; i++) tone(f(12 + i), i * .055, .06, 'triangle', .13); },
  win: n => { const c = Math.min(8, 2 + n * 2); for (let i = 0; i < c; i++) tone(f(12 + SC[Math.min(i + n - 1, 10)]), i * .07, .24, 'triangle', .26); if (n > 2) for (let i = 0; i < 14; i++) tone(f(24 + SC[i % 8]), .4 + i * .05, .14, 'sine', .15); },
  dry: () => tone(220, 0, .14, 'triangle', .12, 170), gift: () => { for (let i = 0; i < 4; i++) tone(f(7 + i * 5), i * .06, .2, 'sine', .22); }, coin: () => { if (!lim('c', 60)) { tone(1180, 0, .07, 'square', .07); tone(1570, .05, .14, 'square', .07); } },
  land: () => { tone(300, 0, .09, 'sine', .25, 160); }, feed: () => { tone(330, 0, .08, 'sine', .3, 500); tone(500, .08, .13, 'sine', .3, 760); }, up: () => [0, 3, 7, 12, 15].forEach((n, i) => tone(f(12 + n), i * .06, .26, 'triangle', .24)),
  fuse: () => { noise(0, .5, .2, 500, .6); [0, 7, 12, 16, 19, 24].forEach((n, i) => tone(f(7 + n), .15 + i * .075, .42, 'triangle', .24)); }, hit: () => { if (!lim('h', 55)) noise(0, .05, .13, 1500 + Math.random() * 900, 2); }, crit: () => { if (!lim('k', 70)) { noise(0, .09, .25, 900); tone(500, 0, .09, 'square', .1, 180); } },
  boom: () => { if (!lim('b', 90)) { noise(0, .18, .26, 320, .8); tone(120, 0, .16, 'sine', .24, 50); } }, heal: () => { if (!lim('q', 160)) tone(f(19), 0, .16, 'sine', .08, f(24)); }, die: () => { if (!lim('d', 50)) tone(480 + Math.random() * 160, 0, .13, 'sine', .15, 140); },
  cast: n => { noise(0, .25, .22, 1400, .6); [0, 7, 12].slice(0, 1 + n).forEach((k, i) => tone(f(12 + k), i * .05, .3, 'sawtooth', .1, f(17 + k))); }, combo: n => { if (!lim('m', 60)) tone(f(12 + SC[Math.min(10, n / 5)]), 0, .16, 'triangle', .2); }, rush: () => [12, 19, 24].forEach((n, i) => tone(f(n), i * .05, .16, 'square', .09)),
  great: () => [12, 16, 19].forEach((n, i) => tone(f(n), i * .06, .2, 'triangle', .26)), perfect: () => [12, 16, 19, 24, 28].forEach((n, i) => tone(f(n), i * .06, .3, 'triangle', .26)), wonder: () => { noise(0, .7, .2, 900, .5); [0, 7, 12, 16, 19, 24, 28, 31].forEach((n, i) => tone(f(7 + n), i * .065, .5, 'triangle', .24)); },
  power: () => { noise(0, .22, .24, 900); [0, 5, 12].forEach((n, i) => tone(f(12 + n), i * .05, .38, 'square', .1)); }, glass: () => { if (!lim('g', 80)) noise(0, .16, .2, 5200, 2); },
  ko: () => tone(300, 0, .35, 'sawtooth', .15, 70), leak: () => { tone(150, 0, .32, 'sawtooth', .26, 55); noise(0, .2, .26, 260); }, boss: () => { tone(82, 0, .9, 'sawtooth', .26, 50); tone(87, .05, .9, 'sawtooth', .2, 52); noise(.05, .8, .2, 200); },
  start: () => { tone(f(12), 0, .12, 'square', .11); tone(f(19), .1, .22, 'square', .11); }, clear: () => [0, 3, 7, 12, 7, 12, 19].forEach((n, i) => tone(f(12 + n), i * .085, .2, 'triangle', .24)), lose: () => [7, 5, 3, 0, -5].forEach((n, i) => tone(f(n), i * .17, .32, 'triangle', .24)),
  slash: () => { if (!lim('s', 90)) { noise(0, .09, .2, 3600, 1.4); tone(1300, 0, .06, 'sawtooth', .05, 500); } }, level: () => [0, 7, 12].forEach((n, i) => tone(f(19 + n), i * .055, .22, 'triangle', .2)),
  shade: () => { tone(f(-5), 0, .5, 'sawtooth', .12, f(2)); noise(0, .4, .12, 260, .7); }, raise: () => { noise(0, .9, .26, 180, .6); [-12, -5, 0, 7, 12].forEach((n, i) => tone(f(n), i * .12, .8, 'sawtooth', .1, f(n + .3))); },
  legend: () => { noise(0, 1.1, .4, 260, .5); tone(46, 0, 1.2, 'sawtooth', .3, 30); [0, 7, 12].forEach(n => tone(f(n), .3, .9, 'sawtooth', .1)); [12, 15, 19, 24, 27, 31].forEach((n, i) => tone(f(n), .42 + i * .07, .7, 'triangle', .22)); },
  ult: () => { noise(0, .6, .42, 500, .5); tone(70, 0, .7, 'sawtooth', .3, 36); [12, 15, 19, 24].forEach((n, i) => tone(f(n), .05 + i * .05, .4, 'square', .1)); }, rank: () => [0, 3, 7, 12, 15, 19, 24].forEach((n, i) => { tone(f(n), i * .1, .7, 'triangle', .22); tone(f(n + 12), i * .1 + .03, .6, 'sine', .14); }),
  march: () => { for (let i = 0; i < 5; i++) noise(i * .17, .07, .2, 260, .8); [0, 7, 12].forEach((n, i) => tone(f(12 + n), .1 + i * .12, .16, 'square', .09)); },
  bolt: () => { noise(0, .3, .4, 2400, .5); tone(80, .02, .3, 'sawtooth', .2, 40); }, train: () => { noise(0, .8, .35, 420, .6); tone(311, 0, .7, 'square', .09); tone(370, 0, .7, 'square', .09); }, buy: () => { P.coin(); tone(f(19), .1, .2, 'triangle', .2); }, ach: () => [12, 15, 19, 24, 27].forEach((n, i) => tone(f(n), i * .07, .32, 'sine', .22)), no: () => { tone(200, 0, .08, 'square', .1); tone(160, .08, .11, 'square', .1); },
};
// A small band: plucked melody on a five note scale, deep bass, drums only during a fight.
const BASS = [0, 0, -4, -4, 3, 3, -2, -2], MEL = [12, null, 7, null, 10, null, 7, 5, null, 3, null, 5, 7, null, 10, null];
function tick() {
  if (!ac || !on.music || document.hidden) { if (ac) next = ac.currentTime + .1; return; }
  const beat = mode === 'boss' ? .155 : mode === 'fight' ? .175 : .215;
  while (next < ac.currentTime + .18) {
    const s = stepN % 16, bar = Math.floor(stepN / 16) % 8, b = BASS[bar] + root, T = 1e3 + next;
    if (s % 8 === 0 || (mode !== 'calm' && s % 8 === 6)) tone(f(b - 12), T, beat * 3, 'triangle', .55, 0, mus);
    let m = MEL[(s + bar * 5) % 16]; if (m != null && !(mode === 'calm' && s % 4 === 3)) tone(f(b + m + (bar % 4 === 3 ? 12 : 0)), T, .28, 'sine', .42, 0, mus);
    if (s % 4 === 2) { tone(f(b + (BASS[bar] ? 4 : 3)), T, .13, 'triangle', .16, 0, mus); tone(f(b + 7), T, .13, 'triangle', .16, 0, mus); }
    if (mode !== 'calm') { if (s % 4 === 0) tone(130, T, .1, 'sine', .75, 48, mus); if (s % 8 === 4) noise(T, .09, .32, 1700, .8, mus); if (s % 2) noise(T, .025, .15, 7000, 1, mus); if (mode === 'boss' && s % 4 === 3) tone(f(b + 1), T, .1, 'sawtooth', .12, 0, mus); }
    next += beat; stepN++;
  }
}
MM.audio = { boot, play: (k, a) => { if (ac && on.sound) P[k](a); }, set: o => { Object.assign(on, o); level(); }, mode: m => { mode = m; }, key: k => { root = k; } };
})();
