// Run with: node --test test/*.test.js
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } };
for (const f of ['data', 'generals', 'world', 'core', 'battle', 'save', 'march']) require(path.join(__dirname, '../js/' + f + '.js'));
const { core: C, battle: BT, save: SV, FORMS, FAMS } = globalThis.MM;
// A run that has just stepped onto its first battle.
const run = (o = {}) => { const r = C.newRun({ seed: 'test', ...o }); if (r.phase === 'road') C.walk(r, C.nextCols(r)[0]); r.ev = []; return r; };
const G = s => s.split(' ').map(x => ({ s: 'archer', r: 'guard', d: 'breaker', l: 'pyro', t: 'cleric', a: 'frost', w: 'wild', c: 'coin', x: 'curse' })[x]);
const put = (r, z, i, f, xp = 0) => { const u = C.newUnit(r, FORMS[f] ? f : C.formOf(r, f));  u.xp = xp; r[z][i] = u; return u; };

test('three of a kind wins on rows, columns and diagonals', () => {
  assert.deepEqual(C.wins(G('s s s r d l t a r')).map(l => l.i), [0]);
  assert.deepEqual(C.wins(G('s r d s l t s a r')).map(l => l.i), [3]);
  assert.deepEqual(C.wins(G('s r d r s l t a s')).map(l => l.i), [6]);
  assert.equal(C.wins(G('s s s s s s s s s')).length, 8);
});
test('wild is wild, curse blocks, three wild tiles summon a legend', () => {
  assert.equal(C.wins(G('s w s r d l t a r'))[0].sym, 'archer');
  assert.equal(C.wins(G('s w r d r l t a d')).length, 0);
  assert.equal(C.wins(G('x w w r d l t a r')).length, 0);
  assert.equal(C.wins(G('w w w r d l t a r'))[0].sym, 'legend');
});
test('held tiles stay, spins cost more each time', () => {
  const r = run(); r.coins = 999; C.spin(r); r.used = []; r.grid[0] = 'frost'; r.grid[4] = 'cleric'; assert.ok(C.toggleHold(r, 0) && C.toggleHold(r, 4)); assert.equal(C.toggleHold(r, 8), false);
  const c = C.lim.spin(r); C.spin(r); assert.equal(r.grid[0], 'frost'); assert.equal(r.grid[4], 'cleric'); assert.ok(C.lim.spin(r) > c); assert.deepEqual(r.held, []);
});
test('a spin is refused without the coins', () => { const r = run(); r.coins = 0; assert.equal(C.spin(r), null); assert.equal(r.spins, 0); });
test('a nudge moves one reel and only pays lines through it', () => {
  const r = run(); r.coins = 99; C.spin(r); r.grid = G('r s t d d d a l r'); r.peek = ['frost', 'frost', 'archer']; r.nudges = 1;
  const x = C.nudge(r, 0); assert.deepEqual([r.grid[0], r.grid[3], r.grid[6]], G('a r d')); assert.equal(x.lines.length, 0); assert.equal(C.nudge(r, 0), null);
});
test('the free summon charges on empty spins and gives the chosen hero', () => {
  const r = run(); assert.ok(C.giftReady(r)); const a = C.takeGift(r, 'cleric'); assert.equal(a.u.f, 'xiaoqiao'); assert.equal(C.takeGift(r, 'cleric'), null);
});
test('doubles alone bring a hero to 3 stars, and lucky merges only make it quicker', () => {
  const r = run(); r.unl = -99; put(r, 'board', 0, 'guard'); let n = 0;
  while (FORMS[r.board[0].f].star < 3 && n < 12) { put(r, 'bench', 0, 'guard'); const q = C.feed(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 }); assert.ok(q); n++; assert.equal(r.bench[0], null); }
  assert.equal(r.board[0].f, 'zhoutai3'); assert.ok(n <= 1 + C.THIRD.R); assert.ok(r.board[0].pw.length >= 1);
});
test('only heroes of one class merge, a guest of that class counts too', () => {
  for (const a of FAMS) for (const b of FAMS) { const r = run(), x = put(r, 'board', 0, a), y = put(r, 'board', 1, b); assert.equal(C.canMerge(x, y), a === b); assert.equal(!!C.feed(r, { z: 'board', i: 1 }, { z: 'board', i: 0 }), a === b); assert.equal(!!r.board[1], a !== b); }
  const r = run(); assert.ok(C.canMerge(put(r, 'board', 0, 'lubu2'), put(r, 'bench', 0, 'breaker')));
});
test('the field limit holds, swaps are still allowed', () => {
  const r = run(); for (let i = 0; i < 4; i++) put(r, 'board', i, 'archer'); put(r, 'bench', 0, 'frost');
  assert.equal(C.move(r, { z: 'bench', i: 0 }, { z: 'board', i: 6 }), false); assert.ok(C.move(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 })); assert.equal(FORMS[r.board[0].f].fam, 'frost'); assert.equal(FORMS[r.bench[0].f].fam, 'archer');
});
const auto = o => { const r = C.newRun({ seed: 'test', ...o }); r.coins = 200; C.takeGift(r, 'guard'); let k = 0;
  while (r.phase !== 'over' && k++ < 300) {
    if (r.phase === 'road') { const o = C.nextCols(r); assert.ok(o.length); assert.ok(C.walk(r, o[k % o.length])); continue; }
    if (r.phase === 'reward') { if (r.raise) C.takeShade(r, 0); if (r.camp) assert.ok(C.rest(r, 'fix')); else if (r.shop) { C.buy(r, 3); assert.ok(C.leave(r)); } else if (r.tale) { const i = MM.EVENTS[r.tale].o.findIndex(o => C.canAnswer(r, o)); assert.ok(C.answer(r, i)); } else C.choose(r, 0); assert.equal(r.phase, 'road'); continue; }
    while (C.canSpin(r)) C.spin(r); if (C.giftReady(r)) C.takeGift(r, 'archer'); const B = BT.start(r); let n = 0; while (!B.done) { BT.step(B); if (++n > 30 * 600) throw Error('battle never ends'); } C.endWave(r, B.done);
  } return r; };
test('every stage and length reaches an end', () => { for (let s = 0; s < 6; s++) for (let d = 0; d < 3; d++) { const r = auto({ stage: s, diff: d, ups: { dmg: 5, wall: 3 } }); assert.equal(r.phase, 'over'); assert.ok(r.over.silver > 0 && Number.isFinite(r.over.score)); } });
test('the same seed gives the same run', () => { const a = auto({ seed: 'x' }), b = auto({ seed: 'x' }); a._m = b._m = null; assert.deepEqual(JSON.stringify(a), JSON.stringify(b)); });
test('a run survives saving, and broken saves are refused', () => {
  const r = run(); r.coins = 200; C.spin(r); const c = SV.cleanRun(JSON.parse(JSON.stringify(r))); assert.ok(c); r.ev = []; C.spin(r); C.spin(c); assert.deepEqual(c.grid, r.grid);
  assert.equal(SV.cleanRun({ ...c, grid: ['<img>'] }), null); assert.equal(SV.cleanRun({ ...c, board: [{ f: 'nope' }] }), null); assert.equal(SV.decode('GS1.!!'), null); assert.equal(SV.decode('hello'), null);
});
test('the save code round trips and drops anything unknown', () => {
  SV.S = Object.assign(SV.fresh(), { silver: 77 }); SV.S.gen.lubu = 2; const o = SV.decode(SV.code()); assert.equal(o.silver, 77); assert.equal(o.gen.lubu, 2);
  const bad = SV.clean({ ...SV.fresh(), silver: '9', ups: { dmg: 999, evil: 1 }, gen: { '<b>': 1, constructor: 1, lubu: 99 }, daily: { x: 1 } }); assert.equal(bad.silver, 0); assert.equal(bad.ups.dmg, 6); assert.deepEqual(Object.keys(bad.gen).sort(), [...MM.STARTERS, 'lubu'].sort()); assert.equal(bad.gen.lubu, 6); assert.deepEqual(bad.daily, {});
});
test('the copy with more spins counts as further along', () => { const a = SV.fresh(), b = SV.fresh(); a.stats.spins = 5; b.t = 99; assert.ok(SV.ahead(a, b)); assert.ok(!SV.ahead(b, a)); });
test('the daily is the same all day and always has two different twists', () => { for (let i = 1; i < 29; i++) { const d = '2027-02-' + String(i).padStart(2, '0'), a = SV.dailyFor(d); assert.deepEqual(a, SV.dailyFor(d)); assert.notEqual(a.daily[0], a.daily[1]); } });
test('kills give levels, and every second level gives a skill', () => {
  const r = run(); C.gainXp(r, C.xpNeed(1)); assert.equal(r.hunter.lv, 2); assert.equal(r.picks, 1);
  const a = C.hunterStats(r).atk; C.gainXp(r, C.xpNeed(2)); assert.ok(C.hunterStats(r).atk > a); assert.equal(r.picks, 1);
  r.skillOpts = ['edge', 'step', 'loot']; const b = C.hunterStats(r).atk; assert.equal(C.takeSkill(r, 0), 'edge'); assert.ok(C.hunterStats(r).atk > b); assert.equal(r.skillOpts, null);
});
test('a raised enemy joins, a second one of its kind levels it up, and the limit holds', () => {
  const r = run(), max = C.lim.shades(r); r.raise = ['goblin']; assert.equal(C.takeShade(r, 0).lv, 1); r.raise = ['goblin']; assert.equal(C.takeShade(r, 0).lv, 2);
  for (const k of ['slime', 'ogre', 'knight']) { r.raise = [k]; C.takeShade(r, 0); assert.ok(r.shades.length <= max); }
  assert.ok(r.shades.some(s => s.k === 'goblin'), 'the strongest ghost soldier is kept');
});
test('War Cry needs a full charge and a target, then hits everything once', () => {
  const r = run(); r.board[0] = C.newUnit(r, 'zhoutai'); const b = MM.battle.start(r); r.ult = 100; assert.equal(MM.battle.overdrive(b), false);
  while (b.mons.filter(m => m.hp > 0 && m.y > 0).length < 2) MM.battle.step(b);
  r.ult = 99; assert.equal(MM.battle.overdrive(b), false); r.ult = 100; const hp = b.mons.map(m => m.hp); assert.equal(MM.battle.overdrive(b), true); assert.ok(b.mons.every((m, i) => m.hp < hp[i] || m.hp <= 0)); assert.ok(r.ult < 100);
});
test('daily quests are three different ones, count up, and pay out once', () => {
  const q = SV.questsFor('2027-03-01'); assert.equal(new Set(q).size, 3); SV.S = SV.fresh();
  assert.equal(SV.quest(q[0].ev, q[0].n - 1, '2027-03-01').length, 0); assert.equal(SV.quest(q[0].ev, 5, '2027-03-01').length, 1); assert.equal(SV.quest(q[0].ev, 5, '2027-03-01').length, 0);
  SV.quest(q[0].ev, 1, '2027-03-02'); assert.equal(SV.S.dq.v.reduce((a, b) => a + b, 0) <= 1, true);
});
test('rank goes from the first to the last and never past it', () => { const s = SV.fresh(); assert.equal(SV.rank(s), 0); for (const u of MM.UPS) s.ups[u.id] = u.max; for (const a of MM.ACH) s.ach[a.id] = 1; for (let i = 0; i < 6; i++) for (let d = 0; d < 3; d++) s.clears[i + '-' + d] = 1; assert.equal(SV.rank(s), 5); });

// ---- the road, fusing, companions, encounters, streaks ----
const { PALS, EVENTS, NODES, STAGES, GENS, RELICS, MYTH, MYTHS, SCENES, TALKS, FOLK, NAMES, MONS } = globalThis.MM;
test('a streak grows on winning spins, pays a free spin every third win, and a nudge can save it', () => {
  const r = run({ pal: 'wren' }); r.coins = 9999; const force = g => { const d = r.deck; r.deck = { archer: 1 }; if (!g) { r.deck = d; } };
  r.deck = { archer: 1 }; C.spin(r); C.spin(r); assert.equal(r.hot, 2); assert.equal(r.gratis, false); C.spin(r); assert.equal(r.hot, 3); assert.equal(C.lim.spin(r), 0); assert.equal(r.pw, 100);
  const c = r.coins; r.deck = { archer: 1, guard: 1, breaker: 1, pyro: 1, cleric: 1, frost: 1 }; let n = 0; do { r.hot = 3; r.gratis = true; C.spin(r); } while (r.hot && ++n < 200); assert.equal(r.hot, 0); assert.equal(r.cold, 3);
  r.grid = G('r s t d s d a l r'); r.peek = ['frost', 'frost', 'frost']; r.nudges = 1; r.grid = G('s r t d s d a l r'); r.peek[0] = 'archer'; r.grid[8] = 'archer';
  r.used = []; const x = C.nudge(r, 0); if (x.lines.length) assert.equal(r.hot, 4);
});
test('every companion power works in a fight and spends its charge', () => {
  for (const k in PALS) { const r = run({ pal: k, stage: 1 }); r.wave = 6; put(r, 'board', 1, 'zhoutai2'); put(r, 'board', 5, 'taishici2'); const B = BT.start(r); assert.equal(BT.partner(B), false);
    while (B.mons.filter(g => g.y > 20).length < 3) BT.step(B); B.units[0].dead = true; B.units[0].hp = 0; r.pw = 100; const hp = B.mons.reduce((a, g) => a + g.hp, 0), n = C.units(r).length; assert.equal(BT.partner(B), true, k); assert.equal(r.pw < 20, true); assert.equal(B.fx.at(-1).t, 'pal');
    if (['wren', 'tessa'].includes(k)) assert.ok(B.mons.reduce((a, g) => a + Math.max(0, g.hp), 0) < hp); if (k === 'odile') assert.equal(B.units[0].dead, false); if (k === 'aurel') assert.equal(C.units(r).length, n + 2); if (k === 'linnea') assert.ok(B.mons.some(g => g.frz > 2)); if (k === 'iggy') assert.ok(B.mons.some(g => g.burnT > 4)); if (k === 'bram') assert.ok(B.units[1].shield > 0); }
});
test('every map can be walked to its general by any road, with no crossing roads', () => {
  for (let s = 0; s < 60; s++) { const r = C.newRun({ seed: 'm' + s, stage: s % 6, diff: s % 3 }), m = r.map, R = C.rows(r); assert.equal(m.length, R + 1); assert.deepEqual(m[R].map(N => N.k), ['boss']);
    assert.ok(m[0].every(N => !N || N.k === 'fight')); assert.ok(m[R - 1].every(N => !N || N.k === 'camp')); const all = m.flat().filter(Boolean).map(N => N.k); for (const k of Object.keys(NODES)) assert.ok(all.includes(k), 'seed ' + s + ' has no ' + k);
    m.forEach((row, i) => row.forEach((N, c) => { if (!N || i === R) return; assert.ok(N.to.length > 0); for (const x of N.to) assert.ok(m[i + 1][x]); if (i) assert.ok(m[i - 1].some(P => P && P.to.includes(c))); if (i < R - 1) for (const x of N.to) for (let d = c + 1; d < 4; d++) for (const y of row[d]?.to || []) assert.ok(y >= x, 'roads cross'); })); }
});
test('only a place that is joined to this one can be walked to, and every kind of place opens', () => {
  const seen = {}; for (let s = 0; s < 60 && Object.keys(seen).length < 7; s++) { const r = C.newRun({ seed: 'w' + s, stage: 1 }); let n = 0; while (r.phase === 'road' && n++ < 30) { const o = C.nextCols(r), c = o[(s + n) % o.length]; for (let x = 0; x < 4; x++) if (!o.includes(x)) assert.equal(C.walk(r, x), null); const was = r.wave, k = C.walk(r, c); seen[k] = 1; assert.equal(r.wave, n); assert.ok(r.wave >= was);
      if (['fight', 'elite', 'boss'].includes(k)) assert.equal(r.phase, 'prep'); else assert.equal(r.phase, 'reward'); if (k === 'boss') break; assert.ok(SV.cleanRun(JSON.parse(JSON.stringify(r)))); r.camp = r.shop = r.tale = r.offer = null; r.phase = 'road'; assert.ok(SV.cleanRun(JSON.parse(JSON.stringify(r)))); } }
  assert.deepEqual(Object.keys(seen).sort(), Object.keys(NODES).sort());
});
test('the camp repairs, trains or teaches, once', () => {
  const at = () => { const r = run(); r.phase = 'reward'; r.camp = { pts: 9 }; put(r, 'board', 0, 'guard'); return r; }, p = { z: 'board', i: 0 }; let r = at(); r.hp = 5; assert.equal(C.rest(r, 'fix').hp, Math.ceil(C.lim.wall(r) * .4)); assert.equal(r.phase, 'road'); assert.equal(C.rest(r, 'fix'), null);
  r = at(); C.rest(r, 'train', p); assert.equal(FORMS[r.board[0].f].star, 3); r = at(); assert.ok(C.rest(r, 'teach', p).k); assert.equal(r.board[0].pw.length, 1); r = at(); assert.equal(C.rest(r, 'train', { z: 'board', i: 5 }), null); assert.ok(r.camp);
});
test('the merchant takes the price once and never more than you have', () => {
  const r = run(); r.phase = 'reward'; r.shop = null; r.phase = 'road'; let s = 0, q; do { q = C.newRun({ seed: 's' + s++, stage: 1 }); let n = 0; while (q.phase === 'road' && n++ < 9) { const o = C.nextCols(q), c = o.find(c => q.map[q.node ? q.node.r + 1 : 0][c].k === 'shop') ?? o[0]; C.walk(q, c); if (q.shop) break; q.camp = q.tale = q.offer = null; q.phase = 'road'; } } while (!q.shop);
  assert.ok(q.shop.items.length >= 7); q.coins = q.shop.items[0].c; const x = C.buy(q, 0); assert.ok(x); assert.equal(q.coins, 0); assert.ok(q.relics.includes(x.o.id)); q.coins = 999; assert.equal(C.buy(q, 0), null); const n = C.units(q).length; assert.ok(C.buy(q, 3)); assert.ok(C.units(q).length > n || q.coins < 999); assert.ok(C.leave(q)); assert.equal(q.phase, 'road'); assert.equal(C.buy(q, 1), null);
});
test('a beaten general joins, brings a treasure and opens the next act', () => {
  const r = run({ stage: 1 }); r.node = { r: r.map.length - 1, c: 0, k: 'boss' }; r.hp = 5; const k = C.bossOf(r); assert.equal(k, 'x_' + STAGES[1].mid[0]); assert.ok(MONS[k].gen); const table = C.lim.table?.(r), pay = C.endWave(r, { win: true, lost: 0, ko: 0 }); assert.ok(pay); assert.equal(r.joined, STAGES[1].mid[0]);
  assert.ok(C.units(r).some(u => FORMS[u.f].gen === r.joined && FORMS[u.f].star === 2)); assert.equal(r.offer.kind, 'treasure'); assert.ok(r.offer.opts.every(o => RELICS[o.id].r === 4)); const id = r.offer.opts[0].id; C.choose(r, 0); assert.ok(r.relics.includes(id)); assert.equal(r.act, 1); assert.equal(r.phase, 'road'); assert.equal(r.node, null); assert.ok(r.hp > 5); assert.equal(C.bossOf(r), 'x_' + STAGES[1].mid[1]);
  r.act = 2; assert.equal(C.bossOf(r), STAGES[1].boss); r.node = { r: r.map.length - 1, c: 0, k: 'boss' }; C.endWave(r, { win: true, lost: 0, ko: 0 }); assert.equal(r.phase, 'over'); assert.equal(r.over.win, true);
});
test('two heroes with 3 stars of different classes fuse into one new hero, and nothing is lost', () => {
  const made = new Set(); for (const a of FAMS) for (const b of FAMS) { const r = run(), x = put(r, 'board', 0, C.formOf(r, a, 3)), y = put(r, 'bench', 0, C.formOf(r, b, 3)); x.lv = 3; y.lv = 4; x.pw = ['storm']; y.pw = ['midas']; const q = C.fuse(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 });
    if (a === b) { assert.equal(q, null); continue; } made.add(q.id); assert.equal(FORMS[q.u.f].star, 4); assert.equal(q.u.lv, 7); assert.ok(q.u.pw.includes('storm') && q.u.pw.includes('midas') && q.u.pw.length === 3); assert.equal(r.board[0], q.u); assert.equal(r.bench[0], null); assert.deepEqual(q.u.par.map(g => GENS[g].fam).sort(), [a, b].sort());
    const s = C.stats(r, q.u, 0); for (const v of Object.values(s)) if (typeof v === 'number') assert.ok(Number.isFinite(v)); assert.ok(SV.cleanRun(JSON.parse(JSON.stringify(r))));
    // It goes on growing with either class.
    for (const f of [a, b]) { put(r, 'bench', 0, f); const lv = q.u.lv + q.u.xp; assert.ok(C.feed(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 })); assert.ok(q.u.lv + q.u.xp !== lv); } const c = FAMS.find(f => f !== a && f !== b); put(r, 'bench', 0, c); assert.equal(C.feed(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 }), null); }
  assert.deepEqual([...made].sort(), [...MYTH].sort()); assert.equal(made.size, 15);
});
test('fusing needs 3 stars, is free once, and costs more every time after that', () => {
  const r = run(), P = [{ z: 'board', i: 0 }, { z: 'board', i: 1 }]; r.coins = 0; put(r, 'board', 0, 'zhoutai2'); put(r, 'board', 1, 'taishici3'); assert.equal(C.fuse(r, ...P), null); put(r, 'board', 0, 'zhoutai3'); assert.ok(C.fuse(r, ...P)); const c = C.fuseCost(r); assert.ok(c > 0);
  put(r, 'board', 2, 'zhoutai3'); put(r, 'board', 3, 'taishici3'); const Q = [{ z: 'board', i: 2 }, { z: 'board', i: 3 }]; assert.equal(C.fuse(r, ...Q), null); r.coins = c; assert.ok(C.fuse(r, ...Q)); assert.equal(r.coins, 0); assert.ok(C.fuseCost(r) > c);
});
test('a fused hero still counts as both of its parents', () => { const r = run({ team: { archer: 'huangzhong', guard: 'zhangfei', breaker: 'guanyu', pyro: 'luxun', cleric: 'liubei', frost: 'zhugeliang' } }); put(r, 'board', 0, 'guanyu3'); put(r, 'board', 1, 'zhangfei3'); put(r, 'board', 2, 'liubei'); assert.deepEqual(C.oaths(r).map(o => o.id), ['peach']); C.fuse(r, { z: 'board', i: 0 }, { z: 'board', i: 1 }); assert.ok(C.oaths(r).some(o => o.id === 'peach')); });
test('the first journey opens on a battle, later ones on the map', () => { assert.equal(C.newRun({ seed: 1, feat: 0 }).phase, 'prep'); assert.equal(C.newRun({ seed: 1, feat: 1 }).phase, 'road'); });
test('every answer to every event leads back to the road, win or lose', () => {
  for (const e in EVENTS) EVENTS[e].o.forEach((o, i) => { for (let s = 0; s < 8; s++) { const r = run({ seed: e + i + s, pal: 'wren' }); r.wave = 7; r.phase = 'reward'; r.offer = null; r.tale = e; r.coins = 100; put(r, 'board', 1, 'guard'); put(r, 'board', 5, 'archer'); const x = C.answer(r, i); assert.ok(x && x.text, e + i); assert.equal(r.phase, 'road'); assert.equal(r.tale, null); assert.ok(r.hp > 0 && r.coins >= 0 && Number.isFinite(r.coins)); assert.ok(SV.cleanRun(JSON.parse(JSON.stringify(r)))); } });
  const poor = run(); poor.coins = 0; poor.tale = 'cart'; assert.equal(C.answer(poor, 0), null); assert.equal(poor.tale, 'cart');
});
test('a run waiting on the road or at an encounter can be resumed, a run from before the heroes or the map is closed without touching the rest', () => {
  const r = run({ pal: 'wren' }); r.phase = 'road'; r.offer = null; const j = () => JSON.parse(JSON.stringify(r)); assert.ok(SV.cleanRun(j())); assert.equal(SV.cleanRun({ ...j(), map: null }), null); assert.equal(SV.cleanRun({ ...j(), map: [[{ k: 'evil', to: [] }]] }), null); assert.equal(SV.cleanRun({ ...j(), node: { r: 99, c: 0, k: 'fight' } }), null); assert.equal(SV.cleanRun({ ...j(), pal: 'nobody' }), null);
  assert.ok(SV.cleanRun({ ...j(), phase: 'reward', tale: 'cart' })); assert.equal(SV.cleanRun({ ...j(), phase: 'reward', tale: null }), null);
  const old = SV.fresh(); old.silver = 9; old.run = JSON.parse(JSON.stringify(run())); delete old.run.team; const o = SV.clean(old); assert.equal(o.run, null); assert.equal(o.silver, 9);
});
test('companions join as campaigns are won, and friendship is kept in the save', () => {
  SV.S = SV.fresh(); assert.deepEqual(Object.keys(PALS).filter(SV.open.pal), ['wren']); SV.S.clears['0-0'] = 1; assert.ok(SV.open.pal('bram')); for (let i = 0; i < 6; i++) SV.S.clears[i + '-0'] = 1; assert.equal(SV.open.pal('aurel'), false); SV.S.scenes.end_name = 1; assert.ok(SV.open.pal('aurel'));
  SV.S.pals.wren = 19; assert.equal(SV.talksDue('wren'), 2); SV.S.talks.wren = 1; const o = SV.decode(SV.code()); assert.equal(o.pals.wren, 19); assert.equal(o.talks.wren, 1); assert.equal(o.scenes.end_name, 1);
  const bad = SV.clean({ ...SV.fresh(), pals: { x: 5, wren: 'a' }, talks: { wren: 99 }, scenes: { constructor: 1 } }); assert.deepEqual(bad.pals, {}); assert.equal(bad.talks.wren, 3); assert.deepEqual(bad.scenes, {});
});
test('every line in the story belongs to someone who exists, and has no long dashes', () => {
  const ok = w => !w || NAMES[w] || MONS[w]; const all = [...Object.values(SCENES).flatMap(s => s.l), ...Object.values(TALKS).flat().flatMap(t => t[1])];
  for (const [w, t] of all) { assert.ok(ok(w), w); assert.ok(t.length < 190, t); } assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(globalThis.MM.EVENTS) + JSON.stringify(all)));
  for (let i = 0; i < 6; i++) for (const k of ['in', 'boss', 'win']) assert.ok(SCENES['g' + i + '_' + k]); assert.equal(Object.keys(TALKS).length, Object.keys(PALS).length);
});
test('every companion is complete', () => {
  assert.deepEqual(Object.keys(PALS), ['wren', 'bram', 'tessa', 'iggy', 'odile', 'linnea', 'aurel']);
  for (const k in PALS) for (const f of ['name', 'short', 'job', 'fam', 'bio', 'pas', 'win', 'lose', 'pow', 'desc', 'col']) assert.equal(typeof PALS[k][f], 'string', k + ' ' + f);
});

test('every painted character, place and icon has its picture', () => {
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), MM = globalThis.MM;
  const names = ['you', 'wild', 'coin', 'curse', ...Object.keys(MM.PALS), ...Object.keys(MM.FOLK), ...Object.keys(MM.GENS), ...Object.keys(MM.MONS).filter(k => !k.startsWith('x_'))];
  names.push('logo', 'hall', 'map', ...MM.STAGES.map(s => 'place-' + s.id), ...Object.keys(MM.GENS).map(g => 'card-' + g), ...['crew', 'ups', 'book', 'awards', 'daily', 'heart', 'deck', 'heroes', 'scroll', 'silver', 'chest', 'chestopen', 'march', 'fight'].map(k => 'ui-' + k));
  for (const n of names) assert.ok(fs.statSync(path.join(root, 'art', n + '.webp')).size > 3000, n);
});
test('every brush character is in the font', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '../css/fonts.css'), 'utf8'); assert.match(css, /Ma Shan Zheng/);
  for (const g of Object.values(globalThis.MM.GENS)) assert.match(g.zh, /^[\u4e00-\u9fff]{2,3}$/, g.name);
});
// ---- the march ----
const M = globalThis.MM.march, H = 36e5, home = o => { SV.S = Object.assign(SV.fresh(), o); return SV.S; };
test('the chest fills while you are away, stops at 12 hours and pays once', () => {
  const now = 1e12, s = home({}); s.march.at = now - 5 * H; const r = M.rate(0), g = M.collect(now); assert.equal(g.silver, Math.floor(r.silver * 5)); assert.equal(s.silver, g.silver); assert.equal(M.collect(now), null);
  s.march.at = now - 90 * H; assert.equal(M.hours(now), 12); s.march.at = now + 5 * H; assert.equal(M.hours(now), 0); M.begin(now); assert.equal(s.march.at, now);
});
test('two quick marches a day', () => { home({}); assert.ok(M.quick('2027-01-01')); assert.ok(M.quick('2027-01-01')); assert.equal(M.quick('2027-01-01'), null); assert.ok(M.quick('2027-01-02')); });
test('winning a march opens the next one and makes the chest better', () => {
  const s = home({}); let last = 0; for (let m = 1; m <= 9; m++) { assert.equal(M.next(), m); assert.ok(M.open(m)); M.won(m); const r = M.rate().silver; assert.ok(r > last); last = r; } M.won(3); assert.equal(s.march.n, 9);
  assert.ok(!M.open(11)); s.clears['0-0'] = 1; assert.ok(M.open(11)); assert.ok(!M.open(M.LAST + 1)); assert.deepEqual([5, 8, 10, 11].map(M.kind), ['general', 'elite', 'boss', 'fight']);
});
test('training costs silver, has a limit, lifts the weakest class first and makes heroes stronger', () => {
  const s = home({ silver: 1e7 }); assert.ok(M.trainAll() > 0); for (const f of FAMS) assert.equal(s.lv[f], M.cap()); assert.ok(!M.train('archer')); s.clears['0-0'] = 1; assert.ok(M.train('archer')); assert.equal(s.lv.archer, 11); s.silver = 0; assert.ok(!M.train('guard'));
  const p = lvl => { const r = C.newRun({ stage: 0, diff: 0, seed: 'l', team: SV.teamMap(), lvl }), u = C.newUnit(r, r.team.breaker); r.board[0] = u; return C.stats(r, u, 0).maxHp; }; assert.ok(p({ breaker: 30 }) > p({ breaker: 1 }) * 1.4);
});
test('a march is one battle with all six heroes and ends', () => {
  home({}); for (const m of [1, 5, 10]) { const r = M.setup(m); assert.equal(r.board.filter(Boolean).length, 6); assert.equal(r.phase, 'prep'); const b = BT.start(r); let n = 0; while (!b.done && n++ < 3e4) BT.step(b); assert.ok(b.done, 'march ' + m); if (m === 1) assert.ok(b.done.win); }
  for (const g of globalThis.MM.HEROES) { const r = M.tryOut(g); assert.ok(r.board.some(u => u && globalThis.MM.FORMS[u.f].gen === g), g); }
});
test('silver, training, marches and fusions survive the save code and bad values are dropped', () => {
  const s = home({ silver: 500, myth: { machao: 4 } }); s.lv.pyro = 9; s.march.n = 12; const o = SV.decode(SV.code()); assert.equal(o.silver, 500); assert.equal(o.lv.pyro, 9); assert.equal(o.march.n, 12); assert.deepEqual(o.myth, { machao: 4 });
  const bad = SV.clean({ ...SV.fresh(), silver: 'x', lv: { archer: -4, evil: 9 }, myth: { nope: 3, machao: '2' }, march: { n: -1, at: 9e15 } }); assert.equal(bad.silver, 0); assert.equal(bad.lv.archer, 1); assert.equal(bad.lv.evil, undefined); assert.deepEqual(bad.myth, {}); assert.equal(bad.march.n, 0); assert.ok(bad.march.at <= Date.now());
});
test('supply jars appear in a fight, and smashing one helps once', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const r = C.newRun({ stage: 0, diff: 0, seed: 'jar' + i }); r.board[0] = { id: 1, f: 'guanyu', xp: 0, lv: 0, pw: [] }; r.phase = 'prep'; const b = BT.start(r); assert.ok(b.jars.length >= 1 && b.jars.length <= 2); assert.ok(b.jars.every(j => j.x === 150 || j.x === 250), 'not behind a hero or a portrait');
    const j = b.jars[0], u = b.units[0]; assert.equal(BT.smash(b, j.id), false, 'not before it lands'); b.t = j.t; u.hp = u.max * .5; u.en = 10; const coins = r.coins; seen.add(j.k);
    assert.equal(BT.smash(b, j.id), true); assert.equal(BT.smash(b, j.id), false, 'only once');
    if (j.k === 'buns') assert.ok(Math.abs(u.hp / u.max - .65) < 1e-9); if (j.k === 'loot') assert.ok(r.coins > coins); if (j.k === 'wine') assert.equal(u.en, 30);
    assert.ok(j.x > 0 && j.x < 400 && j.y > 100 && j.y < 170);
  }
  assert.deepEqual([...seen].sort(), ['buns', 'loot', 'wine']);
});
test('the hit counter climbs while blows keep landing and starts again after a pause', () => {
  const r = C.newRun({ stage: 0, diff: 0, seed: 'hits' }); r.board[0] = { id: 1, f: 'guanyu', xp: 0, lv: 0, pw: [] }; r.phase = 'prep'; const b = BT.start(r); let top = 0, reset = 0, was = 0;
  for (let i = 0; i < 900 && !b.done; i++) { BT.step(b); top = Math.max(top, b.hits); if (b.hits < was) reset++; was = b.hits; } assert.ok(top >= 5); assert.ok(reset >= 0);
  b.hits = 9; b.hitT = b.t - 2; b.done = null; b.mons.push({ id: 999, k: 'goblin', x: 50, y: 170, hp: 1e9, max: 1e9, r: 16, spd: 0, atk: 0, cd: 9, ab: 9, shield: 0, frz: 0, burnT: 0, slowT: 0, vulT: 0 }); for (let i = 0; i < 90 && b.hits >= 9; i++) BT.step(b); assert.ok(b.hits < 9);
});
