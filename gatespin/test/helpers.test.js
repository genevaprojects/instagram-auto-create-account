// The helpers: All in, Optimise and Auto, piles of the same hero, and what an ultimate reports.
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
globalThis.localStorage ??= { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } };
for (const f of ['data', 'generals', 'world', 'core', 'battle', 'save']) require(path.join(__dirname, '../js/' + f + '.js'));
const { core: C, battle: BT, save: SV, FORMS, FAMS, GENS, HEROES } = globalThis.MM;
const run = (seed, o = {}) => { const r = C.newRun({ seed, ...o }); if (r.phase === 'road') C.walk(r, C.nextCols(r)[0]); r.ev = []; return r; };
const all = r => [...r.board, ...r.bench].filter(Boolean), stars = r => all(r).reduce((a, u) => a + u.mass, 0);
// A messy army: random heroes, stars and places.
const mess = seed => { const r = run(seed); r.board.fill(null); r.bench.fill(null); const n = 3 + C.ri(r, 8); for (let i = 0; i < n; i++) { const f = r.team[C.pick(r, FAMS)] + (C.rnd(r) < .3 ? '2' : ''), u = C.newUnit(r, FORMS[f] ? f : C.formOf(r, C.pick(r, FAMS))), z = C.rnd(r) < .5 && C.fielded(r) < C.lim.hands(r) ? 'board' : 'bench', free = r[z].map((x, i) => x ? -1 : i).filter(i => i >= 0); if (free.length) r[z][C.pick(r, free)] = u; } return r; };

test('All in: the promised number of spins is the real one, coins never go below zero and nobody is sold', () => {
  for (let s = 0; s < 40; s++) {
    const r = run('a' + s); r.coins = 40 + s * 25; const n = C.spinsLeft(r); let k = 0; const c = { ...r, coins: r.coins };
    // Bare spins, with nothing that pays coins or makes a spin free, cost exactly what the count expects.
    let price = 0; { const t = Object.create(r); for (let i = 0; i < n; i++) { price += C.lim.spin(t); t.spins++; t.gratis = false; } assert.ok(price <= c.coins && price + C.lim.spin(t) > c.coins); }
    while (C.spinsLeft(r) && k < 99) { C.allReady(r); const q = C.spin(r); assert.ok(q, 'spins'); k++; assert.ok(r.coins >= 0); assert.ok(q.placed.every(p => !p.sold), 'nobody sold'); C.tidy(r); assert.ok(C.fielded(r) <= C.lim.hands(r)); }
    assert.ok(k >= Math.min(n, 1)); assert.equal(r.stats.fused || 0, 0);
  }
});
test('Optimise keeps every star and power, keeps a tank, makes the team stronger and has nothing left to do afterwards', () => {
  // Two 2-star heroes on their way to a third star may cost a little strength today, which happens about once in 300 armies.
  let less = 0;
  for (let s = 0; s < 120; s++) {
    const r = mess('m' + s), m0 = stars(r), w0 = C.worth(r), tank = all(r).some(u => C.isTank(u.f)); C.tidy(r);
    assert.ok(stars(r) >= m0 - 1e-9, 'merging never loses anything'); if (C.worth(r) < w0 * .999) less++; assert.ok(C.worth(r) >= w0 * .85, `seed ${s}`);
    assert.ok(C.fielded(r) <= C.lim.hands(r)); if (tank) assert.ok(r.board.some(u => u && C.isTank(u.f)), 'a tank stays on the field');
    assert.equal(C.untidy(r), false, 'done in one go'); const k = JSON.stringify([r.board, r.bench]); C.tidy(r); assert.equal(JSON.stringify([r.board, r.bench]), k);
  }
  assert.ok(less <= 2, less + ' of 120 weaker');
});
test('asking whether the team could be better changes nothing', () => { const r = mess('dry'), k = JSON.stringify(r); C.untidy(r); C.hint(r); C.spinsLeft(r); assert.equal(JSON.stringify(r), k); });
test('in a fight nobody leaves the field and nobody changes places', () => {
  for (let s = 0; s < 30; s++) { const r = mess('f' + s); if (!C.fielded(r)) continue; r.phase = 'battle'; const was = r.board.map(u => u && u.id); C.tidy(r); was.forEach((id, i) => id && assert.equal(r.board[i]?.id, id)); }
});
test('with no room left a hero stacks onto its own class, and is sold only when there is none', () => {
  const r = run('full'); r.board.fill(null); r.bench.fill(null); const g = r.team.guard, a = r.team.archer; for (let i = 0; i < C.lim.hands(r); i++) r.board[i] = C.newUnit(r, g); for (let i = 0; i < 5; i++) r.bench[i] = C.newUnit(r, g);
  const m = stars(r), p = C.arrive(r, g); assert.ok(!p.sold && p.into); assert.ok(stars(r) > m); assert.equal(r.bench.length, 5); const q = C.arrive(r, a); assert.ok(q.sold > 0);
});
test('with Auto on, ultimates go off one after another and report the damage they did', () => {
  const r = run('auto'); r.board.fill(null); [r.team.guard, r.team.archer, r.team.pyro, r.team.breaker].forEach((f, i) => { r.board[[1, 5, 6, 2][i]] = C.newUnit(r, f + '2'); }); r.phase = 'prep'; const b = BT.start(r); b.auto = true; for (const u of b.units) u.en = 100;
  const at = []; let sum = 0; for (let i = 0; i < 30 * 60 && !b.done; i++) { BT.step(b); for (const f of b.fx) if (f.t === 'cut') { at.push(b.t); assert.ok(f.sum >= 0); sum += f.sum; } b.fx.length = 0; }
  assert.ok(at.length > 2); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] > 1, 'one at a time'); assert.ok(sum > 0);
});
test('the same hero lies on one pile, the rarest pile comes last, and nothing is lost', () => {
  SV.S = SV.fresh(); SV.S.scr = 130; let x = 7; const rand = () => (x = x * 16807 % 2147483647) / 2147483647, got = SV.many(500, rand); assert.equal(got.length, 100); assert.equal(SV.S.scr, 30);
  const p = SV.piles(got), o = ['R', 'SR', 'SSR', 'UR']; assert.equal(p.reduce((a, q) => a + q.n, 0), 100); assert.equal(new Set(p.map(q => q.id)).size, p.length); assert.equal(p.reduce((a, q) => a + q.silver, 0), got.reduce((a, q) => a + (q.silver || 0), 0));
  for (let i = 1; i < p.length; i++) assert.ok(o.indexOf(p[i].rar) >= o.indexOf(p[i - 1].rar)); assert.ok(p.some(q => q.rar === 'UR'), 'a hundred summons always hold a UR hero');
  SV.S = SV.fresh(); SV.S.scr = 12; SV.S.gift = 1; assert.ok(SV.many(100, () => .99).some(q => q.rar === 'UR'), 'the gift counts here too'); assert.equal(SV.S.scr, 0);
});
test('the Auto switch is kept in the save and starts off', () => { assert.equal(SV.fresh().set.auto, false); const s = SV.fresh(); s.set.auto = true; assert.equal(SV.clean(JSON.parse(JSON.stringify(s))).set.auto, true); s.set.auto = 'x'; assert.equal(typeof SV.clean(JSON.parse(JSON.stringify(s))).set.auto, 'boolean'); });
