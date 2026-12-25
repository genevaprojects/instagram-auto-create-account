// The march: your team walks on while you are away. It fills a chest, and every march you win makes the chest better.
// Only the rules live here. The home screen draws the road, and a march is fought with the normal battle.
(() => {
const MM = globalThis.MM, { FAMS, STAGES, GENS } = MM, C = MM.core, SV = MM.save;
const PER = 10, HOURS = 12, QUICK = 2, LAST = STAGES.length * PER; // marches per region, how long the chest fills, quick marches a day, first march of the endless road
const S = () => SV.S, region = m => Math.floor((m - 1) / PER) % STAGES.length;
const next = () => S().march.n + 1;
// A region opens with its campaign. After the last one the road goes on for ever.
const open = m => m > LAST ? Object.keys(S().clears).some(k => k[0] === String(STAGES.length - 1)) : SV.open.stage(region(m));
const kind = m => m % PER === 0 ? 'boss' : m % PER === 5 ? 'general' : m % PER === 8 ? 'elite' : 'fight';
// What one hour on the road brings.
const rate = (n = S().march.n) => ({ silver: 45 + 13 * n, gems: .5 + .035 * n, scr: 1 / 6 });
const loot = (h, n) => { const r = rate(n); return { silver: Math.floor(r.silver * h), gems: Math.floor(r.gems * h), scr: Math.floor(r.scr * h + 1e-6) }; };
const hours = (now = Date.now()) => S().march.at ? Math.max(0, Math.min(HOURS, (now - S().march.at) / 36e5)) : 0;
const begin = (now = Date.now()) => { if (!S().march.at || S().march.at > now) S().march.at = now; };
function give(o) { const s = S(); s.silver += o.silver; s.gems += o.gems; s.scr += o.scr; return o; }
const collect = (now = Date.now()) => { const h = hours(now); if (h < 1 / 60) return null; S().march.at = now; return { ...give(loot(h)), h }; };
// Quick marches: two a day, each worth two hours.
const quickLeft = (day = SV.day()) => S().march.day === day ? Math.max(0, QUICK - S().march.quick) : QUICK;
function quick(day = SV.day()) { const m = S().march; if (!quickLeft(day)) return null; if (m.day !== day) { m.day = day; m.quick = 0; } m.quick++; return give(loot(2)); }
// ---- training ----
// Silver trains a class, so a level is never lost when a better hero arrives.
const cap = () => 10 + 5 * Object.keys(S().clears).length;
const cost = lv => Math.round(18 * lv + 1.6 * lv * lv);
const canTrain = f => S().lv[f] < cap() && S().silver >= cost(S().lv[f]);
function train(f) { if (!canTrain(f)) return false; S().silver -= cost(S().lv[f]); S().lv[f]++; return true; }
// Always the lowest class first, so nobody is left behind.
function trainAll() { let n = 0; for (;;) { const f = [...FAMS].sort((a, b) => S().lv[a] - S().lv[b]).find(canTrain); if (!f) return n; train(f); n++; } }
// ---- fighting for the next stretch of road ----
// Six heroes, no spins to pay for, one short battle.
// The endless road starts again in the hills, so the easy regions get tougher soldiers there.
const force = m => 1.5 + m * .28 + (m > LAST ? Math.log(STAGES[STAGES.length - 1].pow / STAGES[region(m)].pow) / .25 : 0), stars = m => m > 30 ? 3 : m > 12 ? 2 : 1;
function setup(m = next()) {
  const r = region(m), k = kind(m), run = C.newRun({ trial: force(m), stage: r, diff: 0, team: SV.teamMap(), plus: SV.plusMap(), ups: S().ups, lvl: S().lv, rank: SV.rank(), pal: S().last.pal && SV.open.pal(S().last.pal) ? S().last.pal : 'wren', seed: 'march' + m });
  field(run, FAMS.map(f => run.team[f]), stars(m)); run.march = m; run.twist = null;
  run.node = { r: 0, c: 0, k: k === 'general' ? 'boss' : k }; run.act = k === 'boss' ? C.acts(run) - 1 : k === 'general' ? Math.floor(m / PER) % 2 : 0;
  return run;
}
// Puts heroes on the field: those who stand in front go in front.
function field(run, ids, star) {
  run.coins = 0; run.dry = 0; run.table = 4; const f = ids.map(g => C.newUnit(run, g + (star > 1 ? star : '')));
  const tank = f.filter(u => C.isMelee(u.f) || C.isTank(u.f)), back = f.filter(u => !tank.includes(u)); run.board.fill(null);
  [1, 2, 0, 3].forEach(i => { const u = tank.shift(); if (u) run.board[i] = u; }); [5, 6, 4, 7].forEach(i => { const u = back.shift() || tank.shift(); if (u) run.board[i] = u; });
}
// One hero shows what it can do, with two friends, against a crowd.
function tryOut(id) {
  const G = GENS[id], run = C.newRun({ trial: G.of ? 13 : 9, stage: S().last.stage, diff: 0, team: { ...SV.teamMap(), [G.fam]: G.of ? SV.teamMap()[G.fam] : id }, plus: {}, lvl: {}, seed: 'try' + id });
  field(run, [id], G.of ? 1 : 3); run.relics = []; run.tryOut = id; run.node = { r: 0, c: 0, k: 'fight' }; return run;
}
// What winning a march pays, once, and the silver a journey brings home.
const prize = m => ({ silver: 80 + 24 * m, gems: kind(m) === 'boss' ? 8 : kind(m) === 'general' ? 4 : 1, scr: kind(m) === 'boss' ? 3 : kind(m) === 'general' ? 1 : 0 });
const journey = steps => Math.round(rate().silver * steps / 8);
const won = m => { if (m === next()) S().march.n = m; };
MM.march = { PER, HOURS, QUICK, LAST, region, next, open, kind, rate, loot, hours, begin, collect, quickLeft, quick, cap, cost, canTrain, train, trainAll, setup, tryOut, won, prize, journey, force, stars };
})();
