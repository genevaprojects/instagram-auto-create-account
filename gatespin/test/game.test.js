// Run with: node --test test/*.test.js
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } };
for (const f of ['data', 'core', 'battle', 'save']) require(path.join(__dirname, '../js/' + f + '.js'));
const { core: C, battle: BT, save: SV, FORMS, FUSE, FAMS } = globalThis.MM;
const run = (o = {}) => { const r = C.newRun({ seed: 'test', ...o }); r.ev = []; return r; };
const G = s => s.split(' ').map(x => ({ s: 'archer', r: 'guard', d: 'breaker', l: 'pyro', t: 'cleric', a: 'frost', w: 'wild', c: 'coin', x: 'curse' })[x]);
const put = (r, z, i, f, xp = 0) => { const u = C.newUnit(r, f); u.tr = []; u.xp = xp; r[z][i] = u; return u; };

test('three of a kind wins on rows, columns and diagonals', () => {
  assert.deepEqual(C.wins(G('s s s r d l t a r')).map(l => l.i), [0]);
  assert.deepEqual(C.wins(G('s r d s l t s a r')).map(l => l.i), [3]);
  assert.deepEqual(C.wins(G('s r d r s l t a s')).map(l => l.i), [6]);
  assert.equal(C.wins(G('s s s s s s s s s')).length, 8);
});
test('wild is wild, curse blocks, three wild runes summon a legend', () => {
  assert.equal(C.wins(G('s w s r d l t a r'))[0].sym, 'archer');
  assert.equal(C.wins(G('s w r d r l t a d')).length, 0);
  assert.equal(C.wins(G('x w w r d l t a r')).length, 0);
  assert.equal(C.wins(G('w w w r d l t a r'))[0].sym, 'legend');
});
test('held runes stay, spins cost more each time', () => {
  const r = run(); r.coins = 999; C.spin(r); r.used = []; r.grid[0] = 'frost'; r.grid[4] = 'cleric'; assert.ok(C.toggleHold(r, 0) && C.toggleHold(r, 4)); assert.equal(C.toggleHold(r, 8), false);
  const c = C.lim.spin(r); C.spin(r); assert.equal(r.grid[0], 'frost'); assert.equal(r.grid[4], 'cleric'); assert.ok(C.lim.spin(r) > c); assert.deepEqual(r.held, []);
});
test('a spin is refused without the coins', () => { const r = run(); r.coins = 0; assert.equal(C.spin(r), null); assert.equal(r.spins, 0); });
test('a nudge moves one reel and only pays lines through it', () => {
  const r = run(); r.coins = 99; C.spin(r); r.grid = G('r s t d d d a l r'); r.peek = ['frost', 'frost', 'archer']; r.nudges = 1;
  const x = C.nudge(r, 0); assert.deepEqual([r.grid[0], r.grid[3], r.grid[6]], G('a r d')); assert.equal(x.lines.length, 0); assert.equal(C.nudge(r, 0), null);
});
test('the free summon charges on empty spins and gives the chosen hero', () => {
  const r = run(); assert.ok(C.giftReady(r)); const a = C.takeGift(r, 'cleric'); assert.equal(a.u.f, 'cleric'); assert.equal(C.takeGift(r, 'cleric'), null);
});
test('two merges earn a star, then four more', () => {
  const r = run(); const u = put(r, 'board', 0, 'guard'); for (let i = 0; i < 2; i++) { put(r, 'bench', 0, 'guard'); C.feed(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 }); }
  assert.ok(C.evoReady(u)); C.evolve(r, u, 0); assert.equal(u.f, 'guardA2');
  for (let i = 0; i < 4; i++) { put(r, 'bench', 0, 'guard'); C.feed(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 }); } assert.equal(u.f, 'guardA3'); assert.equal(r.bench[0], null);
});
test('all 15 pairs of classes fuse, both ways round, and same class never does', () => {
  assert.equal(new Set(Object.values(FUSE)).size, 15);
  for (const a of FAMS) for (const b of FAMS) { const r = run(); const x = put(r, 'board', 0, a + 'A2'), y = put(r, 'board', 1, b + 'B2'), k = C.combo(x, y).fuse; if (a === b) assert.equal(k, null); else { const u = C.fuse(r, { z: 'board', i: 0 }, { z: 'board', i: 1 }); assert.equal(u.f, k); assert.equal(FORMS[k].star, 4); assert.equal(r.board[0], null); } }
});
test('the field limit holds, swaps are still allowed', () => {
  const r = run(); for (let i = 0; i < 4; i++) put(r, 'board', i, 'archer'); put(r, 'bench', 0, 'frost');
  assert.equal(C.move(r, { z: 'bench', i: 0 }, { z: 'board', i: 6 }), false); assert.ok(C.move(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 })); assert.equal(r.board[0].f, 'frost'); assert.equal(r.bench[0].f, 'archer');
});
const auto = o => { const r = run(o); r.coins = 200; C.takeGift(r, 'guard'); while (r.phase !== 'over' && r.wave < 40) { while (C.canSpin(r)) C.spin(r); if (C.giftReady(r)) C.takeGift(r, 'archer'); const B = BT.start(r); let n = 0; while (!B.done) { BT.step(B); if (++n > 30 * 600) throw Error('battle never ends'); } C.endWave(r, B.done); if (r.phase === 'reward') C.choose(r, 0); } return r; };
test('every stage and length reaches an end', () => { for (let s = 0; s < 6; s++) for (let d = 0; d < 3; d++) { const r = auto({ stage: s, diff: d }); assert.equal(r.phase, 'over'); assert.ok(r.over.gems > 0 && Number.isFinite(r.over.score)); } });
test('the same seed gives the same run', () => { const a = auto({ seed: 'x' }), b = auto({ seed: 'x' }); a._m = b._m = null; assert.deepEqual(JSON.stringify(a), JSON.stringify(b)); });
test('a run survives saving, and broken saves are refused', () => {
  const r = run(); r.coins = 200; C.spin(r); const c = SV.cleanRun(JSON.parse(JSON.stringify(r))); assert.ok(c); r.ev = []; C.spin(r); C.spin(c); assert.deepEqual(c.grid, r.grid);
  assert.equal(SV.cleanRun({ ...c, grid: ['<img>'] }), null); assert.equal(SV.cleanRun({ ...c, board: [{ f: 'nope' }] }), null); assert.equal(SV.decode('GS1.!!'), null); assert.equal(SV.decode('hello'), null);
});
test('the save code round trips and drops anything unknown', () => {
  SV.S = Object.assign(SV.fresh(), { gems: 77 }); SV.S.seen.archer = 1; const o = SV.decode(SV.code()); assert.equal(o.gems, 77); assert.deepEqual(o.seen, { archer: 1 });
  const bad = SV.clean({ ...SV.fresh(), gems: '9', ups: { dmg: 999, evil: 1 }, seen: { '<b>': 1, constructor: 1 }, daily: { x: 1 } }); assert.equal(bad.gems, 0); assert.equal(bad.ups.dmg, 6); assert.deepEqual(bad.seen, {}); assert.deepEqual(bad.daily, {});
});
test('the copy with more spins counts as further along', () => { const a = SV.fresh(), b = SV.fresh(); a.stats.spins = 5; b.t = 99; assert.ok(SV.ahead(a, b)); assert.ok(!SV.ahead(b, a)); });
test('the daily is the same all day and always has two different twists', () => { for (let i = 1; i < 29; i++) { const d = '2027-02-' + String(i).padStart(2, '0'), a = SV.dailyFor(d); assert.deepEqual(a, SV.dailyFor(d)); assert.notEqual(a.daily[0], a.daily[1]); } });
test('kills give levels, and every second level gives a skill', () => {
  const r = run(); C.gainXp(r, C.xpNeed(1)); assert.equal(r.hunter.lv, 2); assert.equal(r.picks, 1);
  const a = C.hunterStats(r).atk; C.gainXp(r, C.xpNeed(2)); assert.ok(C.hunterStats(r).atk > a); assert.equal(r.picks, 1);
  r.skillOpts = ['edge', 'step', 'loot']; const b = C.hunterStats(r).atk; assert.equal(C.takeSkill(r, 0), 'edge'); assert.ok(C.hunterStats(r).atk > b); assert.equal(r.skillOpts, null);
});
test('a raised monster joins, a second one of its kind levels it up, and the limit holds', () => {
  const r = run(), max = C.lim.shades(r); r.raise = ['goblin']; assert.equal(C.takeShade(r, 0).lv, 1); r.raise = ['goblin']; assert.equal(C.takeShade(r, 0).lv, 2);
  for (const k of ['slime', 'ogre', 'knight']) { r.raise = [k]; C.takeShade(r, 0); assert.ok(r.shades.length <= max); }
  assert.ok(r.shades.some(s => s.k === 'goblin'), 'the strongest shade is kept');
});
test('Overdrive needs a full charge and a target, then hits everything once', () => {
  const r = run(); r.board[0] = C.newUnit(r, 'guard'); const b = MM.battle.start(r); r.ult = 100; assert.equal(MM.battle.overdrive(b), false);
  while (b.mons.filter(m => m.hp > 0 && m.y > 0).length < 2) MM.battle.step(b);
  r.ult = 99; assert.equal(MM.battle.overdrive(b), false); r.ult = 100; const hp = b.mons.map(m => m.hp); assert.equal(MM.battle.overdrive(b), true); assert.ok(b.mons.every((m, i) => m.hp < hp[i] || m.hp <= 0)); assert.ok(r.ult < 100);
});
test('daily quests are three different ones, count up, and pay out once', () => {
  const q = SV.questsFor('2027-03-01'); assert.equal(new Set(q).size, 3); SV.S = SV.fresh();
  assert.equal(SV.quest(q[0].ev, q[0].n - 1, '2027-03-01').length, 0); assert.equal(SV.quest(q[0].ev, 5, '2027-03-01').length, 1); assert.equal(SV.quest(q[0].ev, 5, '2027-03-01').length, 0);
  SV.quest(q[0].ev, 1, '2027-03-02'); assert.equal(SV.S.dq.v.reduce((a, b) => a + b, 0) <= 1, true);
});
test('rank goes from E to S and never past it', () => { const s = SV.fresh(); assert.equal(SV.rank(s), 0); for (const u of MM.UPS) s.ups[u.id] = u.max; for (const a of MM.ACH) s.ach[a.id] = 1; for (let i = 0; i < 6; i++) for (let d = 0; d < 3; d++) s.clears[i + '-' + d] = 1; assert.equal(SV.rank(s), 5); });
