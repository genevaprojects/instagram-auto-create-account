// Paints the battlefield, heroes, enemies, ghost soldiers and effects. Reads the run and battle, never changes them.
(() => {
const MM = globalThis.MM, { FAM, FORMS, GENS, RAR, KINGS, MONS, STAGES, POWERS } = MM, C = MM.core, BT = MM.battle, A = MM.art, T = Math.PI * 2, INK = A.INK;
const FONT = "'Chakra Petch','Trebuchet MS',sans-serif";
let cv, c, dpr = 1, bg = null, bgKey = '';
const WALL = BT.WALL, BENCH = WALL + 62, FULL = WALL + 108; // the wall, the bench behind it, and the height of the whole picture
const V = { s: 1, ox: 0, oy: 0, w: 400, h: 400, L: 0, R: 400, top: 0 };
const D = { V, calm: false, hide: new Map() };
let parts = [], texts = [], flies = [], rings = [], beams = [], rolls = [], shows = [], fallen = [], bits = [], shake = 0, ban = null, dim = 0;

const slotXY = p => p.z === 'board' ? [BT.colX(p.i), BT.rowY(p.i)] : [40 + 80 * p.i, BENCH];
D.slotXY = slotXY;
// The supply jar under a finger, if there is one.
D.jar = (B, x, y) => B?.jars.find(j => B.t >= j.t && Math.abs(x - j.x) < 32 && Math.abs(y - j.y) < 34);
D.attach = el => { cv = el; c = cv.getContext('2d'); };
D.resize = () => {
  const r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2.5, globalThis.devicePixelRatio || 1);
  V.w = r.width; V.h = r.height; cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  V.s = Math.min(V.w / 400, V.h / (V.h > 600 && V.w > 500 ? FULL + 60 : FULL), 2.1); V.ox = (V.w - 400 * V.s) / 2; V.oy = V.h - FULL * V.s; V.L = -V.ox / V.s; V.R = V.L + V.w / V.s; V.top = -V.oy / V.s; bgKey = '';
};
D.toField = (x, y) => { const r = cv.getBoundingClientRect(); return [(x - r.left - V.ox) / V.s, (y - r.top - V.oy) / V.s]; };
D.toPage = (x, y) => { const r = cv.getBoundingClientRect(); return [x * V.s + V.ox + r.left, y * V.s + V.oy + r.top]; };
D.hit = (x, y) => {
  let best = null, bd = 1e9;
  for (const z of ['board', 'bench']) for (let i = 0; i < (z === 'board' ? 8 : 5); i++) { const [a, b] = slotXY({ z, i }), dx = Math.abs(x - a), dy = Math.abs(y - (b - (z === 'board' ? 26 : 14))); if (dx > (z === 'board' ? 50 : 40) || dy > (z === 'board' ? 56 : 48)) continue; if (dx + dy < bd) { bd = dx + dy; best = { z, i }; } }
  return best;
};
D.clear = () => { tot = null; parts = []; texts = []; flies = []; rings = []; beams = []; rolls = []; shows = []; fallen = []; bits = []; moves.clear(); ban = null; shake = 0; dim = 0; trail = []; D.hide.clear(); };

// ---- effects ----
const rnd = (a, b) => a + Math.random() * (b - a);
function burst(x, y, n, cols, sp = 90, o = {}) { if (D.calm) n = Math.ceil(n / 4); for (let i = 0; i < n && parts.length < 420; i++) { const a = rnd(0, T), v = rnd(.3, 1) * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 30), g: o.g ?? 190, r: rnd(2, o.r || 4.5), col: cols[i % cols.length], t: 0, d: rnd(.35, o.d || .8), k: o.k, a, va: rnd(-8, 8) }); } }
function text(x, y, s, col, size = 15, d = .75) { if (texts.length > 70) texts.shift(); texts.push({ x: x + rnd(-7, 7), y, s, col, size, t: 0, d }); }
const jolt = n => { if (!D.calm) shake = Math.max(shake, n); };
D.burst = burst; D.text = text; D.jolt = jolt;
// Breaks a long line in two near the middle, so it never runs off a narrow screen.
function wrap(s, room) { if (!s) return []; c.font = `700 15px ${FONT}`; if (c.measureText(s).width <= room) return [s]; const w = s.split(' '); let i = 1, best = 1e9, at = 1; for (; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - s.length / 2); if (d < best) { best = d; at = i; } } return [w.slice(0, at).join(' '), w.slice(at).join(' ')]; }
// Longer texts stay a little longer.
D.banner = (s, sub, big) => { ban = { s, sub, big, t: 0, d: (big ? 1.7 : 1.25) + Math.min(1.2, (sub || '').length * .012) }; };
D.slam = (s, z = 58, d = 1) => { ban = { s, slam: z, t: 0, d }; };
// A narrow strip with a face: used when a hero's ultimate does not get the whole screen.
D.strip = (gen, text, sub, d = 1.05) => { ban = { s: text, sub, face: gen, big: 1, t: 0, d }; };
const CONF = ['#ffce4a', '#ff7ab8', '#eef1ff', '#5fe3ff', '#9b7bff'];
D.confetti = n => { for (let i = 0; i < (D.calm ? n / 5 : n); i++) parts.push({ x: rnd(V.L, V.R), y: V.top - rnd(0, 60), vx: rnd(-30, 30), vy: rnd(60, 170), g: 40, r: rnd(3, 6), col: CONF[i % 5], t: 0, d: rnd(1.3, 2.4), k: 'c', a: rnd(0, 6), va: rnd(-9, 9) }); };
// A hero leaves the reels and lands on its place.
D.fly = (u, from, at, delay, done) => { D.hide.set(u.id, 1); const [x, y] = slotXY(at); flies.push({ f: u.f, id: u.id, x0: from[0], y0: from[1], x, y, t: -delay, d: D.calm ? .01 : .42, done }); };
// A hero runs to a new place and leaves a trail in the colour of its rarity. Food for a merge streams into the one who eats it.
D.glide = (u, from, at) => { D.hide.set(u.id, 1); const [x, y] = slotXY(at); flies.push({ f: u.f, id: u.id, x0: from[0], y0: from[1], x, y, t: 0, d: D.calm ? .01 : .4, run: 1, col: RAR[GENS[FORMS[u.f].gen].rar].col, done: () => { rings.push({ x, y: y + 16, r: 36, t: 0, d: .3, col: '#ffce4a' }); } }); };
D.soul = (f, from, to) => { if (!D.calm) flies.push({ f, x0: from[0], y0: from[1], x: to[0], y: to[1], t: 0, d: .3, soul: 1, col: RAR[GENS[FORMS[f].gen].rar].col }); };
// A bar of light runs over the field once the team is set.
D.sweep = () => { if (!D.calm) shows.push({ v: 'sweep', col: '#ffce4a', top: 0, x: 200, y: 200, at: [], t: 0, d: .55 }); };
// UR and mythic heroes come down in a pillar of light.
const lux = f => ['UR', 'M'].includes(GENS[FORMS[f].gen].rar);
D.lux = lux;
D.enter = (f, at, delay = 0) => { const G = GENS[FORMS[f].gen], col = RAR[G.rar].col, [x, y] = Array.isArray(at) ? at : slotXY(at); shows.push({ v: 'pillar', col, top: 2, x, y, at: [], t: -delay, d: D.calm ? .4 : 1.05, name: G.name }); };
// What an ultimate did in all, counted up in big figures.
D.total = (n, name, col) => { if (n >= 1) tot = { n, name, col, t: 0, d: 1.7 }; };
D.landed = (x, y, star) => { rings.push({ x, y: y + 14, r: 40, t: 0, d: .35, col: star > 1 ? '#ffce4a' : '#eef1ff' }); burst(x, y + 14, star > 1 ? 18 : 7, star > 1 ? CONF : ['#eef1ff', '#cfe8df'], star > 1 ? 130 : 70); };
D.glow = (x, y, col = '#ffce4a') => { rings.push({ x, y, r: 60, t: 0, d: .6, col }); burst(x, y, 26, CONF, 150); };

// A power is rolled above the hero: names spin past, slow down and stop on the one that was drawn.
D.roll = (id, k, done) => { const wait = rolls.filter(q => q.id === id).length * 1.5; rolls.push({ id, k, t: -wait, d: D.calm ? .1 : .95, hold: 1.1, n: -1, done }); };

const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'm' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(Math.max(1, Math.round(n)));
D.fmt = fmt;
D.fx = f => {
  const S = MM.audio;
  switch (f.t) {
    case 'num': text(f.x, f.y - f.r, fmt(f.n), f.dot ? '#ff9b5c' : f.crit ? '#ffce4a' : '#fff', f.crit ? 21 : f.dot ? 12 : 14, f.crit ? .9 : .6); if (f.crit) { S.play('crit'); burst(f.x, f.y + 10, 5, ['#ffce4a', '#fff'], 90); } else if (!f.dot) S.play('hit'); break;
    case 'exec': text(f.x, f.y - 14, 'Finished!', '#ff7a5c', 17); break;
    case 'coin': text(f.x, f.y - 12, '+' + f.n, '#ffce4a', f.n > 5 ? 22 : 15, 1); S.play('coin'); break;
    case 'die': fall(f); burst(f.x, f.y, f.r > 30 ? 70 : f.r > 20 ? 22 : 10, f.r > 30 ? CONF : ['#ffffff', '#b9a6ff', '#7b6bff'], f.r > 30 ? 230 : 95, { d: f.r > 30 ? 1.4 : .6, g: 40 }); if (f.r > 30) { jolt(13); S.play('fuse'); } else S.play('die'); break;
    case 'rise': text(f.x, f.y, 'Back up', '#f3e6b3', 15); break;
    case 'rev': D.glow(f.x, f.y); text(f.x, f.y - 26, 'Not yet!', '#7be8ff', 17, 1); break;
    case 'ko': burst(f.x, f.y, 14, ['#c9b7a0', '#eef1ff'], 100); text(f.x, f.y - 24, 'Out', '#ff9b8c', 18, 1); S.play('ko'); break;
    case 'frz': burst(f.x, f.y, 7, ['#d6f4ff', '#8fd0ea'], 60); break;
    case 'boom': rings.push({ x: f.x, y: f.y, r: f.r, t: 0, d: .28, col: FAM[f.fam].col, fill: 1 }); S.play('boom'); break;
    case 'line': case 'arc': beams.push({ ...f, d: .18, l: 0, col: f.t === 'arc' ? '#ffb27a' : '#fff0c9' }); break;
    case 'heal': beams.push({ x: f.x0, y: f.y0 - 14, x2: f.x, y2: f.y - 12, d: .25, l: 0, col: '#a9e8a0' }); if (f.n > 1) text(f.x, f.y - 28, '+' + fmt(f.n), '#a9e8a0', 14); S.play('heal'); break;
    case 'gheal': burst(f.x, f.y, 3, ['#ff9b8c'], 40); break;
    case 'bolt': beams.push({ x: f.x + 20, y: V.top, x2: f.x, y2: f.y, d: .35, l: 0, col: '#fff6b8', z: 1 }); jolt(6); S.play('bolt'); break;
    case 'zap': D.glow(f.x, f.y, '#e9d36a'); text(f.x, f.y - 26, 'Energised', '#e9d36a', 15, 1); break;
    case 'blaze': for (let i = 0; i < 7; i++) burst(f.lane * 100 + 50 + rnd(-30, 30), 70 + i * 42, 12, ['#ff6a3a', '#ffb23c', '#ffe27a'], 130, { up: 110, g: -60, d: 1, r: 6 }); jolt(8); S.play('boom'); break;
    case 'train': rings.push({ train: f.lane, t: 0, d: .7 }); jolt(9); S.play('train'); break;
    case 'cast': case 'eat': rings.push({ x: f.x, y: f.y, r: 80, t: 0, d: .5, col: '#e0567a' }); if (f.t === 'eat') text(200, 150, 'Your reels are cursed!', '#e6d8f0', 20, 1.4); S.play('boom'); break;
    case 'beat': rings.push({ x: f.x, y: f.y, r: 230, t: 0, d: .6, col: '#8fd3c8' }); text(200, 200, 'Front row stunned', '#7be8ff', 19, 1.2); jolt(5); S.play('boom'); break;
    case 'spit': beams.push({ ...f, d: .2, l: 0, col: '#c9a06a' }); break;
    case 'slash': { const k = f.d || 1; for (const q of [-1, 1]) beams.push({ x: f.x - 20 * k, y: f.y - 16 * q, x2: f.x + 20 * k, y2: f.y + 14 * q, d: .16, l: 0, col: q > 0 ? '#ffe09a' : '#ff9a5a' }); S.play('slash'); break; }
    case 'level': rings.push({ x: f.x, y: f.y + 16, r: 58, t: 0, d: .7, col: '#5fe3ff' }); text(f.x, f.y - 34, 'Level ' + f.n, '#7be8ff', 19, 1.2); S.play('level'); break;
    case 'shade': burst(f.x, f.y, 16, ['#5a48c8', '#8f7bff', '#7bf0ff'], 80, { up: 60, g: -30 }); rings.push({ x: f.x, y: f.y + 16, r: 34, t: 0, d: .5, col: '#8f7bff' }); S.play('shade'); break;
    case 'unshade': burst(f.x, f.y, 14, ['#3a2c8a', '#5a48c8', '#8f7bff'], 70, { up: 50, g: -40 }); break;
    case 'ult': dim = .55; jolt(12); rings.push({ x: f.x, y: f.y, r: 240, t: 0, d: .6, col: '#ffce4a' }); for (const [x, y] of f.at) { for (const a of [-.7, .5]) beams.push({ x: x - Math.cos(a) * 46, y: y - Math.sin(a) * 46, x2: x + Math.cos(a) * 46, y2: y + Math.sin(a) * 46, d: .42, l: 0, col: a > 0 ? '#ffce4a' : '#fff', w: 7 }); burst(x, y, 9, ['#ffce4a', '#ff8a3a', '#fff'], 150); } D.slam('War Cry!'); S.play('ult'); break;
    case 'pal': {
      const P = MM.PALS[f.k]; ban = { s: P.pow, sub: '', pal: f.k, big: 1, t: 0, d: 1.25 }; dim = .5; jolt(9); S.play('ult'); f.at.forEach(([x, y], i) => {
        if (f.k === 'wren') { beams.push({ x: x - 70, y: V.top, x2: x, y2: y, d: .3 + i * .03, l: 0, col: i % 2 ? '#7fd069' : '#fff0c9', w: 5 }); burst(x, y, 5, ['#fff0c9', '#7fd069'], 110); }
        else if (f.k === 'bram') rings.push({ x, y: y + 10, r: 70, t: 0, d: .5, col: '#6fa8ff' });
        else if (f.k === 'tessa') { for (let q = 0; q < 6; q++) { rings.push({ x: x + rnd(-30, 30), y: 50 + q * 48, r: 90, t: -q * .04, d: .5, col: q % 2 ? '#ffce4a' : '#ff9d4a' }); burst(x, 50 + q * 48, 12, ['#ff9d4a', '#ffce4a', '#8d97b5'], 210); } S.play('boom'); }
        else if (f.k === 'iggy') burst(x, y, 16, CONF, 190, { d: 1.1, g: 90 }); else if (f.k === 'linnea') { burst(x, y, 12, ['#fff', '#7be0ff', '#d6f4ff'], 90, { g: 10 }); rings.push({ x, y, r: 40, t: 0, d: .5, col: '#7be0ff' }); }
        else D.glow(x, y, P.col); }); break; }
    case 'cut': show(f); break;
    case 'ready': D.glow(f.x, f.y - 20, '#ffce4a'); S.play('hot'); break;
    case 'bless': { const col = { heal: '#a9e8a0', shield: '#8fc4ff', haste: '#ffe27a' }[f.k]; rings.push({ x: f.x, y: f.y + 16, r: 52, t: 0, d: .6, col }); burst(f.x, f.y - 10, 9, [col, '#fff'], 46, { up: 80, g: -40, d: 1 }); break; }
    case 'gold': S.play('coin'); for (const [x, y] of f.at) burst(x, y, 8, ['#ffce4a', '#fff3b0'], 130, { up: 100 }); break;
    case 'combo': text(f.x, f.y - 20, f.n + ' down in a row', f.n >= 10 ? '#ff8fb0' : '#ffce4a', Math.min(26, 15 + f.n * .5), 1); S.play('combo', f.n); break;
    case 'twice': text(f.x + 12, f.y - 8, 'Again', '#ff8ab8', 13, .5); break;
    case 'breath': rings.push({ x: f.x, y: f.y, r: 260, t: 0, d: .6, col: '#ff8a9a' }); text(f.x, f.y - 40, 'Last breath', '#ff8a9a', 18, 1); jolt(7); S.play('boom'); break;
    case 'golden': D.confetti(26); text(f.x, f.y - 20, 'Caught it! Rush spin', '#ffe27a', 19, 1.4); S.play('gift'); break;
    case 'hits': S.play('combo', f.n / 5); rings.push({ x: f.x, y: f.y, r: 90, t: 0, d: .4, col: '#ffce4a' }); break;
    case 'jar': { bits.push({ n: 'broken', x: f.x, y: (f.y + 18), t: 0, d: .5 }, { n: f.k === 'loot' ? 'loot' : f.k === 'buns' ? 'buns' : 'jar', x: f.x, y: (f.y + 18), t: 0, d: 1.1, up: 1 }); burst(f.x, f.y + 20, 18, ['#c8692f', '#8a3f1c', '#ffd9a0'], 190, { up: 120, g: 520 }); jolt(5); text(f.x, f.y - 46, { buns: 'Hot buns! Everyone heals', loot: `+${f.n} coins`, wine: 'Rice wine! Energy for all' }[f.k], { buns: '#a9e8a0', loot: '#ffce4a', wine: '#8fd6ff' }[f.k], 18, 1.5); S.play('boom'); S.play(f.k === 'loot' ? 'coin' : 'heal'); break; }
    case 'escape': text(f.x, WALL - 24, 'It got away', '#ffce4a', 17, 1.2); S.play('dry'); break;
    case 'steal': text(f.x, WALL - 14, '-' + f.n + ' coins', '#ffce4a', 19, 1.3); S.play('leak'); break;
    case 'leak': text(f.x, WALL - 12, '-' + f.n, '#ff6b5e', 26, 1.1); rings.push({ x: f.x, y: WALL - 4, r: 60, t: 0, d: .4, col: '#ff6b5e' }); jolt(4 + f.n * 1.5); S.play('leak'); break;
    case 'boss': D.banner(MONS[f.k].name, MONS[f.k].desc, 1); jolt(9); S.play('boss'); break;
  }
};

// What an ultimate looks like on the field, once its picture has gone by.
let tot = null;
function show(f) {
  const G = GENS[f.g], S = MM.audio, col = FAM[G.fam].col, top = { SSR: 1, UR: 3, M: 3 }[G.rar] || 0, many = f.at.slice(0, 24); let hit = 6 + top * 4;
  shows.push({ v: f.v, col, top, x: f.x, y: f.y, at: many, t: 0, d: .75 + top * .2 }); dim = Math.max(dim, .35 + top * .1); S.play('cast', many.length > 4 || top ? 2 : 1);
  many.forEach(([x, y], i) => {
    if (f.v === 'arrows') { beams.push({ x: x + rnd(-90, 90), y: V.top, x2: x, y2: y, d: .26 + i * .035, l: 0, col: i % 2 ? col : '#fff0c9', w: 7 }); burst(x, y, 6, ['#fff0c9', col, '#fff'], 130); }
    else if (f.v === 'fire') burst(x, y, 16, ['#ff6a3a', '#ffb23c', '#ffe27a'], 140, { up: 110, g: -60, d: 1, r: 6 });
    else if (f.v === 'ice') burst(x, y, 12, ['#fff', '#7be0ff', '#d6f4ff'], 110, { g: 20 });
    else if (f.v === 'slash') { for (const a of [-.6, .75]) beams.push({ x: x - Math.cos(a) * 52, y: y - Math.sin(a) * 52, x2: x + Math.cos(a) * 52, y2: y + Math.sin(a) * 52, d: .4, l: 0, col: a > 0 ? col : '#fff', w: 8 }); burst(x, y, 9, [col, '#fff', '#ffce4a'], 170); }
    else if (f.v === 'quake') { rings.push({ x, y: y + 12, r: 46, t: 0, d: .45, col }); burst(x, y + 12, 9, ['#c9b7a0', col, '#fff'], 170, { up: 110 }); }
    else if (f.v === 'bolt') burst(x, y, 10, ['#fff6b8', '#fff', col], 160);
    else D.glow(x, y, col);
  });
  // A UR or mythic ultimate strikes a second time: light falls on every enemy hit, and a wave runs over the whole field.
  if (top > 2 && !D.calm) { const rc = RAR[G.rar].col; dim = .85; for (let i = 0; i < 3; i++) rings.push({ x: f.x, y: f.y, r: 330 + i * 70, t: -.16 * i, d: .75, col: i === 1 ? '#fff' : rc, w: 14 }); many.slice(0, 10).forEach(([x, y], i) => shows.push({ v: 'pillar', col: rc, top: 1, x, y, at: [], t: -.25 - i * .06, d: .6 })); for (let i = 0; i < 40; i++) parts.push({ x: rnd(V.L, V.R), y: rnd(200, WALL + 20), vx: rnd(-20, 20), vy: rnd(-170, -60), g: -20, r: rnd(2, 5), col: [rc, '#ffce4a', '#fff'][i % 3], t: 0, d: rnd(.8, 1.8), a: 0, va: 0 }); }
  if (f.v === 'quake') hit += 7; if (f.v === 'slash') hit += 4; if (f.v === 'petals' || f.v === 'shield') hit = 3; jolt(hit); if (f.v === 'quake' || f.v === 'fire') S.play('boom'); if (f.v === 'slash') S.play('slash');
  if (f.v === 'petals') for (let i = 0; i < (D.calm ? 8 : 46); i++) parts.push({ x: rnd(V.L, V.R), y: rnd(V.top, 200), vx: rnd(-70, -10), vy: rnd(30, 90), g: 10, r: rnd(3, 6), col: ['#ff9fc4', '#ffd0e0', '#fff'][i % 3], t: 0, d: rnd(1, 2), k: 'c', a: rnd(0, 6), va: rnd(-5, 5) });
}
function blob(x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function drawShow(q, dt) {
  q.t += dt; if (q.t < 0) return; const k = q.t / q.d; if (k >= 1) return; const e = 1 - (1 - k) ** 3, fade = Math.min(1, 3 * (1 - k)), wide = V.R - V.L, big = 1 + q.top * .25;
  c.save(); c.globalCompositeOperation = 'lighter';
  if (q.v === 'pillar') {
    if (!q.hit && k > .12) { q.hit = 1; const big = q.top > 1; rings.push({ x: q.x, y: q.y + 16, r: big ? 130 : 60, t: 0, d: .5, col: q.col, w: big ? 10 : 6 }); burst(q.x, q.y + 10, big ? 34 : 8, [q.col, '#ffce4a', '#fff'], big ? 210 : 120, { up: 120, g: 160 }); if (big) { jolt(9); MM.audio.play('bolt'); if (q.name) text(q.x, q.y - 118, q.name, q.col, 27, 1.5); } }
    const w = (q.top > 1 ? 58 : 26) * Math.min(1, k * 9) * (1 - k) ** .8, g = c.createLinearGradient(q.x - w, 0, q.x + w, 0); g.addColorStop(0, q.col + '00'); g.addColorStop(.3, q.col + 'cc'); g.addColorStop(.5, '#ffffff'); g.addColorStop(.7, q.col + 'cc'); g.addColorStop(1, q.col + '00'); c.globalAlpha = fade; c.fillStyle = g; c.fillRect(q.x - w, V.top, w * 2, q.y + 20 - V.top); c.beginPath(); c.ellipse(q.x, q.y + 19, w * 1.5, w * .5, 0, 0, T); c.fillStyle = q.col + '99'; c.fill();
  }
  else if (q.v === 'sweep') { const x = V.L - 90 + (wide + 180) * k, g = c.createLinearGradient(x - 80, 0, x + 80, 0); g.addColorStop(0, 'rgba(255,206,74,0)'); g.addColorStop(.5, 'rgba(255,238,180,.5)'); g.addColorStop(1, 'rgba(255,206,74,0)'); c.fillStyle = g; c.transform(1, 0, -.25, 1, 60, 0); c.fillRect(x - 80, 170, 160, WALL - 160); }
  else if (q.v === 'slash') { const y = WALL - 20 - (WALL + 30) * e, R = 250 * big; c.globalAlpha = fade; for (const [o, w, col] of [[0, 52, q.col], [6, 26, q.col], [14, 10, '#fff']]) { c.beginPath(); c.moveTo(200 - R, y + 60 + o); c.quadraticCurveTo(200, y - 90 + o, 200 + R, y + 60 + o); c.quadraticCurveTo(200, y - 90 + o + w * big, 200 - R, y + 60 + o); c.fillStyle = col; c.fill(); } }
  else if (q.v === 'fire') { // a wall of flame that rolls up the field
    const front = WALL + 10 - (WALL + 70) * e; for (let row = 6; row >= 0; row--) for (let i = 0; i < 11; i++) { const x = V.L + wide * (i + .5 + (row % 2) * .4 - .2) / 11 + Math.sin(k * 14 + i * 2.3 + row) * 9, y = front + row * 30 + Math.sin(i * 1.9 + k * 10) * 13; if (y > WALL + 12) continue; blob(x, y, (46 - row * 3 + (i * 7 % 13)) * big, row < 1 ? '255,214,110' : row < 3 ? '255,120,24' : '225,36,10', (row < 1 ? .4 : .3 - row * .025) * fade); }
  }
  else if (q.v === 'ice') {
    const g = c.createRadialGradient(200, 160, 40, 200, 160, 330); g.addColorStop(0, 'rgba(90,190,255,0)'); g.addColorStop(1, 'rgba(120,215,255,.6)'); c.globalAlpha = fade; c.fillStyle = g; c.fillRect(V.L, V.top, wide, WALL - V.top); c.globalCompositeOperation = 'source-over';
    for (const [x, y] of q.at) for (const [o, h, a] of [[-15, 40, -.4], [15, 44, .4], [0, 68, 0]]) { const H = h * Math.min(1, k * 7) * (q.top ? 1.2 : 1); c.save(); c.translate(x + o, y + 18); c.rotate(a); const s = c.createLinearGradient(-9, 0, 9, 0); s.addColorStop(0, '#e9faff'); s.addColorStop(.5, '#8fdcff'); s.addColorStop(.52, '#4aa9e6'); s.addColorStop(1, '#2f7fc4'); c.globalAlpha = .86 * fade; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-7, -H * .72); c.lineTo(0, -H); c.lineTo(8, -H * .66); c.lineTo(9, 0); c.closePath(); c.fillStyle = s; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#0e2f5c'; c.stroke(); c.restore(); }
  }
  else if (q.v === 'quake') for (let i = 0; i < 9; i++) { const a = i / 9 * T + .3; let x = q.x, y = q.y; c.globalAlpha = fade; c.beginPath(); c.moveTo(x, y); for (let j = 1; j < 6; j++) { const l = 62 * j * e * big; x = q.x + Math.cos(a + (j * 37 % 5 - 2) * .06) * l; y = q.y + Math.sin(a + (j * 37 % 5 - 2) * .06) * l * .62; c.lineTo(x, y); } c.lineWidth = 9 * (1 - k) + 2; c.strokeStyle = q.col; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); }
  else if (q.v === 'shield') { const g = c.createRadialGradient(200, WALL, 60, 200, WALL, 260); g.addColorStop(0, q.col + '10'); g.addColorStop(.86, q.col + '55'); g.addColorStop(1, '#ffffff'); c.globalAlpha = .8 * fade; c.beginPath(); c.ellipse(200, WALL, 235 * e, 215 * e, 0, Math.PI, 0); c.fillStyle = g; c.fill(); c.lineWidth = 5; c.strokeStyle = '#dff0ff'; c.stroke(); }
  else if (q.v === 'petals') { const g = c.createRadialGradient(200, 200, 10, 200, 200, 230 * e); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,160,200,0)'); c.globalAlpha = fade; c.fillStyle = g; c.fillRect(V.L, V.top, wide, WALL - V.top); }
  else { c.globalAlpha = .5 * (1 - k) ** 2; c.fillStyle = q.v === 'bolt' ? '#fff6c8' : q.col; c.fillRect(V.L, V.top, wide, WALL - V.top); }
  c.restore();
}

// ---- small parts ----
const txt = (s, x, y, size, col, o = 3.2, al = 'center') => { c.font = `700 ${size}px ${FONT}`; c.textAlign = al; c.textBaseline = 'middle'; if (o) { c.lineWidth = o; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
const box = (x, y, w, h, r, f, l) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (l) { c.lineWidth = l; c.strokeStyle = INK; c.stroke(); } };
function bar(x, y, w, k, col, sh) { box(x - w / 2 - 1.5, y - 1.5, w + 3, 7, 3.5, INK); if (k > 0) box(x - w / 2, y, Math.max(3, w * Math.min(1, k)), 4, 2, col); if (sh > 0) box(x - w / 2, y, Math.max(2, w * Math.min(1, sh)), 4, 2, '#e8f6ff'); }
function star(x, y, r, col) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -T / 4 + i * T / 10, q = i % 2 ? r * .48 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.lineWidth = 2.6; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = col; c.fill(); }
const sizeOf = f => [0, 128, 140, 154, 172][FORMS[f].star]; // the figure itself is 88% of this
const grown = d => d.pw?.includes('titan') ? 1.12 : 1;

// ---- movement ----
// Rules only say when a blow lands. How long the swing looks is remembered here.
const moves = new Map();
function move(id, act, dt) { let m = moves.get(id); if (!m) moves.set(id, m = { a: 9, was: 0 }); if (act > m.was + .001) m.a = 0; else m.a += dt; m.was = Math.max(0, act); return m; }
const swing = (a, d) => a >= d ? 0 : a < d * .22 ? Math.sin(a / (d * .22) * T / 4) : a < d * .55 ? 1 : .5 + .5 * Math.cos((a - d * .55) / (d * .45) * T / 2); // out fast, hold, back
// A painted fighting pose with the feet at 0,0. h is the height of the body; flip turns the figure round.
function pose(id, n, h, flip, tint) {
  const s = A.act(id, tint); if (!s) return false; const [w, H, fx, fy, b] = s.m, k = h / b; c.save(); if (flip) c.scale(-1, 1); c.drawImage(s.pic, n * w * s.k, 0, w * s.k, H * s.k, -fx * k, -fy * k, w * k, H * k); c.restore(); return true;
}
// Beaten enemies are thrown back up the field, spin and fade.
function fall(f) { const big = f.r > 30, el = f.r > 20, k = D.calm ? .3 : 1; if (fallen.length > 26) fallen.shift(); fallen.push({ k: f.k, x: f.x, y: f.y, z: (big ? 186 : el ? 112 : 80) * (f.big ? 1.3 : 1), vx: rnd(-90, 90) * k, vy: -rnd(150, 250) * (big ? .4 : el ? .7 : 1) * (f.ult ? 1.5 : 1) * k, up: 0, vu: rnd(190, 270) * (big ? .7 : 1) * k, a: 0, va: rnd(3, 6) * (Math.random() < .5 ? -1 : 1) * (big ? .3 : 1) * k, t: 0, d: big ? 1.4 : .75 }); }
function drawFallen(q, dt) {
  q.t += dt; const e = q.t / q.d; if (e >= 1) return; q.vu -= 800 * dt; q.up += q.vu * dt; if (q.up < 0) { q.up = 0; q.vu = Math.abs(q.vu) > 90 ? -q.vu * .38 : 0; q.vx *= .5; q.vy *= .4; q.va *= .3; burst(q.x, q.y + q.z * .3, 3, ['#d9c3a0', '#b89a74'], 50, { up: 30 }); }
  q.x += q.vx * dt; q.y = Math.max(30, q.y + q.vy * dt); q.a += q.va * dt; const z = q.z, px = z > 150 ? 512 : 320, a = Math.min(1, 3 * (1 - e)); c.save(); c.globalAlpha = a * .3; c.fillStyle = '#000'; c.beginPath(); c.ellipse(q.x, q.y + z * .3, z * .26, z * .07, 0, 0, T); c.fill(); c.globalAlpha = a; c.translate(q.x, q.y - q.up); c.rotate(q.a); c.drawImage(A.sprite(q.t < .08 ? 'white' : 'mon', (q.t < .08 ? '!' : '') + q.k, px), -z / 2, -z / 2, z, z); c.restore();
}

// Slow light rays behind a hero who is ready.
function rays(x, y, r, t, a) { c.save(); c.translate(x, y); c.rotate(D.calm ? 0 : t * .5); c.fillStyle = `rgba(255,232,150,${a})`; for (let i = 0; i < 9; i++) { c.rotate(T / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(-r * .11, -r); c.lineTo(r * .11, -r); c.fill(); } c.restore(); }
// The seal and the fire around a UR or mythic hero. Nobody else has them.
function aura(z, col, t, id) {
  c.save(); c.translate(0, 19); c.scale(1, .34); c.rotate(t * .7 + id); c.strokeStyle = col; c.lineWidth = 3.4; c.globalAlpha = .95; c.beginPath(); c.arc(0, 0, z * .37, 0, T); c.stroke(); c.lineWidth = 2; c.globalAlpha = .75;
  for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i < 4; i++) { const a = (i + k / 2) * T / 4; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * z * .37, Math.sin(a) * z * .37); } c.closePath(); c.stroke(); } c.restore();
  // Soft light behind, and tongues of fire that taper to a point.
  c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, -z * .3, z * .05, 0, -z * .3, z * .58); g.addColorStop(0, col + '88'); g.addColorStop(.55, col + '33'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.beginPath(); c.arc(0, -z * .3, z * .58, 0, T); c.fill();
  for (let i = 0; i < 5; i++) { const x = (i - 2) * z * .15, w = z * .1, h = z * (.62 + .2 * Math.sin(t * 4 + i * 2.1 + id)) * (1 - Math.abs(i - 2) * .12), lean = Math.sin(t * 3 + i * 1.3) * z * .06, f = c.createLinearGradient(0, 18, 0, 18 - h); f.addColorStop(0, col + '00'); f.addColorStop(.3, col + '66'); f.addColorStop(1, col + '00'); c.fillStyle = f; c.beginPath(); c.moveTo(x - w, 18); c.quadraticCurveTo(x - w * 1.1, 18 - h * .5, x + lean, 18 - h); c.quadraticCurveTo(x + w * 1.1, 18 - h * .5, x + w, 18); c.closePath(); c.fill(); } c.restore();
}
function embers(z, col, t, id) {
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const k = (t * .55 + i * .37 + id * .13) % 1, x = Math.sin(i * 2.4 + id) * z * .32 + Math.sin(t * 2 + i) * 4; c.globalAlpha = Math.sin(k * Math.PI) * .9; c.fillStyle = i % 3 ? col : '#ffe9a8'; c.beginPath(); c.arc(x, 16 - k * z * .92, 3.4 * (1 - k * .6), 0, T); c.fill(); } c.restore();
}
function hero(d, x, y, o = {}) {
  const F = FORMS[d.f], z = (o.size || sizeOf(d.f)) * grown(d), dead = o.dead, pw = o.bare || dead ? [] : d.pw || [], R = RAR[GENS[F.gen].rar], full = o.en >= 100 && !dead;
  c.save(); c.translate(x, y);
  // The ground under a hero glows in the colour of its rarity, more with every star.
  if (!dead && !o.bare) { const g = c.createRadialGradient(0, 0, 2, 0, 0, z * .42); g.addColorStop(0, R.col + (F.star > 2 ? 'dd' : F.star > 1 ? '99' : '66')); g.addColorStop(1, R.col + '00'); c.save(); c.translate(0, 18); c.scale(1, .3); c.fillStyle = g; c.beginPath(); c.arc(0, 0, z * .42, 0, T); c.fill(); c.restore(); }
  const lx = !dead && !o.bare && lux(d.f), tm = D.calm ? 0 : o.t || o.bob || 0; if (lx) aura(z, R.col, tm, d.id || 0);
  pw.forEach((k, i) => { c.globalAlpha = .75; c.lineWidth = 3.2; c.strokeStyle = POWERS[k].col; c.beginPath(); c.ellipse(0, 19, z * .27 + i * 4.5, 8 + i * 1.8, 0, 0, T); c.stroke(); }); c.globalAlpha = 1;
  c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(0, 19, z * .24, 6.5, 0, 0, T); c.fill();
  // A full hero stands in a pillar of light until it lets go.
  if (full) { const p = D.calm ? .8 : .72 + .28 * Math.sin((o.t || 0) * 8), r = z * .56; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(0, -z * .36); c.scale(1, 1.25); blob(0, 0, r, '255,196,60', .8 * p); c.restore(); rays(0, -z * .3, z * .62, o.t || 0, .3 * p); }
  // A fighter turns to the enemy it strikes and leaps at them, then is back in place. Archers and casters turn and rock back.
  const melee = C.isMelee(d.f), w = o.dt != null && !dead ? swing(move('u' + d.id, o.act || 0, o.dt).a, .36) : 0, bob = o.bob ? Math.sin(o.bob * 3.4 + x) : 0, dx = (o.tx ?? x) - x, dy = (o.ty ?? y) - y, dl = Math.hypot(dx, dy) || 1, go = melee ? Math.min(46, Math.max(0, dl - 34)) * w : -4 * w, left = dx < -6;
  c.save(); c.translate(dx / dl * go, 20 + dy / dl * go); c.rotate(dead ? .28 : bob * .008); c.scale(1 - bob * .008, 1 + bob * .012); c.globalAlpha = dead ? .7 : 1;
  const strike = w > .05 && pose(F.gen, 2, z * .8, left); if (!strike) c.drawImage(A.sprite(dead ? 'dark' : 'hero', dead ? '.' + d.f : d.f, 420), -z / 2, -z * .9, z, z);
  if (lx && w > .05) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = w; c.translate((left ? -1 : 1) * z * .16, -z * .42); c.rotate((left ? Math.PI : 0) - 1.1 + w * .9); c.beginPath(); c.arc(0, 0, z * .5, -.9, 1.1); c.arc(z * .1, 0, z * .4, 1.1, -.9, true); c.closePath(); c.fillStyle = R.col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.stroke(); c.restore(); }
  if (o.hurt > 0 && !dead) { c.globalAlpha = Math.min(.55, o.hurt * 4); if (strike) pose(F.gen, 2, z * .8, left, '#fff'); else c.drawImage(A.sprite('white', '.' + d.f, 420), -z / 2, -z * .9, z, z); }
  c.restore(); if (lx) embers(z, R.col, tm, d.id || 0);
  if (o.stun > 0) for (let i = 0; i < 3; i++) star(Math.cos(o.t * 5 + i * 2.1) * 20, -z * .72 + Math.sin(o.t * 5 + i * 2.1) * 5, 5.5, '#eef1ff');
  c.restore();
}
// Stars, level, health and energy are drawn after everybody, so nobody covers them.
function plate(d, x, y, l, prep) {
  const n = FORMS[d.f].star, w = 54, rc = RAR[GENS[FORMS[d.f].gen].rar].col;
  if (!l?.dead && !(l?.en >= 100 && !D.auto)) { for (let i = 0; i < n; i++) star(x + (i - (n - 1) / 2) * 13 - (d.lv ? 13 : 0), y + 12, 6.8, rc); if (d.lv) txt('Lv ' + d.lv, x + n * 6.5 + 8, y + 12, 13, '#ffe9c2', 3.4); (d.pw || []).forEach((k, i) => { c.beginPath(); c.arc(x - 36, y + 8 - i * 12, 5, 0, T); c.fillStyle = POWERS[k].col; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); }); }
  if (l && !l.dead) {
    bar(x, y + 22, w, l.hp / l.max, l.hp < l.max * .35 ? '#ff8a3c' : '#7bd06a', l.shield / l.max);
    box(x - w / 2 - 1.5, y + 27.5, w + 3, 6, 3, INK); if (l.en > 0) box(x - w / 2, y + 28.5, Math.max(3, w * l.en / 100), 3.5, 1.7, l.en >= 100 ? '#ffe27a' : '#5fc8ff');
    if (l.en >= 100 && !D.auto) { const p = D.calm ? 0 : Math.abs(Math.sin(l.t * 5)) * 4, Y = y + 7 - p * .5; box(x - 25, Y - 12, 50, 24, 9, '#ffce4a', 3); txt('TAP', x, Y + 1, 16, INK, 0); }
  } else if (prep) steps(x, y + 23, d, 40);
}

// Merge progress in small steps, so it is always clear how far the next star or level is.
function steps(x, y, u, w = 38) { const n = Math.round(C.need(u)), k = Math.min(n, u.xp), s = w / n; box(x - w / 2 - 2, y - 2, w + 4, 8, 4, INK); if (n > 6) { box(x - w / 2, y, w, 4, 1.5, '#5a3426'); if (k > 0) box(x - w / 2, y, Math.max(3, w * k / n), 4, 1.5, '#ffce4a'); return; } for (let i = 0; i < n; i++) { const f = Math.max(0, Math.min(1, k - i)); box(x - w / 2 + i * s + .8, y, s - 1.6, 4, 1.5, '#5a3426'); if (f) box(x - w / 2 + i * s + .8, y, (s - 1.6) * f, 4, 1.5, '#ffce4a'); } }

function mon(g, t) {
  const z = (g.boss ? 186 : g.r > 20 ? 112 : 80) * (g.big ? 1.3 : 1), px = g.boss ? 512 : 320, w = Math.sin(t * 5 + g.id) * (g.frz > 0 ? 0 : 1), fly = g.fly ? -14 : 0;
  // They come from far away: small and central at first, then out to their own lane.
  const k = g.boss || g.rose ? 1 : Math.max(0, Math.min(1, (g.y + 16) / 74)), e = k * k * (3 - 2 * k);
  c.save(); c.translate(200 + (g.x - 200) * e, Math.max(g.y, 2 + 32 * e)); c.scale(.3 + .7 * e, .3 + .7 * e); c.globalAlpha = Math.min(1, k * 4);
  c.fillStyle = 'rgba(0,0,0,.24)'; c.beginPath(); c.ellipse(0, z * .3, z * .28, z * .07, 0, 0, T); c.fill();
  if (g.gold) { c.globalAlpha *= .5 + .2 * Math.sin(t * 9); c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(0, 0, z * .52, 0, T); c.fill(); c.globalAlpha = Math.min(1, k * 4); }
  if (g.elite || g.gold) { c.strokeStyle = '#ffce4a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, z * .3, z * .38, z * .11, 0, 0, T); c.stroke(); }
  c.save(); c.translate(0, fly + w * 1.6 + (g.act > 0 ? 7 : 0)); c.rotate(w * .035); c.scale(1 + (g.act > 0 ? .1 : 0), 1 + (g.act > 0 ? .06 : 0));
  c.drawImage(A.sprite('mon', g.k, px), -z / 2, -z / 2, z, z);
  if (g.hurt > 0) { c.globalAlpha = .7; c.drawImage(A.sprite('white', '!' + g.k, px), -z / 2, -z / 2, z, z); c.globalAlpha = 1; }
  if (g.frz > 0) { c.globalAlpha = .55; box(-z * .36, -z * .4, z * .72, z * .78, 8, '#bfe9fa', 2); c.globalAlpha = 1; }
  c.restore();
  if (g.burnT > 0) for (let i = 0; i < 3; i++) { const k = (t * 2 + i * .33) % 1; c.globalAlpha = 1 - k; c.fillStyle = i % 2 ? '#ffb23c' : '#f0592a'; c.beginPath(); c.arc((i - 1) * z * .2, z * .15 - k * z * .5, 4.5 * (1 - k) + 1, 0, T); c.fill(); } c.globalAlpha = 1;
  if (g.slowT > 0) { c.strokeStyle = '#a5dcf0'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, z * .32, z * .3, z * .08, 0, 0, T); c.stroke(); }
  if (g.vulT > 0) txt('!', z * .36, -z * .3, 16, '#ff9b5c');
  if (g.rose) { c.strokeStyle = '#b07bff'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, z * .3, z * .34, z * .1, 0, 0, T); c.stroke(); }
  if (!g.boss && g.shield > 0) { c.globalAlpha *= .75; c.strokeStyle = '#bfe0ff'; c.lineWidth = 3; c.beginPath(); c.arc(0, fly, z * .46, 0, T); c.stroke(); c.globalAlpha = 1; }
  if (!g.boss && (g.hp < g.max || g.elite || g.shield > 0)) bar(0, -z * .55 + fly, g.elite ? 54 : 36, g.hp / g.max, '#ff6b5e', g.shield > 0 ? g.shield / g.max : 0);
  c.restore();
}
// You: fast, so a short trail shows where the last dash came from.
let trail = [];
function me(m, run, t) {
  const hop = m.act > 0 ? Math.sin(m.act / .2 * Math.PI) : 0, z = 104, img = A.sprite('hero', 'you' + run.rank, 320), dir = m.dir || 1;
  const put = (x, y, a) => { c.save(); c.translate(x, y + 20); c.scale(dir < 0 ? -1 : 1, 1); c.globalAlpha = a; c.rotate(hop * .3); c.drawImage(img, -z / 2, -z * .87, z, z); c.restore(); };
  if (m.dash && !D.calm) { trail.push([m.x, m.y]); if (trail.length > 5) trail.shift(); } else trail.shift();
  trail.forEach(([x, y], i) => put(x, y, .08 + i * .06));
  c.strokeStyle = '#ffce4a'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(m.x, m.y + 20, 28, 9, 0, 0, T); c.stroke(); put(m.x, m.y, 1);
}
function shade(u, t) {
  if (u.dead) { if (u.back > 2.5) return; const k = 1 - u.back / 2.5; c.globalAlpha = .5 * k; c.fillStyle = '#5a48c8'; c.beginPath(); c.ellipse(u.hx, WALL + 6, 26 * k, 8 * k, 0, 0, T); c.fill(); c.globalAlpha = 1; return; }
  const z = MONS[u.k].boss ? 126 : MONS[u.k].big ? 96 : 76, w = D.calm ? 0 : Math.sin(t * 5 + u.x * .1);
  c.save(); c.translate(u.x, u.y); c.fillStyle = 'rgba(90,72,200,.4)'; c.beginPath(); c.ellipse(0, z * .3, z * .32, z * .09, 0, 0, T); c.fill();
  c.save(); c.translate(0, w * 1.4 - (u.act > 0 ? 7 : 0)); c.rotate(w * .03); c.drawImage(A.sprite('shade', u.k, 256), -z / 2, -z / 2, z, z); if (u.hurt > 0) { c.globalAlpha = .4; c.drawImage(A.sprite('white', '!' + u.k, 256), -z / 2, -z / 2, z, z); } c.restore();
  bar(0, z * .4, 30, u.hp / u.max, '#8f7bff', 0); c.restore();
}
function shot(s) {
  const col = FAM[s.fam].col; c.save(); c.translate(s.x, s.y); c.rotate(s.a || 0); c.scale(1.25, 1.25);
  if (s.fam === 'archer') { const o = s.off * .6; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 4.4; c.beginPath(); c.moveTo(-15, o); c.lineTo(9, o); c.stroke(); c.strokeStyle = '#ecd09a'; c.lineWidth = 2; c.stroke(); c.strokeStyle = col; c.lineWidth = 3.6; c.beginPath(); c.moveTo(-15, o); c.lineTo(-9, o); c.stroke(); c.beginPath(); c.moveTo(15, o); c.lineTo(7, o - 3.4); c.lineTo(7, o + 3.4); c.closePath(); c.fillStyle = '#eef1ff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke(); }
  else { c.beginPath(); c.arc(0, 0, 6, 0, T); c.fillStyle = col; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(-2, -2, 1.8, 0, T); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = .4; c.beginPath(); c.arc(-11, 0, 4, 0, T); c.fillStyle = col; c.fill(); }
  c.restore();
}

function backdrop(st) {
  const key = st.id + cv.width + 'x' + cv.height + A.has('place-' + st.id); if (key === bgKey) return;
  bgKey = key; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.setTransform(dpr * V.s, 0, 0, dpr * V.s, V.ox * dpr, V.oy * dpr); A.scene(b, st, V.L, V.top, V.R, WALL + 8);
  // The wall, and the camp behind it.
  const W = V.R - V.L, band = (y, h, a, z) => { const q = b.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(1, z); b.fillStyle = q; b.fillRect(V.L, y, W, h); };
  const Y = WALL + 4; band(Y - 16, 16, 'rgba(20,8,5,0)', 'rgba(20,8,5,.5)'); band(Y, 112, '#4a2318', '#25100c'); band(Y, 15, '#b0382a', '#701a17'); b.fillStyle = '#f0b64c'; b.fillRect(V.L, Y, W, 2.6); b.fillRect(V.L, Y + 12.6, W, 2.2); band(Y + 15, 10, 'rgba(12,4,3,.6)', 'rgba(12,4,3,0)');
  // Lacquered beams, each with a bronze stud on the rail.
  for (let x = V.L + (400 - V.L) % 80; x < V.R; x += 80) { b.fillStyle = 'rgba(0,0,0,.24)'; b.fillRect(x - 1, Y + 15, 2, 97); b.fillStyle = 'rgba(255,214,150,.07)'; b.fillRect(x + 1, Y + 15, 1.4, 97); b.beginPath(); b.arc(x, Y + 7.6, 3.6, 0, T); b.fillStyle = '#f0b64c'; b.fill(); b.lineWidth = 1.6; b.strokeStyle = INK; b.stroke(); }
}
function zone(z, t) {
  const x = z.lane * 100, k = 1 - z.t / z.T, col = { tide: '#a87a4a', train: '#ff5d4d', moon: '#b9d8c8', rift: '#ff9d4a', blaze: '#ff5a2a' }[z.k];
  c.save(); c.globalAlpha = 'train rift blaze'.includes(z.k) ? .16 + .14 * Math.abs(Math.sin(t * 7)) : .22; c.fillStyle = col; c.fillRect(x, 30, 100, WALL - 28); c.globalAlpha = .9;
  if (z.k === 'tide') { c.strokeStyle = '#e3c193'; c.lineWidth = 2.4; for (let y = 48; y < WALL - 4; y += 32) { c.beginPath(); for (let i = 0; i <= 84; i += 6) c[i ? 'lineTo' : 'moveTo'](x + 8 + i, y + Math.sin(i * .16 + t * 3 + y) * 3); c.stroke(); } }
  c.restore(); txt({ tide: 'Mud', train: 'Cavalry!', moon: 'Mist', rift: 'More to come', blaze: 'Fire!' }[z.k], x + 50, 44, 17, '#fff'); if ('train rift blaze'.includes(z.k)) { box(x + 20, 56, 60, 6, 3, INK); box(x + 20, 56, 60 * k, 6, 3, col); }
}

// How many blows have landed in one go. It grows as it climbs and goes quiet when the blows stop.
const CHEER = [[200, 'Legendary!', '#ff8fb0'], [120, 'Unstoppable!', '#ff9d4a'], [70, 'Superb!', '#ffce4a'], [35, 'Great!', '#9be08c'], [15, 'Good!', '#8fd6ff']];
let hitsN = 0, hitsPop = 0;
function hitCount(B, dt) {
  if (B.hits !== hitsN) { hitsPop = B.hits > hitsN ? 1 : 0; hitsN = B.hits; } hitsPop = Math.max(0, hitsPop - dt * 7); const old = B.t - B.hitT; if (B.hits < 5 || old > 1.6) return;
  const w = CHEER.find(q => B.hits >= q[0]), col = w ? w[2] : '#fff', x = V.L + 12, y = V.top + 150 / V.s, z = 28 + Math.min(12, B.hits / 12); c.save(); c.globalAlpha = Math.min(1, 4 * (1.6 - old)); c.translate(x, y); if (!D.calm) c.scale(1 + hitsPop * .16, 1 + hitsPop * .16); c.transform(1, 0, -.14, 1, 0, 0);
  txt(B.hits, 0, 0, z, col, 5.5, 'left'); const hw = c.measureText(String(B.hits)).width; txt('HITS', hw + 6, 5, 16, col, 4, 'left'); if (w) txt(w[1], 0, 27, 17, '#fff', 4, 'left'); c.restore();
}
// Pieces of a smashed jar, and what was inside rising out of it.
const prop = (n, x, y, h, a = 1) => { const im = A.pic('prop-' + n); if (!im) return; const w = h * im.width / im.height; c.globalAlpha = a; c.drawImage(im, x - w / 2, y - h, w, h); c.globalAlpha = 1; };
function jar(j, B, t) { const x = j.x, y = j.y + 22, k = Math.min(1, (B.t - j.t) / .35), up = D.calm ? 0 : (1 - k * k) * 190; c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(x, y - 2, 19, 5, 0, 0, T); c.fill(); blob(x, y - 24, 40, '255,214,120', D.calm ? .4 : .3 + .18 * Math.sin(t * 5)); if (A.has('prop-jar')) prop('jar', x, y - up, 50); else box(x - 15, y - 40 - up, 30, 40, 10, '#c8692f', 3); }

const same = (p, q) => p && q && p.z === q.z && p.i === q.i;
D.frame = (run, B, ui, dt, t) => {
  if (!c || !cv.width) return; D.auto = !!B?.auto;
  backdrop(STAGES[run.stage]);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0);
  if (shake > .3) shake *= Math.pow(.002, dt); else shake = 0;
  c.setTransform(dpr * V.s, 0, 0, dpr * V.s, (V.ox + rnd(-shake, shake)) * dpr, (V.oy + rnd(-shake, shake)) * dpr);
  if (B && B.zone) zone(B.zone, t);

  // Places. While a hero is picked up, each place shows what a drop there would do.
  const src = ui.drag ? ui.drag.p : ui.sel, held = src && C.at(run, src), live = B ? new Map(B.units.map(u => [u.id, u])) : null;
  const full = C.fielded(run) >= C.lim.hands(run);
  for (const z of ['board', 'bench']) for (let i = 0; i < (z === 'board' ? 8 : 5); i++) {
    const p = { z, i }, [x, y] = slotXY(p), u = C.at(run, p); let line = null, fz = null, fill = z === 'board' ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.2)', tag = '';
    if (held && !same(p, src)) { if (u && C.canMerge(u, held)) { const o = C.outcome(u, held); line = o.up ? '#ffce4a' : '#9be08c'; tag = o.up === 'star' ? `${o.star} stars!` : o.up === 'power' ? 'New power' : o.up ? 'Level up' : `Merge ${+o.to.toFixed(1)}/${o.n}`; } else if (u && C.canFuse(u, held)) { fz = C.fuseInto(u, held); line = RAR.M.col; tag = ui.over && same(p, ui.over) ? GENS[fz].name : 'Fuse'; } else if (u) { line = 'rgba(255,255,255,.4)'; if (ui.over && same(p, ui.over)) tag = 'Swap'; } else if (z === 'bench' || src.z === 'board' || !full) line = 'rgba(255,255,255,.55)'; }
    if (z === 'board' && run.spot === i && C.M(run, 'spot')) { const q = c.createLinearGradient(0, y - 150, 0, y + 24); q.addColorStop(0, 'rgba(255,240,170,0)'); q.addColorStop(1, 'rgba(255,240,170,.42)'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 16, y - 150); c.lineTo(x + 16, y - 150); c.lineTo(x + 40, y + 20); c.lineTo(x - 40, y + 20); c.fill(); fill = 'rgba(255,240,170,.35)'; }
    if (same(p, src)) { line = '#ffce4a'; fill = 'rgba(255,201,60,.28)'; }
    if (ui.over && same(p, ui.over) && !same(p, src)) fill = 'rgba(255,255,255,.3)';
    if (ui.kbd && same(p, ui.kbd)) line = '#fff';
    c.beginPath(); c.ellipse(x, y + 20, z === 'board' ? 39 : 33, z === 'board' ? 13 : 11, 0, 0, T); c.fillStyle = fill; c.fill(); c.lineWidth = line ? 3 : 1.5; c.strokeStyle = line || 'rgba(255,255,255,.16)'; c.setLineDash(line || u ? [] : [5, 5]); c.stroke(); c.setLineDash([]);
    if (tag) p.tag = tag, (D.tags = D.tags || []).push([tag, x, y, line]);
  }
  for (const r of rings) if (r.fill) { c.globalAlpha = .45 * (1 - r.t / r.d); c.fillStyle = r.col; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * .7, 0, 0, T); c.fill(); c.globalAlpha = 1; }
  if (dim > .02) { c.globalAlpha = dim; c.fillStyle = '#140705'; c.fillRect(V.L, V.top, V.R - V.L, FULL + 20 - V.top); c.globalAlpha = 1; dim *= Math.pow(.02, dt); }
  // Everyone on the field, back to front.
  const all = [];
  const plates = [];
  run.board.forEach((u, i) => { if (!u || D.hide.has(u.id) || (ui.drag && same(src, { z: 'board', i }))) return; const l = live && live.get(u.id), [x, y] = slotXY({ z: 'board', i }), o = l && { ...l, dt, size: 0, t, bob: D.calm ? 0 : t }; all.push([y + 10, () => hero(u, x, y, o || { bob: D.calm ? 0 : t })]); plates.push(() => plate(u, x, y, o, !B)); });
  if (B) { for (const u of B.shades) all.push([u.dead ? 0 : u.y, () => shade(u, t)]); all.push([B.me.y + 1, () => me(B.me, run, t)]); for (const j of B.jars) if (B.t >= j.t) all.push([999, () => jar(j, B, t)]); }
  if (B) for (const g of B.mons) all.push([g.y + (g.boss ? 30 : 0), () => mon(g, D.calm ? 0 : t)]);
  for (const q of fallen) all.push([q.y - 14, () => drawFallen(q, dt)]);
  all.sort((a, b) => a[0] - b[0]); for (const a of all) a[1](); for (const f of plates) f();
  run.bench.forEach((u, i) => { if (!u || D.hide.has(u.id) || (ui.drag && same(src, { z: 'bench', i }))) return; const [x, y] = slotXY({ z: 'bench', i }); hero(u, x, y, { size: 92 }); plate(u, x, y, null, true); });
  // Where there is room beside the bench, your companion and Gulp the toad watch the fight.
  if (V.L < -90) { if (run.pal) c.drawImage(A.sprite('pal', run.pal, 320), -108, WALL - 44, 104, 104); c.drawImage(A.sprite('pal', 'clunk', 320), 408, WALL - 44, 104, 104); }
  if (B) for (const s of B.shots) shot(s);
  if (B && run.twist === 'fog') { const q = c.createLinearGradient(0, 20, 0, 235); q.addColorStop(0, 'rgba(200,210,240,.62)'); q.addColorStop(.7, 'rgba(200,210,240,.34)'); q.addColorStop(1, 'rgba(200,210,240,0)'); c.fillStyle = q; c.fillRect(V.L, V.top, V.R - V.L, 235 - V.top); }
  for (const [s, x, y, col] of D.tags || []) { c.font = `700 14px ${FONT}`; const w = c.measureText(s).width + 14; box(x - w / 2, y + 23, w, 20, 8, col, 2.4); txt(s, x, y + 33.5, 14, INK, 0); } D.tags = null;

  if (B) { const b = B.mons.find(g => g.boss); if (b) { const w = V.L > -40 && run.pal ? 238 : 280; /* on a phone it stops short of your companion's portrait */ box(60, 6, w, 15, 7.5, INK); if (b.hp > 0) box(62.5, 8.5, Math.max(8, (w - 5) * b.hp / b.max), 10, 5, '#ff5d4d'); if (b.shield > 0) box(62.5, 8.5, Math.max(6, (w - 5) * Math.min(1, b.shield / b.max)), 10, 5, '#e8f6ff'); txt(MONS[b.k].name, 60 + w / 2, 13.5, 14, '#fff', 3.4); } }

  // Effects.
  for (const q of bits) { q.t += dt; const e = q.t / q.d; if (e < 1) prop(q.n, q.x, q.y - (q.up ? 30 + 34 * (1 - (1 - e) ** 3) : 0), q.up ? 46 : 62, Math.min(1, 3 * (1 - e))); }
  for (const q of shows) drawShow(q, dt); shows = shows.filter(q => q.t < q.d); fallen = fallen.filter(q => q.t < q.d); bits = bits.filter(q => q.t < q.d);
  for (const b of beams) { b.l += dt; const k = 1 - b.l / b.d; if (k <= 0) continue; c.globalAlpha = k; c.strokeStyle = b.col; c.lineWidth = b.z ? 7 * k + 2 : (b.w || 4) * k + 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); if (b.z || b.t === 'arc') { const n = b.z ? 7 : 4; for (let i = 1; i < n; i++) c.lineTo(b.x + (b.x2 - b.x) * i / n + ((i * 37) % 13 - 6) * (b.z ? 2 : 1.2), b.y + (b.y2 - b.y) * i / n); } c.lineTo(b.x2, b.y2); c.stroke(); } c.globalAlpha = 1;
  for (const r of rings) { r.t += dt; if (r.t < 0) continue; const k = r.t / r.d; if (k >= 1) continue; c.globalAlpha = 1 - k; if (r.train != null) { const y = -80 + 560 * k, x = r.train * 100 + 50; c.globalAlpha = .97; const im = A.sprite('mon', 'conductor', 320); for (const [dx, dy, z] of [[-26, -96, 84], [26, -80, 84], [0, 0, 112]]) { c.fillStyle = 'rgba(214,180,130,.35)'; c.beginPath(); c.ellipse(x + dx, y + dy + z * .34, z * .42, z * .13, 0, 0, T); c.fill(); c.drawImage(im, x + dx - z / 2, y + dy - z / 2, z, z); } } else if (!r.fill) { c.strokeStyle = r.col; c.lineWidth = (r.w || 6) * (1 - k) + 1; c.beginPath(); c.ellipse(r.x, r.y, r.r * (.3 + .7 * k), r.r * (.3 + .7 * k) * .6, 0, 0, T); c.stroke(); } } c.globalAlpha = 1;
  for (const f of flies) { f.t += dt; if (f.t < 0) continue; const k = Math.min(1, f.t / f.d), e = 1 - Math.pow(1 - k, 2), x = f.x0 + (f.x - f.x0) * e, y = f.y0 + (f.y - f.y0) * e - Math.sin(k * Math.PI) * (f.run ? 12 : 46); if ((f.run || f.soul) && parts.length < 400) parts.push({ x: x + rnd(-12, 12), y: y - rnd(0, 60), vx: 0, vy: -20, g: 0, r: rnd(3, 6), col: Math.random() < .3 ? '#fff' : f.col, t: 0, d: .4, a: 0, va: 0 }); if (f.soul) c.globalAlpha = 1 - k * .6; hero({ f: f.f, xp: 0 }, x, y, { bare: 1, size: f.run ? 0 : f.soul ? 110 - 70 * k : 80 + 50 * k + 20 * Math.sin(k * Math.PI) }); c.globalAlpha = 1; if (k >= 1) { f.end = 1; D.hide.delete(f.id); f.done && f.done(f.x, f.y); } }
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

  if (B) hitCount(B, dt);
  if (tot) { tot.t += dt; const k = tot.t / tot.d; if (k >= 1) tot = null; else { const i = D.calm ? 1 : Math.min(1, tot.t / .14), n = tot.n * (D.calm ? 1 : Math.min(1, tot.t / .55) ** .6), q = 1 + .9 * (1 - i) ** 2; c.save(); c.globalAlpha = Math.min(1, i * 2, 4 * (1 - k)); c.translate(200, V.L > -40 ? 50 : 40); c.scale(q, q); c.transform(1, -.04, -.14, 1, 0, 0); txt(fmt(n), 2, 3, 46, '#3a0a0c', 12); txt(fmt(n), 0, 0, 46, tot.col, 7); txt(tot.name + ' damage', 0, 29, 16, '#fff', 4.4); c.restore(); } }
  if (ui.drag && held) hero(held, ui.drag.x, ui.drag.y - 10, { size: sizeOf(held.f) * 1.12 });
  // A single shout slams in as big slanted letters, with nothing behind them, so the fight stays in view.
  if (ban?.slam) { ban.t += dt; const k = ban.t / ban.d; if (k >= 1) ban = null; else { const i = D.calm ? 1 : Math.min(1, ban.t / .13), q = 1 + 1.5 * (1 - i) ** 2; c.save(); c.globalAlpha = Math.min(1, i * 2, 5 * (1 - k)); c.translate(200, 150); c.scale(q, q); c.transform(1, -.05, -.16, 1, 0, 0); const z = ban.slam; txt(ban.s, 3, 5, z, '#5a0f0a', z * .24); txt(ban.s, 0, 0, z, '#ffd24a', z * .16); c.restore(); } }
  else if (ban) { ban.t += dt; const k = ban.t / ban.d; if (k >= 1) ban = null; else { const who = ban.pal || ban.face, inn = D.calm ? 1 : Math.min(1, ban.t / .16), y = 118; c.globalAlpha = Math.min(1, 5 * (1 - k)); c.save(); c.translate(who || V.L <= -40 ? 200 : 178, V.L <= -40 ? y : 138); c.scale(1.35 - .35 * inn, 1.35 - .35 * inn); c.fillStyle = ban.big ? 'rgba(28,9,7,.92)' : 'rgba(28,9,7,.78)'; const two = wrap(ban.sub, who ? 230 : 360), h = two[1] ? 94 : ban.sub ? 74 : 52; c.fillRect(V.L - 260, -h / 2, V.R - V.L + 520, h); let z = ban.big ? 34 : 32; c.font = `700 ${z}px ${FONT}`; const w = c.measureText(ban.s).width; if (w > 370) z *= 370 / w; const slim = V.L > -40, room = slim ? 214 : 250; if (who) { z = Math.min(z, 34 * room / Math.max(room, w)); c.fillStyle = ban.pal ? MM.PALS[ban.pal].col : RAR[GENS[ban.face].rar].col; c.fillRect(V.L - 260, -h / 2 - 5, V.R - V.L + 520, 5); c.fillRect(V.L - 260, h / 2, V.R - V.L + 520, 5); if (ban.pal) c.drawImage(A.sprite('pal', ban.pal, 320), -200 + (D.calm ? 0 : 40 * (1 - inn)) - 6, -78, 134, 134); else { const q = 92, x = -196 + (D.calm ? 0 : 60 * (1 - inn)); c.save(); c.beginPath(); c.roundRect(x, -q / 2, q, q, 14); c.clip(); c.drawImage(A.sprite('face', ban.face, 256), x, -q / 2, q, q); c.restore(); c.lineWidth = 3; c.strokeStyle = c.fillStyle; c.beginPath(); c.roundRect(x, -q / 2, q, q, 14); c.stroke(); } } txt(ban.s, who ? (slim ? 14 : 48) : 0, two[1] ? -22 : ban.sub ? -12 : 1, z, '#ffce4a', 5); two.forEach((l, i) => txt(l, who ? (slim ? 14 : 48) : 0, (two[1] ? 10 : 20) + i * 19, 15, '#eef1ff', 0)); c.restore(); c.globalAlpha = 1; } }
};

MM.draw = D;
})();
