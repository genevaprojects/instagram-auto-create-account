// Paints the fight from the side, like an old arcade fighter: your heroes on the left, enemies charging in from the right.
// Reads the run and battle, never changes them.
(() => {
const MM = globalThis.MM, { FAM, FORMS, GENS, RAR, KINGS, MONS, STAGES, POWERS } = MM, C = MM.core, BT = MM.battle, A = MM.art, T = Math.PI * 2, INK = A.INK;
const FONT = "'Chakra Petch','Trebuchet MS',sans-serif";
let cv, c, dpr = 1, bg = null, bgKey = '';
const WALL = BT.WALL, BENCH = WALL + 62, FULL = WALL + 108; // the bench under the ground, and the height of the whole picture
const V = { s: 1, ox: 0, oy: 0, w: 400, h: 400, L: 0, R: 400, top: 0 };
const D = { V, calm: false, hide: new Map() };
let parts = [], texts = [], flies = [], rings = [], beams = [], rolls = [], shows = [], fallen = [], bits = [], shake = 0, ban = null, dim = 0;

// The rules think of a field seen from above: x 0 to 400 across four lanes, y from the far end down to the wall.
// On the screen the wall is at the left, the far end at the right, and the lanes lie one behind another.
const SIDE = { x0: 12, k: 1.2, d: .5 }, LOW = 298;
const PX = (x, y) => SIDE.x0 + (WALL - y) * SIDE.k + (200 - x) * .07, PY = x => LOW - (350 - x) * SIDE.d, P = (x, y) => [PX(x, y), PY(x)];
D.P = P;
const slotXY = p => p.z === 'board' ? P(BT.colX(p.i), BT.rowY(p.i)) : [40 + 80 * p.i, BENCH];
D.slotXY = slotXY;
D.attach = el => { cv = el; c = cv.getContext('2d'); };
D.resize = () => {
  const r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2.5, globalThis.devicePixelRatio || 1);
  V.w = r.width; V.h = r.height; cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  V.s = Math.min(V.w / 400, V.h / (V.h > 600 && V.w > 500 ? FULL + 60 : FULL), 2.1); V.ox = (V.w - 400 * V.s) / 2; V.oy = V.h - FULL * V.s; V.L = -V.ox / V.s; V.R = V.L + V.w / V.s; V.top = -V.oy / V.s; bgKey = '';
  SIDE.k = Math.min(1.6, (V.R - V.L + 18) / 362); SIDE.x0 = V.R + 30 - 362 * SIDE.k; SIDE.d = V.top < -40 ? .57 : .5;
};
D.toField = (x, y) => { const r = cv.getBoundingClientRect(); return [(x - r.left - V.ox) / V.s, (y - r.top - V.oy) / V.s]; };
D.toPage = (x, y) => { const r = cv.getBoundingClientRect(); return [x * V.s + V.ox + r.left, y * V.s + V.oy + r.top]; };
D.hit = (x, y) => {
  let best = null, bd = 1e9;
  for (const z of ['board', 'bench']) for (let i = 0; i < (z === 'board' ? 8 : 5); i++) { const [a, b] = slotXY({ z, i }), dx = Math.abs(x - a), dy = Math.abs(y - (b - (z === 'board' ? 22 : 14))); if (dx > (z === 'board' ? 56 : 40) || dy > (z === 'board' ? 58 : 48)) continue; if (dx + dy < bd) { bd = dx + dy; best = { z, i }; } }
  return best;
};
// The supply jar under a finger, if there is one.
D.jar = (B, x, y) => B?.jars.find(j => { const [a, b] = P(j.x, j.y); return B.t >= j.t && Math.abs(x - a) < 32 && Math.abs(y - b + 6) < 34; });
D.clear = () => { parts = []; texts = []; flies = []; rings = []; beams = []; rolls = []; shows = []; fallen = []; bits = []; moves.clear(); hitsAt = 0; ban = null; shake = 0; dim = 0; trail = []; D.hide.clear(); };

// ---- effects ----
const rnd = (a, b) => a + Math.random() * (b - a);
function burst(x, y, n, cols, sp = 90, o = {}) { if (D.calm) n = Math.ceil(n / 4); for (let i = 0; i < n && parts.length < 420; i++) { const a = rnd(0, T), v = rnd(.3, 1) * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 30), g: o.g ?? 190, r: rnd(2, o.r || 4.5), col: cols[i % cols.length], t: 0, d: rnd(.35, o.d || .8), k: o.k, a, va: rnd(-8, 8) }); } }
function text(x, y, s, col, size = 15, d = .75) { if (texts.length > 70) texts.shift(); texts.push({ x: x + rnd(-7, 7), y, s, col, size, t: 0, d }); }
const jolt = n => { if (!D.calm) shake = Math.max(shake, n); };
D.burst = burst; D.text = text; D.jolt = jolt;
D.banner = (s, sub, big) => { ban = { s, sub, big, t: 0, d: big ? 1.7 : 1.25 }; };
D.slam = (s, z = 58, d = 1) => { ban = { s, slam: z, t: 0, d }; };
// A narrow strip with a face: used when a hero's ultimate does not get the whole screen.
D.strip = (gen, text, sub) => { ban = { s: text, sub, face: gen, big: 1, t: 0, d: 1.05 }; };
const CONF = ['#ffce4a', '#ff7ab8', '#eef1ff', '#5fe3ff', '#9b7bff'];
D.confetti = n => { for (let i = 0; i < (D.calm ? n / 5 : n); i++) parts.push({ x: rnd(V.L, V.R), y: V.top - rnd(0, 60), vx: rnd(-30, 30), vy: rnd(60, 170), g: 40, r: rnd(3, 6), col: CONF[i % 5], t: 0, d: rnd(1.3, 2.4), k: 'c', a: rnd(0, 6), va: rnd(-9, 9) }); };
// A hero leaves the reels and lands on its place.
D.fly = (u, from, at, delay, done) => { D.hide.set(u.id, 1); const [x, y] = slotXY(at); flies.push({ f: u.f, id: u.id, x0: from[0], y0: from[1], x, y, t: -delay, d: D.calm ? .01 : .42, done }); };
D.landed = (x, y, star) => { rings.push({ x, y: y + 14, r: 40, t: 0, d: .35, col: star > 1 ? '#ffce4a' : '#eef1ff' }); burst(x, y + 14, star > 1 ? 18 : 7, star > 1 ? CONF : ['#eef1ff', '#cfe8df'], star > 1 ? 130 : 70); };
D.glow = (x, y, col = '#ffce4a') => { rings.push({ x, y, r: 60, t: 0, d: .6, col }); burst(x, y, 26, CONF, 150); };

// A power is rolled above the hero: names spin past, slow down and stop on the one that was drawn.
D.roll = (id, k, done) => { const wait = rolls.filter(q => q.id === id).length * 1.5; rolls.push({ id, k, t: -wait, d: D.calm ? .1 : .95, hold: 1.1, n: -1, done }); };

const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'm' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(Math.max(1, Math.round(n)));
D.fmt = fmt;
// Effects arrive in the units of the rules and are moved to the side view here. g is the ground under the spot, y the middle of a body.
D.fx = f0 => {
  const S = MM.audio, f = { ...f0, gen0: f0.g }, up = 24;
  if (f0.y != null) { [f.x, f.y] = P(f0.x, f0.y); f.g = f.y + 18; f.y -= up; } if (f0.y2 != null) { [f.x2, f.y2] = P(f0.x2, f0.y2); f.y2 -= up; } if (f0.y0 != null) { [f.x0, f.y0] = P(f0.x0, f0.y0); f.y0 -= up; } if (f0.at) f.at = f0.at.map(([x, y]) => { const q = P(x, y); return [q[0], q[1] - up, q[1] + 18]; });
  const wallX = SIDE.x0 + 26;
  switch (f.t) {
    case 'num': f.y = f.g - tall(f.r, f.r > 30) * .9; hitsAt = performance.now(); text(f.x, f.y, fmt(f.n), f.dot ? '#ff9b5c' : f.crit ? '#ffce4a' : '#fff', f.crit ? 21 : f.dot ? 12 : 14, f.crit ? .9 : .6); if (f.crit) { S.play('crit'); burst(f.x, f.y + 10, 5, ['#ffce4a', '#fff'], 90); } else if (!f.dot) S.play('hit'); break;
    case 'exec': text(f.x, f.y - 14, 'Finished!', '#ff7a5c', 17); break;
    case 'coin': text(f.x, f.y - 12, '+' + f.n, '#ffce4a', f.n > 5 ? 22 : 15, 1); S.play('coin'); break;
    case 'die': fall(f); burst(f.x, f.y, f.r > 30 ? 70 : f.r > 20 ? 22 : 10, f.r > 30 ? CONF : ['#ffffff', '#b9a6ff', '#7b6bff'], f.r > 30 ? 230 : 95, { d: f.r > 30 ? 1.4 : .6, g: 40 }); if (f.r > 30) { jolt(13); S.play('fuse'); } else S.play('die'); break;
    case 'rise': text(f.x, f.y, 'Back up', '#f3e6b3', 15); break;
    case 'rev': D.glow(f.x, f.y); text(f.x, f.y - 26, 'Not yet!', '#7be8ff', 17, 1); break;
    case 'ko': burst(f.x, f.y, 14, ['#c9b7a0', '#eef1ff'], 100); text(f.x, f.y - 24, 'Out', '#ff9b8c', 18, 1); S.play('ko'); break;
    case 'frz': burst(f.x, f.y, 7, ['#d6f4ff', '#8fd0ea'], 60); break;
    case 'boom': rings.push({ x: f.x, y: f.g, r: f.r * SIDE.k * .9, t: 0, d: .28, col: FAM[f.fam].col, fill: 1 }); burst(f.x, f.g - 8, 5, [FAM[f.fam].col, '#fff3c9'], 120, { up: 90 }); S.play('boom'); break;
    case 'line': case 'arc': beams.push({ ...f, d: .18, l: 0, col: f.t === 'arc' ? '#ffb27a' : '#fff0c9' }); break;
    case 'heal': beams.push({ x: f.x0, y: f.y0 - 14, x2: f.x, y2: f.y, d: .25, l: 0, col: '#a9e8a0' }); if (f.n > 1) text(f.x, f.y - 8, '+' + fmt(f.n), '#a9e8a0', 14); S.play('heal'); break;
    case 'gheal': burst(f.x, f.y, 3, ['#ff9b8c'], 40); break;
    case 'bolt': beams.push({ x: f.x + 20, y: V.top, x2: f.x, y2: f.y, d: .35, l: 0, col: '#fff6b8', z: 1 }); jolt(6); S.play('bolt'); break;
    case 'zap': D.glow(f.x, f.y, '#e9d36a'); text(f.x, f.y - 26, 'Energised', '#e9d36a', 15, 1); break;
    case 'blaze': for (let i = 0; i < 9; i++) burst(SIDE.x0 + 30 + i * (V.R - SIDE.x0 - 40) / 8, PY(f.lane * 100 + 50) + rnd(0, 18), 12, ['#ff6a3a', '#ffb23c', '#ffe27a'], 130, { up: 110, g: -60, d: 1, r: 6 }); jolt(8); S.play('boom'); break;
    case 'train': rings.push({ train: f.lane, t: 0, d: .7 }); jolt(9); S.play('train'); break;
    case 'cast': case 'eat': rings.push({ x: f.x, y: f.g, r: 80, t: 0, d: .5, col: '#e0567a' }); if (f.t === 'eat') text((V.L + V.R) / 2, 150, 'Your reels are cursed!', '#e6d8f0', 20, 1.4); S.play('boom'); break;
    case 'beat': rings.push({ x: f.x, y: f.g, r: 230, t: 0, d: .6, col: '#8fd3c8' }); text(slotXY({ z: 'board', i: 1 })[0] + 20, 120, 'Front row stunned', '#7be8ff', 19, 1.2); jolt(5); S.play('boom'); break;
    case 'spit': beams.push({ ...f, d: .2, l: 0, col: '#c9a06a' }); break;
    case 'slash': { for (const q of [-1, 1]) beams.push({ x: f.x - 26, y: f.y - 18 * q, x2: f.x + 22, y2: f.y + 14 * q, d: .16, l: 0, col: q > 0 ? '#ffe09a' : '#ff9a5a' }); S.play('slash'); break; }
    case 'level': rings.push({ x: f.x, y: f.g, r: 58, t: 0, d: .7, col: '#5fe3ff' }); text(f.x, f.y - 34, 'Level ' + f.n, '#7be8ff', 19, 1.2); S.play('level'); break;
    case 'shade': burst(f.x, f.y, 16, ['#5a48c8', '#8f7bff', '#7bf0ff'], 80, { up: 60, g: -30 }); rings.push({ x: f.x, y: f.g, r: 34, t: 0, d: .5, col: '#8f7bff' }); S.play('shade'); break;
    case 'unshade': burst(f.x, f.y, 14, ['#3a2c8a', '#5a48c8', '#8f7bff'], 70, { up: 50, g: -40 }); break;
    case 'ult': dim = .55; jolt(12); rings.push({ x: f.x, y: f.y, r: 240, t: 0, d: .6, col: '#ffce4a' }); for (const [x, y] of f.at) { for (const a of [-.7, .5]) beams.push({ x: x - Math.cos(a) * 46, y: y - Math.sin(a) * 46, x2: x + Math.cos(a) * 46, y2: y + Math.sin(a) * 46, d: .42, l: 0, col: a > 0 ? '#ffce4a' : '#fff', w: 7 }); burst(x, y, 9, ['#ffce4a', '#ff8a3a', '#fff'], 150); } ban = { s: 'War Cry!', slam: 58, t: 0, d: 1 }; S.play('ult'); break;
    case 'pal': {
      const P = MM.PALS[f.k]; ban = { s: P.pow, sub: '', pal: f.k, big: 1, t: 0, d: 1.25 }; dim = .5; jolt(9); S.play('ult'); f.at.forEach(([x, y], i) => {
        if (f.k === 'wren') { beams.push({ x: x - 70, y: V.top, x2: x, y2: y, d: .3 + i * .03, l: 0, col: i % 2 ? '#7fd069' : '#fff0c9', w: 5 }); burst(x, y, 5, ['#fff0c9', '#7fd069'], 110); }
        else if (f.k === 'bram') rings.push({ x, y: y + 40, r: 70, t: 0, d: .5, col: '#6fa8ff' });
        else if (f.k === 'tessa') { for (let q = 0; q < 6; q++) { const X = x - 90 + q * 56; rings.push({ x: X, y: y + 30, r: 80, t: -q * .04, d: .5, col: q % 2 ? '#ffce4a' : '#ff9d4a' }); burst(X, y + rnd(-10, 24), 12, ['#ff9d4a', '#ffce4a', '#8d97b5'], 210); } S.play('boom'); }
        else if (f.k === 'iggy') burst(x, y, 16, CONF, 190, { d: 1.1, g: 90 }); else if (f.k === 'linnea') { burst(x, y, 12, ['#fff', '#7be0ff', '#d6f4ff'], 90, { g: 10 }); rings.push({ x, y, r: 40, t: 0, d: .5, col: '#7be0ff' }); }
        else D.glow(x, y, P.col); }); break; }
    case 'cut': show(f); break;
    case 'ready': D.glow(f.x, f.y - 20, '#ffce4a'); S.play('hot'); break;
    case 'bless': { const col = { heal: '#a9e8a0', shield: '#8fc4ff', haste: '#ffe27a' }[f.k]; rings.push({ x: f.x, y: f.g, r: 52, t: 0, d: .6, col }); burst(f.x, f.y - 10, 9, [col, '#fff'], 46, { up: 80, g: -40, d: 1 }); break; }
    case 'gold': S.play('coin'); for (const [x, y] of f.at) burst(x, y, 8, ['#ffce4a', '#fff3b0'], 130, { up: 100 }); break;
    case 'combo': text(f.x, f.y - 34, f.n + ' down in a row', f.n >= 10 ? '#ff8fb0' : '#ffce4a', Math.min(26, 15 + f.n * .5), 1); S.play('combo', f.n); break;
    case 'twice': text(f.x + 12, f.y - 8, 'Again', '#ff8ab8', 13, .5); break;
    case 'breath': rings.push({ x: f.x, y: f.y, r: 260, t: 0, d: .6, col: '#ff8a9a' }); text(f.x, f.y - 40, 'Last breath', '#ff8a9a', 18, 1); jolt(7); S.play('boom'); break;
    case 'golden': D.confetti(26); text(f.x, f.y - 20, 'Caught it! Rush spin', '#ffe27a', 19, 1.4); S.play('gift'); break;
    case 'hits': S.play('combo', f.n / 5); rings.push({ x: f.x, y: f.y, r: 90, t: 0, d: .4, col: '#ffce4a' }); break;
    case 'jar': { bits.push({ n: 'broken', x: f.x, y: f.g, t: 0, d: .5 }, { n: f.k === 'loot' ? 'loot' : f.k === 'buns' ? 'buns' : 'jar', x: f.x, y: f.g, t: 0, d: 1.1, up: 1 }); burst(f.x, f.y + 20, 18, ['#c8692f', '#8a3f1c', '#ffd9a0'], 190, { up: 120, g: 520 }); jolt(5); text(f.x, f.y - 46, { buns: 'Hot buns! Everyone heals', loot: `+${f.n} coins`, wine: 'Rice wine! Energy for all' }[f.k], { buns: '#a9e8a0', loot: '#ffce4a', wine: '#8fd6ff' }[f.k], 18, 1.5); S.play('boom'); S.play(f.k === 'loot' ? 'coin' : 'heal'); break; }
    case 'escape': text(wallX, f.y - 30, 'It got away', '#ffce4a', 17, 1.2); S.play('dry'); break;
    case 'steal': text(wallX, f.y - 20, '-' + f.n + ' coins', '#ffce4a', 19, 1.3); S.play('leak'); break;
    case 'leak': gateHit = .35; burst(wallX, f.y, 10, ['#c8925a', '#8a5a30', '#ffe0a8'], 150, { up: 90, g: 420 }); text(wallX, f.y - 14, '-' + f.n, '#ff6b5e', 28, 1.1); rings.push({ x: wallX, y: f.y, r: 60, t: 0, d: .4, col: '#ff6b5e' }); jolt(4 + f.n * 1.5); S.play('leak'); break;
    case 'boss': D.banner(MONS[f.k].name, MONS[f.k].desc, 1); jolt(9); S.play('boss'); break;
  }
};

// What an ultimate looks like on the field, once its picture has gone by.
function show(f) {
  const G = GENS[f.gen0], S = MM.audio, col = FAM[G.fam].col, top = { SSR: 1, UR: 2, M: 3 }[G.rar] || 0, many = f.at.slice(0, 24); let hit = 6 + top * 4;
  shows.push({ v: f.v, col, top, x: f.x, y: f.y, at: many, t: 0, d: .75 + top * .2 }); dim = Math.max(dim, .35 + top * .1); S.play('cast', many.length > 4 || top ? 2 : 1);
  many.forEach(([x, y, gy], i) => {
    if (f.v === 'arrows') { beams.push({ x: x - rnd(110, 210), y: y - rnd(170, 230), x2: x, y2: y, d: .26 + i * .035, l: 0, col: i % 2 ? col : '#fff0c9', w: 7 }); burst(x, y, 6, ['#fff0c9', col, '#fff'], 130); }
    else if (f.v === 'fire') burst(x, y, 16, ['#ff6a3a', '#ffb23c', '#ffe27a'], 140, { up: 110, g: -60, d: 1, r: 6 });
    else if (f.v === 'ice') burst(x, y, 12, ['#fff', '#7be0ff', '#d6f4ff'], 110, { g: 20 });
    else if (f.v === 'slash') { for (const a of [-.6, .75]) beams.push({ x: x - Math.cos(a) * 52, y: y - Math.sin(a) * 52, x2: x + Math.cos(a) * 52, y2: y + Math.sin(a) * 52, d: .4, l: 0, col: a > 0 ? col : '#fff', w: 8 }); burst(x, y, 9, [col, '#fff', '#ffce4a'], 170); }
    else if (f.v === 'quake') { rings.push({ x, y: gy, r: 46, t: 0, d: .45, col }); burst(x, gy - 4, 9, ['#c9b7a0', col, '#fff'], 170, { up: 110 }); }
    else if (f.v === 'bolt') burst(x, y, 10, ['#fff6b8', '#fff', col], 160);
    else D.glow(x, y, col);
  });
  if (f.v === 'quake') hit += 7; if (f.v === 'slash') hit += 4; if (f.v === 'petals' || f.v === 'shield') hit = 3; jolt(hit); if (f.v === 'quake' || f.v === 'fire') S.play('boom'); if (f.v === 'slash') S.play('slash');
  if (f.v === 'petals') for (let i = 0; i < (D.calm ? 8 : 46); i++) parts.push({ x: rnd(V.L, V.R), y: rnd(V.top, 200), vx: rnd(-70, -10), vy: rnd(30, 90), g: 10, r: rnd(3, 6), col: ['#ff9fc4', '#ffd0e0', '#fff'][i % 3], t: 0, d: rnd(1, 2), k: 'c', a: rnd(0, 6), va: rnd(-5, 5) });
}
const MID = () => (PY(0) + PY(400)) / 2 - 20;
function blob(x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function drawShow(q, dt) {
  q.t += dt; const k = q.t / q.d; if (k >= 1) return; const e = 1 - (1 - k) ** 3, fade = Math.min(1, 3 * (1 - k)), wide = V.R - V.L, big = 1 + q.top * .25;
  c.save(); c.globalCompositeOperation = 'lighter';
  if (q.v === 'slash') { const x = SIDE.x0 + 40 + (V.R - SIDE.x0 + 90) * e, R = 150 * big, m = MID(); c.globalAlpha = fade; for (const [o, w, col] of [[0, 62, q.col], [6, 32, q.col], [14, 12, '#fff']]) { c.beginPath(); c.moveTo(x - 60 - o, m - R); c.quadraticCurveTo(x + 90 - o, m, x - 60 - o, m + R); c.quadraticCurveTo(x + 90 - o - w * big, m, x - 60 - o, m - R); c.fillStyle = col; c.fill(); } }
  else if (q.v === 'fire') { // a wall of flame that rolls across the field
    const x0 = SIDE.x0 + 60, front = x0 + (V.R - x0 + 80) * e, y0 = PY(0) - 40, y1 = PY(400) + 16; for (let row = 6; row >= 0; row--) for (let i = 0; i < 9; i++) { const x = front - row * 32 + Math.sin(i * 1.9 + k * 10) * 13, y = y0 + (y1 - y0) * (i + .5 + (row % 2) * .4 - .2) / 9 + Math.sin(k * 14 + i * 2.3 + row) * 9; if (x < x0) continue; blob(x, y, (46 - row * 3 + (i * 7 % 13)) * big, row < 1 ? '255,214,110' : row < 3 ? '255,120,24' : '225,36,10', (row < 1 ? .26 : .24 - row * .022) * fade); }
  }
  else if (q.v === 'ice') {
    const mx = (V.L + V.R) / 2, g = c.createRadialGradient(mx, 180, 40, mx, 180, wide * .7); g.addColorStop(0, 'rgba(90,190,255,0)'); g.addColorStop(1, 'rgba(120,215,255,.6)'); c.globalAlpha = fade; c.fillStyle = g; c.fillRect(V.L, V.top, wide, WALL - V.top); c.globalCompositeOperation = 'source-over';
    for (const [x, , y] of q.at) for (const [o, h, a] of [[-15, 40, -.4], [15, 44, .4], [0, 68, 0]]) { const H = h * Math.min(1, k * 7) * (q.top ? 1.2 : 1); c.save(); c.translate(x + o, y); c.rotate(a); const s = c.createLinearGradient(-9, 0, 9, 0); s.addColorStop(0, '#e9faff'); s.addColorStop(.5, '#8fdcff'); s.addColorStop(.52, '#4aa9e6'); s.addColorStop(1, '#2f7fc4'); c.globalAlpha = .86 * fade; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-7, -H * .72); c.lineTo(0, -H); c.lineTo(8, -H * .66); c.lineTo(9, 0); c.closePath(); c.fillStyle = s; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#0e2f5c'; c.stroke(); c.restore(); }
  }
  else if (q.v === 'quake') for (let i = 0; i < 9; i++) { const a = i / 9 * T + .3; let x = q.x, y = q.y + 40; c.globalAlpha = fade; c.beginPath(); c.moveTo(x, y); for (let j = 1; j < 6; j++) { const l = 62 * j * e * big; x = q.x + Math.cos(a + (j * 37 % 5 - 2) * .06) * l; y = q.y + 40 + Math.sin(a + (j * 37 % 5 - 2) * .06) * l * .4; c.lineTo(x, y); } c.lineWidth = 9 * (1 - k) + 2; c.strokeStyle = q.col; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); }
  else if (q.v === 'shield') { const X = SIDE.x0 - 10, m = MID(), rx = (slotXY({ z: 'board', i: 0 })[0] - X + 80) * e, g = c.createRadialGradient(X, m, 60, X, m, 270); g.addColorStop(0, q.col + '10'); g.addColorStop(.86, q.col + '55'); g.addColorStop(1, '#ffffff'); c.globalAlpha = .8 * fade; c.beginPath(); c.ellipse(X, m, rx, 185 * e, 0, -T / 4, T / 4); c.fillStyle = g; c.fill(); c.lineWidth = 5; c.strokeStyle = '#dff0ff'; c.stroke(); }
  else if (q.v === 'petals') { const X = slotXY({ z: 'board', i: 0 })[0] - 40, g = c.createRadialGradient(X, 200, 10, X, 200, 230 * e); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,160,200,0)'); c.globalAlpha = fade; c.fillStyle = g; c.fillRect(V.L, V.top, wide, WALL - V.top); }
  else { c.globalAlpha = .5 * (1 - k) ** 2; c.fillStyle = q.v === 'bolt' ? '#fff6c8' : q.col; c.fillRect(V.L, V.top, wide, WALL - V.top); }
  c.restore();
}

// ---- small parts ----
const txt = (s, x, y, size, col, o = 3.2, al = 'center') => { c.font = `700 ${size}px ${FONT}`; c.textAlign = al; c.textBaseline = 'middle'; if (o) { c.lineWidth = o; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
const box = (x, y, w, h, r, f, l) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (l) { c.lineWidth = l; c.strokeStyle = INK; c.stroke(); } };
function bar(x, y, w, k, col, sh) { box(x - w / 2 - 1.5, y - 1.5, w + 3, 7, 3.5, INK); if (k > 0) box(x - w / 2, y, Math.max(3, w * Math.min(1, k)), 4, 2, col); if (sh > 0) box(x - w / 2, y, Math.max(2, w * Math.min(1, sh)), 4, 2, '#e8f6ff'); }
function star(x, y, r, col) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -T / 4 + i * T / 10, q = i % 2 ? r * .48 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.lineWidth = 2.6; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = col; c.fill(); }
const sizeOf = f => [0, 104, 112, 122, 134][FORMS[f].star]; // how tall the body is, without raised weapons
const tall = (r, boss, big) => (boss ? 172 : r > 20 ? 116 : 90) * (big ? 1.22 : 1);
const grown = d => d.pw?.includes('titan') ? 1.12 : 1;

// ---- figures ----
// Rules only say when a blow lands. How long it looks, and who has just been knocked back, is remembered here.
const moves = new Map(); let hitsAt = 0, gateHit = 0, cam = null, camTo = 0, camRun = null, camWave = 0, go = 0;
function move(id, act, dt) { let m = moves.get(id); if (!m) moves.set(id, m = { a: 9, was: 0, knock: 0, hp: null }); if (act > m.was + .001) m.a = 0; else m.a += dt; m.was = Math.max(0, act); m.knock = Math.max(0, m.knock - dt); return m; }
const swing = (a, d) => a >= d ? 0 : a < d * .22 ? Math.sin(a / (d * .22) * T / 4) : a < d * .55 ? 1 : .5 + .5 * Math.cos((a - d * .55) / (d * .45) * T / 2); // out fast, hold, back
// Draws one pose with the feet at 0,0. h is the height of the body; flip turns the figure round.
function pose(id, n, h, flip, tint) {
  const s = A.act(id, tint); if (!s) return false; const [w, H, fx, fy, b] = s.m, k = h / b; c.save(); if (flip) c.scale(-1, 1); c.drawImage(s.pic, n * w * s.k, 0, w * s.k, H * s.k, -fx * k, -fy * k, w * k, H * k); c.restore(); return true;
}
// The dead fly back, spin, bounce once and fade.
function fall(f) { const big = f.r > 30, el = f.r > 20, k = D.calm ? .3 : 1; if (fallen.length > 26) fallen.shift(); fallen.push({ k: f.k, x: f.x, y: f.g, z: tall(f.r, big, f.big), up: MONS[f.k].fly ? 26 : 4, vx: rnd(210, 330) * (big ? .5 : el ? .75 : 1) * (f.ult ? 1.5 : 1) * k, vy: rnd(240, 330) * (big ? .75 : 1) * (f.ult ? 1.3 : 1) * k, a: 0, va: 'bigslime dragon conductor hound'.includes(f.k) ? .5 : rnd(1.2, 3.4) * k, t: 0, d: big ? 1.5 : .8 }); }
function drawFallen(q, dt) {
  q.t += dt; const e = q.t / q.d; if (e >= 1) return; q.vy -= 980 * dt; q.up += q.vy * dt; q.x += q.vx * dt; if (q.up < 0) { q.up = 0; q.vy = Math.abs(q.vy) > 90 ? -q.vy * .38 : 0; q.vx *= .5; q.va *= .25; burst(q.x, q.y, 3, ['#d9c3a0', '#b89a74'], 50, { up: 30 }); } q.a += q.va * dt;
  const g = MONS[q.k].gen, h = q.z; c.save(); c.globalAlpha = Math.min(1, 3 * (1 - e)) * .3; c.fillStyle = '#000'; c.beginPath(); c.ellipse(q.x, q.y, h * .3, h * .07, 0, 0, T); c.fill(); c.globalAlpha = Math.min(1, 3 * (1 - e)); c.translate(q.x, q.y - q.up - h * .4); c.rotate(q.a); c.translate(0, h * .4);
  if (!pose(g || q.k, g ? 0 : 2, h, !!g)) c.drawImage(A.sprite('mon', q.k, 320), -h * .57, -h * 1.05, h * 1.14, h * 1.14); if (q.t < .09) pose(g || q.k, g ? 0 : 2, h, !!g, '#fff'); c.restore();
}

// Slow light rays behind a hero who is ready.
function rays(x, y, r, t, a) { c.save(); c.translate(x, y); c.rotate(D.calm ? 0 : t * .5); c.fillStyle = `rgba(255,232,150,${a})`; for (let i = 0; i < 9; i++) { c.rotate(T / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(-r * .11, -r); c.lineTo(r * .11, -r); c.fill(); } c.restore(); }
function hero(d, x, y, o = {}) {
  const F = FORMS[d.f], z = (o.size || sizeOf(d.f)) * grown(d), dead = o.dead, pw = o.bare || dead ? [] : d.pw || [], R = RAR[GENS[F.gen].rar], full = o.en >= 100 && !dead;
  const M = o.l ? move('u' + d.id, o.act || 0, o.dt) : null, melee = C.isMelee(d.f), dur = .32, w = M && !dead ? swing(M.a, dur) : 0, wind = M && !dead && !w && M.a < 2.2 && o.foes && !(o.stun > 0) && o.cd / o.spd < .13;
  // A fighter leaps at the enemy it strikes and is back in place a moment later. Archers and casters rock back instead.
  let ax = 0, ay = 0; if (w && melee && o.tx != null) { const [a, b] = P(o.tx, o.ty); ax = Math.max(10, Math.min(210, a - 58 - x)) * w; ay = (b - y) * .85 * w; } else if (w) ax = -5 * w;
  const run = o.run && !D.calm, step = run ? Math.abs(Math.sin(o.t * 11 + x)) : 0;
  c.save(); c.translate(x, y);
  // The ground under a hero glows in the colour of its rarity, more with every star.
  if (!dead && !o.bare) { const g = c.createRadialGradient(0, 0, 2, 0, 0, z * .5); g.addColorStop(0, R.col + (F.star > 2 ? 'ee' : F.star > 1 ? 'aa' : '77')); g.addColorStop(1, R.col + '00'); c.save(); c.translate(0, 18); c.scale(1, .27); c.fillStyle = g; c.beginPath(); c.arc(0, 0, z * .5, 0, T); c.fill(); c.restore(); }
  pw.forEach((k, i) => { c.globalAlpha = .75; c.lineWidth = 3; c.strokeStyle = POWERS[k].col; c.beginPath(); c.ellipse(0, 19, z * .32 + i * 5, 7.5 + i * 1.7, 0, 0, T); c.stroke(); }); c.globalAlpha = 1;
  c.fillStyle = 'rgba(0,0,0,.36)'; c.beginPath(); c.ellipse(ax, 19 + ay, z * .28, 6.5, 0, 0, T); c.fill();
  // A full hero stands in a pillar of light until it lets go.
  if (full) { const p = D.calm ? .8 : .72 + .28 * Math.sin((o.t || 0) * 8), r = z * .62; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(0, -z * .4); c.scale(1, 1.25); blob(0, 0, r, '255,196,60', .8 * p); c.restore(); rays(0, -z * .34, z * .68, o.t || 0, .3 * p); }
  const bob = o.bob && !run ? Math.sin(o.bob * 3.4 + x) : 0, n = dead ? 0 : w > .05 ? 2 : wind ? 1 : 0, back = o.hurt > 0 && !dead && !D.calm ? -5 * o.hurt / .15 : 0;
  c.save(); c.translate(ax + back + (dead ? 34 : 0), 20 + ay - step * 7); if (dead) { c.rotate(-1.35); c.scale(.86, .86); c.globalAlpha = .75; } else { if (run) c.rotate(.07); c.scale(1 - bob * .006, 1 + bob * .011); }
  const tint = dead ? 'rgba(150,128,112,.9)' : null;
  if (!pose(F.gen, n, z, false, tint)) c.drawImage(A.sprite(dead ? 'dark' : 'hero', dead ? '.' + d.f : d.f, 420), -z * .62, -z * 1.1, z * 1.23, z * 1.23);
  if (o.hurt > 0 && !dead) { c.globalAlpha = Math.min(.55, o.hurt * 4); pose(F.gen, n, z, false, '#fff'); }
  c.restore();
  if (o.stun > 0) for (let i = 0; i < 3; i++) star(Math.cos(o.t * 5 + i * 2.1) * 20, 14 - z + Math.sin(o.t * 5 + i * 2.1) * 5, 5.5, '#eef1ff');
  c.restore();
}
// Stars, level, health and energy are drawn after everybody, so nobody covers them.
function plate(d, x, y, l, prep) {
  const n = FORMS[d.f].star, w = 54, rc = RAR[GENS[FORMS[d.f].gen].rar].col;
  if (!l?.dead && !(l?.en >= 100)) { for (let i = 0; i < n; i++) star(x + (i - (n - 1) / 2) * 13 - (d.lv ? 13 : 0), y + 12, 6.8, rc); if (d.lv) txt('Lv ' + d.lv, x + n * 6.5 + 8, y + 12, 13, '#ffe9c2', 3.4); (d.pw || []).forEach((k, i) => { c.beginPath(); c.arc(x - 36, y + 8 - i * 12, 5, 0, T); c.fillStyle = POWERS[k].col; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); }); }
  if (l && !l.dead) {
    bar(x, y + 22, w, l.hp / l.max, l.hp < l.max * .35 ? '#ff8a3c' : '#7bd06a', l.shield / l.max);
    box(x - w / 2 - 1.5, y + 27.5, w + 3, 6, 3, INK); if (l.en > 0) box(x - w / 2, y + 28.5, Math.max(3, w * l.en / 100), 3.5, 1.7, l.en >= 100 ? '#ffe27a' : '#5fc8ff');
    if (l.en >= 100) { const p = D.calm ? 0 : Math.abs(Math.sin(l.t * 5)) * 4, Y = y + 7 - p * .5; box(x - 25, Y - 12, 50, 24, 9, '#ffce4a', 3); txt('TAP', x, Y + 1, 16, INK, 0); }
  } else if (prep) steps(x, y + 23, d, 40);
}

// Merge progress in small steps, so it is always clear how far the next star or level is.
function steps(x, y, u, w = 38) { const n = Math.round(C.need(u)), k = Math.min(n, u.xp), s = w / n; box(x - w / 2 - 2, y - 2, w + 4, 8, 4, INK); for (let i = 0; i < n; i++) { const f = Math.max(0, Math.min(1, k - i)); box(x - w / 2 + i * s + .8, y, s - 1.6, 4, 1.5, '#5a3426'); if (f) box(x - w / 2 + i * s + .8, y, (s - 1.6) * f, 4, 1.5, '#ffce4a'); } }

function mon(g, t, dt) {
  const G = MONS[g.k], [X, Y] = P(g.x, g.y), z = tall(g.r / (g.big ? 1.25 : 1), g.boss, g.big) * (g.k === 'dragon' ? 1.1 : 1), M = move('m' + g.id, g.act, dt), dur = g.boss ? .5 : .34, w = g.frz > 0 ? 0 : swing(M.a, dur), id = G.gen || g.k;
  if (M.hp != null && M.hp - g.hp > g.max * (g.boss ? .05 : .16) && !D.calm) M.knock = .2; M.hp = g.hp;
  const walk = g.frz > 0 || w || D.calm ? 0 : t * (g.boss ? 5 : 8) + g.id, hop = walk ? Math.abs(Math.sin(walk)) * (G.fly ? 0 : z * .035) : 0, fly = G.fly ? 24 + (D.calm ? 0 : Math.sin(t * 4 + g.id) * 5) : 0, rec = M.knock > 0 ? 13 * M.knock / .2 : g.hurt > 0 ? 5 : 0, n = M.knock > .05 && !G.gen ? 2 : w > .05 ? 1 : 0;
  c.save(); c.translate(X, Y + 20);
  c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(0, 0, z * .34, z * .075, 0, 0, T); c.fill();
  if (g.gold) blob(0, -z * .45, z * .75, '255,226,122', D.calm ? .6 : .5 + .2 * Math.sin(t * 9));
  if (g.elite || g.gold) { c.strokeStyle = '#ffce4a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, z * .42, z * .1, 0, 0, T); c.stroke(); }
  if (g.rose) { c.strokeStyle = '#b07bff'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, 0, z * .38, z * .09, 0, 0, T); c.stroke(); }
  if (g.slowT > 0) { c.strokeStyle = '#a5dcf0'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, z * .34, z * .08, 0, 0, T); c.stroke(); }
  c.save(); c.translate(rec - w * (g.boss ? 26 : 16), -fly - hop); c.rotate(walk ? Math.sin(walk) * .03 : 0);
  if (!pose(id, G.gen && w > .05 ? 2 : n, z, !!G.gen)) c.drawImage(A.sprite('mon', g.k, 320), -z * .57, -z * 1.05, z * 1.14, z * 1.14);
  if (g.hurt > .06) { c.globalAlpha = .42; pose(id, G.gen && w > .05 ? 2 : n, z, !!G.gen, '#fff'); c.globalAlpha = 1; }
  if (g.frz > 0) { c.globalAlpha = .5; pose(id, G.gen && w > .05 ? 2 : n, z, !!G.gen, '#a9e4ff'); for (const [o, h, a] of [[-.24, .5, -.3], [.2, .56, .28], [0, .38, 0]]) { c.save(); c.translate(o * z, fly); c.rotate(a); c.globalAlpha = .7; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-5, -h * z * .7); c.lineTo(0, -h * z); c.lineTo(6, -h * z * .66); c.lineTo(8, 0); c.closePath(); c.fillStyle = '#bfe9fa'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#2f7fc4'; c.stroke(); c.restore(); } c.globalAlpha = 1; }
  c.restore();
  if (g.burnT > 0) for (let i = 0; i < 3; i++) { const k = (t * 2 + i * .33) % 1; c.globalAlpha = 1 - k; c.fillStyle = i % 2 ? '#ffb23c' : '#f0592a'; c.beginPath(); c.arc((i - 1) * z * .2, -z * .15 - k * z * .55 - fly, 5 * (1 - k) + 1, 0, T); c.fill(); } c.globalAlpha = 1;
  const top = -z * 1.02 - fly; if (g.vulT > 0) txt('!', z * .34, top + 4, 17, '#ff9b5c');
  if (!g.boss && g.shield > 0) { c.globalAlpha = .75; c.strokeStyle = '#bfe0ff'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -z * .48 - fly, z * .46, z * .56, 0, 0, T); c.stroke(); c.globalAlpha = 1; }
  if (!g.boss && (g.hp < g.max || g.elite || g.shield > 0)) bar(0, top - 5, g.elite ? 56 : 38, g.hp / g.max, '#ff6b5e', g.shield > 0 ? g.shield / g.max : 0);
  c.restore();
}
// You: fast, so a short trail shows where the last dash came from.
let trail = [];
function me(m, run, t, dt, foes) {
  const M = move('me', m.act, dt), w = swing(M.a, .26), [X, Y] = P(m.x, m.y), x = X - (foes ? 50 : 0), z = 100, lean = m.dash ? .16 : 0, n = w > .05 ? 2 : m.dash ? 1 : 0;
  const put = (x, y, a) => { c.save(); c.translate(x, y + 20); c.rotate(lean); c.globalAlpha = a; if (!pose('you', n, z)) c.drawImage(A.sprite('hero', 'you' + run.rank, 320), -z * .6, -z * 1.05, z * 1.2, z * 1.2); c.restore(); };
  if (m.dash && !D.calm) { trail.push([x, Y]); if (trail.length > 5) trail.shift(); } else trail.shift();
  trail.forEach(([x, y], i) => put(x, y, .08 + i * .06));
  c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(x, Y + 19, 28, 7, 0, 0, T); c.fill(); c.strokeStyle = '#ffce4a'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, Y + 20, 34, 9, 0, 0, T); c.stroke(); put(x + w * 12, Y, 1);
}
function shade(u, t, dt) {
  const [X, Y] = P(u.x, u.y); if (u.dead) { if (u.back > 2.5) return; const k = 1 - u.back / 2.5; c.globalAlpha = .5 * k; c.fillStyle = '#5a48c8'; c.beginPath(); c.ellipse(PX(u.hx, WALL - 8), PY(u.hx) + 20, 26 * k, 8 * k, 0, 0, T); c.fill(); c.globalAlpha = 1; return; }
  const z = MONS[u.k].boss ? 132 : MONS[u.k].big ? 104 : 86, w = swing(move('s' + u.k + u.hx, u.act, dt).a, .3), hop = D.calm || w ? 0 : Math.abs(Math.sin(t * 7 + u.hx)) * 4, fly = MONS[u.k].fly ? 20 : 0;
  c.save(); c.translate(X, Y + 20); c.fillStyle = 'rgba(90,72,200,.5)'; c.beginPath(); c.ellipse(0, 0, z * .36, z * .09, 0, 0, T); c.fill();
  c.save(); c.translate(w * 16, -hop - fly); if (!pose(u.k, w > .05 ? 1 : 0, z, true, 'shade')) c.drawImage(A.sprite('shade', u.k, 256), -z * .57, -z * 1.05, z * 1.14, z * 1.14); if (u.hurt > 0) { c.globalAlpha = .4; pose(u.k, w > .05 ? 1 : 0, z, true, '#fff'); } c.restore();
  bar(0, 8, 32, u.hp / u.max, '#8f7bff', 0); c.restore();
}
function shot(s) {
  const col = FAM[s.fam].col, [x, y] = P(s.x, s.y), [x2, y2] = P(s.tx, s.ty); c.save(); c.translate(x, y - 38); c.rotate(Math.atan2(y2 - y + 6, x2 - x)); c.scale(1.45, 1.45);
  if (s.fam === 'archer') { // a slim arrow: dark edge, wooden shaft, steel head, feathers in the hero's colour
    const y = s.off * .3, L = (x1, x2, w, k) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y); c.stroke(); }; c.lineCap = 'butt'; L(-19, 13, 3.6, INK); L(-18, 12, 1.7, '#ecd09a'); L(-18, -11, 4.2, INK); L(-17, -12, 2.6, col);
    c.beginPath(); c.moveTo(19, y); c.lineTo(10, y - 3.6); c.lineTo(12, y); c.lineTo(10, y + 3.6); c.closePath(); c.fillStyle = '#f4f1e6'; c.strokeStyle = INK; c.lineWidth = 1.3; c.fill(); c.stroke(); }
  else { c.beginPath(); c.arc(0, 0, 6, 0, T); c.fillStyle = col; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(-2, -2, 1.8, 0, T); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = .4; c.beginPath(); c.arc(-11, 0, 4, 0, T); c.fillStyle = col; c.fill(); }
  c.restore();
}

// The stage, painted once and kept until the team marches on. Under the ground lies the bench where spare heroes wait.
function backdrop(st) {
  const at = Math.round(cam || 0), key = st.id + cv.width + 'x' + cv.height + A.has('stage-' + st.id) + A.has('prop-gate') + at; if (key === bgKey) return;
  bgKey = key; if (!bg || bg.width !== cv.width || bg.height !== cv.height) { bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; } const b = bg.getContext('2d'); b.setTransform(dpr * V.s, 0, 0, dpr * V.s, V.ox * dpr, V.oy * dpr); const H = PY(0) + 2, Y = WALL + 4; A.scene(b, st, V.L, V.top, V.R, Y, H, at);
  const W = V.R - V.L, band = (y, h, a, z) => { const q = b.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(1, z); b.fillStyle = q; b.fillRect(V.L, y, W, h); };
  band(Y - 16, 16, 'rgba(20,8,5,0)', 'rgba(20,8,5,.5)'); band(Y, 112, '#4a2318', '#25100c'); band(Y, 15, '#b0382a', '#701a17'); b.fillStyle = '#f0b64c'; b.fillRect(V.L, Y, W, 2.6); b.fillRect(V.L, Y + 12.6, W, 2.2); band(Y + 15, 10, 'rgba(12,4,3,.6)', 'rgba(12,4,3,0)');
  // Lacquered beams, each with a bronze stud on the rail.
  for (let x = V.L + (400 - V.L) % 80; x < V.R; x += 80) { b.fillStyle = 'rgba(0,0,0,.24)'; b.fillRect(x - 1, Y + 15, 2, 97); b.fillStyle = 'rgba(255,214,150,.07)'; b.fillRect(x + 1, Y + 15, 1.4, 97); b.beginPath(); b.arc(x, Y + 7.6, 3.6, 0, T); b.fillStyle = '#f0b64c'; b.fill(); b.lineWidth = 1.6; b.strokeStyle = INK; b.stroke(); }
}
// The wall you defend: the end of a camp fence at the left edge. It shakes when somebody gets through.
function gate(dt) { const im = A.pic('prop-gate'); gateHit = Math.max(0, gateHit - dt); if (!im) return; const h = 236, w = h * im.width / im.height, x = Math.max(V.L - w * .62, SIDE.x0 + 14 - w) + (gateHit && !D.calm ? Math.sin(gateHit * 90) * 5 * gateHit / .35 : 0); c.drawImage(im, x, PY(300) + 24 - h, w, h); }
function zone(z, t) {
  const y0 = PY(z.lane * 100) + 20, h = 100 * SIDE.d, k = 1 - z.t / z.T, col = { tide: '#a87a4a', train: '#ff5d4d', moon: '#b9d8c8', rift: '#ff9d4a', blaze: '#ff5a2a' }[z.k], warn = 'train rift blaze'.includes(z.k), X = V.R - 150;
  c.save(); c.globalAlpha = warn ? .24 + .16 * (D.calm ? 0 : Math.abs(Math.sin(t * 7))) : .3; c.fillStyle = col; c.beginPath(); c.moveTo(V.L, y0); c.lineTo(V.R, y0); c.lineTo(V.R, y0 + h); c.lineTo(V.L, y0 + h); c.fill(); c.globalAlpha = .9;
  if (z.k === 'tide') { c.strokeStyle = '#e3c193'; c.lineWidth = 2.4; for (let x = V.L + 20; x < V.R - 40; x += 74) for (const q of [.3, .72]) { c.beginPath(); for (let i = 0; i <= 40; i += 5) c[i ? 'lineTo' : 'moveTo'](x + i + q * 40, y0 + h * q + Math.sin(i * .2 + t * 3 + x) * 2.4); c.stroke(); } }
  c.restore(); txt({ tide: 'Mud', train: 'Cavalry!', moon: 'Mist', rift: 'More to come', blaze: 'Fire!' }[z.k], X, y0 + h / 2 - (warn ? 5 : 0), 18, '#fff', 4); if (warn) { box(X - 32, y0 + h / 2 + 8, 64, 7, 3.5, INK); box(X - 32, y0 + h / 2 + 8, 64 * k, 7, 3.5, col); }
}
// How many blows have landed in one go. It grows as it climbs and goes quiet when the blows stop.
const CHEER = [[200, 'Legendary!', '#ff8fb0'], [120, 'Unstoppable!', '#ff9d4a'], [70, 'Superb!', '#ffce4a'], [35, 'Great!', '#9be08c'], [15, 'Good!', '#8fd6ff']];
let hitsN = 0, hitsPop = 0;
function hitCount(B, dt) {
  if (B.hits !== hitsN) { hitsPop = B.hits > hitsN ? 1 : 0; hitsN = B.hits; } hitsPop = Math.max(0, hitsPop - dt * 7); const old = B.t - B.hitT; if (B.hits < 5 || old > 1.6) return;
  const w = CHEER.find(q => B.hits >= q[0]), col = w ? w[2] : '#fff', x = V.R - 14, y = V.top + 138 / V.s, z = 28 + Math.min(12, B.hits / 12); c.save(); c.globalAlpha = Math.min(1, 4 * (1.6 - old)); c.translate(x, y); if (!D.calm) c.scale(1 + hitsPop * .16, 1 + hitsPop * .16); c.transform(1, 0, -.14, 1, 0, 0);
  txt('HITS', 0, 5, 16, col, 4, 'right'); const hw = c.measureText('HITS').width; txt(B.hits, -hw - 6, 0, z, col, 5.5, 'right'); if (w) txt(w[1], 0, 27, 17, '#fff', 4, 'right'); c.restore();
}
// Marching on: a big arrow while the stage rolls by.
function goSign(t) { document.getElementById('over').classList.toggle('roll', go > 0); if (go <= 0) return; const a = Math.min(1, go * 4), x = V.R - 78, y = 306, dx = D.calm ? 0 : Math.abs(Math.sin(t * 7)) * 8; c.save(); c.globalAlpha = a; txt('GO', x - 34, y, 40, '#ffce4a', 7); c.translate(x + 10 + dx, y); c.beginPath(); c.moveTo(-10, -9); c.lineTo(14, -9); c.lineTo(14, -24); c.lineTo(44, 0); c.lineTo(14, 24); c.lineTo(14, 9); c.lineTo(-10, 9); c.closePath(); c.lineWidth = 7; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#ff6a3a'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#ffd98a'; c.stroke(); c.restore(); }
// Pieces of a smashed jar, and what was inside rising out of it.
const prop = (n, x, y, h, a = 1) => { const im = A.pic('prop-' + n); if (!im) return; const w = h * im.width / im.height; c.globalAlpha = a; c.drawImage(im, x - w / 2, y - h, w, h); c.globalAlpha = 1; };
function jar(j, B, t) { const [x, Y] = P(j.x, j.y), y = Y + 22, k = Math.min(1, (B.t - j.t) / .35), up = D.calm ? 0 : (1 - k * k) * 190; c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(x, y - 2, 19, 5, 0, 0, T); c.fill(); blob(x, y - 24, 40, '255,214,120', D.calm ? .4 : .3 + .18 * Math.sin(t * 5)); if (A.has('prop-jar')) prop('jar', x, y - up, 50); else box(x - 15, y - 40 - up, 30, 40, 10, '#c8692f', 3); }

const same = (p, q) => p && q && p.z === q.z && p.i === q.i;
D.frame = (run, B, ui, dt, t) => {
  if (!c || !cv.width) return;
  const wave = run.wave * 260 + (run.fights || 0) * 60; if (camRun !== run) { camRun = run; cam = camTo = wave; go = 0; } else if (wave !== camTo && run.phase === 'prep' && !B && !MM.ui.isOpen()) { if (wave > camTo && !D.calm) { go = 1.25; MM.audio.play('march'); } camTo = wave; }
  if (cam !== camTo) { const d = camTo - cam, v = Math.max(60, Math.min(420, Math.abs(d) * 3.4)) * dt; cam = D.calm || Math.abs(d) <= v || Math.abs(d) > 1200 ? camTo : cam + Math.sign(d) * v; } const marching = cam !== camTo; go = Math.max(0, go - dt); if (B) go = 0;
  backdrop(STAGES[run.stage]);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0);
  if (shake > .3) shake *= Math.pow(.002, dt); else shake = 0;
  c.setTransform(dpr * V.s, 0, 0, dpr * V.s, (V.ox + rnd(-shake, shake)) * dpr, (V.oy + rnd(-shake, shake)) * dpr);
  gate(dt); if (B && B.zone) zone(B.zone, t);

  // Places. While a hero is picked up, each place shows what a drop there would do.
  const src = ui.drag ? ui.drag.p : ui.sel, held = src && C.at(run, src), live = B ? new Map(B.units.map(u => [u.id, u])) : null;
  const full = C.fielded(run) >= C.lim.hands(run);
  for (const z of ['board', 'bench']) for (let i = 0; i < (z === 'board' ? 8 : 5); i++) {
    const p = { z, i }, [x, y] = slotXY(p), u = C.at(run, p); let line = null, fz = null, fill = z === 'board' ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.2)', tag = '';
    if (held && !same(p, src)) { if (u && C.canMerge(u, held)) { const o = C.outcome(u, held); line = o.up ? '#ffce4a' : '#9be08c'; tag = o.up === 'star' ? `${o.star} stars!` : o.up === 'power' ? 'New power' : o.up ? 'Level up' : `Merge ${+o.to.toFixed(1)}/${o.n}`; } else if (u && !B && C.canFuse(u, held)) { fz = C.fuseInto(u, held); line = RAR.M.col; tag = ui.over && same(p, ui.over) ? GENS[fz].name : 'Fuse'; } else if (u) { line = 'rgba(255,255,255,.4)'; if (ui.over && same(p, ui.over)) tag = 'Swap'; } else if (z === 'bench' || src.z === 'board' || !full) line = 'rgba(255,255,255,.55)'; }
    if (z === 'board' && run.spot === i && C.M(run, 'spot')) { const q = c.createLinearGradient(0, y - 150, 0, y + 24); q.addColorStop(0, 'rgba(255,240,170,0)'); q.addColorStop(1, 'rgba(255,240,170,.42)'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 16, y - 150); c.lineTo(x + 16, y - 150); c.lineTo(x + 40, y + 20); c.lineTo(x - 40, y + 20); c.fill(); fill = 'rgba(255,240,170,.35)'; }
    if (same(p, src)) { line = '#ffce4a'; fill = 'rgba(255,201,60,.28)'; }
    if (ui.over && same(p, ui.over) && !same(p, src)) fill = 'rgba(255,255,255,.3)';
    if (ui.kbd && same(p, ui.kbd)) line = '#fff';
    c.beginPath(); c.ellipse(x, y + 20, z === 'board' ? 42 : 33, z === 'board' ? 11 : 11, 0, 0, T); c.fillStyle = fill; c.fill(); c.lineWidth = line ? 3 : 1.5; c.strokeStyle = line || 'rgba(255,255,255,.16)'; c.setLineDash(line || u ? [] : [5, 5]); c.stroke(); c.setLineDash([]);
    if (tag) p.tag = tag, (D.tags = D.tags || []).push([tag, x, y, line]);
  }
  for (const r of rings) if (r.fill) { c.globalAlpha = .5 * (1 - r.t / r.d); c.fillStyle = r.col; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * .34, 0, 0, T); c.fill(); c.globalAlpha = 1; }
  if (dim > .02) { c.globalAlpha = dim; c.fillStyle = '#140705'; c.fillRect(V.L, V.top, V.R - V.L, FULL + 20 - V.top); c.globalAlpha = 1; dim *= Math.pow(.02, dt); }
  // Everyone on the field, back to front.
  const all = [];
  const plates = [];
  run.board.forEach((u, i) => { if (!u || D.hide.has(u.id) || (ui.drag && same(src, { z: 'board', i }))) return; const l = live && live.get(u.id), [x, y] = slotXY({ z: 'board', i }), o = l ? { ...l, spd: l.s.spd, l, foes: B.mons.length, dt, size: 0, t, bob: D.calm ? 0 : t } : { bob: D.calm ? 0 : t, t, run: marching }; all.push([y + 10, () => hero(u, x, y, o)]); plates.push(() => plate(u, x, y, live ? o : null, !B)); });
  if (B) { for (const u of B.shades) all.push([u.dead ? 0 : PY(u.x) + 6, () => shade(u, t, dt)]); all.push([PY(B.me.x) + 11, () => me(B.me, run, t, dt, B.mons.length)]); for (const j of B.jars) if (B.t >= j.t) all.push([PY(j.x) + 4, () => jar(j, B, t)]); }
  if (B) for (const g of B.mons) all.push([PY(g.x) + (g.boss ? 14 : 5), () => mon(g, D.calm ? 0 : t, dt)]);
  for (const q of fallen) all.push([q.y - 14, () => drawFallen(q, dt)]);
  all.sort((a, b) => a[0] - b[0]); for (const a of all) a[1](); for (const f of plates) f();
  run.bench.forEach((u, i) => { if (!u || D.hide.has(u.id) || (ui.drag && same(src, { z: 'bench', i }))) return; const [x, y] = slotXY({ z: 'bench', i }); hero(u, x, y, { size: 80 }); plate(u, x, y, null, true); });
  // Where there is room beside the bench, your companion and Gulp the toad watch the fight.
  if (V.L < -90) { if (run.pal) c.drawImage(A.sprite('pal', run.pal, 320), -108, WALL - 20, 104, 104); c.drawImage(A.sprite('pal', 'clunk', 320), 408, WALL - 20, 104, 104); }
  if (B) for (const s of B.shots) shot(s);
  if (B && run.twist === 'fog') { const X = PX(200, 215), q = c.createLinearGradient(V.R, 0, X, 0); q.addColorStop(0, 'rgba(200,210,240,.66)'); q.addColorStop(.7, 'rgba(200,210,240,.36)'); q.addColorStop(1, 'rgba(200,210,240,0)'); c.fillStyle = q; c.fillRect(X, V.top, V.R - X, WALL - V.top); }
  for (const [s, x, y, col] of D.tags || []) { c.font = `700 14px ${FONT}`; const w = c.measureText(s).width + 14; box(x - w / 2, y + 23, w, 20, 8, col, 2.4); txt(s, x, y + 33.5, 14, INK, 0); } D.tags = null;

  if (B) { const b = B.mons.find(g => g.boss); if (b) { const w = 330, x = (V.L + V.R - w) / 2, y = WALL + 1; /* it lies on the rail under the ground, clear of everybody */ box(x, y, w, 21, 8, INK); box(x + 3, y + 3, w - 6, 15, 5, '#5a1712'); if (b.hp > 0) box(x + 3, y + 3, Math.max(8, (w - 6) * b.hp / b.max), 15, 5, '#ff5d4d'); if (b.shield > 0) box(x + 3, y + 3, Math.max(6, (w - 6) * Math.min(1, b.shield / b.max)), 15, 5, '#e8f6ff'); txt(MONS[b.k].name, x + w / 2, y + 11.5, 15, '#fff', 4); } }

  // Effects.
  for (const q of bits) { q.t += dt; const e = q.t / q.d; if (e < 1) prop(q.n, q.x, q.y - (q.up ? 30 + 34 * (1 - (1 - e) ** 3) : 0), q.up ? 46 : 62, Math.min(1, 3 * (1 - e))); }
  for (const q of shows) drawShow(q, dt); shows = shows.filter(q => q.t < q.d); fallen = fallen.filter(q => q.t < q.d); bits = bits.filter(q => q.t < q.d);
  for (const b of beams) { b.l += dt; const k = 1 - b.l / b.d; if (k <= 0) continue; c.globalAlpha = k; c.strokeStyle = b.col; c.lineWidth = b.z ? 7 * k + 2 : (b.w || 4) * k + 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); if (b.z || b.t === 'arc') { const n = b.z ? 7 : 4; for (let i = 1; i < n; i++) c.lineTo(b.x + (b.x2 - b.x) * i / n + ((i * 37) % 13 - 6) * (b.z ? 2 : 1.2), b.y + (b.y2 - b.y) * i / n); } c.lineTo(b.x2, b.y2); c.stroke(); } c.globalAlpha = 1;
  for (const r of rings) { r.t += dt; const k = r.t / r.d; if (k >= 1) continue; c.globalAlpha = 1 - k; if (r.train != null) { const x = V.R + 90 - (V.R - V.L + 330) * k, y = PY(r.train * 100 + 50) + 22; c.globalAlpha = 1; for (const [dx, dy, z] of [[150, -12, 92], [84, 9, 96], [0, 0, 122]]) { blob(x + dx + 40, y + dy - 6, 46, '226,196,150', .5); c.save(); c.translate(x + dx, y + dy - Math.abs(Math.sin(k * 26 + dx)) * 7); if (!pose(dx ? 'hound' : 'conductor', dx ? 0 : 1, z)) c.drawImage(A.sprite('mon', 'conductor', 320), -z * .57, -z * 1.05, z * 1.14, z * 1.14); c.restore(); } } else if (!r.fill) { c.strokeStyle = r.col; c.lineWidth = 6 * (1 - k) + 1; c.beginPath(); c.ellipse(r.x, r.y, r.r * (.3 + .7 * k), r.r * (.3 + .7 * k) * .42, 0, 0, T); c.stroke(); } } c.globalAlpha = 1;
  for (const f of flies) { f.t += dt; if (f.t < 0) continue; const k = Math.min(1, f.t / f.d), e = 1 - Math.pow(1 - k, 2), x = f.x0 + (f.x - f.x0) * e, y = f.y0 + (f.y - f.y0) * e - Math.sin(k * Math.PI) * 46; hero({ f: f.f, xp: 0 }, x, y, { bare: 1, size: 64 + 40 * k + 18 * Math.sin(k * Math.PI) }); if (k >= 1) { f.end = 1; D.hide.delete(f.id); f.done && f.done(f.x, f.y); } }
  for (const p of parts) { p.t += dt; const k = p.t / p.d; if (k >= 1) continue; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; c.fillStyle = p.col; if (p.k === 'c') { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.globalAlpha = Math.min(1, 3 * (1 - k)); c.fillRect(-p.r, -p.r * .5, p.r * 2, p.r); c.restore(); } else { c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k * .8), 0, T); c.fill(); } } c.globalAlpha = 1;
  for (const f of texts) { f.t += dt; const k = f.t / f.d; if (k >= 1) continue; c.globalAlpha = Math.min(1, 2.5 * (1 - k)); const hw = f.s.length * f.size * .29; txt(f.s, Math.max(V.L + hw, Math.min(V.R - hw, f.x)), f.y - 26 * k, f.size * (k < .12 ? .7 + k * 3 : 1.05), f.col, 3.4); } c.globalAlpha = 1;
  for (const q of rolls) {
    let p = null; for (const z of ['board', 'bench']) { const i = run[z].findIndex(u => u && u.id === q.id); if (i >= 0) p = { z, i }; } q.t += dt; if (!p || D.hide.has(q.id)) { if (!p) q.t = 99; continue; } if (q.t < 0) continue;
    const [x, y0] = slotXY(p), ks = Object.keys(POWERS), k = Math.min(1, q.t / q.d), end = k >= 1, at = end ? q.k : ks[Math.floor((1 - Math.pow(1 - k, 2)) * 22 + q.id) % ks.length], P = POWERS[at], y = y0 - 124, w = 118, cx = Math.max(V.L + w / 2 + 4, Math.min(V.R - w / 2 - 4, x));
    if (at !== q.n) { q.n = at; if (!end) MM.audio.play('tickr'); }
    if (end && !q.over) { q.over = 1; MM.audio.play('power'); D.glow(x, y0, P.col); q.done && q.done(); }
    const pop = end ? 1 + .22 * Math.max(0, 1 - (q.t - q.d) / .2) : 1; c.save(); c.translate(cx, y); c.scale(pop, pop); box(-w / 2, -14, w, 28, 9, end ? P.col : '#4a1d16', 3); txt(P.name, 0, 1, 15, end ? INK : '#ffe9c2', 0); c.restore();
  }
  rolls = rolls.filter(q => q.t < q.d + q.hold);
  parts = parts.filter(p => p.t < p.d); texts = texts.filter(p => p.t < p.d); rings = rings.filter(p => p.t < p.d); beams = beams.filter(p => p.l < p.d); flies = flies.filter(p => !p.end);

  if (B) hitCount(B, dt); goSign(t);
  if (ui.drag && held) hero(held, ui.drag.x, ui.drag.y - 10, { size: sizeOf(held.f) * 1.12 });
  // A single shout slams in as big slanted letters, with nothing behind them, so the fight stays in view.
  if (ban?.slam) { ban.t += dt; const k = ban.t / ban.d; if (k >= 1) ban = null; else { const i = D.calm ? 1 : Math.min(1, ban.t / .13), q = 1 + 1.5 * (1 - i) ** 2; c.save(); c.globalAlpha = Math.min(1, i * 2, 5 * (1 - k)); c.translate((V.L + V.R) / 2, 150); c.scale(q, q); c.transform(1, -.05, -.16, 1, 0, 0); const z = ban.slam; txt(ban.s, 3, 5, z, '#5a0f0a', z * .24); txt(ban.s, 0, 0, z, '#ffd24a', z * .16); c.restore(); } }
  else if (ban) { ban.t += dt; const k = ban.t / ban.d; if (k >= 1) ban = null; else { const who = ban.pal || ban.face, inn = D.calm ? 1 : Math.min(1, ban.t / .16), y = 118; c.globalAlpha = Math.min(1, 5 * (1 - k)); c.save(); c.translate((V.L + V.R) / 2, y); c.scale(1.35 - .35 * inn, 1.35 - .35 * inn); c.fillStyle = ban.big ? 'rgba(28,9,7,.92)' : 'rgba(28,9,7,.78)'; const h = ban.sub ? 74 : 52; c.fillRect(V.L - 260, -h / 2, V.R - V.L + 520, h); let z = ban.big ? 34 : 32; c.font = `700 ${z}px ${FONT}`; const w = c.measureText(ban.s).width; if (w > 370) z *= 370 / w; const slim = V.L > -40, room = slim ? 214 : 250; if (who) { z = Math.min(z, 34 * room / Math.max(room, w)); c.fillStyle = ban.pal ? MM.PALS[ban.pal].col : RAR[GENS[ban.face].rar].col; c.fillRect(V.L - 260, -h / 2 - 5, V.R - V.L + 520, 5); c.fillRect(V.L - 260, h / 2, V.R - V.L + 520, 5); if (ban.pal) c.drawImage(A.sprite('pal', ban.pal, 320), -200 + (D.calm ? 0 : 40 * (1 - inn)) - 6, -78, 134, 134); else { const q = 92, x = -196 + (D.calm ? 0 : 60 * (1 - inn)); c.save(); c.beginPath(); c.roundRect(x, -q / 2, q, q, 14); c.clip(); c.drawImage(A.sprite('face', ban.face, 256), x, -q / 2, q, q); c.restore(); c.lineWidth = 3; c.strokeStyle = c.fillStyle; c.beginPath(); c.roundRect(x, -q / 2, q, q, 14); c.stroke(); } } txt(ban.s, who ? (slim ? 14 : 48) : 0, ban.sub ? -12 : 1, z, '#ffce4a', 5); if (ban.sub) txt(ban.sub, who ? (slim ? 14 : 48) : 0, 20, 15, '#eef1ff', 0); c.restore(); c.globalAlpha = 1; } }
};

MM.draw = D;
})();
