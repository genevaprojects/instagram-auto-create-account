// Run with: node --test test/*.test.js
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } };
for (const f of ['data', 'generals', 'world', 'core', 'battle', 'save']) require(path.join(__dirname, '../js/' + f + '.js'));
const { core: C, battle: BT, save: SV, FORMS, FAMS } = globalThis.MM;
const run = (o = {}) => { const r = C.newRun({ seed: 'test', ...o }); r.ev = []; return r; };
const G = s => s.split(' ').map(x => ({ s: 'archer', r: 'guard', d: 'breaker', l: 'pyro', t: 'cleric', a: 'frost', w: 'wild', c: 'coin', x: 'curse' })[x]);
const put = (r, z, i, f, xp = 0) => { const u = C.newUnit(r, FORMS[f] ? f : C.formOf(r, f));  u.xp = xp; r[z][i] = u; return u; };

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
  const r = run(); assert.ok(C.giftReady(r)); const a = C.takeGift(r, 'cleric'); assert.equal(a.u.f, 'xiaoqiao'); assert.equal(C.takeGift(r, 'cleric'), null);
});
test('two merges earn a star, then four more, and nothing else is needed', () => {
  const r = run(); r.unl = -99; put(r, 'board', 0, 'guard'); let n = 0;
  while (FORMS[r.board[0].f].star < 3 && n < 9) { put(r, 'bench', 0, 'guard'); const q = C.feed(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 }); assert.ok(q); n++; assert.equal(r.bench[0], null); }
  assert.equal(r.board[0].f, 'zhoutai3'); assert.ok(n <= 6); assert.ok(r.board[0].pw.length >= 1);
});
test('only heroes of one class merge, a guest of that class counts too', () => {
  for (const a of FAMS) for (const b of FAMS) { const r = run(), x = put(r, 'board', 0, a), y = put(r, 'board', 1, b); assert.equal(C.canMerge(x, y), a === b); assert.equal(!!C.feed(r, { z: 'board', i: 1 }, { z: 'board', i: 0 }), a === b); assert.equal(!!r.board[1], a !== b); }
  const r = run(); assert.ok(C.canMerge(put(r, 'board', 0, 'lubu2'), put(r, 'bench', 0, 'breaker')));
});
test('the field limit holds, swaps are still allowed', () => {
  const r = run(); for (let i = 0; i < 4; i++) put(r, 'board', i, 'archer'); put(r, 'bench', 0, 'frost');
  assert.equal(C.move(r, { z: 'bench', i: 0 }, { z: 'board', i: 6 }), false); assert.ok(C.move(r, { z: 'bench', i: 0 }, { z: 'board', i: 0 })); assert.equal(FORMS[r.board[0].f].fam, 'frost'); assert.equal(FORMS[r.bench[0].f].fam, 'archer');
});
const auto = o => { const r = run(o); r.coins = 200; C.takeGift(r, 'guard'); while (r.phase !== 'over' && r.wave < 40) { while (C.canSpin(r)) C.spin(r); if (C.giftReady(r)) C.takeGift(r, 'archer'); const B = BT.start(r); let n = 0; while (!B.done) { BT.step(B); if (++n > 30 * 600) throw Error('battle never ends'); } C.endWave(r, B.done); if (r.phase === 'reward') { C.choose(r, 0); if (r.doors) C.enter(r, r.wave % 3); if (r.tale) { const k = MM.EVENTS[r.tale].o.findIndex(o => C.canAnswer(r, o)); assert.ok(C.answer(r, k)); } assert.equal(r.phase, 'prep'); } } return r; };
test('every stage and length reaches an end', () => { for (let s = 0; s < 6; s++) for (let d = 0; d < 3; d++) { const r = auto({ stage: s, diff: d }); assert.equal(r.phase, 'over'); assert.ok(r.over.gems > 0 && Number.isFinite(r.over.score)); } });
test('the same seed gives the same run', () => { const a = auto({ seed: 'x' }), b = auto({ seed: 'x' }); a._m = b._m = null; assert.deepEqual(JSON.stringify(a), JSON.stringify(b)); });
test('a run survives saving, and broken saves are refused', () => {
  const r = run(); r.coins = 200; C.spin(r); const c = SV.cleanRun(JSON.parse(JSON.stringify(r))); assert.ok(c); r.ev = []; C.spin(r); C.spin(c); assert.deepEqual(c.grid, r.grid);
  assert.equal(SV.cleanRun({ ...c, grid: ['<img>'] }), null); assert.equal(SV.cleanRun({ ...c, board: [{ f: 'nope' }] }), null); assert.equal(SV.decode('GS1.!!'), null); assert.equal(SV.decode('hello'), null);
});
test('the save code round trips and drops anything unknown', () => {
  SV.S = Object.assign(SV.fresh(), { gems: 77 }); SV.S.gen.lubu = 2; const o = SV.decode(SV.code()); assert.equal(o.gems, 77); assert.equal(o.gen.lubu, 2);
  const bad = SV.clean({ ...SV.fresh(), gems: '9', ups: { dmg: 999, evil: 1 }, gen: { '<b>': 1, constructor: 1, lubu: 99 }, daily: { x: 1 } }); assert.equal(bad.gems, 0); assert.equal(bad.ups.dmg, 6); assert.deepEqual(Object.keys(bad.gen).sort(), [...MM.STARTERS, 'lubu'].sort()); assert.equal(bad.gen.lubu, 6); assert.deepEqual(bad.daily, {});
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
  const r = run(); r.board[0] = C.newUnit(r, 'zhoutai'); const b = MM.battle.start(r); r.ult = 100; assert.equal(MM.battle.overdrive(b), false);
  while (b.mons.filter(m => m.hp > 0 && m.y > 0).length < 2) MM.battle.step(b);
  r.ult = 99; assert.equal(MM.battle.overdrive(b), false); r.ult = 100; const hp = b.mons.map(m => m.hp); assert.equal(MM.battle.overdrive(b), true); assert.ok(b.mons.every((m, i) => m.hp < hp[i] || m.hp <= 0)); assert.ok(r.ult < 100);
});
test('daily quests are three different ones, count up, and pay out once', () => {
  const q = SV.questsFor('2027-03-01'); assert.equal(new Set(q).size, 3); SV.S = SV.fresh();
  assert.equal(SV.quest(q[0].ev, q[0].n - 1, '2027-03-01').length, 0); assert.equal(SV.quest(q[0].ev, 5, '2027-03-01').length, 1); assert.equal(SV.quest(q[0].ev, 5, '2027-03-01').length, 0);
  SV.quest(q[0].ev, 1, '2027-03-02'); assert.equal(SV.S.dq.v.reduce((a, b) => a + b, 0) <= 1, true);
});
test('rank goes from E to S and never past it', () => { const s = SV.fresh(); assert.equal(SV.rank(s), 0); for (const u of MM.UPS) s.ups[u.id] = u.max; for (const a of MM.ACH) s.ach[a.id] = 1; for (let i = 0; i < 6; i++) for (let d = 0; d < 3; d++) s.clears[i + '-' + d] = 1; assert.equal(SV.rank(s), 5); });

// ---- partners, doors, events, streaks ----
const { PALS, EVENTS, DOORS, SCENES, TALKS, FOLK, NAMES, MONS } = globalThis.MM;
test('a streak grows on winning spins, pays a free spin every third win, and a nudge can save it', () => {
  const r = run({ pal: 'wren' }); r.coins = 9999; const force = g => { const d = r.deck; r.deck = { archer: 1 }; if (!g) { r.deck = d; } };
  r.deck = { archer: 1 }; C.spin(r); C.spin(r); assert.equal(r.hot, 2); assert.equal(r.gratis, false); C.spin(r); assert.equal(r.hot, 3); assert.equal(C.lim.spin(r), 0); assert.equal(r.pw, 100);
  const c = r.coins; r.deck = { archer: 1, guard: 1, breaker: 1, pyro: 1, cleric: 1, frost: 1 }; let n = 0; do { r.hot = 3; r.gratis = true; C.spin(r); } while (r.hot && ++n < 200); assert.equal(r.hot, 0); assert.equal(r.cold, 3);
  r.grid = G('r s t d s d a l r'); r.peek = ['frost', 'frost', 'frost']; r.nudges = 1; r.grid = G('s r t d s d a l r'); r.peek[0] = 'archer'; r.grid[8] = 'archer';
  r.used = []; const x = C.nudge(r, 0); if (x.lines.length) assert.equal(r.hot, 4);
});
test('every partner power works in a fight and spends its charge', () => {
  for (const k in PALS) { const r = run({ pal: k, stage: 1 }); r.wave = 6; put(r, 'board', 1, 'zhoutai2'); put(r, 'board', 5, 'taishici2'); const B = BT.start(r); assert.equal(BT.partner(B), false);
    while (B.mons.filter(g => g.y > 20).length < 3) BT.step(B); B.units[0].dead = true; B.units[0].hp = 0; r.pw = 100; const hp = B.mons.reduce((a, g) => a + g.hp, 0), n = C.units(r).length; assert.equal(BT.partner(B), true, k); assert.equal(r.pw < 20, true); assert.equal(B.fx.at(-1).t, 'pal');
    if (['wren', 'tessa'].includes(k)) assert.ok(B.mons.reduce((a, g) => a + Math.max(0, g.hp), 0) < hp); if (k === 'odile') assert.equal(B.units[0].dead, false); if (k === 'aurel') assert.equal(C.units(r).length, n + 2); if (k === 'linnea') assert.ok(B.mons.some(g => g.frz > 2)); if (k === 'iggy') assert.ok(B.mons.some(g => g.burnT > 4)); if (k === 'bram') assert.ok(B.units[1].shield > 0); }
});
test('every door leads to the next wave and does what it says', () => {
  for (const k in DOORS) { const r = run(); r.wave = 6; r.phase = 'reward'; r.offer = null; r.doors = [k]; r.hp = 10; put(r, 'board', 1, 'guard'); const lv = r.hunter.lv; assert.equal(C.enter(r, 0), k);
    if (k === 'odd') { assert.ok(r.tale); continue; } assert.equal(r.phase, 'prep'); if (k === 'quiet') assert.equal(r.hp, 13); if (k === 'elite') assert.equal(C.waveKind(r), 'elite'); if (k === 'gym') { assert.equal(r.hunter.lv, lv + 1); assert.ok(FORMS[r.board[1].f].star === 2 || r.board[1].xp); } if (k === 'hollow') assert.equal(r.curse, 2); if (k === 'imps') assert.ok(BT.preview(r).thief >= 3); }
});
test('every answer to every event leads on to a wave, win or lose', () => {
  for (const e in EVENTS) EVENTS[e].o.forEach((o, i) => { for (let s = 0; s < 8; s++) { const r = run({ seed: e + i + s, pal: 'wren' }); r.wave = 7; r.phase = 'reward'; r.offer = null; r.tale = e; r.coins = 100; put(r, 'board', 1, 'guard'); put(r, 'board', 5, 'archer'); const x = C.answer(r, i); assert.ok(x && x.text, e + i); assert.equal(r.phase, 'prep'); assert.equal(r.tale, null); assert.ok(r.hp > 0 && r.coins >= 0 && Number.isFinite(r.coins)); assert.ok(SV.cleanRun(JSON.parse(JSON.stringify(r)))); } });
  const poor = run(); poor.coins = 0; poor.tale = 'cart'; assert.equal(C.answer(poor, 0), null); assert.equal(poor.tale, 'cart');
});
test('a run waiting at a door or an event can be resumed, a run from before the heroes is closed without touching the rest', () => {
  const r = run({ pal: 'wren' }); r.phase = 'reward'; r.offer = null; r.doors = ['quiet', 'odd', 'gym']; const j = () => JSON.parse(JSON.stringify(r)); assert.ok(SV.cleanRun(j())); assert.equal(SV.cleanRun({ ...j(), doors: ['x'] }), null); assert.equal(SV.cleanRun({ ...j(), pal: 'nobody' }), null);
  assert.ok(SV.cleanRun({ ...j(), doors: null, tale: 'cart' })); assert.equal(SV.cleanRun({ ...j(), doors: null, tale: null }), null);
  const old = SV.fresh(); old.gems = 9; old.run = JSON.parse(JSON.stringify(run())); delete old.run.team; const o = SV.clean(old); assert.equal(o.run, null); assert.equal(o.gems, 9);
});
test('partners join as gates are cleared, and friendship is kept in the save', () => {
  SV.S = SV.fresh(); assert.deepEqual(Object.keys(PALS).filter(SV.open.pal), ['wren']); SV.S.clears['0-0'] = 1; assert.ok(SV.open.pal('bram')); for (let i = 0; i < 6; i++) SV.S.clears[i + '-0'] = 1; assert.equal(SV.open.pal('aurel'), false); SV.S.scenes.end_name = 1; assert.ok(SV.open.pal('aurel'));
  SV.S.pals.wren = 19; assert.equal(SV.talksDue('wren'), 2); SV.S.talks.wren = 1; const o = SV.decode(SV.code()); assert.equal(o.pals.wren, 19); assert.equal(o.talks.wren, 1); assert.equal(o.scenes.end_name, 1);
  const bad = SV.clean({ ...SV.fresh(), pals: { x: 5, wren: 'a' }, talks: { wren: 99 }, scenes: { constructor: 1 } }); assert.deepEqual(bad.pals, {}); assert.equal(bad.talks.wren, 3); assert.deepEqual(bad.scenes, {});
});
test('every line in the story belongs to someone who exists, and has no long dashes', () => {
  const ok = w => !w || NAMES[w] || MONS[w]; const all = [...Object.values(SCENES).flatMap(s => s.l), ...Object.values(TALKS).flat().flatMap(t => t[1])];
  for (const [w, t] of all) { assert.ok(ok(w), w); assert.ok(t.length < 190, t); } assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(globalThis.MM.EVENTS) + JSON.stringify(all)));
  for (let i = 0; i < 6; i++) for (const k of ['in', 'boss', 'win']) assert.ok(SCENES['g' + i + '_' + k]); assert.equal(Object.keys(TALKS).length, Object.keys(PALS).length);
});
test('every partner is complete', () => {
  assert.deepEqual(Object.keys(PALS), ['wren', 'bram', 'tessa', 'iggy', 'odile', 'linnea', 'aurel']);
  for (const k in PALS) for (const f of ['name', 'short', 'job', 'fam', 'bio', 'pas', 'win', 'lose', 'pow', 'desc', 'col']) assert.equal(typeof PALS[k][f], 'string', k + ' ' + f);
});

test('every painted character, place and icon has its picture', () => {
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
  const names = fs.readFileSync(path.join(root, 'js/art.js'), 'utf8').match(/const CAST = \[([^\]]+)\]/)[1].match(/\w+/g);
  names.push(...Object.keys(globalThis.MM.GENS), ...Object.keys(globalThis.MM.MONS));
  assert.equal(new Set(names).size, 56);
  names.push('gate', 'logo', 'hall', ...globalThis.MM.STAGES.map(s => 'place-' + s.id), ...Object.keys(globalThis.MM.GENS).map(g => 'card-' + g), ...['crew', 'ups', 'book', 'awards', 'daily', 'gem', 'heart', 'deck', 'heroes', 'scroll'].map(k => 'ui-' + k));
  for (const n of names) assert.ok(fs.statSync(path.join(root, 'art', n + '.webp')).size > 4000, n);
});
