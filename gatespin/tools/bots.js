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
const slots = run => [...run.board.map((u, i) => u && { z: 'board', i, u }), ...run.bench.map((u, i) => u && { z: 'bench', i, u })].filter(Boolean);

function tidy(run, skill) {
  const room = () => C.lim.hands(run), P = u => FORMS[u.f].mul * (1 + .13 * u.lv) * MM.RAR[MM.GENS[FORMS[u.f].gen].rar].k;
  if (skill === 0) { // Casual: fills the field and merges doubles from the bench.
    for (const s of slots(run)) if (s.z === 'bench') { const c = run.board.indexOf(null); if (c >= 0 && C.fielded(run) < room()) C.move(run, s, { z: 'board', i: c }); }
    for (const s of slots(run)) if (s.z === 'bench' && run.bench[s.i] === s.u) { const m = slots(run).find(t => t.u !== s.u && t.z === 'board' && C.canMerge(t.u, s.u)); if (m) C.feed(run, s, m); }
    return;
  }
  // Careful: every double goes into the strongest hero of its class, tanks in front.
  for (let k = 0; k < 30; k++) {
    const S = slots(run), ones = S.filter(s => FORMS[s.u.f].star === 1 && !s.u.lv).sort((a, b) => a.u.xp - b.u.xp); let did = false;
    if (S.length > room() || ones.length > 2 || run.wave > 3) for (const a of ones) { const m = S.filter(b => b.u !== a.u && C.canMerge(b.u, a.u)).sort((x, y) => P(y.u) - P(x.u) || y.u.xp - x.u.xp)[0]; if (m) { C.feed(run, a, m); did = true; break; } }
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
  for (let i = 0; i < 40; i++) {
    if (C.giftReady(run)) C.takeGift(run, skill ? (slots(run).some(s => C.isTank(s.u.f)) ? C.giftChoices(run)[0] : 'guard') : C.pick(run, FAMS));
    if (skill && run.spins) { const c = goodNudge(run); if (c >= 0 && run.nudges > 0) { C.nudge(run, c); tidy(run, skill); continue; } }
    if (!C.canSpin(run) || run.coins - C.lim.spin(run) < keep || C.lim.spin(run) > (skill ? 34 + run.wave * 2 : 60)) break;
    run.held = []; if (skill && run.spins) for (const h of goodHolds(run)) C.toggleHold(run, h);
    C.spin(run); tidy(run, skill);
  }
}
function pickReward(run, skill) {
  const o = run.offer.opts; if (!skill) return C.ri(run, o.length);
  const val = x => x.t === 'relic' ? RELICS[x.id].r * 2 + (RELICS[x.id].m.dmg || RELICS[x.id].m.hands || RELICS[x.id].m.holds ? 2 : 0) + C.rnd(run) : x.t === 'cut' || x.t === 'swap' ? 3.4 : x.t === 'add' ? (x.add.wild ? 4.2 : x.add.coin ? 1.5 : 1 + Math.max(...Object.keys(x.add).map(k => run.deck[k] / 4))) : x.t === 'mark' ? 3.6 : x.t === 'omen' ? C.rnd(run) : x.t === 'fix' ? (run.hp < 10 ? 6 : .5) : x.t === 'hero' ? (FORMS[x.f].star > 1 ? 4.5 : 1.8) : 2;
  return o.map((x, i) => [val(x), i]).sort((a, b) => b[0] - a[0])[0][1];
}
// Casual players take any door; careful ones weigh health, coins and strength.
function pickDoor(run, skill) {
  if (!skill) return C.ri(run, run.doors.length);
  const v = { quiet: run.hp < 10 ? 6 : 1, imps: 2.5, elite: run.hp > 9 ? 4 : 0, odd: 3, gym: 3.2, hollow: run.hp > 14 ? 3.6 : 0 };
  return run.doors.map((k, i) => [v[k], i]).sort((a, b) => b[0] - a[0])[0][1];
}
function pickAnswer(run) { const ok = MM.EVENTS[run.tale].o.map((o, i) => C.canAnswer(run, o) ? i : -1).filter(i => i >= 0); return ok.length ? ok[C.ri(run, ok.length)] : 0; }
function play(o, skill) {
  const run = C.newRun({ pal: 'wren', ...o }); let secs = 0;
  for (let g = 0; g < 200 && run.phase !== 'over'; g++) {
    if (run.phase === 'reward' && run.raise) { const best = skill ? run.raise.findIndex(k => MM.MONS[k].boss) : 0; C.takeShade(run, best < 0 ? (run.raise.findIndex(k => run.shades.some(s => s.k === k)) + 1 || 1) - 1 : best); continue; }
    if (run.phase === 'reward' && run.picks) { C.takeSkill(run, C.ri(run, run.skillOpts.length)); continue; }
    if (run.phase === 'reward' && run.doors) { C.enter(run, pickDoor(run, skill)); continue; }
    if (run.phase === 'reward' && run.tale) { C.answer(run, pickAnswer(run)); continue; }
    if (run.phase === 'reward') { C.choose(run, pickReward(run, skill)); continue; }
    spins(run, skill, skill && run.wave > 2 ? Math.min(100, run.wave * 12) : 0); tidy(run, skill);
    const b = B.start(run); let n = 0;
    while (!b.done && n++ < 30 * 240) { if (run.ult >= 100 && (skill ? b.mons.length > 3 || b.mons.some(g => g.boss && g.y > 30) : n % 90 === 0)) B.overdrive(b); if (run.pw >= 100 && (skill ? b.mons.length > 2 : n % 90 === 0)) B.partner(b);
      // Careful players tap a glowing hero at once. Without a tap the hero does it alone a little later.
      if (skill && n % 10 === 0 && b.mons.length > 1) for (const u of b.units) if (u.en >= 100 && !u.dead) B.unleash(b, u.id);
      B.step(b); b.fx.length = 0;
      // Rush spins are used at once by careful players and now and then by casual ones.
      if (run.rushN && !b.done && n % (skill ? 20 : 110) === 0 && b.mons.length) { run.held = []; if (skill) for (const h of goodHolds(run)) C.toggleHold(run, h); const q = C.spin(run); if (q) { B.cast(b, q); tidy(run, skill); B.sync(b); } } }
    secs += b.t; run.ev.length = 0;
    C.endWave(run, b.done || { win: false });
    if (process.env.V) console.log(run.wave, run.hp, run.coins, b.t.toFixed(0), run.board.map(u => u ? u.f + (u.lv ? '+' + u.lv : '') : '-').join(' '));
    if (run.endless && run.wave > 45) break;
  }
  const all = Object.values(run.stats.dmg).reduce((a, b) => a + b, 0) || 1;
  return { you: (run.stats.dmg.you || 0) / all, sh: (run.stats.dmg.shade || 0) / all, win: run.over && run.over.win, w: run.over ? run.over.waves : run.wave, secs, run };
}
module.exports = { play, goodHolds, goodNudge };

if (require.main === module) {
  // One process per CPU core, each playing its share of the scenarios.
  const { fork } = require('child_process'), N = +process.argv[2] || 60;
  const full = {}, mid = {}; for (const u of MM.UPS) { full[u.id] = u.max; mid[u.id] = Math.floor(u.max / 2); }
  const jobs = [], map = l => Object.fromEntries(l.map(g => [MM.GENS[g].fam, g])), up = (l, n) => Object.fromEntries(l.map(g => [g, n]));
  // Teams a player has at the start, after some summons, and at the end.
  const R = MM.STARTERS, first = R.map(g => g === 'huaxiong' ? 'guanyu' : g), some = ['taishici', 'zhangfei', 'guanyu', 'luxun', 'huatuo', 'simayi'], end = ['huangzhong', 'zhaoyun', 'guanyu', 'zhouyu', 'liubei', 'zhugeliang'];
  const T = { new: [{}, first, 0, 0, [[0,0],[1,0],[2,0],[4,0],[0,1],[4,1]]], some: [mid, some, 2, 2, [[2,0],[4,0],[5,0],[0,1],[2,1],[4,1],[0,2]]], end: [full, end, 5, 4, [[4,1],[0,2],[2,2],[4,2],[5,0],[5,1],[5,2]]] };
  for (const k in T) { const [ups, tm, plus, rank, at] = T[k]; for (const [stage, diff] of at) for (const skill of [0, 1]) jobs.push([`${k} s${stage + 1} d${diff} ${skill ? 'careful' : 'casual'}`, { stage, diff, ups, team: map(tm), lead: tm[2], plus: up(tm, plus), rank }, skill]); }
  jobs.push(['rare s1 d0 careful', { stage: 0, diff: 0, ups: {}, team: map(R) }, 1], ['rare s1 d0 casual', { stage: 0, diff: 0, ups: {}, team: map(R) }, 0]);
  // One hero at a time in the same team, so no hero is a trap.
  for (const g in MM.GENS) jobs.push([`hero ${g} ${MM.GENS[g].rar}`, { stage: 2, diff: 1, ups: mid, rank: 2, team: { ...map(some), [MM.GENS[g].fam]: g } }, 1]);
  for (const depth of [2, 5, 8, 10]) for (const skill of [0, 1]) jobs.push([`depth ${depth} s3 ${skill ? 'careful' : 'casual'}`, { stage: 2, diff: 1, depth, ups: full, rank: 4, team: map(end), plus: up(end, 5) }, skill]);
  MM.DAILY.forEach((d, i) => { for (const skill of [0, 1]) jobs.push([`daily ${d.id}+${MM.DAILY[(i + 3) % 7].id} s${i % 3 + 1} ${skill ? 'careful' : 'casual'}`, { stage: i % 3, diff: 1, ups: {}, team: map(some), daily: [d.id, MM.DAILY[(i + 3) % 7].id] }, skill]); });
  jobs.push(['endless end careful', { endless: true, ups: full, rank: 4, team: map(end), plus: up(end, 5) }, 1]);
  if (process.argv[3]) { const re = new RegExp(process.argv[3]); jobs.splice(0, jobs.length, ...jobs.filter(j => re.test(j[0]))); }
  const go = ([label, o, skill]) => { let w = 0, wv = 0, s = 0, ln = 0, st = 0, yo = 0, sh = 0; for (let i = 0; i < N; i++) { const r = play({ ...o, seed: label + i }, skill); w += r.win ? 1 : 0; yo += r.you; sh += r.sh; wv += r.w; s += r.secs; ln += r.run.stats.lines / Math.max(1, r.run.stats.spins); st += r.run.over ? r.run.over.gems : 0; }
    return label.padEnd(30) + ' win ' + String(Math.round(100 * w / N)).padStart(3) + '%  waves ' + (wv / N).toFixed(1).padStart(4) + '  battle min ' + (s / N / 60).toFixed(1).padStart(4) + '  lines/spin ' + (ln / N).toFixed(2) + '  gems ' + (st / N).toFixed(0) + '  you ' + (100 * yo / N).toFixed(0) + '% shades ' + (100 * sh / N).toFixed(0) + '%'; };
  if (process.send) process.on('message', i => { if (i < 0) process.exit(); process.send([i, go(jobs[i])]); });
  else {
    const out = []; let next = 0, left = jobs.length;
    for (let c = 0; c < require('os').cpus().length; c++) { const k = fork(__filename, [N, process.argv[3] || '']); const give = () => k.send(next < jobs.length ? next++ : -1); k.on('message', ([i, t]) => { out[i] = t; give(); if (!--left) console.log(out.join('\n')); }); give(); }
  }
}
