// Run logic: reels, heroes, merging, fusing, your hunter, shades, rewards.
// No DOM here, so the test bots and the page use the same rules.
(() => {
const MM = globalThis.MM;
const { FAMS, SYMS, FAM, BOND, BOND_AT, FORMS, FUSE, LEGENDS, TRAITS, SKILLS, RELICS, MONS, STAGES, DIFFS, LOADS, ORDERS, UPS, DAILY, PALS, DOORS, EVENTS, LUCK, POWERS, NEWR, DUOS, MARKS, OMENS, TWISTS, DEPTHS } = MM;

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]], VEES = [[0,4,2],[6,4,8]], ELLS = [[0,6,8],[2,8,6]];
const lines = run => [...LINES, ...(run && M(run, 'rails') ? VEES : []), ...(run && M(run, 'corners') ? ELLS : [])];
const EVO = { 1: 2, 2: 4 };       // feed points to the next star
const LV = 3;                      // feed points per level after that
const GIFT = 4;                     // spins without a line before the gift serves
const BENCH = 5, CELLS = 8, SHADES = 5;
const xpNeed = lv => 4 + lv;        // hunter: about one level a wave

// Seeded random numbers. State lives in the run so a save replays the same way.
function rnd(run) {
  let t = run.rs = (run.rs + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (run, n) => Math.floor(rnd(run) * n);
const pick = (run, a) => a[ri(run, a.length)];
function weighted(run, table) {
  let sum = 0; for (const k in table) sum += Math.max(0, table[k]);
  let r = rnd(run) * sum;
  for (const k in table) { r -= Math.max(0, table[k]); if (r < 0) return k; }
  return Object.keys(table)[0];
}
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };

function emit(run, ev, n = 1, data) {
  run.ev.push({ ev, n, data });
  const o = run.order;
  if (o && !o.done && o.ev === ev) {
    o.have += n;
    if (o.have >= o.n) { o.done = true; run.stats.orders++; run.coins += o.hard ? 60 : 35; run.ev.push({ ev: 'order', n: 1, data: { ...o } }); }
  }
}

// ---------- modifiers ----------
function mods(run) {
  if (run._m) return run._m;
  const m = {};
  const add = (src, k = 1) => { for (const x in src) m[x] = (m[x] || 0) + src[x] * k; };
  add(LOADS[run.load].m);
  for (const u of UPS) if (run.ups[u.id]) add(u.m, run.ups[u.id]);
  for (const c of run.relics) add(RELICS[c].m);
  for (const d of duos(run)) add(d.m);
  if (run.omen) add(OMENS[run.omen].m);
  for (let i = 0; i < (run.depth || 0); i++) { add(DEPTHS[i].m); add({ monHp: .1 }); }
  for (const k in run.hunter.skills) add(SKILLS[k].m, run.hunter.skills[k]);
  if (run.pal) add(PALS[run.pal].m);
  for (const d of run.daily || []) add(DAILY.find(x => x.id === d).m);
  Object.defineProperty(run, '_m', { value: m, writable: true, configurable: true, enumerable: false });
  return m;
}
const duos = run => DUOS.filter(d => run.relics.includes(d.a) && run.relics.includes(d.b));
const M = (run, k) => mods(run)[k] || 0;
const dirty = run => { if (run._m) run._m = null; };

const lim = {
  holds: run => Math.max(0, 2 + M(run, 'holds')),
  nudges: run => Math.max(0, 1 + M(run, 'nudges')),
  hands: run => Math.min(CELLS, Math.max(2, 4 + M(run, 'hands') + run.table)),
  shades: run => Math.max(1, Math.min(SHADES, 2 + M(run, 'shades'))),
  gift: run => Math.max(2, GIFT - M(run, 'gift')),
  wall: run => Math.max(5, 20 + M(run, 'wall')),
  interest: run => Math.max(0, 10 + M(run, 'interest')),
  spin: run => {
    if (run.phase === 'battle' && run.rushN || run.gratis || run.spins < M(run, 'free')) return 0;
    return Math.max(3, 10 + 4 * (run.spins - M(run, 'free')) - M(run, 'spinDisc') - (run.next.cheap || 0));
  },
  // Kills needed for a free spin in the middle of a fight.
  rush: run => Math.max(3, Math.round((4 + run.wave * .28) / (1 + M(run, 'rush')))),
  reroll: run => run.freeRerolls > 0 ? 0 : 12 + 8 * run.rerolls,
};

// ---------- run ----------
function newRun(o) {
  const st = LOADS[o.load || 0];
  const run = {
    v: 1, rs: hash(o.seed ?? Math.random()), seed: o.seed ?? null,
    stage: o.stage || 0, diff: o.diff || 0, load: o.load || 0, endless: !!o.endless,
    daily: o.daily || null, ups: { ...(o.ups || {}) },
    wave: 1, phase: 'prep', coins: 0, hp: 0, table: 0,
    deck: { ...st.deck }, curse: 0, grid: null, peek: null, used: [], held: [],
    spins: 0, nudges: 0, dry: 0, firstLine: false,
    board: Array(CELLS).fill(null), bench: Array(BENCH).fill(null), uid: 1,
    relics: [], hunter: { lv: 1, xp: 0, skills: {} }, rank: o.rank || 0, picks: 0, skillOpts: null, shades: [], fallen: [], raise: null, ult: 0,
    pal: o.pal || null, plv: o.plv || 0, pw: 0, hot: 0, cold: null, gratis: false, door: null, doors: null, tale: null, tales: [], next: {},
    omen: null, twist: null, marks: {}, mk: Array(9).fill(null), pmk: [null, null, null], rush: 0, rushN: 0, heat: 0, depth: o.depth || 0, known: o.known ?? NEWR.length, spot: null, unl: 0, prr: 0,
    offer: null, rerolls: 0, freeRerolls: 0, order: null, orderIdx: -1,
    stats: { spins: 0, lines: 0, kills: 0, fused: 0, fed: 0, orders: 0, best: 0, dmg: {}, bossKills: 0, cleanRow: 0, maxField: 0, stolen: 0 },
    seen: [], ev: [], over: null,
  };
  run.coins = 62 + M(run, 'startCoin');
  run.deck.wild += M(run, 'startWild');
  run.hp = lim.wall(run);
  run.freeRerolls = M(run, 'rerolls');
  run.nudges = lim.nudges(run);
  if (st.shade) run.shades.push({ k: st.shade, lv: 1 });
  // The gift starts full, so a run never opens with nothing to serve.
  run.dry = lim.gift(run);
  fillReels(run);
  newOrder(run);
  if (o.omens) { run.offer = { kind: 'omen', opts: omenOpts(run) }; run.phase = 'reward'; }
  else if (M(run, 'heirloom')) { run.offer = { kind: 'heirloom', opts: relicOpts(run, 3) }; run.phase = 'reward'; }
  return run;
}
const waves = run => run.endless ? Infinity : run.daily ? 12 : DIFFS[run.diff].waves;
const waveKind = (run, w = run.wave) => {
  if (!run.endless && w === waves(run)) return 'boss';
  if (w % 10 === 0) return 'boss';
  if (run.door === 'elite' && w === run.wave) return 'elite';
  return w === 3 || w % 5 === 0 ? 'elite' : 'wave'; // an early elite, so the first shade comes early
};

function newOrder(run) {
  const pool = ORDERS.filter((o, i) => i !== run.orderIdx && (!o.hard || run.wave > 2));
  const o = pick(run, pool);
  run.orderIdx = ORDERS.indexOf(o);
  run.order = { ...o, have: 0, done: false };
}

// ---------- reels ----------
const table = run => run.curse ? { ...run.deck, curse: run.curse } : run.deck;
const draw = run => weighted(run, table(run));
// The mark on a freshly drawn rune, if it has one. Three marks in a deck of 24 means one rune in eight.
function mark(run) {
  const ks = Object.keys(run.marks); if (!ks.length) return null;
  const n = Object.values(run.deck).reduce((a, b) => a + b, 0), sum = ks.reduce((a, k) => a + run.marks[k], 0);
  let r = rnd(run) * Math.max(n, sum * 1.6); for (const k of ks) { r -= run.marks[k]; if (r < 0) return k; } return null;
}
function fillReels(run) {
  run.grid = Array.from({ length: 9 }, () => draw(run));
  run.peek = [0, 1, 2].map(() => draw(run));
  run.mk = run.grid.map(() => mark(run)); run.pmk = run.peek.map(() => mark(run));
  // Never open a wave on a line that was not paid for.
  for (let g = 0; g < 30 && wins(run.grid, run).length; g++) run.grid = Array.from({ length: 9 }, () => draw(run));
  run.used = []; run.held = [];
}

function wins(grid, run) {
  const out = [], hex = run && M(run, 'hexwild');
  lines(run).forEach((cells, i) => {
    const s = cells.map(c => hex && grid[c] === 'curse' ? 'wild' : grid[c]);
    if (s.includes('curse')) return;
    const real = s.filter(x => x !== 'wild');
    if (!real.length) out.push({ i, cells, sym: 'legend', wild: true });
    else if (real.every(x => x === real[0])) out.push({ i, cells, sym: real[0], wild: real.length < 3 });
  });
  return out;
}

// With the Blood Lever a spin can be paid from the barrier when the coins are gone.
const blood = run => run.coins < lim.spin(run) && !!M(run, 'blood') && run.hp > 2;
const canSpin = run => (run.phase === 'prep' || run.phase === 'battle') && (run.coins >= lim.spin(run) || blood(run));
const canNudge = run => run.spins > 0 && (run.nudges > 0 || !!M(run, 'tilt') && run.coins >= M(run, 'tilt'));
function toggleHold(run, i) {
  if (run.used.includes(i) || run.grid[i] === 'curse') return false;
  const k = run.held.indexOf(i);
  if (k >= 0) { run.held.splice(k, 1); return true; }
  if (run.held.length >= lim.holds(run)) return false;
  run.held.push(i); return true;
}

function spin(run) {
  if (!canSpin(run)) return null;
  const red = blood(run), cost = red ? 0 : lim.spin(run), rush = run.phase === 'battle' && run.rushN > 0;
  if (red) run.hp -= 2;
  // A Rush spin is free and does not make the next one dearer.
  if (rush) { run.rushN--; run.spins = Math.max(1, run.spins); } else { run.coins -= cost; run.gratis = false; run.spins++; }
  run.stats.spins++;
  if (run.phase === 'battle') emit(run, 'battlespin');
  const held = [...run.held];
  // Anchored runes stay by themselves, up to three of them so the reels never jam.
  let stay = 3; run.mk.forEach((m, i) => { if (m === 'anchor' && stay && !run.used.includes(i) && !held.includes(i) && run.grid[i] !== 'curse') { held.push(i); stay--; } });
  for (let i = 0; i < 9; i++) if (!held.includes(i)) { run.grid[i] = draw(run); run.mk[i] = mark(run); }
  run.peek = [0, 1, 2].map(() => draw(run)); run.pmk = run.peek.map(() => mark(run));
  return settle(run, { held, spun: true, cost, rush, red });
}
function nudge(run, col) {
  if (!canNudge(run) || (run.phase !== 'prep' && run.phase !== 'battle')) return null;
  if (run.nudges > 0) run.nudges--; else run.coins -= M(run, 'tilt');
  const g = run.grid, k = run.mk;
  g[col + 6] = g[col + 3]; g[col + 3] = g[col]; g[col] = run.peek[col]; run.peek[col] = draw(run);
  k[col + 6] = k[col + 3]; k[col + 3] = k[col]; k[col] = run.pmk[col]; run.pmk[col] = mark(run);
  // Only lines through the moved reel can newly pay.
  return settle(run, { held: [], col });
}

function settle(run, how) {
  let lines = wins(run.grid, run);
  // A nudge never pays twice for a line that was already used and did not change.
  if (how.col != null) lines = lines.filter(l => l.cells.some(c => c % 3 === how.col));
  const res = { lines, heroes: [], coins: 0, legend: false, held: how.held, col: how.col, cost: how.cost, rush: how.rush, tier: 0, sparks: 0, marks: [] };
  run.held = [];
  run.used = [...new Set(lines.flatMap(l => l.cells))];
  const n = lines.length;
  // Winning spins in a row are a streak. A nudge that finds a line can still save one that just broke.
  if (n && (how.spun || run.cold != null)) { run.hot = (how.spun ? run.hot : run.cold) + 1; run.cold = null; if (run.hot % 3 === 0) { run.gratis = true; res.free = true; } emit(run, 'hot' + run.hot); }
  else if (how.spun) { run.cold = run.hot || null; run.hot = 0; }
  res.hot = run.hot;
  if (n) {
    for (const l of lines) palCharge(run, run.pal && (PALS[run.pal].fam === l.sym || PALS[run.pal].fam === 'wild' && l.wild) ? 30 : 16);
    run.dry = 0; run.stats.lines += n; run.stats.best = Math.max(run.stats.best, n);
    emit(run, 'line', n);
    for (let k = 2; k <= n; k++) emit(run, 'multi' + k);
    run.heat += M(run, 'snow');
    if (run.phase === 'battle') { emit(run, 'cast', n); if (n >= 3) emit(run, 'cast3'); }
    if (how.col != null) emit(run, 'nudgeline');
    const wl = lines.filter(l => l.wild).length; if (wl) emit(run, 'wildline', wl);
    const hl = lines.filter(l => l.cells.some(c => how.held.includes(c))).length; if (hl) emit(run, 'heldline', hl);
    res.coins += n * (M(run, 'lineCoin') + (run.twist === 'lucky' ? 12 : 0)) + (n >= 2 ? 6 * (n - 1) : 0);
    const starred = n >= 3 || (M(run, 'fifth') && how.spun && run.spins % 5 === 0);
    lines.forEach((l, i) => {
      // Marks pay once per line they are part of.
      const mk = l.cells.map(c => run.mk[c]); l.cells.forEach(c => { if (run.mk[c] && MARKS[run.mk[c]] && !MARKS[run.mk[c]].stay) res.marks.push([c, run.mk[c]]); });
      for (const k of mk) { if (k === 'gild') res.coins += 10; if (k === 'spark') { charge(run, 25); res.sparks += 2; } if (k === 'mend') { run.hp = Math.min(lim.wall(run), run.hp + 1); } if (k === 'clover') { run.gratis = true; res.free = true; } }
      if (l.sym === 'coin') { res.coins += 34 * (1 + M(run, 'coinMul')); return; }
      const two = mk.includes('star') || starred && (n < 3 || i === 0) || rnd(run) < M(run, 'star2');
      const call = () => res.heroes.push(l.sym === 'legend' ? pick(run, LEGENDS) : two ? l.sym + pick(run, ['A2', 'B2']) : l.sym);
      call(); if (mk.includes('echo')) call();
      if (l.sym !== 'legend' && rnd(run) < M(run, 'double')) res.heroes.push(l.sym);
      if (!run.firstLine && M(run, 'firstExtra') && l.sym !== 'legend') res.heroes.push(l.sym);
      run.firstLine = true;
    });
    if (n >= 3 && M(run, 'crown') || n >= 6) res.heroes.push(pick(run, LEGENDS));
    if (run.phase === 'battle') charge(run, 12 * n);
  } else if (how.spun) {
    run.dry++;
    if (run.dry >= lim.gift(run)) emit(run, 'giftfull');
  }
  res.tier = n;
  run.coins += res.coins;
  res.placed = res.heroes.map(f => arrive(run, f));
  checkBond(run);
  return res;
}

// The free summon: after enough empty spins the player simply picks a hero.
const giftReady = run => run.dry >= lim.gift(run);
function giftChoices(run) {
  const fams = FAMS.slice().sort((a, b) => run.deck[b] - run.deck[a]);
  return fams;
}
function takeGift(run, fam) {
  if (!giftReady(run) || !FAMS.includes(fam)) return null;
  run.dry = 0;
  return arrive(run, fam);
}

// ---------- heroes ----------
function newUnit(run, f) {
  const u = { id: run.uid++, f, xp: 0, lv: 0, mass: f === FORMS[f].fam ? 1 : FORMS[f].star === 2 ? 3 : FORMS[f].star >= 4 ? 7 : 1, tr: [] };
  let n = 1 + M(run, 'traits') + (rnd(run) < M(run, 'trait2') ? 1 : 0);
  const keys = Object.keys(TRAITS);
  while (n-- > 0 && u.tr.length < 3) { const t = pick(run, keys); if (!u.tr.includes(t)) u.tr.push(t); }
  if (!run.seen.includes(f)) run.seen.push(f);
  return u;
}
const fielded = run => run.board.filter(Boolean).length;
const isTank = f => (FORMS[f].taunt || (FAM[FORMS[f].fam] || {}).taunt) ? true : false;
const isMelee = f => { const F = FORMS[f]; const r = F.base ? F.base.rng : FAM[F.fam].rng; return r < 110; };

function arrive(run, f) {
  const u = newUnit(run, f);
  if (FORMS[f].legend) emit(run, 'legend', 1, f);
  if (FORMS[f].star === 2) emit(run, 'star2');
  // Field it if there is room: tanks and smashers in front, the rest behind.
  if (fielded(run) < lim.hands(run)) {
    const front = [1, 2, 0, 3], back = [5, 6, 4, 7];
    const order = isMelee(f) || isTank(f) ? [...front, ...back] : [...back, ...front];
    const c = order.find(i => !run.board[i]);
    if (c != null) { run.board[c] = u; return { u, at: { z: 'board', i: c } }; }
  }
  const b = run.bench.indexOf(null);
  if (b >= 0) { run.bench[b] = u; return { u, at: { z: 'bench', i: b } }; }
  const v = sellValue(u); run.coins += v;
  return { u, sold: v };
}
const sellValue = u => 6 * Math.max(1, Math.round(u.mass));
const at = (run, p) => run[p.z][p.i];

function sell(run, p) { const u = at(run, p); if (!u) return 0; run[p.z][p.i] = null; const v = sellValue(u); run.coins += v; return v; }

function move(run, a, b) {
  const u = at(run, a), v = at(run, b);
  if (!u || (a.z === b.z && a.i === b.i)) return false;
  if (a.z === 'bench' && b.z === 'board' && !v && fielded(run) >= lim.hands(run)) return false;
  run[b.z][b.i] = u; run[a.z][a.i] = v;
  checkBond(run);
  return true;
}

const feedValue = (eater, food) => {
  const same = FORMS[eater.f].fam && FORMS[food.f].fam && (FORMS[eater.f].fam === FORMS[food.f].fam || FORMS[eater.f].fam2 === FORMS[food.f].fam);
  return food.mass * (same ? 1 : 0.5) * (food.tr.includes('filling') ? 2 : 1);
};
// What would dropping a onto b do?
function combo(a, b) {
  const A = FORMS[a.f], B = FORMS[b.f];
  const fid = (A.star === 2 || A.star === 3) && (B.star === 2 || B.star === 3) && A.fam !== B.fam ? FUSE[A.fam + '+' + B.fam] : null;
  return { feed: feedValue(b, a), fuse: fid };
}
const need = u => EVO[FORMS[u.f].star] || LV;
const evoReady = u => !!EVO[FORMS[u.f].star] && u.xp >= EVO[FORMS[u.f].star];
const evoOptions = u => {
  const F = FORMS[u.f];
  if (F.star === 1) return [F.fam + 'A2', F.fam + 'B2'];
  if (F.star === 2) return [F.next];
  return [];
};
// A random power, up to four on one hero. The page reads the event to show the roll.
function givePower(run, u) {
  u.pw = u.pw || []; if (u.pw.length >= 4) return null;
  const k = pick(run, Object.keys(POWERS).filter(k => !u.pw.includes(k) && !(k === 'blast' && isMelee(u.f) && FORMS[u.f].splash)));
  u.pw.push(k); emit(run, 'power', 1, { id: u.id, k }); if (u.pw.length >= 3) emit(run, 'power3'); return k;
}
// Swaps one power for another random one. Each try in a wave costs more.
const rerollCost = run => 12 + 8 * (run.prr || 0);
function rerollPower(run, p, i) {
  const u = at(run, p), c = rerollCost(run); if (!u || !u.pw?.[i] || run.coins < c) return null;
  const old = u.pw[i], pool = Object.keys(POWERS).filter(k => !u.pw.includes(k)); run.coins -= c; run.prr = (run.prr || 0) + 1;
  u.pw[i] = pick(run, pool); emit(run, 'power', 1, { id: u.id, k: u.pw[i], old }); return u.pw[i];
}
// What a plain merge would do, before luck. The page shows this while a hero is held over another.
function outcome(eater, food) {
  const pts = feedValue(eater, food), n = need(eater), to = eater.xp + pts, star = FORMS[eater.f].star;
  if (star < 3) return { pts, n, to, up: to >= n ? 'star' : null, star: star + 1 };
  const lv = Math.floor(to / n); return { pts, n, to, up: !lv ? null : Math.floor((eater.lv + lv) / 2) > Math.floor(eater.lv / 2) && (eater.pw || []).length < 4 ? 'power' : 'level' };
}
// How a merge turned out. `run.unl` counts plain merges since the last lucky one.
const luckOf = run => Math.min(.75, LUCK.great + LUCK.perfect + LUCK.wonder + (run.unl || 0) * LUCK.pity);
function rollMerge(run) {
  const p = luckOf(run), x = rnd(run); if (x >= p) { run.unl = (run.unl || 0) + 1; return null; }
  run.unl = 0; const y = x / p, all = LUCK.great + LUCK.perfect + LUCK.wonder;
  return y < LUCK.wonder / all ? 'wonder' : y < (LUCK.wonder + LUCK.perfect) / all ? 'perfect' : 'great';
}
function gain(run, u, pts) {
  u.xp += pts; u.mass += pts;
  if (FORMS[u.f].star >= 3) while (u.xp >= LV) { u.xp -= LV; u.lv++; if (u.lv >= 5) emit(run, 'lv5'); if (u.lv % 2 === 0) givePower(run, u); }
}
function feed(run, a, b) {
  const food = at(run, a), eater = at(run, b);
  if (!food || !eater || food === eater) return null;
  const luck = rollMerge(run), base = feedValue(eater, food), left = Math.max(0, need(eater) - eater.xp), pts = luck === 'great' ? base * 2 : luck ? Math.max(base * 2, left) : base;
  run[a.z][a.i] = null;
  const got = [];
  for (const t of food.tr) if (t !== 'filling' && eater.tr.length < 3 && !eater.tr.includes(t)) { eater.tr.push(t); got.push(t); }
  for (const k of food.pw || []) if ((eater.pw = eater.pw || []).length < 4 && !eater.pw.includes(k)) eater.pw.push(k);
  gain(run, eater, pts); if (luck === 'wonder') { givePower(run, eater); emit(run, 'wonder'); }
  run.stats.fed++; emit(run, 'feed'); if (M(run, 'bell')) rushUp(run, M(run, 'bell'));
  // Two star heroes have one way up, so it happens at once.
  if (evoReady(eater) && FORMS[eater.f].star === 2) evolve(run, eater, 0);
  checkBond(run);
  return { pts, luck, got, eater, evolve: evoReady(eater) };
}
function evolve(run, u, i) {
  if (!evoReady(u)) return false;
  const F = FORMS[u.f], id = evoOptions(u)[i];
  if (!id) return false;
  const left = u.xp - EVO[F.star];
  u.f = id; u.xp = 0;
  if (!run.seen.includes(id)) run.seen.push(id);
  emit(run, FORMS[id].star === 2 ? 'star2' : 'star3');
  if (FORMS[id].star === 3) givePower(run, u);
  u.mass -= left; if (left > 0) gain(run, u, left);
  if (evoReady(u) && FORMS[u.f].star === 2) evolve(run, u, 0);
  checkBond(run);
  return true;
}
function fuse(run, a, b) {
  const x = at(run, a), y = at(run, b);
  if (!x || !y) return null;
  const { fuse: id } = combo(x, y);
  if (!id) return null;
  run[a.z][a.i] = null;
  const mass = x.mass + y.mass;
  y.f = id; y.xp = 0; y.mass = 6; y.id = run.uid++;
  for (const t of x.tr) if (y.tr.length < 3 && !y.tr.includes(t)) y.tr.push(t);
  y.pw = [...new Set([...(y.pw || []), ...(x.pw || [])])].slice(0, 3); givePower(run, y);
  gain(run, y, Math.max(0, mass - 6));
  if (!run.seen.includes(id)) run.seen.push(id);
  run.stats.fused++;
  emit(run, 'fuse', 1, id);
  checkBond(run);
  return y;
}

// ---------- bonds ----------
const bondOf = f => { const F = FORMS[f]; if (F.fl) return F.fl; const s = [...FAM[F.fam].fl]; if (F.fam2) for (const x of FAM[F.fam2].fl) if (!s.includes(x)) s.push(x); return s; };
function bonds(run) {
  const out = {};
  for (const k in BOND) out[k] = new Set();
  for (const u of run.board) if (u) for (const k of bondOf(u.f)) out[k].add(u.f);
  const r = {};
  for (const k in BOND) { const n = out[k].size; r[k] = { n, tier: n >= BOND_AT[1] ? 2 : n >= BOND_AT[0] ? 1 : 0 }; }
  return r;
}
function checkBond(run) { const f = bonds(run); for (const k in f) if (f[k].tier === 2) { emit(run, 'bond4'); break; } }

// Kills charge a free spin. At most three wait at a time.
function rushUp(run, n) { run.rush += n; while (run.rush >= lim.rush(run)) { if (run.rushN >= 3) { run.rush = lim.rush(run); break; } run.rush -= lim.rush(run); run.rushN++; emit(run, 'rush'); } }

// Final numbers for one hero in its place.
function stats(run, u, cell = 4) {
  const F = FORMS[u.f], B = F.base || FAM[F.fam], fa = F.base ? {} : FAM[F.fam];
  const g = k => F[k] ?? fa[k] ?? 0;
  const T = {}; for (const t of u.tr) for (const k in TRAITS[t].m) T[k] = (T[k] || 0) + TRAITS[t].m[k];
  const P = {}; for (const p of u.pw || []) for (const k in POWERS[p].m) P[k] = (P[k] || 0) + POWERS[p].m[k];
  const fl = bonds(run), X = {};
  for (const k in BOND) if (fl[k].tier) X[BOND[k].key] = BOND[k].v[fl[k].tier - 1] * (1 + M(run, 'bond'));
  const front = cell < 4;
  let dmg = 1 + M(run, 'dmg') + (X.dmg || 0) + (T.dmg || 0) + (P.dmg || 0) + M(run, 'fam_' + F.fam) + (F.fam2 ? M(run, 'fam_' + F.fam2) : 0)
    + (F.star === 4 ? M(run, 'fusion') : 0) + (front ? 0 : M(run, 'backDmg')) + (F.star === 1 ? M(run, 'star1') : 0)
    + (M(run, 'solo') && fielded(run) <= 4 ? M(run, 'solo') : 0)
    + Math.min(.4, Math.floor(run.coins / 25) * M(run, 'hoard')) + run.deck.wild * M(run, 'wildDmg') + (run.heat || 0) + (run.spot === cell && M(run, 'spot') ? 1 : 0);
  const hp = 1 + M(run, 'hp') + (X.hp || 0) + (T.hp || 0) + (P.hp || 0) + M(run, 'famhp_' + F.fam) + (front ? M(run, 'frontHp') : 0);
  let aura = 0, auraD = 0, lead = 0;
  for (const o of run.board) if (o) { aura = Math.max(aura, FORMS[o.f].auraSpd || 0); if (o.pw?.includes('leader')) lead = POWERS.leader.m.aura; auraD = Math.max(auraD, FORMS[o.f].auraDmg || 0); }
  dmg += auraD;
  const lv = 1 + .13 * u.lv;
  return {
    maxHp: Math.round(B.hp * F.mul * (F.hpMul || 1) * hp * lv),
    atk: B.atk * F.mul * (F.atkMul || 1) * dmg * lv,
    spd: B.spd * (F.spdMul || 1) * Math.max(.2, 1 + M(run, 'aspd') + (X.aspd || 0) + (T.aspd || 0) + (P.aspd || 0) + aura + lead),
    rng: B.rng * (F.rngMul || 1) * (1 + (T.rng || 0)) * (run.twist === 'fog' && B.rng > 110 ? .72 : 1),
    armor: Math.min(.75, 1 - (1 - g('armor')) * (1 - (X.armor || 0)) * (1 - (T.armor || 0))),
    regen: (X.regen || 0) + (T.regen || 0) + M(run, 'regen'),
    leech: g('leech') + (T.leech || 0) + (P.leech || 0), crit: .05 + g('crit') + (T.crit || 0) + M(run, 'crit'), critDmg: 1.8 + M(run, 'critDmg'),
    thorns: g('thorns') + (T.thorns || 0) + (P.thorns || 0), stun: g('stun') + (T.stun || 0), boss: T.boss || 0, coin: T.coin || 0,
    shield: (T.shield || 0) + (P.shield || 0), zap: P.zap || 0, again: P.again || 0, midas: P.midas || 0, revive: (T.revive || 0) + M(run, 'revive'),
    shots: g('shots') || 1, pierce: g('pierce'), chain: g('chain'), splash: (g('splash') + (P.splash || 0) * (g('splash') ? .5 : 1)) * (1 + M(run, 'splash')),
    burn: (g('burn') + (P.burn || 0)) * (1 + M(run, 'burn')), slow: Math.min(.8, Math.max(g('slow'), P.slow || 0) * (1 + M(run, 'slowMul'))), freeze: g('freeze') + (P.freeze || 0),
    shatter: g('shatter'), vuln: g('vuln'), execute: Math.max(g('execute'), P.execute || 0), knock: g('knock'), taunt: g('taunt'),
    heal: g('heal') * (1 + M(run, 'heal')), healN: g('healN') || 1, over: g('over'), both: g('both'), shieldAll: g('shieldAll'),
  };
}
const power = (run, u, cell) => { const s = stats(run, u, cell); const F = FORMS[u.f];
  return Math.round(s.atk * s.spd * (1 + .5 * (s.shots - 1) + s.pierce * .25 + s.chain * .25 + s.splash / 110 + s.burn * .5) * (1 + s.crit * .8) + s.maxHp / 14 + s.atk * s.spd * s.heal * .8 + (F.auraSpd || 0) * 60); };

// ---------- your hunter ----------
function palCharge(run, n) { if (run.pal) run.pw = Math.min(100, run.pw + n * (1 + .1 * run.plv) * (run.pal === 'aurel' ? .5 : 1)); }
function charge(run, n) { run.ult = Math.min(100, run.ult + n * (1 + M(run, 'u_rate'))); }
function gainXp(run, n) {
  const h = run.hunter; h.xp += n;
  while (h.xp >= xpNeed(h.lv)) { h.xp -= xpNeed(h.lv); h.lv++; if (h.lv % 2 === 0) run.picks++; emit(run, 'level', 1, h.lv); }
}
function hunterStats(run) {
  const alone = M(run, 'h_solo') && fielded(run) <= 4 ? M(run, 'h_solo') : 0;
  return {
    atk: 12 * Math.pow(1.185, run.hunter.lv - 1) * (1 + M(run, 'h_dmg') + run.rank * .06 + alone), spd: 1.15 * (1 + M(run, 'h_spd')),
    crit: .1 + M(run, 'h_crit') + M(run, 'crit') / 2, critDmg: 2 + M(run, 'critDmg'), boss: M(run, 'h_boss'), splash: M(run, 'h_splash') && 20 + M(run, 'h_splash'),
    burn: M(run, 'h_burn'), slow: Math.min(.6, M(run, 'h_slow')), execute: M(run, 'h_exec'), ultMul: 5 * (1 + M(run, 'u_dmg')), ultHeal: M(run, 'u_heal'),
  };
}
// A shade is as strong as the monster it was, and keeps up with the waves.
function shadeStats(run, s, hpK = 1, dmgK = 1) {
  const c = MONS[s.k].boss ? 7 : MONS[s.k].c, p = (1 + .3 * (s.lv - 1)) * (1 + M(run, 's_pow'));
  return { atk: (6 + 2 * c) * p * Math.pow(hpK, .82) * .7, maxHp: Math.round((80 + 42 * c) * p * Math.pow(dmgK, .85)), back: 9 / (1 + M(run, 's_back')) };
}
function skillOpts(run) {
  const pool = Object.keys(SKILLS).filter(k => (run.hunter.skills[k] || 0) < SKILLS[k].max), out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(ri(run, pool.length), 1)[0]);
  return out;
}
function takeSkill(run, i) {
  const id = run.skillOpts && run.skillOpts[i]; if (!id || run.picks < 1) return null;
  run.hunter.skills[id] = (run.hunter.skills[id] || 0) + 1; run.picks--; dirty(run);
  run.skillOpts = run.picks ? skillOpts(run) : null;
  if (run.picks && !run.skillOpts.length) { run.picks = 0; run.skillOpts = null; }
  return id;
}
// Raise one of the monsters that fell. A shade you already have levels up; -1 strengthens all of them.
function takeShade(run, i) {
  if (!run.raise) return null;
  const k = run.raise[i]; let res = null;
  if (k) {
    const own = run.shades.find(s => s.k === k);
    if (own) { own.lv++; res = { k, lv: own.lv }; }
    else { let out = null; if (run.shades.length >= lim.shades(run)) out = run.shades.splice(run.shades.indexOf(run.shades.reduce((a, b) => b.lv < a.lv ? b : a)), 1)[0]; run.shades.push({ k, lv: 1 }); res = { k, lv: 1, out }; }
    emit(run, 'shade', 1, k); if (MONS[k].boss) emit(run, 'shadeboss'); if (run.shades.length >= 4) emit(run, 'shades4');
  } else if (i === -1) for (const s of run.shades) s.lv++;
  run.raise = null; return res || { all: 1 };
}

// ---------- rewards ----------
function relicOpts(run, n, minR = 1) {
  const out = [];
  const locked = NEWR.slice(run.known), pool = Object.keys(RELICS).filter(c => !run.relics.includes(c) && !locked.includes(c));
  // Holding half of a pair makes the other half more likely to turn up.
  const half = DUOS.filter(d => run.relics.includes(d.a) !== run.relics.includes(d.b)).map(d => run.relics.includes(d.a) ? d.b : d.a).filter(c => pool.includes(c) && RELICS[c].r >= minR);
  if (half.length && n > 1 && rnd(run) < .4) out.push({ t: 'relic', id: pick(run, half) });
  while (out.length < n && pool.length > out.length) {
    const r = rnd(run), want = Math.max(minR, r < .14 ? 3 : r < .5 ? 2 : 1);
    let p = pool.filter(c => RELICS[c].r === want && !out.some(o => o.id === c));
    if (!p.length) p = pool.filter(c => !out.some(o => o.id === c));
    out.push({ t: 'relic', id: pick(run, p) });
  }
  return out;
}
function deckOpts(run, n) {
  const big = FAMS.slice().sort((a, b) => run.deck[b] - run.deck[a]);
  const total = Object.values(run.deck).reduce((a, b) => a + b, 0);
  const small = big.slice().reverse().filter(f => run.deck[f] > 0);
  const all = [];
  for (const f of FAMS) all.push({ t: 'add', add: { [f]: 3 }, w: run.deck[f] >= 4 ? 2 : 1 });
  all.push({ t: 'add', add: { wild: 1 }, w: 2.4, r: 2 });
  all.push({ t: 'add', add: { coin: 2 }, w: 1.3 });
  all.push({ t: 'add', add: { [big[0]]: 2, [big[1]]: 2 }, w: 1.8 });
  if (total > 12 && small.length > 2) {
    all.push({ t: 'cut', cut: small[0], w: 2.2 }, { t: 'cut', cut: small[1], w: 1.4 });
    all.push({ t: 'swap', from: small[0], to: big[0], w: 2 });
  }
  const out = [];
  while (out.length < n && all.length) {
    const i = +weighted(run, Object.fromEntries(all.map((a, i) => [i, a.w])));
    out.push(all.splice(i, 1)[0]);
  }
  return out;
}
const markOpt = run => { const k = pick(run, Object.keys(MARKS)); return { t: 'mark', k, n: MARKS[k].n }; };
function omenOpts(run) { const pool = Object.keys(OMENS), out = []; while (out.length < 3) out.push({ t: 'omen', id: pool.splice(ri(run, pool.length), 1)[0] }); return out; }
function takeOmen(run, id) {
  const n = OMENS[id].now || {}; run.omen = id; dirty(run);
  if (n.coins) run.coins += n.coins; if (n.wild) run.deck.wild += n.wild;
  if (n.school) FAMS.slice().sort((a, b) => run.deck[b] - run.deck[a]).slice(n.school).forEach(f => { run.deck[f] = 0; });
  for (const k in n.marks || {}) run.marks[k] = (run.marks[k] || 0) + n.marks[k];
  if (n.shade) run.shades.push({ k: n.shade, lv: 1 });
  if (n.relic) { const o = relicOpts(run, 1, n.relic)[0]; takeRelic(run, o.id); run.found = o.id; }
  run.hp = lim.wall(run); run.nudges = lim.nudges(run); run.curse = M(run, 'hexEach'); fillReels(run);
  return n.legend ? arrive(run, pick(run, LEGENDS)) : null;
}
function quickOpts(run) {
  const o = [{ t: 'coins', n: 38 + run.wave * 3 }];
  if (run.hp < lim.wall(run)) o.push({ t: 'fix', n: 6 });
  const f = pick(run, FAMS); o.push({ t: 'hero', f }); if (run.wave > 5) o.push({ t: 'hero', f: pick(run, FAMS) + pick(run, ['A2', 'B2']) });
  return o;
}
function makeOffer(run) {
  const n = 3 + M(run, 'choices');
  const k = run.lastKind;
  if (run.door === 'hollow') return { kind: 'relic', opts: relicOpts(run, n, 3) };
  if (k === 'boss' || k === 'elite') return { kind: 'relic', opts: relicOpts(run, n, 2) };
  if (run.wave % 2 === 0) return { kind: 'relic', opts: relicOpts(run, n - 1).concat([pick(run, quickOpts(run))]) };
  return { kind: 'deck', opts: [markOpt(run), ...deckOpts(run, n - 2), pick(run, quickOpts(run))] };
}
function reroll(run) {
  const c = lim.reroll(run);
  if (!run.offer || run.coins < c) return false;
  if (run.freeRerolls > 0) run.freeRerolls--; else { run.coins -= c; run.rerolls++; }
  if (run.offer.kind === 'heirloom') run.offer.opts = relicOpts(run, 3);
  else run.offer = makeOffer(run);
  return true;
}
function takeRelic(run, id) {
  const c = RELICS[id];
  const had = duos(run).length;
  run.relics.push(id); dirty(run);
  if (duos(run).length > had) emit(run, 'duo', 1, duos(run).find(d => d.a === id || d.b === id).id);
  if (RELICS[id].m.spot && run.spot == null) run.spot = ri(run, CELLS);
  for (const k in c.add || {}) run.deck[k] += c.add[k];
  if (c.now && c.now.coins) run.coins += c.now.coins;
  if (c.now && c.now.wall) run.hp += c.now.wall;
  run.hp = Math.max(1, Math.min(run.hp, lim.wall(run)));
}
function choose(run, i) {
  if (run.phase !== 'reward' || !run.offer) return null;
  const o = run.offer.opts[i]; let placed = null;
  if (o) {
    if (o.t === 'relic') takeRelic(run, o.id);
    else if (o.t === 'omen') placed = takeOmen(run, o.id);
    else if (o.t === 'mark') run.marks[o.k] = (run.marks[o.k] || 0) + o.n;
    else if (o.t === 'add') for (const k in o.add) run.deck[k] = (run.deck[k] || 0) + o.add[k];
    else if (o.t === 'cut') run.deck[o.cut] = Math.max(0, run.deck[o.cut] - 3);
    else if (o.t === 'swap') { const n = Math.min(3, run.deck[o.from]); run.deck[o.from] -= n; run.deck[o.to] += n; }
    else if (o.t === 'coins') run.coins += o.n;
    else if (o.t === 'fix') run.hp = Math.min(lim.wall(run), run.hp + o.n);
    else if (o.t === 'hero') placed = arrive(run, o.f);
  }
  const kind = run.offer.kind;
  run.offer = null;
  if (kind === 'omen' && M(run, 'heirloom')) run.offer = { kind: 'heirloom', opts: relicOpts(run, 3) };
  else if (kind === 'omen' || kind === 'heirloom') run.phase = 'prep';
  else { run.door = null; if (run.wave > 3 && run.wave % 2 === 0 && waveKind(run) === 'wave') run.doors = rollDoors(run); else openWave(run); }
  return { o, placed };
}

// ---------- doors and events ----------
function rollDoors(run) {
  const w = { imps: 2, elite: 2, odd: 3, gym: 2, hollow: run.wave > 5 ? 1.4 : 0 }, out = ['quiet'];
  if (run.tales.length >= Object.keys(EVENTS).length) delete w.odd;
  while (out.length < 3) { const k = weighted(run, w); delete w[k]; out.push(k); }
  return out;
}
const units = run => [...run.board, ...run.bench].filter(Boolean);
const strength = u => FORMS[u.f].mul * (1 + .13 * u.lv) + u.xp * .05;
const weakest = us => us.length ? us.reduce((a, b) => strength(b) < strength(a) ? b : a) : null;
// Merges given for free: a hero with 2 stars moves up by itself, one with 1 star waits for the player to choose.
function grow(run, u, n) { gain(run, u, n); if (FORMS[u.f].star === 2 && evoReady(u)) evolve(run, u, 0); }
function levelUp(run, n) { while (n-- > 0) gainXp(run, xpNeed(run.hunter.lv) - run.hunter.xp); if (run.picks && !run.skillOpts) run.skillOpts = skillOpts(run); }
// Walk through a door. A strange door leads to an event first.
function enter(run, i) {
  const k = run.doors && run.doors[i]; if (!k) return null;
  run.doors = null; run.door = k; emit(run, 'door');
  if (k === 'quiet') run.hp = Math.min(lim.wall(run), run.hp + 3);
  if (k === 'gym') { const u = weakest(run.board.filter(Boolean)); if (u) grow(run, u, 2); levelUp(run, 1); }
  if (k === 'hollow') run.next.hex = (run.next.hex || 0) + 2;
  if (k === 'odd') { const pool = Object.keys(EVENTS).filter(e => !run.tales.includes(e)); run.tale = pick(run, pool); run.tales.push(run.tale); return k; }
  openWave(run); return k;
}
const canAnswer = (run, o) => run.coins >= (o.cost || 0) && !(o.need === 'two' && units(run).length < 2);
// Answer an event. Returns what happened, in words the page can show.
function answer(run, i) {
  const E = run.tale && EVENTS[run.tale], o = E && E.o[i]; if (!o || !canAnswer(run, o)) return null;
  run.coins -= o.cost || 0;
  const ok = !o.p || rnd(run) < o.p, r = { ok, text: ok ? o.s : o.no, got: effect(run, ok ? o.fx : o.bad || {}) };
  run.tale = null; emit(run, 'tale'); openWave(run); return r;
}
function effect(run, x) {
  const got = [], us = () => units(run);
  if (x.lose) { const u = weakest(us()); for (const z of ['board', 'bench']) { const k = run[z].indexOf(u); if (k >= 0) run[z][k] = null; } got.push(FORMS[u.f].name + ' left'); }
  if (x.hp) { const a = run.hp; run.hp = Math.max(1, Math.min(lim.wall(run), run.hp + x.hp)); got.push((run.hp >= a ? '+' : '') + (run.hp - a) + ' barrier health'); }
  if (x.coins) { const a = run.coins; run.coins = Math.max(0, a + x.coins); got.push((x.coins > 0 ? '+' : '') + (run.coins - a) + ' coins'); }
  if (x.lv) { levelUp(run, x.lv); got.push('Hunter level ' + run.hunter.lv); }
  if (x.relic) { const o = relicOpts(run, 1, x.relic)[0]; if (o) { takeRelic(run, o.id); got.push(RELICS[o.id].name + ': ' + RELICS[o.id].desc); } }
  if (x.pw) { run.pw = 100; got.push('Partner power ready'); }
  if (x.ult) { run.ult = 100; got.push('Overdrive ready'); }
  if (x.shade) { const own = run.shades.find(s => s.k === x.shade); if (own) own.lv++; else if (run.shades.length < lim.shades(run)) run.shades.push({ k: x.shade, lv: 1 }); else run.shades.reduce((a, b) => b.lv < a.lv ? b : a).lv++; got.push(own || run.shades.some(s => s.k === x.shade) ? MONS[x.shade].name + ' joins your shades' : 'Your weakest shade gained a level'); }
  if (x.shades) { for (const s of run.shades) s.lv++; got.push(run.shades.length ? 'Shades +1 level' : 'You have no shades yet'); }
  if (x.mergeAll) { for (const u of us()) grow(run, u, x.mergeAll); got.push(`Every hero +${x.mergeAll} merge${x.mergeAll > 1 ? 's' : ''}`); }
  for (const k of ['hero', 'hero2']) if (x[k]) { const f = x[k] === 'legend' ? pick(run, LEGENDS) : x[k] === 'any' ? pick(run, FAMS) : x[k] === 'archer2' ? 'archer' + pick(run, ['A2', 'B2']) : x[k]; arrive(run, f); got.push(FORMS[f].name + ' joins you'); }
  if (x.trim) { const s = FAMS.filter(f => run.deck[f] > 0).sort((a, b) => run.deck[a] - run.deck[b])[0]; if (s && FAMS.filter(f => run.deck[f]).length > 2) { run.deck[s] = Math.max(0, run.deck[s] - 3); got.push('Fewer ' + FAM[s].name + ' runes'); } }
  if (x.wild) { run.deck.wild += x.wild; got.push(`+${x.wild} wild rune`); }
  if (x.reroll) { run.freeRerolls += x.reroll; got.push(`${x.reroll} free reroll${x.reroll > 1 ? 's' : ''}`); }
  if (x.hex) got.push(`${x.hex} curse${x.hex > 1 ? 's' : ''} next wave`); if (x.nudge) got.push(`+${x.nudge} nudges next wave`); if (x.cheap) got.push('Cheaper spins next wave');
  for (const k of ['hex', 'nudge', 'cheap']) if (x[k]) run.next[k] = (run.next[k] || 0) + x[k];
  return got;
}
// About two normal waves in three have a twist, and never the same one twice in a row.
function rollTwist(run) {
  if (waveKind(run) !== 'wave' || run.wave < 2 || rnd(run) > (M(run, 'allTwist') ? 1 : .68)) return null;
  const w = {}; for (const k in TWISTS) if (k !== run.twist && k !== run.lastTwist && !(run.wave < 4 && ['fog', 'giants', 'shields'].includes(k))) w[k] = TWISTS[k].w;
  return run.lastTwist = weighted(run, w);
}
function openWave(run) {
  const nx = run.next; run.next = nx.cheap ? { cheap: nx.cheap } : {}; run.phase = 'prep';
  run.spins = 0; run.firstLine = false; run.nudges = lim.nudges(run) + (nx.nudge || 0); run.prr = 0; run.curse = (nx.hex || 0) + M(run, 'hexEach'); run.rerolls = 0; run.cold = null; run.heat = 0; run.rush = 0; run.rushN = 0;
  run.twist = rollTwist(run); if (M(run, 'spot')) run.spot = ri(run, CELLS);
  if (!run.order || run.order.done) newOrder(run);
  fillReels(run);
}

// Called when the battle reports a result.
function endWave(run, r) {
  run.lastKind = waveKind(run); run.next = {};
  if (!r.win) { run.over = { win: false }; run.phase = 'over'; return finish(run); }
  const m = mods(run);
  if (r.win) emit(run, 'wave');
  if (r.lost === 0) { emit(run, 'clean'); run.stats.cleanRow++; if (run.stats.cleanRow >= 5) emit(run, 'clean5'); } else run.stats.cleanRow = 0;
  if (r.ko === 0 && fielded(run)) emit(run, 'allup');
  if (run.lastKind === 'boss') run.stats.bossKills++;
  run.raise = run.lastKind !== 'wave' && run.fallen.length ? run.fallen.slice(0, 3) : null; run.fallen = [];
  if (run.picks) run.skillOpts = skillOpts(run);
  const base = 38 + 4 * Math.min(run.wave, 20) + (run.lastKind === 'elite' ? 14 : run.lastKind === 'boss' ? 30 : 0) + (m.waveCoin || 0);
  const inter = Math.min(lim.interest(run), Math.floor(run.coins / 10));
  run.coins += base + inter;
  if (run.coins >= 120) emit(run, 'save120');
  if (run.coins >= 300) emit(run, 'rich');
  run.hp = Math.min(lim.wall(run), run.hp + (m.mend || 0));
  if (run.door === 'imps') run.coins += 40;
  run.pay = { base: base + (run.door === 'imps' ? 40 : 0), inter };
  if (!run.endless && run.wave >= waves(run)) { run.over = { win: true }; run.phase = 'over'; return finish(run); }
  // The fifth and tenth wave each bring one more place on the field.
  if (run.wave === 3 || run.wave === 8) run.table++;
  run.offer = makeOffer(run);
  run.wave++;
  run.phase = 'reward';
  return run.pay;
}

function finish(run) {
  const D = DIFFS[run.diff], win = run.over.win, w = win ? run.wave : run.wave - 1;
  let s = w * 1.5 * D.gems * (1 + run.stage * .15) + run.stats.bossKills * 4 + run.stats.orders;
  if (win) s += 8 * D.gems;
  s *= 1 + .12 * (run.depth || 0);
  if (run.daily) s *= 1.3;
  run.over.gems = Math.max(1, Math.round(s));
  run.over.score = w * 100 * (run.diff + 1 + (run.depth || 0) * .25) + run.stats.kills * 5 + run.stats.lines * 10 + Math.max(0, run.hp) * 20 + run.stats.fused * 50 + run.stats.orders * 40 + (win ? 500 : 0);
  run.over.waves = w;
  return run.over;
}

const wavePower = run => STAGES[run.stage].pow * (run.daily ? 1.1 : DIFFS[run.diff].hp);

MM.core = { LINES, lines, duos, blood, canNudge, rushUp, relicOpts, omenOpts, luckOf, givePower, outcome, rerollCost, rerollPower, EVO, LV, GIFT, BENCH, CELLS, rnd, ri, pick, weighted, hash, emit, mods, M, dirty, lim, newRun, waves, waveKind, wins, spin, canSpin,
  nudge, toggleHold, giftReady, giftChoices, takeGift, arrive, newUnit, fielded, sell, sellValue, move, combo, feed, feedValue, fuse, evolve, evoReady, evoOptions, need, bondOf, bonds,
  stats, power, choose, reroll, endWave, openWave, wavePower, takeRelic, makeOffer, isTank, isMelee, at, fillReels,
  xpNeed, charge, gainXp, hunterStats, shadeStats, skillOpts, takeSkill, takeShade, palCharge, enter, answer, canAnswer, rollDoors, units };
})();
