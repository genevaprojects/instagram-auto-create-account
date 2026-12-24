// The parts that keep runs different: lucky merges, powers, spells, marks, omens, twists, pairs, depths.
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
globalThis.localStorage ??= { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } };
for (const f of ['data', 'world', 'core', 'battle', 'save']) require(path.join(__dirname, '../js/' + f + '.js'));
const { play } = require('../tools/bots.js');
const MM = globalThis.MM, { core: C, battle: BT, save: SV, POWERS, MARKS, OMENS, TWISTS, SPELLS, DUOS, NEWR, RELICS, DEPTHS } = MM;
const run = (o = {}) => { const r = C.newRun({ seed: 'v', ...o }); r.ev = []; return r; };
const put = (r, z, i, f, xp = 0) => { const u = C.newUnit(r, f); u.tr = []; u.xp = xp; r[z][i] = u; return u; };
const B = (z, i) => ({ z, i }), G = 'archer guard breaker pyro cleric frost'.split(' ');

test('merges turn out lucky about as often as promised, and a dry spell raises the chance', () => {
  const r = run(), n = { plain: 0, great: 0, perfect: 0, wonder: 0 }; let first = 0, firsts = 0, dry = 0, top = 0;
  for (let i = 0; i < 6000; i++) { r.board.fill(null); r.bench.fill(null); const p = C.luckOf(r); if (!r.unl) firsts++; const was = r.unl; put(r, 'board', 0, 'archer'); put(r, 'bench', 0, 'archer'); const q = C.feed(r, B('bench', 0), B('board', 0)); n[q.luck || 'plain']++; if (!was && q.luck) first++; dry = q.luck ? 0 : dry + 1; top = Math.max(top, dry); assert.equal(C.luckOf(r) > p, !q.luck && p < .75); r.ev.length = 0; }
  assert.ok(Math.abs(first / firsts - .32) < .04, 'first chance ' + first / firsts); assert.ok(n.great > n.perfect && n.perfect > n.wonder && n.wonder > 50); assert.ok(top < 20);
});
test('great counts double, perfect fills the star, wonder also rolls a power', () => {
  const seen = new Set();
  for (let i = 0; i < 400 && seen.size < 4; i++) { const r = run({ seed: 'm' + i }), u = put(r, 'board', 0, 'archerA2'); put(r, 'bench', 0, 'archer'); const q = C.feed(r, B('bench', 0), B('board', 0)); seen.add(q.luck);
    if (!q.luck) assert.equal(u.xp, 1); if (q.luck === 'great') assert.equal(u.xp, 2); if (q.luck === 'perfect') { assert.equal(MM.FORMS[u.f].star, 3); assert.equal(u.pw.length, 1); } if (q.luck === 'wonder') assert.equal(u.pw.length, 2); }
  assert.equal(seen.size, 4);
});
test('the merge preview matches what a plain merge does', () => {
  for (const [f, xp, lv] of [['archer', 0, 0], ['archer', 1, 0], ['archerA2', 3, 0], ['archerA3', 0, 0], ['archerA3', 2, 0], ['archerA3', 2, 1]]) for (let i = 0; i < 12; i++) {
    const r = run({ seed: 'p' + f + xp + i }), u = put(r, 'board', 0, f, xp), a = put(r, 'bench', 0, 'archer'); u.lv = lv; u.pw = []; const o = C.outcome(u, a), q = C.feed(r, B('bench', 0), B('board', 0)); if (q.luck) continue;
    assert.equal(o.up === 'star', q.evolve || u.f !== f); assert.equal(o.up === 'power' || o.up === 'level', u.lv > lv); if (o.up === 'power') assert.equal(u.pw.length, 1); if (o.up === 'level') assert.equal(u.pw.length, 0);
  }
});
test('powers pass on, never repeat, stop at four, work on every hero, and can be rerolled for coins', () => {
  const r = run(); for (const f of Object.keys(MM.FORMS)) { const u = put(r, 'board', 0, f); for (let i = 0; i < 6; i++) C.givePower(r, u); assert.equal(u.pw.length, 4); assert.equal(new Set(u.pw).size, 4); for (const v of Object.values(C.stats(r, u, 0))) if (typeof v === 'number') assert.ok(Number.isFinite(v)); }
  const u = r.board[0], old = [...u.pw], c = C.rerollCost(r); r.coins = c; assert.ok(C.rerollPower(r, B('board', 0), 1)); assert.equal(r.coins, 0); assert.notEqual(u.pw[1], old[1]); assert.equal(new Set(u.pw).size, 4); assert.ok(C.rerollCost(r) > c); assert.equal(C.rerollPower(r, B('board', 0), 1), null);
  const x = put(r, 'board', 1, 'archerA2'), y = put(r, 'board', 2, 'guardA2'); x.pw = ['storm']; y.pw = ['midas']; const z = C.fuse(r, B('board', 1), B('board', 2)); assert.ok(z.pw.includes('storm') && z.pw.includes('midas') && z.pw.length >= 3);
});
test('every power changes a fight', () => { for (const k in POWERS) { const r = run(), u = put(r, 'board', 0, 'archerA3'), a = C.stats(r, u, 0); u.pw = [k]; const o = put(r, 'board', 1, 'guard'), b = C.stats(r, u, 0); if (k === 'leader') { u.pw = []; const p = C.stats(r, o, 1).spd; u.pw = [k]; assert.ok(C.stats(r, o, 1).spd > p); } else assert.notDeepEqual(a, b, k); } });

const fight = (o = {}) => { const r = run(o); put(r, 'board', 0, 'guardA2'); put(r, 'board', 5, 'clericA2'); r.wave = 6; const b = BT.start(r); for (let i = 0; i < 150; i++) BT.step(b); b.fx.length = 0; return [r, b]; };
test('every line cast in a fight has a spell, and each one does its job', () => {
  for (const k in SPELLS) { const [r, b] = fight(), on = b.mons.filter(g => g.hp > 0 && g.y > -6), hp = on.map(g => g.hp); assert.ok(on.length > 2); b.units.forEach(u => { u.hp = u.max * .3; }); r.hp = 5; const c = r.coins;
    BT.cast(b, { lines: [{ sym: k }], sparks: 0 }); assert.ok(b.fx.some(f => f.t === 'spell' && f.k === k));
    const hurt = on.some((g, i) => g.hp < hp[i]); if (['archer', 'breaker', 'frost', 'legend'].includes(k)) assert.ok(hurt, k); if (k === 'pyro') assert.ok(on.every(g => g.burnT > 0)); if (k === 'guard') assert.ok(b.units.every(u => u.shield > 0)); if (k === 'cleric') { assert.ok(b.units.every(u => u.hp > u.max * .3)); assert.equal(r.hp, 6); } if (k === 'coin') assert.equal(r.coins, c + on.length * 2); if (k === 'frost') assert.ok(on.some(g => g.frz > 1)); }
});
test('kills charge Rush spins, at most three wait, and they are free without raising the price', () => {
  const [r] = fight(); r.rush = r.rushN = 0; C.rushUp(r, C.lim.rush(r)); assert.equal(r.rushN, 1); C.rushUp(r, 999); assert.equal(r.rushN, 3); r.coins = 0; r.spins = 3; assert.ok(C.spin(r)); assert.equal(r.rushN, 2); assert.equal(r.spins, 3);
});
test('marks pay when they are part of a line', () => {
  const set = k => { const r = run(); r.coins = 999; C.spin(r); r.grid = ['guard', 'archer', 'frost', 'archer', 'archer', 'archer', 'pyro', 'cleric', 'breaker']; r.peek = ['pyro', 'frost', 'frost']; r.hp = 5; r.gratis = false; r.used = []; r.nudges = 1; r.bench.fill(null); r.board.fill(null);
    // The middle row wins after a nudge brings the last archer down.
    r.grid[0] = 'archer'; r.grid[3] = 'frost'; r.mk = Array(9).fill(null); r.mk[4] = k; return [r, C.nudge(r, 0), r]; };
  let [r, q] = set('gild'); assert.equal(q.lines.length, 1); assert.equal(q.coins, 10); [r, q] = set('echo'); assert.equal(q.heroes.length, 2); [r, q] = set('star'); assert.equal(MM.FORMS[q.heroes[0]].star, 2); [r, q] = set('mend'); assert.equal(r.hp, 6); [r, q] = set('clover'); assert.equal(C.lim.spin(r), 0); [r, q] = set('spark'); assert.ok(r.ult >= 25);
  r = run(); r.coins = 999; C.spin(r); r.used = []; r.grid[4] = 'frost'; r.mk.fill(null); r.mk[4] = 'anchor'; C.spin(r); assert.equal(r.grid[4], 'frost');
});
test('extra lines only win with their relic', () => { const g = ['archer', 'guard', 'archer', 'frost', 'archer', 'pyro', 'cleric', 'breaker', 'cleric'], r = run(); assert.equal(C.wins(g, r).length, 0); r.relics.push('rails'); r._m = null; assert.equal(C.wins(g, r).length, 1); });

const auto = (o, sk = 1) => { const w = play({ seed: 'z', ...o }, sk); assert.ok(w); return w; };
test('every omen can be picked and played', () => { for (const id in OMENS) { const r = C.newRun({ seed: 'o' + id, omens: true }); r.offer.opts[0].id = id; C.choose(r, 0); assert.equal(r.phase, 'prep'); assert.equal(r.omen, id); assert.ok(r.hp > 0 && C.lim.hands(r) > 0); assert.ok(SV.cleanRun(JSON.parse(JSON.stringify(r))), id); } });
test('every twist starts a wave that can end', () => { for (const id in TWISTS) for (const w of [5, 13]) { const r = run(); put(r, 'board', 0, 'guardA3'); put(r, 'board', 5, 'archerA3'); r.wave = w; r.twist = id; const b = BT.start(r); let n = 0; while (!b.done && n++ < 9000) BT.step(b); assert.ok(b.done, id + ' ' + w); } });
test('runs with omens end at every depth, and deeper is harder on paper', () => { for (let d = 0; d <= DEPTHS.length; d++) auto({ stage: d % 6, diff: 1, depth: d, omens: true, seed: 'd' + d }, d % 2); const a = run({ depth: 2 }), b = run({ depth: 7 }); assert.ok(C.M(b, 'monHp') > C.M(a, 'monHp')); });
test('every pair is two real relics and pays when both are held', () => { for (const d of DUOS) { assert.ok(RELICS[d.a] && RELICS[d.b], d.id); const r = run(); r.relics.push(d.a); assert.equal(C.duos(r).length, 0); r.relics.push(d.b); assert.deepEqual(C.duos(r).map(x => x.id), [d.id]); } });
test('relics that are still locked are never offered', () => { for (let i = 0; i < 80; i++) { const r = run({ seed: 'k' + i, known: 3 }); r.wave = 10; for (const o of C.relicOpts(r, 3)) assert.ok(NEWR.indexOf(o.id) < 3, o.id); } });
test('a run saved before all this still opens, and made-up marks, omens and powers are refused', () => {
  const r = JSON.parse(JSON.stringify(run())); for (const k of ['omen', 'twist', 'marks', 'mk', 'pmk', 'rush', 'rushN', 'heat', 'depth', 'known', 'spot', 'unl', 'prr']) delete r[k];
  const o = SV.cleanRun(r); assert.ok(o); assert.equal(C.lim.rush(o) > 0, true); o.coins = 99; assert.ok(C.spin(o));
  const bad = f => { const q = JSON.parse(JSON.stringify(run())); f(q); assert.equal(SV.cleanRun(q), null); };
  bad(q => { q.omen = 'nope'; }); bad(q => { q.mk[0] = 'nope'; }); bad(q => { q.marks = { nope: 2 }; }); bad(q => { q.twist = 'x'; }); bad(q => { q.depth = 99; }); bad(q => { q.board[0] = { ...C.newUnit(q, 'archer'), pw: ['nope'] }; });
});
test('no text here has a long dash or an emoji', () => { for (const o of [POWERS, MARKS, OMENS, TWISTS, SPELLS, DUOS, DEPTHS]) assert.doesNotMatch(JSON.stringify(o), /[\u2013\u2014\u{1f300}-\u{1faff}]/u); });
