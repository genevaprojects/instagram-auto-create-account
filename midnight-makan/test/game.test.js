// Run with: node --test test/*.test.js
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } };
for (const f of ['data', 'core', 'battle', 'save']) require(path.join(__dirname, '../js/' + f + '.js'));
const { core: C, battle: BT, save: SV, FORMS, FUSE, FAMS } = globalThis.MM;
const run = (o = {}) => { const r = C.newRun({ seed: 'test', ...o }); r.ev = []; return r; };
const G = s => s.split(' ').map(x => ({ s: 'satay', r: 'roti', d: 'durian', l: 'laksa', t: 'teh', a: 'ais', w: 'chilli', c: 'coin', x: 'smoke' })[x]);
const put = (r, z, i, f, xp = 0) => { const u = C.newUnit(r, f); u.tr = []; u.xp = xp; r[z][i] = u; return u; };

test('three of a kind wins on rows, columns and diagonals', () => {
  assert.deepEqual(C.wins(G('s s s r d l t a r')).map(l => l.i), [0]);
  assert.deepEqual(C.wins(G('s r d s l t s a r')).map(l => l.i), [3]);
  assert.deepEqual(C.wins(G('s r d r s l t a s')).map(l => l.i), [6]);
  assert.equal(C.wins(G('s s s s s s s s s')).length, 8);
});
test('chilli is wild, smoke blocks, three chillies call a chef', () => {
  assert.equal(C.wins(G('s w s r d l t a r'))[0].sym, 'satay');
  assert.equal(C.wins(G('s w r d r l t a d')).length, 0);
  assert.equal(C.wins(G('x w w r d l t a r')).length, 0);
  assert.equal(C.wins(G('w w w r d l t a r'))[0].sym, 'chef');
});
test('held tiles stay, spins cost more each time', () => {
  const r = run(); r.coins = 999; C.spin(r); r.cooked = []; r.grid[0] = 'ais'; r.grid[4] = 'teh'; assert.ok(C.toggleHold(r, 0) && C.toggleHold(r, 4)); assert.equal(C.toggleHold(r, 8), false);
  const c = C.lim.spin(r); C.spin(r); assert.equal(r.grid[0], 'ais'); assert.equal(r.grid[4], 'teh'); assert.ok(C.lim.spin(r) > c); assert.deepEqual(r.held, []);
});
test('a spin is refused without the coins', () => { const r = run(); r.coins = 0; assert.equal(C.spin(r), null); assert.equal(r.spins, 0); });
test('a nudge moves one reel and only pays lines through it', () => {
  const r = run(); r.coins = 99; C.spin(r); r.grid = G('r s t d d d a l r'); r.peek = ['ais', 'ais', 'satay']; r.nudges = 1;
  const x = C.nudge(r, 0); assert.deepEqual([r.grid[0], r.grid[3], r.grid[6]], G('a r d')); assert.equal(x.lines.length, 0); assert.equal(C.nudge(r, 0), null);
});
test('the simmer pot fills on dry spins and serves the chosen dish', () => {
  const r = run(); assert.ok(C.potReady(r)); const a = C.servePot(r, 'teh'); assert.equal(a.u.f, 'teh'); assert.equal(C.servePot(r, 'teh'), null);
});
test('two feeds earn a star, then four more', () => {
  const r = run(); const u = put(r, 'board', 0, 'roti'); for (let i = 0; i < 2; i++) { put(r, 'bench', 0, 'roti'); C.feed(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 }); }
  assert.ok(C.evoReady(u)); C.evolve(r, u, 0); assert.equal(u.f, 'rotiA2');
  for (let i = 0; i < 4; i++) { put(r, 'bench', 0, 'roti'); C.feed(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 }); } assert.equal(u.f, 'rotiA3'); assert.equal(r.bench[0], null);
});
test('all 15 pairs of families fuse, both ways round, and same family never does', () => {
  assert.equal(new Set(Object.values(FUSE)).size, 15);
  for (const a of FAMS) for (const b of FAMS) { const r = run(); const x = put(r, 'board', 0, a + 'A2'), y = put(r, 'board', 1, b + 'B2'), k = C.combo(x, y).fuse; if (a === b) assert.equal(k, null); else { const u = C.fuse(r, { z: 'board', i: 0 }, { z: 'board', i: 1 }); assert.equal(u.f, k); assert.equal(FORMS[k].star, 4); assert.equal(r.board[0], null); } }
});
test('the field limit holds, swaps are still allowed', () => {
  const r = run(); for (let i = 0; i < 4; i++) put(r, 'board', i, 'satay'); put(r, 'bench', 0, 'ais');
  assert.equal(C.move(r, { z: 'bench', i: 0 }, { z: 'board', i: 6 }), false); assert.ok(C.move(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 })); assert.equal(r.board[0].f, 'ais'); assert.equal(r.bench[0].f, 'satay');
});
const auto = o => { const r = run(o); r.coins = 200; C.servePot(r, 'roti'); while (r.phase !== 'over' && r.wave < 40) { while (C.canSpin(r)) C.spin(r); if (C.potReady(r)) C.servePot(r, 'satay'); const B = BT.start(r); let n = 0; while (!B.done) { BT.step(B); if (++n > 30 * 600) throw Error('battle never ends'); } C.endWave(r, B.done); if (r.phase === 'reward') C.choose(r, 0); } return r; };
test('every stage and length reaches an end', () => { for (let s = 0; s < 5; s++) for (let d = 0; d < 3; d++) { const r = auto({ stage: s, diff: d }); assert.equal(r.phase, 'over'); assert.ok(r.over.stamps > 0 && Number.isFinite(r.over.score)); } });
test('the same seed gives the same run', () => { const a = auto({ seed: 'x' }), b = auto({ seed: 'x' }); a._m = b._m = null; assert.deepEqual(JSON.stringify(a), JSON.stringify(b)); });
test('a run survives saving, and broken saves are refused', () => {
  const r = run(); r.coins = 200; C.spin(r); const c = SV.cleanRun(JSON.parse(JSON.stringify(r))); assert.ok(c); r.ev = []; C.spin(r); C.spin(c); assert.deepEqual(c.grid, r.grid);
  assert.equal(SV.cleanRun({ ...c, grid: ['<img>'] }), null); assert.equal(SV.cleanRun({ ...c, board: [{ f: 'nope' }] }), null); assert.equal(SV.decode('MM1.!!'), null); assert.equal(SV.decode('hello'), null);
});
test('the save code round trips and drops anything unknown', () => {
  SV.S = Object.assign(SV.fresh(), { stamps: 77 }); SV.S.seen.satay = 1; const o = SV.decode(SV.code()); assert.equal(o.stamps, 77); assert.deepEqual(o.seen, { satay: 1 });
  const bad = SV.clean({ ...SV.fresh(), stamps: '9', ups: { dmg: 999, evil: 1 }, seen: { '<b>': 1, constructor: 1 }, daily: { x: 1 } }); assert.equal(bad.stamps, 0); assert.equal(bad.ups.dmg, 6); assert.deepEqual(bad.seen, {}); assert.deepEqual(bad.daily, {});
});
test('the copy with more spins counts as further along', () => { const a = SV.fresh(), b = SV.fresh(); a.stats.spins = 5; b.t = 99; assert.ok(SV.ahead(a, b)); assert.ok(!SV.ahead(b, a)); });
test('the daily is the same all day and always has two different twists', () => { for (let i = 1; i < 29; i++) { const d = '2027-02-' + String(i).padStart(2, '0'), a = SV.dailyFor(d); assert.deepEqual(a, SV.dailyFor(d)); assert.notEqual(a.daily[0], a.daily[1]); } });
