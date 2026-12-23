// Plays many runs with bots of different skill to check balance.
// Usage: node tools/bots.js [runs]
require('../js/data.js'); require('../js/core.js'); require('../js/battle.js');
const { core: C, battle: B, FORMS, FAMS, CHARMS, FAM } = MM;

// Best tiles to hold: the pair (or single wild pair) most likely to finish a line.
function goodHolds(run) {
  const n = C.lim.holds(run); let best = [], bs = 0;
  const free = [...Array(9).keys()].filter(i => !run.cooked.includes(i) && run.grid[i] !== 'smoke');
  const tot = Object.values(run.pantry).reduce((a, b) => a + b, 0), p = s => ((run.pantry[s] || 0) + run.pantry.chilli) / tot;
  const score = h => { let v = 0; for (const L of C.LINES) { const q = L.filter(c => h.includes(c)); if (q.length < 2) continue; const s = q.map(c => run.grid[c]).filter(x => x !== 'chilli'); if (s.some(x => x !== s[0])) continue; v += q.length === 3 ? 0 : p(s[0] || 'satay') * (run.want === s[0] ? 1.6 : 1); } return v; };
  const rec = (h, from) => { const v = score(h); if (v > bs + 1e-9) { bs = v; best = h; } if (h.length < n) for (let k = from; k < free.length; k++) rec([...h, free[k]], k + 1); };
  rec([], 0); return best;
}
function goodNudge(run) {
  for (let c = 0; c < 3; c++) { const g = [...run.grid]; g[c + 6] = g[c + 3]; g[c + 3] = g[c]; g[c] = run.peek[c]; if (C.wins(g).filter(l => l.cells.some(x => x % 3 === c)).length) return c; }
  return -1;
}
const slots = run => [...run.board.map((u, i) => u && { z: 'board', i, u }), ...run.bench.map((u, i) => u && { z: 'bench', i, u })].filter(Boolean);

function tidy(run, skill) {
  const evo = () => { for (const s of slots(run)) while (C.evoReady(s.u)) C.evolve(run, s.u, Math.floor(C.rnd(run) * C.evoOptions(s.u).length)); };
  evo();
  if (skill === 0) { // Casual: fills the field, feeds matching pairs from the bench.
    for (const s of slots(run)) if (s.z === 'bench') { const c = run.board.indexOf(null); if (c >= 0 && C.fielded(run) < C.lim.hands(run)) C.move(run, s, { z: 'board', i: c }); }
    for (const s of slots(run)) if (s.z === 'bench' && run.bench[s.i] === s.u) { const m = slots(run).find(t => t.u !== s.u && t.z === 'board' && FORMS[t.u.f].fam === FORMS[s.u.f].fam) || (run.bench.every(Boolean) && slots(run).find(t => t.z === 'board')); if (m) C.feed(run, s, m); evo(); }
    return;
  }
  // Careful: fuse when possible, feed one stars into the best match, tanks in front.
  for (let k = 0; k < 30; k++) {
    const S = slots(run); let did = false;
    outer: for (const a of S) for (const b of S) if (a !== b && a.u !== b.u) { const c = C.combo(a.u, b.u); if (c.fuse && FORMS[a.u.f].star === 2 && FORMS[b.u.f].star === 2 && S.length > 3) { C.fuse(run, a, b); did = true; break outer; } }
    if (!did) {
      const ones = S.filter(s => FORMS[s.u.f].star === 1).sort((a, b) => a.u.xp - b.u.xp);
      if (S.length > C.lim.hands(run) || ones.length > 2) for (const a of ones) {
        const m = S.filter(b => b.u !== a.u && FORMS[b.u.f].fam === FORMS[a.u.f].fam).sort((x, y) => (FORMS[x.u.f].star === 1 ? 0 : 1) - (FORMS[y.u.f].star === 1 ? 0 : 1) || y.u.xp - x.u.xp)[0]
          || (S.length > C.lim.hands(run) && S.filter(b => b.u !== a.u).sort((x, y) => FORMS[y.u.f].mul - FORMS[x.u.f].mul)[0]);
        if (m) { C.feed(run, a, m); did = true; break; }
      }
    }
    evo(); if (!did) break;
  }
  const S = slots(run).sort((a, b) => FORMS[b.u.f].mul * (1 + .13 * b.u.lv) - FORMS[a.u.f].mul * (1 + .13 * a.u.lv)).map(s => s.u);
  const n = C.lim.hands(run), field = S.slice(0, n), rest = S.slice(n);
  const tank = S.findIndex((u, i) => i >= n && C.isTank(u.f)); if (tank >= 0 && !field.some(u => C.isTank(u.f))) { rest.splice(rest.indexOf(S[tank]), 1); rest.push(field.pop()); field.push(S[tank]); }
  run.board.fill(null); run.bench.fill(null);
  const F = [1, 2, 0, 3], K = [5, 6, 4, 7]; let f = 0, k = 0;
  for (const u of field) { const fr = C.isTank(u.f) || C.isMelee(u.f); if (fr && f < 4 || k >= 4) run.board[F[f++]] = u; else run.board[K[k++]] = u; }
  rest.slice(0, 5).forEach((u, i) => run.bench[i] = u);
}
function spins(run, skill, keep) {
  for (let i = 0; i < 40; i++) {
    if (C.potReady(run)) C.servePot(run, skill ? (slots(run).some(s => C.isTank(s.u.f)) ? C.potChoices(run)[0] : 'roti') : C.pick(run, FAMS));
    if (skill && run.spins) { const c = goodNudge(run); if (c >= 0 && run.nudges > 0) { C.nudge(run, c); tidy(run, skill); continue; } }
    if (!C.canSpin(run) || run.coins - C.lim.spin(run) < keep || C.lim.spin(run) > (skill ? 34 + run.wave * 2 : 60)) break;
    run.held = []; if (skill && run.spins) for (const h of goodHolds(run)) C.toggleHold(run, h);
    C.spin(run); tidy(run, skill);
  }
}
function pickReward(run, skill) {
  const o = run.offer.opts; if (!skill) return C.ri(run, o.length);
  const val = x => x.t === 'charm' ? CHARMS[x.id].r * 2 + (CHARMS[x.id].m.dmg || CHARMS[x.id].m.hands || CHARMS[x.id].m.holds ? 2 : 0) + C.rnd(run) : x.t === 'cut' || x.t === 'swap' ? 3.4 : x.t === 'add' ? (x.add.chilli ? 4.2 : x.add.coin ? 1.5 : 1 + Math.max(...Object.keys(x.add).map(k => run.pantry[k] / 4))) : x.t === 'fix' ? (run.hp < 10 ? 6 : .5) : x.t === 'dish' ? (FORMS[x.f].star > 1 ? 4.5 : 1.8) : 2;
  return o.map((x, i) => [val(x), i]).sort((a, b) => b[0] - a[0])[0][1];
}
function play(o, skill) {
  const run = C.newRun(o); let secs = 0;
  for (let g = 0; g < 200 && run.phase !== 'over'; g++) {
    if (run.phase === 'reward') { C.choose(run, pickReward(run, skill)); continue; }
    spins(run, skill, skill && run.wave > 2 ? Math.min(100, run.wave * 12) : 0); tidy(run, skill);
    const b = B.start(run); let n = 0;
    while (!b.done && n++ < 30 * 240) { B.step(b); b.fx.length = 0; }
    secs += b.t; run.ev.length = 0;
    C.endWave(run, b.done || { win: false });
    if (process.env.V) console.log(run.wave, run.hp, run.coins, b.t.toFixed(0), run.board.map(u => u ? u.f + (u.lv ? '+' + u.lv : '') : '-').join(' '));
    if (run.endless && run.wave > 60) break;
  }
  return { win: run.over && run.over.win, w: run.over ? run.over.waves : run.wave, secs, run };
}
module.exports = { play, goodHolds, goodNudge };

if (require.main === module) {
  // One process per CPU core, each playing its share of the scenarios.
  const { fork } = require('child_process'), N = +process.argv[2] || 60;
  const full = {}, mid = {}; for (const u of MM.UPS) { full[u.id] = u.max; mid[u.id] = Math.floor(u.max / 2); }
  const jobs = [];
  const T = { new: [{}, [[0,0],[2,0],[4,0],[0,1],[4,1]]], half: [mid, [[2,0],[4,0],[0,1],[2,1],[4,1],[0,2]]], full: [full, [[4,1],[0,2],[2,2],[4,2]]] };
  for (const un in T) for (const [stage, diff] of T[un][1]) for (const skill of [0, 1]) jobs.push([`${un} s${stage + 1} d${diff} ${skill ? 'careful' : 'casual'}`, { stage, diff, ups: T[un][0] }, skill]);
  for (let s = 1; s < 6; s++) jobs.push([`half s3 d1 stall ${MM.STALLS[s].id}`, { stage: 2, diff: 1, stall: s, ups: mid }, 1]);
  MM.DAILY.forEach((d, i) => { for (const skill of [0, 1]) jobs.push([`daily ${d.id}+${MM.DAILY[(i + 3) % 7].id} s${i % 3 + 1} ${skill ? 'careful' : 'casual'}`, { stage: i % 3, diff: 1, stall: i % 5, ups: {}, daily: [d.id, MM.DAILY[(i + 3) % 7].id] }, skill]); });
  jobs.push(['endless full careful', { endless: true, ups: full }, 1]);
  const go = ([label, o, skill]) => { let w = 0, wv = 0, s = 0, ln = 0, st = 0; for (let i = 0; i < N; i++) { const r = play({ ...o, seed: label + i }, skill); w += r.win ? 1 : 0; wv += r.w; s += r.secs; ln += r.run.stats.lines / Math.max(1, r.run.stats.spins); st += r.run.over ? r.run.over.stamps : 0; }
    return label.padEnd(30) + ' win ' + String(Math.round(100 * w / N)).padStart(3) + '%  waves ' + (wv / N).toFixed(1).padStart(4) + '  battle min ' + (s / N / 60).toFixed(1).padStart(4) + '  lines/spin ' + (ln / N).toFixed(2) + '  stamps ' + (st / N).toFixed(0); };
  if (process.send) process.on('message', i => { if (i < 0) process.exit(); process.send([i, go(jobs[i])]); });
  else {
    const out = []; let next = 0, left = jobs.length;
    for (let c = 0; c < require('os').cpus().length; c++) { const k = fork(__filename, [N]); const give = () => k.send(next < jobs.length ? next++ : -1); k.on('message', ([i, t]) => { out[i] = t; give(); if (!--left) console.log(out.join('\n')); }); give(); }
  }
}
