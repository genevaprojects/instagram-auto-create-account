// Plays many runs with bots of different skill to check balance.
// Usage: node tools/bots.js [runs] [only scenarios matching this]
require('../js/data.js'); require('../js/generals.js'); require('../js/world.js'); require('../js/core.js'); require('../js/battle.js');
const { core: C, battle: B, FORMS, FAMS, RELICS, FAM } = MM;

// Best tiles to hold: the pair (or single wild pair) most likely to finish a line.
function goodHolds(run) {
  const n = C.lim.holds(run), LN = C.lines(run); let best = [], bs = 0;
  const free = [...Array(9).keys()].filter(i => !run.used.includes(i) && run.grid[i] !== 'curse');
  const tot = Object.values(run.deck).reduce((a, b) => a + b, 0), p = s => ((run.deck[s] || 0) + run.deck.wild) / tot;
  const score = h => { let v = 0; for (const L of LN) { const q = L.filter(c => h.includes(c)); if (q.length < 2) continue; const s = q.map(c => run.grid[c]).filter(x => x !== 'wild'); if (s.some(x => x !== s[0])) continue; v += q.length === 3 ? 0 : p(s[0] || 'archer') * (run.want === s[0] ? 1.6 : 1); } return v; };
  const rec = (h, from) => { const v = score(h); if (v > bs + 1e-9) { bs = v; best = h; } if (h.length < n) for (let k = from; k < free.length; k++) rec([...h, free[k]], k + 1); };
  rec([], 0); return best;
}
function goodNudge(run) {
  for (let c = 0; c < 3; c++) { const g = [...run.grid]; g[c + 6] = g[c + 3]; g[c + 3] = g[c]; g[c] = run.peek[c]; if (C.wins(g, run).filter(l => l.cells.some(x => x % 3 === c)).length) return c; }
  return -1;
}
const P = u => FORMS[u.f].mul * (1 + .13 * u.lv) * C.rarK(u);
const slots = run => [...run.board.map((u, i) => u && { z: 'board', i, u }), ...run.bench.map((u, i) => u && { z: 'bench', i, u })].filter(Boolean);

function tidy(run, skill) {
  if (run.auto) { fuseSome(run, skill); C.tidy(run); return; }
  fuseSome(run, skill);
  const room = () => C.lim.hands(run);
  if (skill === 0) { // Casual: fills the field and merges doubles from the bench.
    for (const s of slots(run)) if (s.z === 'bench') { const c = run.board.indexOf(null); if (c >= 0 && C.fielded(run) < room()) C.move(run, s, { z: 'board', i: c }); }
    for (const s of slots(run)) if (s.z === 'bench' && run.bench[s.i] === s.u) { const m = slots(run).find(t => t.u !== s.u && t.z === 'board' && C.canMerge(t.u, s.u)); if (m) C.feed(run, s, m); }
    return;
  }
  // Careful: every double goes into the strongest hero of its class, tanks in front.
  for (let k = 0; k < 30; k++) {
    const S = slots(run), ones = S.filter(s => FORMS[s.u.f].star < (run.act ? 3 : 2) && !s.u.lv).sort((a, b) => P(a.u) - P(b.u) || a.u.xp - b.u.xp); let did = false;
    if (S.length > room() || ones.length > 2 || run.fights > 3) for (const a of ones) { const m = S.filter(b => b.u !== a.u && C.canMerge(b.u, a.u) && P(b.u) >= P(a.u)).sort((x, y) => P(y.u) - P(x.u) || y.u.xp - x.u.xp)[0]; if (m) { C.feed(run, a, m); did = true; break; } }
    if (!did) break;
  }
  const S = slots(run).sort((a, b) => P(b.u) - P(a.u)).map(s => s.u);
  const n = room(), field = S.slice(0, n), rest = S.slice(n);
  const tank = S.findIndex((u, i) => i >= n && C.isTank(u.f)); if (tank >= 0 && !field.some(u => C.isTank(u.f))) { rest.splice(rest.indexOf(S[tank]), 1); rest.push(field.pop()); field.push(S[tank]); }
  run.board.fill(null); run.bench.fill(null);
  const F = [1, 2, 0, 3], K = [5, 6, 4, 7]; let f = 0, k = 0;
  for (const u of field) { const fr = C.isTank(u.f) || C.isMelee(u.f); if (fr && f < 4 || k >= 4) run.board[F[f++]] = u; else run.board[K[k++]] = u; }
  rest.slice(0, 5).forEach((u, i) => run.bench[i] = u);
}
function spins(run, skill, keep) {
  // The All in button at every stop, with Auto on.
  if (run.auto) { for (let i = 0; i < 60 && C.spinsLeft(run); i++) { C.allReady(run); C.spin(run); tidy(run, skill); } return; }
  for (let i = 0; i < 40; i++) {
    if (C.giftReady(run)) C.takeGift(run, skill ? (slots(run).some(s => C.isTank(s.u.f)) ? C.giftChoices(run)[0] : 'guard') : C.pick(run, FAMS));
    if (skill && run.spins) { const c = goodNudge(run); if (c >= 0 && run.nudges > 0) { C.nudge(run, c); tidy(run, skill); continue; } }
    if (!C.canSpin(run) || run.coins - C.lim.spin(run) < keep || C.lim.spin(run) > (skill ? 34 + run.fights * 2 : 60)) break;
    run.held = []; if (skill && run.spins) for (const h of goodHolds(run)) C.toggleHold(run, h);
    C.spin(run); tidy(run, skill);
  }
}
function pickReward(run, skill) {
  const o = run.offer.opts; if (!skill) return C.ri(run, o.length);
  const val = x => x.t === 'relic' ? RELICS[x.id].r * 2 + (['mandate', 'halfseal', 'veteran', 'eight'].includes(x.id) ? 2 : 0) + (RELICS[x.id].m.dmg || RELICS[x.id].m.hands || RELICS[x.id].m.holds ? 2 : 0) + C.rnd(run) : x.t === 'cut' || x.t === 'swap' ? 3.4 : x.t === 'add' ? (x.add.wild ? 4.2 : x.add.coin ? 1.5 : 1 + Math.max(...Object.keys(x.add).map(k => run.deck[k] / 4))) : x.t === 'mark' ? 3.6 : x.t === 'omen' ? C.rnd(run) : x.t === 'fix' ? (run.hp < 10 ? 6 : .5) : x.t === 'hero' ? (FORMS[x.f].star > 1 ? 4.5 : 1.8) : 2;
  return o.map((x, i) => [val(x), i]).sort((a, b) => b[0] - a[0])[0][1];
}
// Casual players take any road; careful ones weigh health, coins and strength, two steps ahead.
function pickRoad(run, skill) {
  const o = C.nextCols(run); if (!skill) return o[C.ri(run, o.length)];
  const full = run.hp / C.lim.wall(run), v = { fight: 3, elite: full > .5 ? 4.5 : 0, event: 3.2, camp: full < .6 ? 6 : 3.5, shop: run.coins > 110 ? 5 : 1.5, chest: 5, boss: 1 };
  const r = run.node ? run.node.r + 1 : 0, val = (r, c) => { const N = run.map[r][c]; return v[N.k] + (N.to.length && r - (run.node?.r ?? -1) < 3 ? .6 * Math.max(...N.to.map(x => val(r + 1, x))) : 0); };
  return o.map(c => [val(r, c), c]).sort((a, b) => b[0] - a[0])[0][1];
}
// Fuses the two weakest heroes with 3 stars once the army has at least three of them, or when the bench is filling up.
function fuseSome(run, skill) {
  for (let k = 0; k < 3; k++) {
    const l = slots(run).filter(s => FORMS[s.u.f].star === 3); if (l.length < (skill ? 2 : 3)) return;
    let best = null; for (const a of l) for (const b of l) if (a !== b && C.canFuse(a.u, b.u)) { const v = P(a.u) + P(b.u); if (!best || v < best[0]) best = [v, a, b]; }
    if (!best || run.coins < C.fuseCost(run) * (run.stats.fused > 2 ? 1.5 : 1.2)) return; C.fuse(run, best[1], best[2]);
  }
}
function campDo(run, skill) {
  const us = slots(run).sort((a, b) => P(b.u) - P(a.u)); if (!us.length || run.hp < C.lim.wall(run) * (skill ? .6 : .8)) return C.rest(run, 'fix');
  return (skill && us[0].u.pw.length < C.cap(us[0].u) && C.rnd(run) < .3 ? C.rest(run, 'teach', us[0]) : null) || C.rest(run, 'train', us[0]);
}
function shopDo(run, skill) {
  if (skill) { const w = o => o.t === 'relic' ? 3 + RELICS[o.id].r * 2 : o.t === 'hero' ? 4 : o.t === 'fix' ? (run.hp < 12 ? 9 : 0) : o.t === 'cut' ? 5 : 3; const keep = 45; run.shop.items.map((o, i) => [w(o), i]).sort((a, b) => b[0] - a[0]).forEach(([v, i]) => { if (v && run.coins - run.shop.items[i].c >= keep) C.buy(run, i); }); }
  else run.shop.items.forEach((o, i) => { if (C.rnd(run) < .3) C.buy(run, i); });
  C.leave(run); }
function pickAnswer(run) { const ok = MM.EVENTS[run.tale].o.map((o, i) => C.canAnswer(run, o) ? i : -1).filter(i => i >= 0); return ok.length ? ok[C.ri(run, ok.length)] : 0; }
function play(o, skill) {
  const run = C.newRun({ pal: 'wren', ...o }); run.auto = !!o.auto; let secs = 0, ff = null, f3 = null, dent = 0, fell = 0;
  for (let g = 0; g < 900 && run.phase !== 'over'; g++) {
    if (run.phase === 'reward' && run.raise) { const best = skill ? run.raise.findIndex(k => MM.MONS[k].boss) : 0; C.takeShade(run, best < 0 ? (run.raise.findIndex(k => run.shades.some(s => s.k === k)) + 1 || 1) - 1 : best); continue; }
    if (run.phase === 'reward' && run.picks) { C.takeSkill(run, C.ri(run, run.skillOpts.length)); continue; }
    if (run.phase === 'road') { spins(run, skill, skill && run.fights > 1 ? Math.min(100, run.fights * 12) : 0); tidy(run, skill); C.walk(run, pickRoad(run, skill)); continue; }
    if (run.phase === 'reward' && run.camp) { campDo(run, skill); continue; }
    if (run.phase === 'reward' && run.shop) { shopDo(run, skill); continue; }
    if (run.phase === 'reward' && run.tale) { C.answer(run, pickAnswer(run)); continue; }
    if (run.phase === 'reward') { C.choose(run, pickReward(run, skill)); continue; }
    spins(run, skill, skill && run.fights > 1 ? Math.min(100, run.fights * 12) : 0); tidy(run, skill);
    const b = B.start(run), sk = skill || run.auto; let n = 0; b.auto = run.auto;
    while (!b.done && n++ < 30 * 240) { if (run.ult >= 100 && (sk ? b.mons.length > 3 || b.mons.some(g => g.boss && g.y > 30) : n % 90 === 0)) B.overdrive(b); if (run.pw >= 100 && (sk ? b.mons.length > 2 : n % 90 === 0)) B.partner(b);
      // Careful players tap a glowing hero at once. Without a tap the hero does it alone a little later.
      if (skill && !run.auto && n % 10 === 0 && b.mons.length > 1) for (const u of b.units) if (u.en >= 100 && !u.dead) B.unleash(b, u.id);
      B.step(b); b.fx.length = 0;
      // Rush spins are used at once by careful players and now and then by casual ones.
      if (run.rushN && !b.done && n % (sk ? run.auto ? 45 : 20 : 110) === 0 && b.mons.length) { run.held = []; if (sk) for (const h of run.auto ? C.hint(run) : goodHolds(run)) C.toggleHold(run, h); const q = C.spin(run); if (q) { B.cast(b, q); tidy(run, skill); B.sync(b); } } }
    secs += b.t; run.ev.length = 0; if (ff == null && run.stats.fused) ff = run.wave; if (f3 == null && (run.stats.fused || slots(run).some(s => FORMS[s.u.f].star > 2))) f3 = run.wave;
    if (b.done?.lost) dent++; if (b.done?.ko) fell++;
    C.endWave(run, b.done || { win: false });
    if (process.env.V) console.log(run.act + 1, run.wave, run.node.k, run.hp, run.coins, b.t.toFixed(0), run.board.map(u => u ? u.f + (u.lv ? '+' + u.lv : '') : '-').join(' '));
    if (run.endless && run.wave > 90) break;
  }
  const all = Object.values(run.stats.dmg).reduce((a, b) => a + b, 0) || 1;
  return { you: (run.stats.dmg.you || 0) / all, sh: (run.stats.dmg.shade || 0) / all, win: run.over && run.over.win, w: run.over ? run.over.waves : run.wave, secs, ff, f3, dent, fell, run };
}
module.exports = { play, goodHolds, goodNudge };

if (require.main === module) {
  // One process per CPU core, each playing its share of the scenarios.
  const { fork } = require('child_process'), N = +process.argv[2] || 60;
  const full = {}, mid = {}; for (const u of MM.UPS) { full[u.id] = u.max; mid[u.id] = Math.floor(u.max / 2); }
  const jobs = [], map = l => Object.fromEntries(l.map(g => [MM.GENS[g].fam, g])), up = (l, n) => Object.fromEntries(l.map(g => [g, n]));
  const L = n => Object.fromEntries(FAMS.map(f => [f, n]));
  // Teams a player has at the start, after some summons, and at the end.
  const R = MM.STARTERS, first = R.map(g => g === 'huaxiong' ? 'guanyu' : g), some = ['taishici', 'zhangfei', 'guanyu', 'luxun', 'huatuo', 'simayi'], end = ['huangzhong', 'zhaoyun', 'guanyu', 'zhouyu', 'liubei', 'zhugeliang'];
  const T = { new: [{}, first, 0, 0, [[0,0],[1,0],[2,0],[4,0],[0,1]]], some: [mid, some, 2, 2, [[0,0],[2,0],[4,0],[5,0],[0,1],[2,1],[0,2]]], end: [full, end, 5, 4, [[2,0],[4,1],[0,2],[2,2],[5,0],[5,1],[5,2]]] };
  for (const k in T) { const [ups, tm, plus, rank, at] = T[k], lvl = Object.fromEntries(FAMS.map(f => [f, { new: 1, some: 15, end: 40 }[k]])); for (const [stage, diff] of at) for (const skill of [0, 1]) jobs.push([`${k} s${stage + 1} d${diff} ${skill ? 'careful' : 'casual'}`, { stage, diff, ups, lvl, team: map(tm), lead: tm[2], plus: up(tm, plus), rank }, skill]); }
  // The helpers at work: All in and Auto at every stop, with careless or careful choices around them.
  for (const j of jobs.slice()) jobs.push(['auto ' + j[0], { ...j[1], auto: 1 }, j[2]]);
  jobs.push(['rare s1 d0 careful', { stage: 0, diff: 0, ups: {}, team: map(R) }, 1], ['rare s1 d0 casual', { stage: 0, diff: 0, ups: {}, team: map(R) }, 0]);
  // One hero at a time in the same team, so no hero is a trap.
  for (const g of MM.HEROES) jobs.push([`hero ${g} ${MM.GENS[g].rar}`, { stage: 2, diff: 1, ups: mid, rank: 2, lvl: L(15), team: { ...map(some), [MM.GENS[g].fam]: g } }, 1]);
  // A whole team of one rarity, everything else the same: rarer has to be better.
  for (const r of ['R', 'SR', 'SSR', 'UR']) for (const skill of [0, 1]) jobs.push([`team of ${r} ${skill ? 'careful' : 'casual'}`, { stage: 2, diff: skill, ups: mid, rank: 2, lvl: L(15), team: map(MM.byRar(r)) }, skill]);
  for (const depth of [2, 5, 8, 10]) for (const skill of [0, 1]) jobs.push([`depth ${depth} s3 ${skill ? 'careful' : 'casual'}`, { stage: 2, diff: 1, depth, ups: full, rank: 4, lvl: L(45), team: map(end), plus: up(end, 5) }, skill]);
  MM.DAILY.forEach((d, i) => { for (const skill of [0, 1]) jobs.push([`daily ${d.id}+${MM.DAILY[(i + 3) % 7].id} s${i % 3 + 1} ${skill ? 'careful' : 'casual'}`, { stage: i % 3, diff: 1, ups: {}, team: map(some), daily: [d.id, MM.DAILY[(i + 3) % 7].id] }, skill]); });
  jobs.push(['endless end careful', { endless: true, ups: full, rank: 4, lvl: L(45), team: map(end), plus: up(end, 5) }, 1]);
  if (process.argv[3]) { const re = new RegExp(process.argv[3]); jobs.splice(0, jobs.length, ...jobs.filter(j => re.test(j[0]))); }
  const go = ([label, o, skill]) => { let f3 = 0, t3 = 0, de = 0, fe = 0, ends = [], ff = 0, fw = 0, sp = 0, w = 0, wv = 0, fu = 0, fi = 0, s = 0, ln = 0, st = 0, yo = 0, sh = 0; for (let i = 0; i < N; i++) { const r = play({ ...o, seed: label + i }, skill); w += r.win ? 1 : 0; de += r.dent; fe += r.fell; if (!r.win) ends.push(r.run.wave + (r.run.node.k === 'boss' ? 'G' : r.run.node.k === 'elite' ? 'E' : '')); if (r.f3 != null) { t3++; f3 += r.f3; } fu += r.run.stats.fused || 0; fi += r.run.fights; sp += r.run.stats.spins; if (r.ff != null) { fw++; ff += r.ff; } yo += r.you; sh += r.sh; wv += r.w; s += r.secs; ln += r.run.stats.lines / Math.max(1, r.run.stats.spins); st += r.run.over ? r.run.over.silver : 0; }
    return label.padEnd(30) + ' win ' + String(Math.round(100 * w / N)).padStart(3) + '%  steps ' + (wv / N).toFixed(1).padStart(4) + '  battle min ' + (s / N / 60).toFixed(1).padStart(4) + '  silver ' + (st / N).toFixed(0) + '  you ' + (100 * yo / N).toFixed(0) + '% shades ' + (100 * sh / N).toFixed(0) + '%  fights ' + (fi / N).toFixed(1) + '  fused ' + (fu / N).toFixed(1) + '  first fuse ' + (ff / Math.max(1, fw)).toFixed(1) + ' in ' + Math.round(100 * fw / N) + '%  spins ' + (sp / N).toFixed(0) + '  3 stars at ' + (f3 / Math.max(1, t3)).toFixed(1) + ' in ' + Math.round(100 * t3 / N) + '%  wall hit in ' + Math.round(100 * de / Math.max(1, fi)) + '%, hero down in ' + Math.round(100 * fe / Math.max(1, fi)) + '% of fights  fell at ' + ends.sort((a, b) => parseInt(a) - parseInt(b)).join(' '); };
  if (process.send) process.on('message', i => { if (i < 0) process.exit(); process.send([i, go(jobs[i])]); });
  else {
    const out = []; let next = 0, left = jobs.length;
    for (let c = 0; c < require('os').cpus().length; c++) { const k = fork(__filename, [N, process.argv[3] || '']); const give = () => k.send(next < jobs.length ? next++ : -1); k.on('message', ([i, t]) => { out[i] = t; give(); if (!--left) console.log(out.join('\n')); }); give(); }
  }
}
