// Run logic: the road, reels, heroes, merging and fusing, you, ghost soldiers, rewards.
// No DOM here, so the test bots and the page use the same rules.
(() => {
const MM = globalThis.MM;
const { FAMS, SYMS, FAM, KINGS, KING_AT, GENS, RAR, OATHS, FEATS, STARTERS, PLUSK, FORMS, MYTH, MYTHS, mythOf, DECK, SKILLS, RELICS, MONS, STAGES, DIFFS, ORDERS, UPS, DAILY, PALS, NODES, EVENTS, LUCK, POWERS, NEWR, DUOS, MARKS, OMENS, TWISTS, DEPTHS } = MM;

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]], VEES = [[0,4,2],[6,4,8]], ELLS = [[0,6,8],[2,8,6]];
const lines = run => [...LINES, ...(run && M(run, 'rails') ? VEES : []), ...(run && M(run, 'corners') ? ELLS : [])];
// Merges to the next star. Two of the same always make 2 stars. The third star is the hard one, and the rarer the hero the longer it takes.
const THIRD = { R: 8, SR: 9, SSR: 10, UR: 12 };
const LV = 3, LVUP = .5;           // merges for the first level after that, and how many more each level costs
const GIFT = 4;                     // spins without a line before the gift serves
const BENCH = 5, CELLS = 8, SHADES = 5;
const xpNeed = lv => 4 + lv;        // you: about one level a fight
const COLS = 4, LVK = .02;          // width of the map, and what one training level adds to a hero
const cap = u => FORMS[u.f].star > 3 ? 6 : 4; // how many powers fit on a hero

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
  for (const u of UPS) if (run.ups[u.id]) add(u.m, run.ups[u.id]);
  for (const c of run.relics) add(RELICS[c].m);
  for (const d of duos(run)) add(d.m);
  if (run.omen) add(OMENS[run.omen].m);
  for (let i = 0; i < (run.depth || 0); i++) { add(DEPTHS[i].m); }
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
    // Later acts bring stronger heroes, so their spins cost more.
    return Math.max(3, Math.round((10 + 4 * (run.spins - M(run, 'free'))) * (1 + .4 * Math.min(6, run.act))) - M(run, 'spinDisc') - (run.next.cheap || 0));
  },
  // Kills needed for a free spin in the middle of a fight.
  rush: run => Math.max(3, Math.round((4 + lvl(run) * .28) / (1 + M(run, 'rush')))),
  reroll: run => run.freeRerolls > 0 ? 0 : 12 + 8 * run.rerolls,
};

// ---------- run ----------
function newRun(o) {
  const run = {
    v: 1, rs: hash(o.seed ?? Math.random()), seed: o.seed ?? null,
    stage: o.stage || 0, diff: o.diff || 0, endless: !!o.endless, act: 0, map: null, node: null, path: [], fights: 0, camp: null, shop: null, joined: null, beat: [], fused: [], lvl: { ...(o.lvl || {}) }, trial: o.trial || 0,
    daily: o.daily || null, ups: { ...(o.ups || {}) },
    wave: 1, phase: 'prep', coins: 0, hp: 0, table: 0,
    deck: { ...DECK }, team: { ...(o.team || Object.fromEntries(STARTERS.map(g => [GENS[g].fam, g]))) }, plus: { ...(o.plus || {}) }, feat: o.feat ?? 99, sworn: [], curse: 0, grid: null, peek: null, used: [], held: [],
    spins: 0, nudges: 0, dry: 0, firstLine: false,
    board: Array(CELLS).fill(null), bench: Array(BENCH).fill(null), uid: 1,
    relics: [], hunter: { lv: 1, xp: 0, skills: {} }, rank: o.rank || 0, picks: 0, skillOpts: null, shades: [], fallen: [], raise: null, ult: 0,
    pal: o.pal || null, plv: o.plv || 0, pw: 0, hot: 0, cold: null, gratis: false, tale: null, tales: [], next: {},
    omen: null, twist: null, marks: {}, mk: Array(9).fill(null), pmk: [null, null, null], rush: 0, rushN: 0, heat: 0, depth: o.depth || 0, known: o.known ?? NEWR.length, spot: null, unl: 0, prr: 0,
    rate: o.rate ?? 45, got: { silver: 0, scr: 0 }, offer: null, rerolls: 0, freeRerolls: 0, order: null, orderIdx: -1,
    stats: { spins: 0, lines: 0, kills: 0, fed: 0, uses: 0, orders: 0, best: 0, dmg: {}, bossKills: 0, cleanRow: 0, maxField: 0, stolen: 0 },
    ev: [], over: null,
  };
  run.coins = 62 + M(run, 'startCoin');
  run.deck.wild += M(run, 'startWild');
  run.hp = lim.wall(run);
  run.freeRerolls = M(run, 'rerolls');
  run.nudges = lim.nudges(run);
  // The gift starts full, so a run never opens with nothing to serve.
  run.dry = lim.gift(run);
  fillReels(run);
  newOrder(run);
  // The leader of the team is on the field from the start.
  if (o.lead && FORMS[o.lead]) { arrive(run, o.lead); run.ev = []; }
  if (o.omens && has(run, 'omens')) { run.offer = { kind: 'omen', opts: omenOpts(run) }; run.phase = 'reward'; }
  else if (M(run, 'heirloom')) { run.offer = { kind: 'heirloom', opts: relicOpts(run, 3) }; run.phase = 'reward'; }
  if (run.trial) { run.phase = 'prep'; return run; }
  run.map = drawMap(run); if (!run.offer) toRoad(run);
  // The very first journey starts with a battle, so nobody has to read a map before the first spin.
  if (run.feat === 0 && run.phase === 'road') walk(run, nextCols(run)[0]);
  return run;
}
// ---------- the road ----------
// A journey is made of acts, an act of `rows` steps and a general at the end. The first campaign is shorter on Normal.
const acts = run => run.endless ? Infinity : run.daily || run.stage === 0 && run.diff === 0 ? 2 : DIFFS[run.diff].acts;
const rows = run => run.rows || (run.daily || run.stage === 0 && run.diff === 0 ? 7 : DIFFS[run.diff].rows);
const waves = run => acts(run) * (rows(run) + 1);
const lastAct = run => run.act >= acts(run) - 1;
// How tough enemies are: it follows the steps walked, not the battles fought, so the long way round is worth it.
const lvl = run => run.trial ? run.trial : 1 + (run.wave - 1) * .62;
// Danger: one number for how strong enemies are, the same everywhere. Every step adds 1, a new act, a later campaign, a harder mode and
// some Trials add a fixed amount, and so do elites. The battle turns it into health and damage with one steady curve.
const CLIMB = { act: 5, stage: 1, elite: 2, boss: 0, daily: 2 };
const danger = (run, k = run.node?.k, wave = run.wave, act = run.act) => wave + act * CLIMB.act + run.stage * CLIMB.stage + (run.daily ? CLIMB.daily : DIFFS[run.diff].danger) + M(run, 'danger') + (CLIMB[k] && (k === 'elite' || k === 'boss') ? CLIMB[k] : 0);
// The first and the last Danger of a journey, before it starts.
const dangers = o => { const add = o.stage * CLIMB.stage + DIFFS[o.diff].danger + DEPTHS.slice(0, o.depth || 0).reduce((a, d) => a + (d.m.danger || 0), 0); return [1 + add, waves(o) + (acts(o) - 1) * CLIMB.act + add]; };
const waveKind = run => run.node?.k === 'boss' ? 'boss' : run.node?.k === 'elite' ? 'elite' : 'wave';
const bossOf = run => { const S = STAGES[(run.stage + Math.floor(run.act / 3)) % STAGES.length]; return (run.endless ? run.act % 3 === 2 : lastAct(run)) ? S.boss : 'x_' + S.mid[Math.min(1, run.act % 3)]; };
// Four walkers cross the act from bottom to top and never cross each other's road. Where they step, a place appears.
function drawMap(run) {
  const R = rows(run), g = Array.from({ length: R }, () => Array(COLS).fill(null)), cross = Array.from({ length: R }, () => new Set());
  for (let w = 0; w < 4; w++) {
    let c = w < COLS ? [1, 2, 0, 3][w] : ri(run, COLS);
    for (let r = 0; r < R; r++) {
      const N = g[r][c] ??= { k: 'fight', to: [] };
      if (r === R - 1) { N.to = [0]; break; }
      const o = [c - 1, c, c, c + 1].filter(x => x >= 0 && x < COLS && !(x !== c && cross[r].has(x + '>' + c))), n = pick(run, o);
      if (!N.to.includes(n)) N.to.push(n); N.to.sort(); cross[r].add(c + '>' + n); c = n;
    }
  }
  const mid = Math.floor(R / 2), from = (r, c) => r ? g[r - 1].filter(N => N && N.to.includes(c)).map(N => N.k) : [], flat = (a, b) => g.slice(a, b).flatMap((row, r) => row.map((N, c) => N && [r + a, c, N]).filter(Boolean));
  for (const [r, c, N] of flat(1, R)) {
    if (r === R - 1) { N.k = 'camp'; continue; } if (r === mid) { N.k = 'chest'; continue; }
    const w = {}, near = from(r, c); for (const k in NODES) if (NODES[k].w && (k === 'fight' || k === 'event' || r > 1 && !near.includes(k)) && !(k === 'camp' && r === R - 2)) w[k] = NODES[k].w * (k === 'event' && near.includes(k) ? .4 : 1);
    N.k = weighted(run, w);
  }
  // Every act has at least one merchant, one elite and one encounter somewhere on it.
  for (const k of ['shop', 'elite', 'event']) if (!g.some(row => row.some(N => N?.k === k))) { const o = flat(k === 'event' ? 1 : 2, R - 1).filter(([r, , N]) => r !== mid && N.k === 'fight'); if (o.length) pick(run, o)[2].k = k; }
  return [...g, [{ k: 'boss', to: [] }]];
}
// Columns that can be reached from here.
const nextCols = run => run.node ? run.map[run.node.r][run.node.c].to : run.map[0].map((N, c) => N ? c : -1).filter(c => c >= 0);
// Every stop makes spins cheap again and brings the nudges back.
function fresh(run) { run.spins = 0; run.nudges = lim.nudges(run); }
function toRoad(run) { fresh(run); run.phase = 'road'; run.offer = null; run.tale = null; run.camp = null; run.shop = null; }
// Step to a place on the map.
function walk(run, c) {
  if (run.phase !== 'road' || !nextCols(run).includes(c)) return null;
  const r = run.node ? run.node.r + 1 : 0, k = run.map[r][c].k; run.node = { r, c, k }; run.path.push(c); run.wave = run.act * (rows(run) + 1) + r + 1; run.joined = null; run.rerolls = 0; emit(run, 'step');
  if (NODES[k].w === 0 && k === 'chest') { run.phase = 'reward'; const n = 12 + Math.round(lvl(run) * 3); run.coins += n; run.found = null; run.offer = { kind: 'chest', coins: n, opts: orCoins(run, relicOpts(run, 2, 2)) }; }
  else if (k === 'event') { run.phase = 'reward'; let pool = Object.keys(EVENTS).filter(e => !run.tales.includes(e)); if (!pool.length) { run.tales = []; pool = Object.keys(EVENTS); } run.tale = pick(run, pool); run.tales.push(run.tale); emit(run, 'door'); }
  else if (k === 'camp') { run.phase = 'reward'; run.camp = { pts: [2, 3, 4][Math.min(2, run.act)] }; }
  else if (k === 'shop') { run.phase = 'reward'; run.shop = stock(run); }
  else openWave(run);
  return k;
}
// The camp offers one thing: repair, train a hero, or teach a hero a power.
function rest(run, what, p) {
  if (!run.camp) return null; let res;
  if (what === 'fix') { const a = run.hp; run.hp = Math.min(lim.wall(run), run.hp + Math.ceil(lim.wall(run) * .4)); res = { hp: run.hp - a }; }
  else { const u = p && at(run, p); if (!u) return null;
    if (what === 'train') res = { u, up: gain(run, u, run.camp.pts), pts: run.camp.pts };
    else if (what === 'teach') { const k = u.pw.length < cap(u) ? givePower(run, u) : null; if (!k) return null; res = { u, k }; } else return null; }
  emit(run, 'camp'); toRoad(run); return res;
}
// ---------- the merchant ----------
const PRICE = { 1: 55, 2: 90, 3: 150 };
function stock(run) {
  const more = 1 + .12 * run.act, items = relicOpts(run, 3).map(o => ({ ...o, c: Math.round(PRICE[RELICS[o.id].r] * more) }));
  const s = Math.min(2, 1 + run.act); for (let i = 0; i < 2; i++) items.push({ t: 'hero', f: formOf(run, pick(run, FAMS), s), c: [35, 80][s - 1] });
  items.push({ ...markOpt(run), c: 45 }, { t: 'fix', n: 6, c: 30 });
  const small = FAMS.filter(f => run.deck[f] > 0).sort((a, b) => run.deck[a] - run.deck[b])[0]; if (small && FAMS.filter(f => run.deck[f] > 0).length > 2) items.push({ t: 'cut', cut: small, c: 50 });
  return { items };
}
function buy(run, i) { const o = run.shop?.items[i]; if (!o || o.sold || run.coins < o.c || o.t === 'fix' && run.hp >= lim.wall(run)) return null; run.coins -= o.c; o.sold = true; emit(run, 'buy'); return { o, placed: take(run, o) }; }
const leave = run => { if (!run.shop) return false; toRoad(run); return true; };
// Rules that have been introduced so far.
const has = (run, id) => run.feat >= FEATS.find(f => f.id === id).at;
// The form a rune stands for: the team's hero of that class, with that many stars.
const formOf = (run, fam, star = 1) => run.team[fam] + (star > 1 ? Math.min(3, star) : '');
// More heroes arrive with 2 stars as the journey goes on: one in four in act 2, half in act 3. Nobody ever arrives with 3: that star is made.
const drawn = (run, fam, more = 0) => { const x = rnd(run); return formOf(run, fam, Math.min(2, 1 + more + M(run, 'starUp') + (x < Math.min(.75, run.act * .25) ? 1 : 0))); };
// Guests come from outside the team when they can.
const guest = run => { const all = MM.byRar('UR'), away = all.filter(g => run.team[GENS[g].fam] !== g); return pick(run, away.length ? away : all) + 2; };
function newOrder(run) {
  if (!has(run, 'quests')) return;
  const pool = ORDERS.filter((o, i) => i !== run.orderIdx && (!o.hard || run.fights > 2));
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
  // Never open a fight on a line that was not paid for.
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

// With the Blood Lever a spin can be paid from the wall when the coins are gone.
const blood = run => run.coins < lim.spin(run) && !!M(run, 'blood') && run.hp > 2;
// Spinning is open on the road too, so there is always time to build the army before moving on.
const OPEN = ['road', 'prep', 'battle'], canSpin = run => OPEN.includes(run.phase) && (run.coins >= lim.spin(run) || blood(run));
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
  if (!canNudge(run) || !OPEN.includes(run.phase)) return null;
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
    res.coins += n * (M(run, 'lineCoin') + (run.twist === 'lucky' ? 12 : 0)) + (n >= 2 ? Math.min(18, 6 * (n - 1)) : 0);
    const starred = n >= 3 || (M(run, 'fifth') && how.spun && run.spins % 5 === 0);
    lines.forEach((l, i) => {
      // Marks pay once per line they are part of.
      const mk = l.cells.map(c => run.mk[c]); l.cells.forEach(c => { if (run.mk[c] && MARKS[run.mk[c]] && !MARKS[run.mk[c]].stay) res.marks.push([c, run.mk[c]]); });
      for (const k of mk) { if (k === 'gild') res.coins += 10; if (k === 'spark') { charge(run, 25); res.sparks += 2; } if (k === 'mend') { run.hp = Math.min(lim.wall(run), run.hp + 1); } if (k === 'clover') { run.gratis = true; res.free = true; } }
      if (l.sym === 'coin') { res.coins += 34 * (1 + M(run, 'coinMul')); return; }
      const two = mk.includes('star') || starred && (n < 3 || i === 0) || rnd(run) < M(run, 'star2');
      const call = () => res.heroes.push(l.sym === 'legend' ? guest(run) : drawn(run, l.sym, two ? 1 : 0));
      call(); if (mk.includes('echo')) call();
      if (l.sym !== 'legend' && rnd(run) < M(run, 'double')) res.heroes.push(drawn(run, l.sym));
      if (!run.firstLine && M(run, 'firstExtra') && l.sym !== 'legend') res.heroes.push(drawn(run, l.sym));
      run.firstLine = true;
    });
    if (n >= 3 && M(run, 'crown') || n >= 6) res.heroes.push(guest(run));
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
  return arrive(run, drawn(run, fam));
}

// ---------- heroes ----------
const newUnit = (run, f) => ({ id: run.uid++, f, xp: 0, lv: 0, mass: [1, 2, 2 + (THIRD[GENS[FORMS[f].gen].rar] || 0), 12][FORMS[f].star - 1], pw: [] });
const fielded = run => run.board.filter(Boolean).length;
const body = f => FORMS[f].base || FAM[FORMS[f].fam];
const isTank = f => !!(FORMS[f].taunt || FAM[FORMS[f].fam].taunt && !FORMS[f].base);
const isMelee = f => body(f).rng < 115;

function arrive(run, f) {
  const u = newUnit(run, f);
  if (FORMS[f].star < 4 && run.team[FORMS[f].fam] !== FORMS[f].gen) emit(run, 'legend', 1, FORMS[f].gen);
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
  // No room at all: it stacks onto the strongest hero of its class, for half of what a merge by choice gives, and is only sold when there is none.
  let to = null, best = -1; for (const z of ['board', 'bench']) run[z].forEach((v, i) => { if (v && canMerge(v, u) && rank(v, z) > best) { best = rank(v, z); to = { z, i }; } });
  if (to) { run.bench.push(u); const r = feed(run, { z: 'bench', i: run.bench.length - 1 }, to, .5); run.bench.length = BENCH; if (r) return { u, at: to, into: r }; }
  const v = sellValue(u); run.coins += v;
  return { u, sold: v };
}
const sellValue = u => 4 + 2 * Math.round(Math.sqrt(Math.max(1, u.mass)) * 1.5);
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

// Heroes merge with their own class. A guest grows with the team's hero of the same class, a fused hero with both of its classes.
const famsOf = f => FORMS[f].fam2 ? [FORMS[f].fam, FORMS[f].fam2] : [FORMS[f].fam];
const canMerge = (a, b) => FORMS[b.f].star > 3 ? a.f === b.f : famsOf(a.f).includes(FORMS[b.f].fam);
const feedValue = (eater, food) => canMerge(eater, food) ? food.mass : 0;
// Two heroes with 3 stars and different classes become one new hero. Nothing is lost: levels add up, powers stay, and
// the new hero still counts as both of them for kingdoms and oaths.
const canFuse = (a, b) => !!a && !!b && FORMS[a.f].star === 3 && FORMS[b.f].star === 3 && FORMS[a.f].fam !== FORMS[b.f].fam;
const fuseInto = (a, b) => canFuse(a, b) ? mythOf(FORMS[a.f].fam, FORMS[b.f].fam) : null;
// The first fusion of a journey is free. After that the toad wants coins for the fire, more every time.
const fuseCost = run => { const n = run.stats.fused || 0; return 40 * n + 40 * n * n; };
const fusePairs = run => { const l = units(run).filter(u => FORMS[u.f].star === 3), out = []; l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (canFuse(a, b)) out.push([a, b]); })); return out; };
function fuse(run, a, b) {
  const x = at(run, a), y = at(run, b), id = fuseInto(x, y); if (!id || a.z === b.z && a.i === b.i || run.coins < fuseCost(run)) return null;
  run.coins -= fuseCost(run);
  const u = newUnit(run, id); u.lv = x.lv + y.lv; u.mass = x.mass + y.mass; u.xp = 0; u.pw = [...new Set([...y.pw, ...x.pw])].slice(0, 6);
  u.par = [FORMS[x.f].gen, FORMS[y.f].gen]; u.plus = Math.max(run.plus[u.par[0]] || 0, run.plus[u.par[1]] || 0) + (run.plus[id] || 0);
  // It takes the better place of the two: a place on the field if either had one.
  const to = b.z === 'board' ? b : a.z === 'board' ? a : b; run[a.z][a.i] = null; run[b.z][b.i] = null; run[to.z][to.i] = u;
  givePower(run, u); if (!run.fused.includes(id)) run.fused.push(id); emit(run, 'fuse', 1, id); run.stats.fused = (run.stats.fused || 0) + 1; checkBond(run);
  return { u, id, at: to };
}
const need = (u, star = FORMS[u.f].star, lv = u.lv) => star === 1 ? 1 : star === 2 ? THIRD[GENS[FORMS[u.f].gen].rar] : LV + Math.floor(lv * LVUP);
// A random power, up to four on one hero and six on a fused one. The page reads the event to show the roll.
function givePower(run, u) {
  if (u.pw.length >= cap(u)) return null;
  const k = pick(run, Object.keys(POWERS).filter(k => !u.pw.includes(k) && !(k === 'blast' && isMelee(u.f) && FORMS[u.f].splash)));
  u.pw.push(k); emit(run, 'power', 1, { id: u.id, k }); if (u.pw.length >= 3) emit(run, 'power3'); return k;
}
// Swaps one power for another random one. Each try in a fight costs more.
const rerollCost = run => 12 + 8 * (run.prr || 0);
function rerollPower(run, p, i) {
  const u = at(run, p), c = rerollCost(run); if (!u || !u.pw?.[i] || run.coins < c) return null;
  const old = u.pw[i], pool = Object.keys(POWERS).filter(k => !u.pw.includes(k)); run.coins -= c; run.prr = (run.prr || 0) + 1;
  u.pw[i] = pick(run, pool); emit(run, 'power', 1, { id: u.id, k: u.pw[i], old }); return u.pw[i];
}
// What a plain merge would do, before luck. The page shows this while a hero is held over another.
function outcome(eater, food, bonus = 0) {
  const pts = feedValue(eater, food) + bonus, n = need(eater), to = eater.xp + pts, star = FORMS[eater.f].star;
  if (star < 3) return { pts, n, to, up: to >= n ? 'star' : null, star: star + 1 };
  let lv = 0; for (let x = to; x >= need(eater, star, eater.lv + lv); lv++) x -= need(eater, star, eater.lv + lv); return { pts, n, to, up: !lv ? null : Math.floor((eater.lv + lv) / 2) > Math.floor(eater.lv / 2) && eater.pw.length < cap(eater) ? 'power' : 'level' };
}
// How a merge turned out. `run.unl` counts plain merges since the last lucky one.
const luckOf = run => Math.min(.75, LUCK.great + LUCK.perfect + LUCK.wonder + (run.unl || 0) * LUCK.pity);
function rollMerge(run) {
  const p = luckOf(run), x = rnd(run); if (x >= p) { run.unl = (run.unl || 0) + 1; return null; }
  run.unl = 0; const y = x / p, all = LUCK.great + LUCK.perfect + LUCK.wonder;
  return y < LUCK.wonder / all ? 'wonder' : y < (LUCK.wonder + LUCK.perfect) / all ? 'perfect' : 'great';
}
// Points turn into stars first, then into levels. Three stars and every second level bring a random power.
function gain(run, u, pts) {
  u.xp += pts; u.mass += pts; const from = FORMS[u.f].star;
  while (u.xp >= need(u)) {
    u.xp -= need(u); const F = FORMS[u.f];
    if (F.star < 3) { u.f = F.gen + (F.star + 1); emit(run, 'star' + (F.star + 1), 1, u.id); if (F.star === 2) givePower(run, u); }
    else { u.lv++; if (u.lv >= 5) emit(run, 'lv5'); if (u.lv % 2 === 0) givePower(run, u); }
  }
  return FORMS[u.f].star - from;
}
// How many points are still missing for the next star or level once `pts` have been added.
function toNext(u, pts) { let star = FORMS[u.f].star, xp = u.xp + pts, n = need(u); while (xp >= n) { xp -= n; n = need(u, ++star); } return n - xp; }
function feed(run, a, b, part = 1) {
  const food = at(run, a), eater = at(run, b);
  if (!food || !eater || food === eater || !canMerge(eater, food)) return null;
  const luck = rollMerge(run), base = (feedValue(eater, food) + M(run, 'mergeUp')) * part, pts = base * (luck === 'great' ? 2 : luck ? 3 : 1);
  run[a.z][a.i] = null;
  for (const k of food.pw) if (eater.pw.length < cap(eater) && !eater.pw.includes(k)) eater.pw.push(k);
  const up = gain(run, eater, pts); if (luck === 'wonder') { givePower(run, eater); emit(run, 'wonder'); }
  run.stats.fed++; emit(run, 'feed'); if (M(run, 'bell')) rushUp(run, M(run, 'bell'));
  checkBond(run);
  return { pts, luck, eater, up };
}

// ---------- kingdoms and oaths ----------
// A fused hero brings the two heroes it was made of.
const onField = run => new Set(run.board.filter(Boolean).flatMap(u => [FORMS[u.f].gen, ...(u.par || [])]));
function kings(run) {
  const n = {}, r = {}; for (const g of onField(run)) n[GENS[g].king] = (n[GENS[g].king] || 0) + 1;
  for (const k in KINGS) r[k] = { n: n[k] || 0, tier: KING_AT.filter(a => (n[k] || 0) >= a).length };
  return r;
}
const oaths = run => { const on = onField(run); return OATHS.filter(o => o.who.every(g => on.has(g))); };
function checkBond(run) {
  const f = kings(run); for (const k in f) if (f[k].tier === 2) { emit(run, 'bond4'); break; }
  for (const o of oaths(run)) if (!run.sworn.includes(o.id)) { run.sworn.push(o.id); emit(run, 'oath', 1, o.id); }
}

// Kills charge a free spin. At most three wait at a time.
function rushUp(run, n) { run.rush += n; while (run.rush >= lim.rush(run)) { if (run.rushN >= 3) { run.rush = lim.rush(run); break; } run.rush -= lim.rush(run); run.rushN++; emit(run, 'rush'); } }

// What rarity adds. A fused hero takes after the two it was made of, so rare parents make a stronger one.
const rarK = (u, G = GENS[FORMS[u.f].gen]) => u.par ? 1.34 * (RAR[GENS[u.par[0]].rar].k + RAR[GENS[u.par[1]].rar].k) / 2 : RAR[G.rar].k;
// Final numbers for one hero in its place.
function stats(run, u, cell = 4) {
  const F = FORMS[u.f], G = GENS[F.gen], B = body(u.f), g = k => F[k] ?? B[k] ?? 0, fams = famsOf(u.f), each = k => fams.reduce((a, f) => a + M(run, k + f), 0);
  const drill = fams.reduce((a, f) => a + (run.lvl[f] || 1) - 1, 0) / fams.length, fp = F.star > 3 ? 1 + M(run, 'fusePow') : 1;
  const mul = F.mul * fp * rarK(u, G) * (1 + PLUSK * (u.plus ?? run.plus[F.gen] ?? 0)) * (1 + LVK * drill);
  const P = {}; for (const p of u.pw) for (const k in POWERS[p].m) P[k] = (P[k] || 0) + POWERS[p].m[k];
  const fl = kings(run), X = {}, more = 1 + M(run, 'bond');
  for (const k in KINGS) if (fl[k].tier) X[KINGS[k].key] = KINGS[k].v[fl[k].tier - 1] * more;
  for (const o of oaths(run)) for (const k in o.m) X[k] = (X[k] || 0) + o.m[k] * more;
  const front = cell < 4;
  let dmg = 1 + M(run, 'dmg') + (X.dmg || 0) + (P.dmg || 0) + each('fam_')
    + (F.star >= 3 ? M(run, 'star3') : 0) + (front ? 0 : M(run, 'backDmg'))
    + (M(run, 'solo') && fielded(run) <= 4 ? M(run, 'solo') : 0)
    + Math.min(.4, Math.floor(run.coins / 25) * M(run, 'hoard')) + run.deck.wild * M(run, 'wildDmg') + (run.heat || 0) + (run.spot === cell && M(run, 'spot') ? 1 : 0);
  const hp = 1 + M(run, 'hp') + (X.hp || 0) + (P.hp || 0) + each('famhp_') + (front ? M(run, 'frontHp') : 0);
  let aura = 0, auraD = 0, lead = 0;
  for (const o of run.board) if (o) { aura = Math.max(aura, FORMS[o.f].auraSpd || 0); if (o.pw.includes('leader')) lead = POWERS.leader.m.aura; auraD = Math.max(auraD, FORMS[o.f].auraDmg || 0); }
  dmg += auraD;
  const lv = 1 + .13 * u.lv + .0035 * u.lv * u.lv; // the longer a hero grows, the more one level is worth
  return {
    maxHp: Math.round(B.hp * mul * (F.hpMul || 1) * hp * lv),
    atk: B.atk * mul * (F.atkMul || 1) * dmg * lv,
    spd: B.spd * (F.spdMul || 1) * Math.max(.2, 1 + M(run, 'aspd') + (X.aspd || 0) + (P.aspd || 0) + aura + lead),
    rng: B.rng * (F.rngMul || 1) * (run.twist === 'fog' && B.rng > 110 ? .72 : 1),
    armor: Math.min(.75, 1 - (1 - g('armor')) * (1 - (X.armor || 0))),
    regen: (X.regen || 0) + M(run, 'regen'),
    leech: g('leech') + (P.leech || 0), crit: .05 + g('crit') + M(run, 'crit'), critDmg: 1.8 + M(run, 'critDmg'),
    thorns: g('thorns') + (P.thorns || 0), stun: g('stun'),
    shield: P.shield || 0, zap: g('zap') + (P.zap || 0), again: P.again || 0, midas: P.midas || 0, revive: g('revive') + M(run, 'revive'),
    shots: g('shots') || 1, pierce: g('pierce'), chain: g('chain'), splash: (g('splash') + (P.splash || 0) * (g('splash') ? .5 : 1)) * (1 + M(run, 'splash')),
    burn: (g('burn') + (P.burn || 0)) * (1 + M(run, 'burn')), slow: Math.min(.8, Math.max(g('slow'), P.slow || 0) * (1 + M(run, 'slowMul'))), freeze: g('freeze') + (P.freeze || 0),
    shatter: g('shatter'), vuln: g('vuln'), execute: Math.max(g('execute'), P.execute || 0), knock: g('knock'), taunt: g('taunt'),
    heal: g('heal') * (1 + M(run, 'heal')), healN: g('healN') || 1, over: g('over'), both: g('both'), shieldAll: g('shieldAll'),
  };
}
const power = (run, u, cell) => { const s = stats(run, u, cell), F = FORMS[u.f];
  return Math.round(s.atk * s.spd * (1 + .5 * (s.shots - 1) + s.pierce * .25 + s.chain * .25 + s.splash / 110 + s.burn * .5) * (1 + s.crit * .8) + s.maxHp / 14 + s.atk * s.spd * s.heal * .8 + (F.auraSpd || 0) * 60); };

// ---------- the toad helps ----------
// Everything a busy player can hand over: merging, placing the team and spending the coins. Fusing stays a choice.
const rank = (u, z) => FORMS[u.f].star * 100 + u.lv * 10 + u.xp + (z === 'board') * .5;
// The pairs worth merging: a hero below 3 stars and the strongest one of the same class. The weaker one is always used up.
// In a fight only heroes on the bench are used up, so nobody leaves the field.
function doubles(run, bench) {
  // Someone leaves the field for a merge only when that makes a star at once, or when somebody on the bench can step in.
  const extra = run.bench.filter(u => u && !(FORMS[u.f].star < 3 && [...run.board, ...run.bench].some(v => v && v !== u && canMerge(v, u)))).length, spare = extra > Math.max(0, lim.hands(run) - fielded(run));
  const out = []; for (const z of bench ? ['bench'] : ['bench', 'board']) run[z].forEach((u, i) => { if (!u || FORMS[u.f].star > 2 || z === 'board' && !spare && !run.board.some(v => v && v !== u && canMerge(v, u) && outcome(v, u).up === 'star')) return; const mine = rank(u, z); let best = null, bp = -1; for (const y of ['board', 'bench']) run[y].forEach((v, j) => { if (!v || v === u || !canMerge(v, u)) return; const p = rank(v, y); if (p < mine || p === mine && j > i) return; if (p > bp) { bp = p; best = { z: y, i: j }; } }); if (best) out.push([{ z, i }, best]); }); return out;
}
const isFront = u => isTank(u.f) || isMelee(u.f);
// How strong the team on the field is, with its kingdoms and oaths. Everyone should stand in their own row, behind at least one tank.
function worth(run) {
  let t = 0, tank = false; run.board.forEach((u, i) => { if (!u) return; if (isTank(u.f)) tank = true; t += power(run, u, i) * (isFront(u) === i < 4 ? 1 : .85); });
  return t * (tank ? 1 : .85) * (1 + .05 * kings(run).wei.tier);
}
// Seats a team: whoever stands in the right row stays there, the others take the best free place, strongest first.
function seat(run, list, was) {
  const b = Array(CELLS).fill(null), left = []; for (const u of list) { const i = was.indexOf(u); if (i >= 0 && isFront(u) === i < 4) b[i] = u; else left.push(u); }
  for (const u of left) { const F = [1, 2, 0, 3], K = [5, 6, 4, 7], c = (isFront(u) ? [...F, ...K] : [...K, ...F]).find(i => !b[i]); b[c] = u; }
  const s = run.spot; if (s != null && M(run, 'spot')) { const u = list.find(u => isFront(u) === s < 4), i = b.indexOf(u); if (u && i !== s) [b[s], b[i]] = [u, b[s]]; }
  return b;
}
// Puts the best team on the field. Returns whether that changed anything; `dry` only asks.
function arrange(run, dry) {
  const was = run.board, bench = run.bench, all = [...was, ...bench].filter(Boolean); if (!all.length) return false;
  const own = u => power(run, u, isFront(u) ? 1 : 5), by = new Map(all.map(u => [u, own(u)])), S = all.slice().sort((a, b) => by.get(b) - by.get(a)), base = worth(run);
  const score = l => { run.board = seat(run, l, was); return worth(run); };
  let n = Math.min(lim.hands(run), S.length), list = S.slice(0, n), top = score(list);
  for (let go = true, k = 0; go && k < 4; k++) { go = false; for (let i = 0; i < list.length; i++) for (const u of S) { if (list.includes(u)) continue; const l = list.slice(); l[i] = u; l.sort((a, b) => by.get(b) - by.get(a)); const v = score(l); if (v > top * 1.001) { top = v; list = l; go = true; } } }
  if (M(run, 'solo') && n > 4 && S.length - 4 <= BENCH) { const v = score(S.slice(0, 4)); if (v > top) { top = v; list = S.slice(0, 4); } }
  if (dry || top <= base * 1.02) { run.board = was; return top > base * 1.02; }
  run.board = seat(run, list, was); const out = S.filter(u => !list.includes(u)); run.bench = bench.map(u => out.includes(u) ? out.splice(out.indexOf(u), 1)[0] : null); for (const u of out) run.bench[run.bench.indexOf(null)] = u;
  checkBond(run); return true;
}
// In a fight nobody changes places. Heroes from the bench only step into empty ones.
function fillIn(run) {
  let n = 0; for (const u of run.bench.filter(Boolean).sort((a, b) => rank(b) - rank(a))) { if (fielded(run) >= lim.hands(run)) break; const F = [1, 2, 0, 3], K = [5, 6, 4, 7], c = (isFront(u) ? [...F, ...K] : [...K, ...F]).find(i => !run.board[i]); if (c == null) break; run.bench[run.bench.indexOf(u)] = null; run.board[c] = u; n++; }
  if (n) checkBond(run); return n > 0;
}
// Merges every double, then sets up the team. `merge` lets the page show each merge.
function tidy(run, merge = (a, b) => feed(run, a, b)) {
  const fight = run.phase === 'battle'; let n = 0, moved = false, d;
  // A change of places can open up another merge, so it goes round until there is nothing left to do.
  for (let k = 0; k < 6; k++) { const n0 = n; while (n < 40 && (d = doubles(run, fight)).length && merge(d[0][0], d[0][1])) n++; const m = fight ? fillIn(run) : arrange(run); moved ||= m; if (n === n0 && !m) break; }
  return { merged: n, moved };
}
const untidy = run => run.phase === 'battle' ? doubles(run, true).length > 0 : doubles(run).length > 0 || arrange(run, true);
// The one pair most worth holding: two of a kind that share a line whose third tile can still change.
function hint(run) {
  let near = [], top = 0; if (!run.spins || lim.holds(run) < 2 || run.held.length) return near; const g = run.grid;
  for (const l of lines(run)) for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const p = [l[a], l[b]], [x, y] = p.map(i => g[i]); if (p.some(i => run.used.includes(i) || g[i] === 'curse') || x !== y && x !== 'wild' && y !== 'wild') continue; const sc = 2 + (x === 'wild') * .5 + (y === 'wild') * .5 + (p.includes(4) ? .2 : 0) - (x === 'coin' || y === 'coin' ? .3 : 0) + (run.deck[x === 'wild' ? y : x] || 0) * .06; if (sc > top) { top = sc; near = p; } }
  return near;
}
// How many spins the coins in hand still buy at this stop, as each one costs a little more.
function spinsLeft(run) { const r = Object.create(run); let c = run.coins, n = 0; while (n < 99) { const p = lim.spin(r); if (p > c) break; c -= p; n++; r.spins++; r.gratis = false; } return n; }
// The free summon picked for you: a tank if there is none, then whoever is closest to the next star.
function bestGift(run) {
  const us = units(run); if (!us.some(u => isTank(u.f))) return 'guard';
  const l = us.filter(u => FORMS[u.f].star < 3).sort((a, b) => need(a) - a.xp - (need(b) - b.xp) || rank(b) - rank(a)); return l.length ? FORMS[l[0].f].fam : giftChoices(run)[0];
}
// Before each spin of an all-in: take the free summon if it is ready, and hold the pair a player would hold.
function allReady(run) { const g = giftReady(run) ? takeGift(run, bestGift(run)) : null; run.held = []; for (const i of hint(run)) toggleHold(run, i); return g; }

// ---------- you ----------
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
// A ghost soldier is as strong as the enemy it was, and keeps up with the road.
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
// Raise one of the enemies that fell. A ghost soldier you already have levels up; -1 strengthens all of them.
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
function treasures(run, n) { const pool = Object.keys(RELICS).filter(c => RELICS[c].r === 4 && !run.relics.includes(c)), out = []; while (out.length < n && pool.length) out.push({ t: 'relic', id: pool.splice(ri(run, pool.length), 1)[0] }); return out; }
function relicOpts(run, n, minR = 1) {
  const out = [];
  const locked = NEWR.slice(run.known), pool = Object.keys(RELICS).filter(c => RELICS[c].r < 4 && !run.relics.includes(c) && !locked.includes(c));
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
  const best = f => RAR[GENS[run.team[f]].rar].k + (run.plus[run.team[f]] || 0) * .01;
  if (n.school) FAMS.slice().sort((a, b) => best(b) - best(a)).slice(n.school).forEach(f => { run.deck[f] = 0; });
  for (const k in n.marks || {}) run.marks[k] = (run.marks[k] || 0) + n.marks[k];
  if (n.shade) run.shades.push({ k: n.shade, lv: 1 });
  if (n.relic) { const o = relicOpts(run, 1, n.relic)[0]; takeRelic(run, o.id); run.found = o.id; }
  run.hp = lim.wall(run); run.nudges = lim.nudges(run); run.curse = M(run, 'hexEach'); fillReels(run);
  return n.legend ? arrive(run, guest(run)) : null;
}
// On a very long road the relics can run out. Then there are coins.
const orCoins = (run, o) => o.length ? o : [{ t: 'coins', n: 100 + Math.round(lvl(run) * 6) }];
function quickOpts(run) {
  const o = [{ t: 'coins', n: 38 + Math.round(lvl(run) * 3) }], s = 1;
  if (run.hp < lim.wall(run)) o.push({ t: 'fix', n: 6 });
  o.push({ t: 'hero', f: formOf(run, pick(run, FAMS), s) }); if (run.fights > 4) o.push({ t: 'hero', f: formOf(run, pick(run, FAMS), s + 1) });
  return o;
}
function makeOffer(run) {
  const n = 3 + M(run, 'choices'), k = run.lastKind;
  if (k === 'boss') { const t = treasures(run, n); return { kind: 'treasure', opts: t.length ? t : orCoins(run, relicOpts(run, n, 3)) }; }
  if (k === 'elite') return { kind: 'relic', opts: orCoins(run, relicOpts(run, n, 2)) };
  if (run.fights % 3 === 0) return { kind: 'relic', opts: relicOpts(run, n - 1).concat([pick(run, quickOpts(run))]) };
  return { kind: 'deck', opts: [...(has(run, 'marks') ? [markOpt(run)] : []), ...deckOpts(run, n - (has(run, 'marks') ? 2 : 1)), pick(run, quickOpts(run))] };
}
function reroll(run) {
  const c = lim.reroll(run);
  if (!run.offer || run.coins < c) return false;
  if (run.freeRerolls > 0) run.freeRerolls--; else { run.coins -= c; run.rerolls++; }
  if (run.offer.kind === 'heirloom') run.offer.opts = relicOpts(run, 3);
  else if (run.offer.kind === 'chest') run.offer.opts = orCoins(run, relicOpts(run, 2, 2));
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
// Puts one thing in the player's hands: a reward or something bought. Returns where a hero landed.
function take(run, o) {
  if (o.t === 'relic') takeRelic(run, o.id);
  else if (o.t === 'omen') return takeOmen(run, o.id);
  else if (o.t === 'mark') run.marks[o.k] = (run.marks[o.k] || 0) + o.n;
  else if (o.t === 'add') for (const k in o.add) run.deck[k] = (run.deck[k] || 0) + o.add[k];
  else if (o.t === 'cut') run.deck[o.cut] = Math.max(0, run.deck[o.cut] - 3);
  else if (o.t === 'swap') { const n = Math.min(3, run.deck[o.from]); run.deck[o.from] -= n; run.deck[o.to] += n; }
  else if (o.t === 'coins') run.coins += o.n;
  else if (o.t === 'fix') run.hp = Math.min(lim.wall(run), run.hp + o.n);
  else if (o.t === 'hero') return arrive(run, o.f);
  return null;
}
function choose(run, i) {
  if (run.phase !== 'reward' || !run.offer) return null;
  const o = run.offer.opts[i], placed = o ? take(run, o) : null, kind = run.offer.kind;
  run.offer = null;
  if (kind === 'omen' && M(run, 'heirloom')) run.offer = { kind: 'heirloom', opts: relicOpts(run, 3) };
  else if (kind === 'treasure') nextAct(run); else toRoad(run);
  return { o, placed };
}
// A general is beaten: the army grows, the wall is patched and a new map opens.
function nextAct(run) {
  run.act++; run.path = []; run.node = null; run.table++; run.hp = Math.min(lim.wall(run), run.hp + Math.ceil(lim.wall(run) * .35)); run.map = drawMap(run); emit(run, 'act'); toRoad(run);
}

// ---------- encounters ----------
const units = run => [...run.board, ...run.bench].filter(Boolean);
const strength = u => FORMS[u.f].mul * RAR[GENS[FORMS[u.f].gen].rar].k * (1 + .13 * u.lv) + u.xp * .05;
const weakest = us => us.length ? us.reduce((a, b) => strength(b) < strength(a) ? b : a) : null;
function levelUp(run, n) { while (n-- > 0) gainXp(run, xpNeed(run.hunter.lv) - run.hunter.xp); if (run.picks && !run.skillOpts) run.skillOpts = skillOpts(run); }
const canAnswer = (run, o) => run.coins >= (o.cost || 0) && !(o.need === 'two' && units(run).length < 2);
// Answer an event. Returns what happened, in words the page can show.
function answer(run, i) {
  const E = run.tale && EVENTS[run.tale], o = E && E.o[i]; if (!o || !canAnswer(run, o)) return null;
  run.coins -= o.cost || 0;
  const ok = !o.p || rnd(run) < o.p, r = { ok, text: ok ? o.s : o.no, got: effect(run, ok ? o.fx : o.bad || {}) };
  emit(run, 'tale'); toRoad(run); return r;
}
function effect(run, x) {
  const got = [], us = () => units(run);
  if (x.lose) { const u = weakest(us()); for (const z of ['board', 'bench']) { const k = run[z].indexOf(u); if (k >= 0) run[z][k] = null; } got.push(FORMS[u.f].name + ' left'); }
  if (x.hp) { const a = run.hp; run.hp = Math.max(1, Math.min(lim.wall(run), run.hp + x.hp)); got.push((run.hp >= a ? '+' : '') + (run.hp - a) + ' wall health'); }
  if (x.coins) { const a = run.coins; run.coins = Math.max(0, a + x.coins); got.push((x.coins > 0 ? '+' : '') + (run.coins - a) + ' coins'); }
  if (x.lv) { levelUp(run, x.lv); got.push('Level ' + run.hunter.lv); }
  if (x.relic) { const o = relicOpts(run, 1, x.relic)[0]; if (o) { takeRelic(run, o.id); got.push(RELICS[o.id].name + ': ' + RELICS[o.id].desc); } }
  if (x.pw) { run.pw = 100; got.push('Companion power ready'); }
  if (x.ult) { run.ult = 100; got.push('War Cry ready'); }
  if (x.shade) { const own = run.shades.find(s => s.k === x.shade); if (own) own.lv++; else if (run.shades.length < lim.shades(run)) run.shades.push({ k: x.shade, lv: 1 }); else run.shades.reduce((a, b) => b.lv < a.lv ? b : a).lv++; got.push(own || run.shades.some(s => s.k === x.shade) ? MONS[x.shade].name + ' joins your ghost soldiers' : 'Your weakest ghost soldier gained a level'); }
  if (x.shades) { for (const s of run.shades) s.lv++; got.push(run.shades.length ? 'Ghost soldiers +1 level' : 'You have no ghost soldiers yet'); }
  if (x.mergeAll) { for (const u of us()) gain(run, u, x.mergeAll); got.push(`Every hero +${x.mergeAll} merge${x.mergeAll > 1 ? 's' : ''}`); }
  for (const k of ['hero', 'hero2']) if (x[k]) { const f = x[k] === 'legend' ? guest(run) : x[k] === 'any' ? drawn(run, pick(run, FAMS)) : x[k] === 'archer2' ? drawn(run, 'archer', 1) : drawn(run, x[k]); arrive(run, f); got.push(FORMS[f].name + ' joins you'); }
  if (x.trim) { const s = FAMS.filter(f => run.deck[f] > 0).sort((a, b) => run.deck[a] - run.deck[b])[0]; if (s && FAMS.filter(f => run.deck[f]).length > 2) { run.deck[s] = Math.max(0, run.deck[s] - 3); got.push(GENS[run.team[s]].name + ' shows up less'); } }
  if (x.wild) { run.deck.wild += x.wild; got.push(`+${x.wild} wild tile`); }
  if (x.reroll) { run.freeRerolls += x.reroll; got.push(`${x.reroll} free reroll${x.reroll > 1 ? 's' : ''}`); }
  if (x.hex) got.push(`${x.hex} curse${x.hex > 1 ? 's' : ''} next fight`); if (x.nudge) got.push(`+${x.nudge} nudges next fight`); if (x.cheap) got.push('Cheaper spins next fight');
  for (const k of ['hex', 'nudge', 'cheap']) if (x[k]) run.next[k] = (run.next[k] || 0) + x[k];
  return got;
}
// About two normal battles in three have a twist, and never the same one twice in a row.
function rollTwist(run) {
  if (!has(run, 'twists') || waveKind(run) !== 'wave' || run.fights < 2 || rnd(run) > (M(run, 'allTwist') ? 1 : .68)) return null;
  const w = {}; for (const k in TWISTS) if (k !== run.twist && k !== run.lastTwist && !(run.fights < 4 && ['fog', 'giants', 'shields'].includes(k))) w[k] = TWISTS[k].w;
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
  run.lastKind = waveKind(run); run.next = {}; run.joined = null;
  if (!r.win) { run.over = { win: false }; run.phase = 'over'; return finish(run); }
  run.twist = null; run.curse = M(run, 'hexEach');
  const m = mods(run), L = lvl(run), boss = run.lastKind === 'boss' ? bossOf(run) : null;
  run.fights++; emit(run, 'wave');
  if (r.lost === 0) { emit(run, 'clean'); run.stats.cleanRow++; if (run.stats.cleanRow >= 5) emit(run, 'clean5'); } else run.stats.cleanRow = 0;
  if (r.ko === 0 && fielded(run)) emit(run, 'allup');
  if (boss) run.stats.bossKills++;
  if (run.trial) { run.over = { win: true }; run.phase = 'over'; return finish(run); }
  // A beaten general changes sides. Everyone else who fell can be raised as a ghost soldier.
  if (boss && MONS[boss].gen) { const g = MONS[boss].gen; run.beat.push(g); emit(run, 'beat', 1, g); run.joined = g; }
  run.raise = run.lastKind !== 'wave' && run.fallen.length ? run.fallen.slice(0, 3) : null; run.fallen = [];
  if (run.picks) run.skillOpts = skillOpts(run);
  const base = Math.round(38 + 4 * Math.min(L, 20)) + (run.lastKind === 'elite' ? 14 : boss ? 30 : 0) + (m.waveCoin || 0), inter = Math.min(lim.interest(run), Math.floor(run.coins / 10));
  run.coins += base + inter;
  if (run.coins >= 120) emit(run, 'save120');
  if (run.coins >= 300) emit(run, 'rich');
  run.hp = Math.min(lim.wall(run), run.hp + (m.mend || 0));
  // Silver and scrolls are the player's to keep, whatever happens later on this journey.
  const silver = Math.round((17 + (boss ? 40 : run.lastKind === 'elite' ? 15 : 0)) * payMul(run) + .22 * run.rate), scr = boss ? 2 : run.lastKind === 'elite' ? 1 : 0; run.got.silver += silver; run.got.scr += scr;
  run.pay = { base, inter, silver, scr };
  if (boss && lastAct(run)) { run.over = { win: true }; run.phase = 'over'; return finish(run); }
  if (run.joined) arrive(run, run.joined + 2);
  // The third battle brings one more place on the field, and so does every act.
  if (run.fights === 3) run.table++;
  run.offer = makeOffer(run);
  run.phase = 'reward';
  return run.pay;
}

// Longer, harder and stranger journeys pay more silver.
const payMul = run => DIFFS[run.diff].pay * (1 + run.stage * .15) * (1 + .12 * (run.depth || 0)) * (run.daily ? 1.3 : 1);
function finish(run) {
  const D = DIFFS[run.diff], win = run.over.win, w = win ? run.wave : run.wave - 1;
  if (run.trial) return Object.assign(run.over, { silver: 0, scrolls: 0, score: 0, waves: 0 });
  run.over.scrolls = 1 + run.got.scr + (win ? 1 + run.diff : 0) + (run.daily && win ? 1 : 0);
  run.over.silver = 10 + run.got.silver + run.stats.orders * 10 + (win ? Math.round(80 * D.pay) : 0);
  run.over.score = w * 100 * (run.diff + 1 + (run.depth || 0) * .25) + run.stats.kills * 5 + run.stats.lines * 10 + Math.max(0, run.hp) * 20 + run.stats.uses * 3 + run.stats.orders * 40 + (win ? 500 : 0);
  run.over.waves = w;
  return run.over;
}


MM.core = { doubles, arrange, tidy, untidy, hint, spinsLeft, bestGift, allReady, worth, cap, acts, rows, lvl, lastAct, bossOf, nextCols, walk, rest, buy, leave, drawMap, canFuse, fuseCost, fuseInto, fusePairs, fuse, famsOf, body, drawn, LVK, LINES, lines, duos, blood, canNudge, rushUp, relicOpts, omenOpts, luckOf, givePower, outcome, rerollCost, rerollPower, has, formOf, guest, canMerge, kings, oaths, LV, GIFT, BENCH, CELLS, rnd, ri, pick, weighted, hash, emit, mods, M, dirty, lim, newRun, waves, waveKind, wins, spin, canSpin,
  nudge, toggleHold, giftReady, giftChoices, takeGift, arrive, newUnit, fielded, sell, sellValue, move, feed, feedValue, gain, need,
  stats, power, choose, reroll, endWave, openWave, rarK, danger, dangers, CLIMB, THIRD, takeRelic, makeOffer, isTank, isMelee, at, fillReels,
  xpNeed, charge, gainXp, hunterStats, shadeStats, skillOpts, takeSkill, takeShade, palCharge, answer, canAnswer, units };
})();
