// The parts that keep runs different: lucky merges, powers, spells, marks, omens, twists, pairs, depths.
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
globalThis.localStorage ??= { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } };
for (const f of ['data', 'generals', 'world', 'core', 'battle', 'save']) require(path.join(__dirname, '../js/' + f + '.js'));
const { play } = require('../tools/bots.js');
const MM = globalThis.MM, { core: C, battle: BT, save: SV, POWERS, MARKS, OMENS, TWISTS, GENS, FORMS, FAMS, KINGS, OATHS, FEATS, RAR, PITY, DUOS, NEWR, RELICS, DEPTHS } = MM;
const run = (o = {}) => { const r = C.newRun({ seed: 'v', ...o }); if (r.phase === 'road') C.walk(r, C.nextCols(r)[0]); r.ev = []; return r; };
const put = (r, z, i, f, xp = 0) => { const u = C.newUnit(r, FORMS[f] ? f : C.formOf(r, f));  u.xp = xp; r[z][i] = u; return u; };
const B = (z, i) => ({ z, i }), G = 'archer guard breaker pyro cleric frost'.split(' ');

test('merges turn out lucky about as often as promised, and a dry spell raises the chance', () => {
  const r = run(), n = { plain: 0, great: 0, perfect: 0, wonder: 0 }; let first = 0, firsts = 0, dry = 0, top = 0;
  for (let i = 0; i < 6000; i++) { r.board.fill(null); r.bench.fill(null); const p = C.luckOf(r); if (!r.unl) firsts++; const was = r.unl; put(r, 'board', 0, 'archer'); put(r, 'bench', 0, 'archer'); const q = C.feed(r, B('bench', 0), B('board', 0)); n[q.luck || 'plain']++; if (!was && q.luck) first++; dry = q.luck ? 0 : dry + 1; top = Math.max(top, dry); assert.equal(C.luckOf(r) > p, !q.luck && p < .75); r.ev.length = 0; }
  assert.ok(Math.abs(first / firsts - (MM.LUCK.great + MM.LUCK.perfect + MM.LUCK.wonder)) < .04, 'first chance ' + first / firsts); assert.ok(n.great > n.perfect && n.perfect > n.wonder && n.wonder > 50); assert.ok(top < 28);
});
test('great counts double, perfect three times, wonder also rolls a power', () => {
  const seen = new Set();
  for (let i = 0; i < 400 && seen.size < 4; i++) { const r = run({ seed: 'm' + i }), u = put(r, 'board', 0, 'taishici2'); put(r, 'bench', 0, 'archer'); const q = C.feed(r, B('bench', 0), B('board', 0)); seen.add(q.luck);
    assert.equal(u.xp, { great: 2, perfect: 3, wonder: 3 }[q.luck] || 1); assert.equal(u.pw.length, q.luck === 'wonder' ? 1 : 0); }
  assert.equal(seen.size, 4);
  for (let i = 0, hit = 0; !hit; i++) { const r = run({ seed: 'n' + i }), u = put(r, 'board', 0, 'taishici'); put(r, 'bench', 0, 'archer'); if (C.feed(r, B('bench', 0), B('board', 0)).luck === 'perfect') { hit = 1; assert.equal(MM.FORMS[u.f].star, 2); assert.equal(u.xp, 2); } }
});
test('the merge preview matches what a plain merge does', () => {
  for (const [f, xp, lv] of [['archer', 0, 0], ['archer', 1, 0], ['taishici2', 3, 0], ['taishici3', 0, 0], ['taishici3', 2, 0], ['taishici3', 2, 1]]) for (let i = 0; i < 12; i++) {
    const r = run({ seed: 'p' + f + xp + i }), u = put(r, 'board', 0, f, xp), a = put(r, 'bench', 0, 'archer'); u.lv = lv; u.pw = []; const o = C.outcome(u, a), q = C.feed(r, B('bench', 0), B('board', 0)); if (q.luck) continue;
    assert.equal(o.up === 'star', u.f !== C.formOf(r, 'archer', MM.FORMS[f]?.star || 1) && FORMS[u.f].star > (FORMS[f]?.star || 1)); assert.equal(o.up === 'power' || o.up === 'level', u.lv > lv); if (o.up === 'power') assert.equal(u.pw.length, 1); if (o.up === 'level') assert.equal(u.pw.length, 0);
  }
});
test('powers pass on, never repeat, stop at four (six when fused), work on every hero, and can be rerolled for coins', () => {
  const r = run(); for (const f of Object.keys(MM.FORMS)) { const u = put(r, 'board', 0, f), n = FORMS[f].star > 3 ? 6 : 4; for (let i = 0; i < 8; i++) C.givePower(r, u); assert.equal(u.pw.length, n); assert.equal(new Set(u.pw).size, n); for (const v of Object.values(C.stats(r, u, 0))) if (typeof v === 'number') assert.ok(Number.isFinite(v)); }
  const u = put(r, 'board', 0, 'zhoutai3'); for (let i = 0; i < 4; i++) C.givePower(r, u); const old = [...u.pw], c = C.rerollCost(r); r.coins = c; assert.ok(C.rerollPower(r, B('board', 0), 1)); assert.equal(r.coins, 0); assert.notEqual(u.pw[1], old[1]); assert.equal(new Set(u.pw).size, 4); assert.ok(C.rerollCost(r) > c); assert.equal(C.rerollPower(r, B('board', 0), 1), null);
  const x = put(r, 'board', 1, 'taishici2'), y = put(r, 'board', 2, 'taishici2'); x.pw = ['storm']; y.pw = ['midas']; C.feed(r, B('board', 2), B('board', 1)); assert.ok(x.pw.includes('storm') && x.pw.includes('midas'));
});
test('every power changes a fight', () => { for (const k in POWERS) { const r = run(), u = put(r, 'board', 0, 'taishici3'), a = C.stats(r, u, 0); u.pw = [k]; const o = put(r, 'board', 1, 'guard'), b = C.stats(r, u, 0); if (k === 'leader') { u.pw = []; const p = C.stats(r, o, 1).spd; u.pw = [k]; assert.ok(C.stats(r, o, 1).spd > p); } else assert.notDeepEqual(a, b, k); } });

const fight = (o = {}) => { const r = run(o); put(r, 'board', 0, 'zhoutai2'); put(r, 'board', 5, 'xiaoqiao2'); r.wave = 6; const b = BT.start(r); b.hpK *= 60; for (let i = 0; i < 150; i++) BT.step(b); b.fx.length = 0; return [r, b]; };
test('every ultimate does what its words say', () => {
  for (const g in GENS) { const G = GENS[g], d = G.ult.do, r = run(G.rar === 'M' ? {} : { team: { ...run().team, [G.fam]: g } }); put(r, 'board', 0, 'zhoutai2'); put(r, 'board', 5, 'xiaoqiao2'); const me = put(r, 'board', 1, G.rar === 'M' ? g : g + '2'); r.wave = 6; const b = BT.start(r); b.hpK *= 60; for (let i = 0; i < 150; i++) BT.step(b);
    b.fx.length = 0; r.hp = 5; const on = b.mons.filter(m => m.hp > 0 && m.y > -6), hp = on.map(m => m.hp), l = b.units.find(u => u.id === me.id); assert.ok(on.length > 2); b.units.forEach(u => { u.hp = u.max * .3; u.shield = 0; u.dead = false; });
    l.en = 99; assert.equal(BT.unleash(b, me.id), false, g); l.en = 100; assert.equal(BT.unleash(b, me.id), true, g); assert.ok(l.en < 50, g); assert.ok(b.fx.some(f => f.t === 'cut' && f.g === g && f.by === 'tap'), g);
    if (d.hit || d.arrows || d.big || d.zap) assert.ok(on.some((m, i) => m.hp < hp[i]), g + ' hurts'); if (d.burn) assert.ok(on.some(m => m.burnT > 0 || m.hp <= 0), g + ' burns'); if (d.freeze) assert.ok(on.some(m => m.frz > 0 || m.hp <= 0), g + ' stops');
    if (d.shield) assert.ok(b.units.every(u => u.shield > 0), g + ' shields'); if (d.heal) assert.ok(b.units.every(u => u.hp > u.max * .3), g + ' heals'); if (d.wall) assert.equal(r.hp, 5 + d.wall, g); }
});
test('a line in a fight calls that hero, also when the hero is not on the field, and coins pay', () => {
  for (const k of [...FAMS, 'legend', 'coin']) { const [r, b] = fight(), c = r.coins, hp = b.mons.reduce((a, g) => a + g.hp, 0); BT.cast(b, { lines: [{ sym: k }], heroes: [], sparks: 0 }); if (k === 'coin') assert.ok(r.coins > c); else assert.ok(b.fx.some(f => f.t === 'cut' && f.by === 'line' && (k === 'legend' || GENS[f.g].fam === k)), k); assert.ok(b.mons.reduce((a, g) => a + g.hp, 0) <= hp); }
});
test('energy fills in a fight, and a full hero acts alone when nobody taps', () => {
  const r = run(); put(r, 'board', 0, 'zhoutai3'); put(r, 'board', 5, 'taishici3'); r.wave = 9; const b = BT.start(r); let n = 0; while (!b.done && n++ < 9000) BT.step(b); assert.ok(b.fx.some(f => f.t === 'cut' && f.by === 'self')); assert.ok(r.stats.uses > 0);
});
test('kingdoms and oaths count different heroes on the field only', () => {
  const r = run({ team: { archer: 'huangzhong', guard: 'zhangfei', breaker: 'guanyu', pyro: 'luxun', cleric: 'liubei', frost: 'zhugeliang' } }), a = put(r, 'board', 0, 'guanyu'), base = C.stats(r, a, 0);
  put(r, 'board', 1, 'guanyu'); assert.equal(C.kings(r).shu.n, 1); put(r, 'bench', 0, 'liubei'); put(r, 'bench', 1, 'zhangfei'); assert.equal(C.kings(r).shu.n, 1); assert.equal(C.oaths(r).length, 0);
  put(r, 'board', 2, 'liubei'); assert.equal(C.kings(r).shu.tier, 1); put(r, 'board', 3, 'zhangfei'); assert.deepEqual(C.oaths(r).map(o => o.id), ['peach']); assert.ok(C.stats(r, a, 0).atk > base.atk * 1.2); assert.ok(C.stats(r, a, 0).maxHp > base.maxHp);
  put(r, 'board', 1, 'zhugeliang'); assert.equal(C.kings(r).shu.tier, 2);
});
test('rarity and rank make a hero stronger, and stars matter most', () => {
  const p = (g, plus = 0, s = '') => { const r = run({ plus: { [g]: plus } }); return C.stats(r, put(r, 'board', 0, g + s), 0).maxHp; }; const byR = Object.keys(RAR).filter(q => q !== 'M').map(q => RAR[q].k); assert.deepEqual([...byR].sort((a, b) => a - b), byR); assert.ok(p('lubu', 5) > p('lubu')); assert.ok(p('huaxiong', 0, '2') > p('lubu', 5));
});
const hall = (seed, scr = 1e6) => { SV.S = SV.fresh(); SV.S.scr = scr; let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
test('summons keep the promised chances and the promised latest summon', () => {
  const rnd = hall(7), n = { R: 0, SR: 0, SSR: 0, UR: 0 }; let ur = 0, ss = 0; for (let i = 0; i < 30000; i++) { const p = SV.pull(rnd); n[p.rar]++; ur = p.rar === 'UR' ? 0 : ur + 1; ss = p.rar === 'UR' || p.rar === 'SSR' ? 0 : ss + 1; assert.ok(ur < PITY.UR && ss < PITY.SSR); }
  assert.ok(n.UR / 30000 >= RAR.UR.p && n.UR / 30000 < .04, 'UR ' + n.UR / 30000); assert.ok(n.SSR / 30000 >= RAR.SSR.p && n.SSR / 30000 < .17, 'SSR ' + n.SSR / 30000); assert.equal(Object.values(RAR).reduce((a, r) => a + r.p, 0).toFixed(6), '1.000000');
});
test('a wish comes at least every second time, copies raise the rank, and spare ones turn into silver', () => {
  const rnd = hall(3); SV.S.wish = 'lubu'; let miss = 0; for (let i = 0; i < 9000; i++) { const p = SV.pull(rnd); if (p.rar === 'UR') { miss = p.id === 'lubu' ? 0 : miss + 1; assert.ok(miss < 2); } }
  assert.equal(SV.S.gen.lubu, MM.PLUS + 1); assert.ok(SV.S.silver > 0); assert.equal(SV.S.scr, 1e6 - 9000); SV.S.scr = 0; assert.equal(SV.pull(rnd), null);
});
test('the first ten hold a UR hero, a better hero joins the team', () => {
  for (let i = 1; i < 60; i++) { const rnd = hall(i * 991, 10); SV.S.gift = 1; const got = SV.ten(rnd); assert.equal(got.length, 10); assert.ok(got.some(p => p.rar === 'UR')); assert.equal(SV.S.gift, 0); assert.equal(SV.S.scr, 0); assert.ok(got.filter(p => p.rar === 'UR').some(p => SV.S.team.includes(p.id))); assert.equal(SV.ten(rnd), null); }
  hall(1, 0);
});
test('the best team has one hero of each class and is never weaker than the first six', () => { hall(1); for (const g of MM.HEROES) SV.S.gen[g] = 1; const t = SV.bestTeam(); assert.deepEqual(t.map(g => GENS[g].fam), FAMS); assert.ok(OATHS.some(o => o.who.every(g => t.includes(g)))); });
test('new rules wait for their run', () => { const at = n => ['quests', 'twists', 'marks', 'omens'].filter(f => C.has(run({ feat: n }), f)); assert.deepEqual(at(0), []); assert.deepEqual(at(1), ['quests']); assert.equal(at(4).length, 4); assert.deepEqual(FEATS.map(f => f.id), ['quests', 'twists', 'marks', 'omens']); });
test('a save from before the heroes keeps its progress, its jade becomes silver, and it gets thank-you scrolls', () => { const o = SV.fresh(); delete o.gen; delete o.team; o.gems = 50; o.stats.runs = 12; o.clears['0-0'] = 1; o.ups.dmg = 2; const s = SV.clean(o); assert.equal(s.silver, 500); assert.equal('gems' in s, false); assert.equal(s.clears['0-0'], 1); assert.equal(s.ups.dmg, 2); assert.equal(s.scr, 44); assert.equal(s.gift, 1); assert.equal(s.team.length, 6); });
test('every hero is complete, and nothing is both weak and rare', () => {
  assert.equal(MM.HEROES.length, 24); assert.equal(MM.MYTH.length, 15); for (const f of FAMS) assert.deepEqual(MM.HEROES.map(g => GENS[g]).filter(g => g.fam === f).map(g => g.rar), ['R', 'SR', 'SSR', 'UR']);
  for (const g of Object.values(GENS)) { if (g.rar !== 'M') { assert.equal(g.k.length, 3); assert.equal(g.d.length, 3); } assert.ok(g.role && g.why && g.why.length < 110, g.id); assert.ok(g.zh && g.bio && g.title && KINGS[g.king] && g.ult.desc.length < 100, g.id); } for (const o of OATHS) for (const g of o.who) assert.ok(GENS[g], o.id);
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
test('every omen can be picked and played', () => { for (const id in OMENS) { const r = C.newRun({ seed: 'o' + id, omens: true }); r.offer.opts[0].id = id; C.choose(r, 0); if (r.offer) C.choose(r, 0); assert.equal(r.phase, 'road'); assert.equal(r.omen, id); assert.ok(r.hp > 0 && C.lim.hands(r) > 0); assert.ok(SV.cleanRun(JSON.parse(JSON.stringify(r))), id); } });
test('every twist starts a fight that can end', () => { for (const id in TWISTS) for (const w of [5, 13]) { const r = run(); put(r, 'board', 0, 'zhoutai3'); put(r, 'board', 5, 'taishici3'); r.wave = w; r.twist = id; const b = BT.start(r); let n = 0; while (!b.done && n++ < 9000) BT.step(b); assert.ok(b.done, id + ' ' + w); } });
test('runs with omens end at every depth, and deeper is harder on paper', () => { for (let d = 0; d <= DEPTHS.length; d++) auto({ stage: d % 6, diff: 1, depth: d, omens: true, seed: 'd' + d }, d % 2); const a = run({ depth: 2 }), b = run({ depth: 7 }); assert.ok(C.danger(b) > C.danger(a)); });
test('every pair is two real relics and pays when both are held', () => { for (const d of DUOS) { assert.ok(RELICS[d.a] && RELICS[d.b], d.id); const r = run(); r.relics.push(d.a); assert.equal(C.duos(r).length, 0); r.relics.push(d.b); assert.deepEqual(C.duos(r).map(x => x.id), [d.id]); } });
test('relics that are still locked are never offered', () => { for (let i = 0; i < 80; i++) { const r = run({ seed: 'k' + i, known: 3 }); r.wave = 10; for (const o of C.relicOpts(r, 3)) assert.ok(NEWR.indexOf(o.id) < 3, o.id); } });
test('made-up marks, omens, powers and heroes in a saved run are refused', () => {
  const bad = f => { const q = JSON.parse(JSON.stringify(run())); f(q); assert.equal(SV.cleanRun(q), null); };
  bad(q => { q.omen = 'nope'; }); bad(q => { q.team.archer = 'lubu'; }); bad(q => { q.plus = { nope: 1 }; }); bad(q => { q.sworn = ['nope']; }); bad(q => { q.mk[0] = 'nope'; }); bad(q => { q.marks = { nope: 2 }; }); bad(q => { q.twist = 'x'; }); bad(q => { q.depth = 99; }); bad(q => { q.board[0] = { ...C.newUnit(q, 'taishici'), pw: ['nope'] }; });
});
test('no text here has a long dash or an emoji', () => { for (const o of [POWERS, MARKS, OMENS, TWISTS, GENS, KINGS, OATHS, FEATS, DUOS, DEPTHS]) assert.doesNotMatch(JSON.stringify(o), /[\u2013\u2014\u{1f300}-\u{1faff}]/u); });
test('the leader is on the field when a run starts, and only a team member can lead', () => {
  const r = run({ team: { ...run().team, breaker: 'guanyu' }, lead: 'guanyu' }); assert.deepEqual(C.units(r).map(u => u.f), ['guanyu']); assert.equal(r.ev.length, 0); assert.ok(C.giftReady(r));
  hall(1); assert.ok(SV.S.team.includes(SV.leader())); SV.S.lead = 'lubu'; assert.notEqual(SV.leader(), 'lubu'); SV.S.gen.lubu = 1; SV.S.team[2] = 'lubu'; assert.equal(SV.leader(), 'lubu'); assert.equal(SV.decode(SV.code()).lead, 'lubu');
});

// ---------- time to build ----------
test('two of the same always make 2 stars, the third star costs more for rarer heroes, and nobody arrives with it', () => {
  const r = C.newRun({ seed: 'two' }); r.board.fill(null); r.bench.fill(null); const luck = MM.LUCK, keep = { ...luck }; Object.assign(luck, { great: 0, perfect: 0, wonder: 0, pity: 0 });
  const put = (i, f) => { r.board[i] = C.newUnit(r, f); }; put(0, 'zhangfei'); put(1, 'zhangfei'); C.feed(r, { z: 'board', i: 1 }, { z: 'board', i: 0 }); assert.equal(r.board[0].f, 'zhangfei2');
  put(1, 'zhangfei2'); C.feed(r, { z: 'board', i: 1 }, { z: 'board', i: 0 }); assert.equal(r.board[0].f, 'zhangfei2'); assert.equal(r.board[0].xp, 2);
  const { R, SR, SSR, UR } = C.THIRD; assert.ok(R < SR && SR < SSR && SSR < UR); for (const g of MM.HEROES) { put(0, g + '2'); let n = 0; while (FORMS[r.board[0].f].star < 3) { put(1, g); C.feed(r, { z: 'board', i: 1 }, { z: 'board', i: 0 }); n++; } assert.equal(n, C.THIRD[GENS[g].rar], g); }
  put(0, 'zhangfei3'); put(1, 'zhouyu3'); assert.ok(C.fuse(r, { z: 'board', i: 0 }, { z: 'board', i: 1 })); Object.assign(luck, keep);
  for (const act of [0, 1, 2, 5]) { const q = C.newRun({ seed: 'late' + act }); q.act = act; for (let i = 0; i < 200; i++) assert.ok(FORMS[C.drawn(q, 'guard', i % 3)].star < 3); }
});
test('a fused hero takes after its parents: rarer ones make a stronger one', () => {
  const made = (a, b) => { const r = C.newRun({ seed: 'par' }); r.board.fill(null); r.board[0] = C.newUnit(r, a); r.board[1] = C.newUnit(r, b); const q = C.fuse(r, { z: 'board', i: 0 }, { z: 'board', i: 1 }); return [q.id, C.rarK(q.u)]; };
  const of = (f, rar) => MM.HEROES.find(g => GENS[g].fam === f && GENS[g].rar === rar) + 3, k = ['R', 'SR', 'SSR', 'UR'].map(x => made(of('guard', x), of('pyro', x))); assert.equal(new Set(k.map(x => x[0])).size, 1); for (let i = 1; i < 4; i++) assert.ok(k[i][1] > k[i - 1][1]);
});
test('each level costs a little more than the last, and the preview counts them right', () => {
  const r = C.newRun({ seed: 'lv' }), u = C.newUnit(r, 'zhangfei3'); let last = 0; for (let i = 0; i < 12; i++) { const n = C.need(u); assert.ok(n >= last); last = n; const p = C.outcome(u, { f: 'zhangfei', mass: n - u.xp, pw: [] }); assert.ok(p.up); C.gain?.(r, u, n) ?? (u.lv++); } assert.ok(last > 5);
});

// ---------- one steady climb ----------
test('Danger goes up by one each step and by the same jump each act, in every campaign and mode', () => {
  for (let stage = 0; stage < 6; stage++) for (let diff = 0; diff < 3; diff++) { const r = C.newRun({ seed: 'dg', stage, diff }), n = C.rows(r) + 1, d = (act, y) => C.danger(r, 'fight', act * n + y + 1, act);
    for (let act = 0; act < C.acts(r); act++) { for (let y = 1; y < n; y++) assert.equal(d(act, y) - d(act, y - 1), 1); if (act) assert.equal(d(act, 0) - d(act - 1, n - 1), 1 + C.CLIMB.act); }
    const [a, b] = C.dangers({ stage, diff }); assert.equal(a, d(0, 0)); assert.equal(b, C.danger(r, 'boss', C.waves(r), C.acts(r) - 1)); }
});
test('later campaigns, harder modes, elites and Trials only ever add Danger, and each point is worth the same', () => {
  const at = o => C.danger(C.newRun({ seed: 'q', ...o }), 'fight', 1, 0); for (let i = 1; i < 6; i++) assert.ok(at({ stage: i }) > at({ stage: i - 1 })); for (let i = 1; i < 3; i++) assert.ok(at({ diff: i }) > at({ diff: i - 1 }));
  for (let i = 1; i <= DEPTHS.length; i++) assert.ok(at({ diff: 1, depth: i }) >= at({ diff: 1, depth: i - 1 })); const r = run(); assert.ok(C.danger(r, 'elite') > C.danger(r, 'fight'));
  const k = MM.battle.risk; for (let d = 2; d < 60; d++) for (const i of [0, 1]) assert.ok(Math.abs(k(d)[i] / k(d - 1)[i] - k(2)[i]) < 1e-9);
});
test('the furthest step of each campaign is kept in the save', () => { hall(1); SV.S.far = { '0-0': 9, '3-1': 14, '9-9': 4 }; const s = SV.decode(SV.code()); assert.deepEqual(s.far, { '0-0': 9, '3-1': 14 }); });
test('spins, nudges, merges and fusions stay open on the road, and every stop makes spins cheap again', () => {
  const r = C.newRun({ seed: 'rest' }); assert.equal(r.phase, 'road'); r.coins = 500; const c0 = C.lim.spin(r); assert.ok(C.spin(r)); assert.ok(C.spin(r)); assert.ok(C.lim.spin(r) > c0); assert.ok(C.nudge(r, 1)); assert.equal(r.phase, 'road');
  C.walk(r, C.nextCols(r)[0]); assert.equal(r.phase, 'prep'); assert.equal(C.lim.spin(r), c0); C.spin(r); r.phase = 'battle'; C.endWave(r, { win: true, lost: 0, ko: 0 }); assert.equal(C.canSpin(r), false); assert.equal(C.choose(r, 0) !== null, true); assert.equal(r.phase, 'road'); assert.equal(C.lim.spin(r), c0); assert.ok(C.canSpin(r));
});
test('every battle won pays silver to keep, elites and generals pay scrolls, and it is yours even if the wall falls', () => {
  const r = C.newRun({ seed: 'keep' }); for (const [k, scr] of [['fight', 0], ['elite', 1]]) { C.walk(r, C.nextCols(r)[0]); r.node.k = k; r.phase = 'battle'; C.endWave(r, { win: true, lost: 0, ko: 0 }); assert.ok(r.pay.silver > 0); assert.equal(r.pay.scr, scr); r.raise = null; r.picks = 0; C.choose(r, 0); r.tale = r.camp = r.shop = null; r.phase = 'road'; }
  const got = { ...r.got }; C.walk(r, C.nextCols(r)[0]); r.offer = null; r.phase = 'battle'; C.endWave(r, { win: false }); assert.ok(r.over.silver >= got.silver + 10); assert.equal(r.over.scrolls, got.scr + 1);
});
test('a journey saved before this version keeps its length', () => { const r = C.newRun({ seed: 'len', stage: 0, diff: 0 }); r.map.splice(3, 1); r.map[2].forEach(N => { if (N) N.to = r.map[3].map((M, c) => M ? c : -1).filter(c => c >= 0); }); delete r.got; delete r.rate; delete r.rows; const s = SV.cleanRun(JSON.parse(JSON.stringify(r))); assert.ok(s); assert.equal(C.rows(s), 6); assert.deepEqual(s.got, { silver: 0, scr: 0 }); });
