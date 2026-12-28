// Real time battle on a fixed 400 x 350 field: x runs across four lanes, y from where enemies enter (0) to the wall (348).
// Heroes hold two rows, you dash between enemies and ghost soldiers march out to meet them.
// step() advances the rules; js/draw.js draws it.
(() => {
const MM = globalThis.MM;
const { FORMS, FAM, MONS, STAGES, DIFFS, GENS } = MM, C = MM.core;
const W = 400, ROW = [210, 316], WALL = 348, DT = 1 / 30;
// The front row stands a little to the left and the back row to the right, so nobody hides behind anybody.
const colX = c => 50 + 100 * (c % 4) + (c < 4 ? -8 : 8), rowY = c => ROW[c < 4 ? 0 : 1];
const lane = x => Math.max(0, Math.min(3, Math.floor(x / 100)));

// Tuned with tools/bots.js so that most waves threaten the wall without ending the run.
const HPK = 2.15, DMGK = 1, G0 = 1.24, BUMP = .8, CROWD = 1.7, SPAN = 21, SPD = 1.3, RUN = 1.2, EN = 4.6; // toughness, damage, growth per wave, extra early on, how many come, over how many seconds, walking speed, runners, energy a second
// Each point of Danger makes enemies this much tougher and hit this much harder, from the first step of the first campaign to the last Trial.
const BASE = 2, HPS = 1.21, DMS = 1.17;
const risk = d => [Math.pow(HPS, d - 1), Math.pow(DMS, d - 1)];   // health and damage, compared with Danger 1
// Marches have their own curve. Heroes leap ahead when their first stars arrive, so waves 4 to 10 are a little tougher than the curve alone.
const bump = w => 1 + BUMP * Math.exp(-((w - 7) ** 2) / 10);
function growth(w) { return bump(w) * (1 + (w - 1) * .2) * Math.pow(G0, w - 1) * (w > 9 ? Math.pow(1.07, w - 9) : 1) * (w > 20 ? Math.pow(1.05, w - 20) : 1); }

function plan(run, B) {
  const w = C.lvl(run), kind = C.waveKind(run), S = STAGES[run.stage];
  const list = [];
  let budget = (6 + w * 2.2) * CROWD * ({ swarm: 1.8, giants: .5 }[run.twist] || 1) * (kind === 'elite' ? 1.12 : kind === 'boss' ? .55 : 1);
  budget = Math.min(budget, run.twist === 'swarm' ? 126 : 76);
  const tbl = {};
  for (const k in MONS) { const g = MONS[k]; if (!g.boss && w + run.stage >= g.from) tbl[k] = g.w * (S.like.includes(k) ? 2 : 1); }
  // Each wave leans on one mon, so waves feel different from each other.
  const star = C.weighted({ get rs() { return B.rs; }, set rs(v) { B.rs = v; } }, tbl);
  tbl[star] *= 3; B.star = star;
  while (budget > .8) {
    const k = C.weighted(B, tbl), c = MONS[k].c;
    if (c > budget + .6) { budget -= .4; continue; }
    budget -= c; list.push({ k });
    if (k === 'slime' && C.rnd(B) < .5) list.push({ k });
  }
  if (run.twist === 'gold') list.splice(Math.floor(list.length / 2), 0, { k: 'thief', gold: 1 });
  if (kind === 'elite') { const pool = Object.keys(tbl).filter(k => MONS[k].c > 1.4 && !MONS[k].thief); for (let i = 0; i < 1 + Math.floor(w / 10); i++) list.splice(2 + i * 3, 0, { k: C.pick(B, pool), elite: 1 }); }
  const span = (SPAN + Math.min(12, w * .6)) * (run.twist === 'swarm' ? 1.15 : 1);
  list.forEach((e, i) => { e.t = 0.4 + span * (i / Math.max(1, list.length)) + C.rnd(B) * .7; });
  if (kind === 'boss') list.push({ k: C.bossOf(run), t: 2 });
  return list.sort((a, b) => a.t - b.t);
}

// Preview shown before the wave starts. It uses the same seed as the wave itself.
const seedFor = run => (C.hash('w' + run.wave) ^ run.rs0 ^ 0x5bd1) | 0;
function preview(run) {
  if (run.rs0 == null) run.rs0 = run.rs;
  const B = { rs: seedFor(run) }, n = {};
  for (const e of plan(run, B)) n[e.k + (e.elite ? '*' : '')] = (n[e.k + (e.elite ? '*' : '')] || 0) + 1;
  return n;
}

function start(run) {
  if (run.rs0 == null) run.rs0 = run.rs;
  run.phase = 'battle';
  const B = { run, rs: seedFor(run), t: 0, units: [], mons: [], shots: [], fx: [], id: 1, lost: 0, ko: 0, kills: 0, done: null, wait: 6, auto: false, nx: 0, combo: 0, comboT: -9, chain: 0, hits: 0, hitT: -9, hz: 0, zone: null, pops: 0, slowAll: 0 };
  B.queue = plan(run, B); B.total = B.queue.length; const L = C.lvl(run);
  const P = STAGES[run.stage].pow, X = C.danger(run) - 1 + BASE, [hp, dm] = run.trial ? [growth(L) * P, (1 + (L - 1) * .12) * Math.pow(1.075, L - 1) * Math.pow(1.05, Math.max(0, L - 20)) * P] : risk(X + 1);
  B.hpK = hp * (1 + C.M(run, 'monHp')) * HPK * ({ swarm: .52, giants: 1.9, stampede: .85 }[run.twist] || 1);
  B.dmgK = dm * DMGK * (1 + C.M(run, 'monDmg')) * ({ swarm: .6, giants: 1.5 }[run.twist] || 1);
  B.hz = 6;
  sync(B, true); B.jars = jars(B);
  let sh = 0; for (const u of B.units) sh = Math.max(sh, u.s.shieldAll);
  for (const u of B.units) u.shield = u.max * (sh + u.s.shield);
  run.fallen = [];
  B.me = { x: 200, y: WALL - 14, cd: .5, act: 0, s: null, f: 'you', to: null }; B.shades = [];
  run.shades.slice(0, C.lim.shades(run)).forEach((d, i, a) => { const x = 200 + (i - (a.length - 1) / 2) * 74, u = { shade: 1, k: d.k, d, f: 'shade', x, y: WALL - 6, hx: x, cell: 0, hp: 0, max: 1, dead: true, back: .8 + i * .4, act: 0, hurt: 0, shield: 0, rev: false, cd: .5, stun: 0 }; B.shades.push(u); });
  return B;
}

// Match battle fighters to the board. Runs whenever the player moves, merges or summons mid wave.
function sync(B, fresh) {
  const run = B.run, keep = new Map(B.units.map(u => [u.id, u]));
  B.units = [];
  run.board.forEach((d, cell) => {
    if (!d) return;
    const s = C.stats(run, d, cell), o = keep.get(d.id);
    const x = colX(cell), y = rowY(cell);
    if (o) {
      const r = o.hp / o.max;
      if (o.f !== d.f && !o.dead) o.hp = s.maxHp; else o.hp = o.dead ? 0 : r * s.maxHp;
      Object.assign(o, { d, f: d.f, s, max: s.maxHp, cell, x, y, lane: cell % 4 });
      B.units.push(o);
    } else B.units.push({ id: d.id, d, f: d.f, s, max: s.maxHp, hp: s.maxHp, shield: 0, cell, x, y, lane: cell % 4, cd: .3 + C.rnd(B) * .5, stun: 0, rev: s.revive > 0, dead: false, act: 0, hurt: 0, boost: 0, en: fresh ? 30 + C.M(run, 'enStart') : 10, rdy: 0 });
  });
}

const famOf = f => FORMS[f]?.fam || 'pyro';
const who = f => FORMS[f]?.gen || f; // damage is counted per hero, whatever their stars
const alive = B => B.units.filter(u => !u.dead);
const foes = B => B.mons.filter(g => g.hp > 0);

function spawn(B, k, o = {}) {
  const G = MONS[k], el = o.elite ? 1 : 0;
  const hp = G.hp * B.hpK * (el ? 3.4 : 1) * (G.boss ? 1.05 / HPK : 1) * (el || G.boss ? 1 + C.M(B.run, 'bigHp') : 1) * (o.gold ? 2.4 : 1);
  const g = { id: B.id++, k, x: o.x ?? 26 + C.rnd(B) * 348, y: o.y ?? -14, hp, max: hp, atk: G.atk * B.dmgK * (el ? 1.5 : 1), spd: G.spd * SPD * (G.run ? RUN : 1) * (1 - C.M(B.run, 'monSlow')) * (el ? .85 : 1) * (B.run.twist === 'stampede' ? 1.35 : 1) * (o.gold ? .8 : 1),
    elite: el, boss: G.boss ? 1 : 0, fly: G.fly, cd: .6, slow: 0, slowT: 0, frz: 0, burn: 0, burnT: 0, vul: 0, vulT: 0, shield: 0, hurt: 0, act: 0, ab: 4, born: B.t, r: G.boss ? 34 : el || G.big ? 24 : 16, tx: null };
  if (G.boss) g.x = 200; if (o.gold) g.gold = 1;
  if (B.run.twist === 'giants' && !G.boss) { g.big = 1; g.r *= 1.25; }
  if (B.run.twist === 'shields' && !o.y) g.shield = g.max * .45;
  B.mons.push(g);
  if (G.boss) B.fx.push({ t: 'boss', k });
  return g;
}

// Every blow that lands soon after the last one adds to the hit counter. Each fifty in one go fills War Cry a little.
function hits(B, g) { if (B.t - B.hitT > 1.3) B.hits = 0; B.hitT = B.t; if (++B.hits % 50 === 0) { C.charge(B.run, 5); B.fx.push({ t: 'hits', x: g.x, y: g.y, n: B.hits }); } }
// Supply jars drop where no hero stands in the way, and never in the last lane: the portraits hang over it. Tapping one smashes it: buns heal, a chest pays, wine fills energy.
const JAR = { buns: 5, loot: 3, wine: 2 };
function jars(B) {
  const q = { rs: B.rs ^ 0x2b7e }, n = 1 + (C.rnd(q) < .45 ? 1 : 0), taken = l => B.units.some(u => u.y < ROW[1] && Math.abs(u.x - l * 100 - 50) < 60);
  const lanes = [0, 1, 2].map(l => [taken(l) + C.rnd(q) * .9, l]).sort((a, b) => a[0] - b[0]);   // open lanes first
  return lanes.slice(0, n).map(([, l], i) => ({ id: i + 1, k: C.weighted(q, JAR), x: l * 100 + 50, y: (taken(l) ? 62 : 118) + C.rnd(q) * 18, t: 1.5 + i * 5 + C.rnd(q) * 2 }));
}
function smash(B, id) {
  const j = B.jars.find(j => j.id === id && B.t >= j.t); if (!j || B.done) return false; B.jars = B.jars.filter(q => q !== j); const run = B.run, n = 4 + Math.floor(C.lvl(run) / 4);
  if (j.k === 'buns') for (const u of alive(B)) u.hp = Math.min(u.max, u.hp + u.max * .15); if (j.k === 'loot') run.coins += n; if (j.k === 'wine') for (const u of alive(B)) u.en = Math.min(100, u.en + 20);
  B.fx.push({ t: 'jar', k: j.k, x: j.x, y: j.y, n }); return true;
}

function hurtMon(B, g, dmg, u, o = {}) {
  if (g.hp <= 0) return 0;
  const G = MONS[g.k];
  if (u && !o.dot) hits(B, g);
  let d = dmg;
  if (u && !o.dot) {
    if (C.rnd(B) < u.s.crit) { d *= u.s.critDmg; o.crit = 1; }
    if ((g.boss || g.elite) && u.s.boss) d *= 1 + u.s.boss;
    if (u.s.shatter && g.frz > 0) d *= 2;
  }
  if (g.vulT > 0) d *= 1 + g.vul;
  if (G.armor && !(g.slowT > 0 || g.burnT > 0 || g.frz > 0)) d *= 1 - G.armor;
  if (g.shield > 0) { const a = Math.min(g.shield, d); g.shield -= a; d -= a; }
  const real = Math.min(g.hp, d);
  g.hp -= d; g.hurt = .12;
  if (u) { const w = who(u.f); B.run.stats.dmg[w] = (B.run.stats.dmg[w] || 0) + real; if (u.s.leech && !u.dead) u.hp = Math.min(u.max, u.hp + real * u.s.leech); }
  if (!o.dot || o.show) B.fx.push({ t: 'num', x: g.x, y: g.y, r: g.r, n: d, crit: o.crit, dot: o.dot });
  if (u && u.s.execute && g.hp > 0 && !g.boss && g.hp < g.max * u.s.execute) { g.hp = 0; B.fx.push({ t: 'exec', x: g.x, y: g.y }); }
  if (u && !o.dot && g.hp > 0 && u.s.again && C.rnd(B) < u.s.again) { B.fx.push({ t: 'twice', x: g.x, y: g.y }); return real + hurtMon(B, g, dmg * .8, { ...u, s: { ...u.s, again: 0, zap: 0 } }); }
  if (u && !o.dot && u.s.zap && C.rnd(B) < u.s.zap) { const l = foes(B).filter(t => t !== g && t.y > -6); if (l.length) { const t = C.pick(B, l); B.fx.push({ t: 'arc', x: g.x, y: g.y, x2: t.x, y2: t.y }); hurtMon(B, t, u.s.atk * 1.4, u, { dot: 1, show: 1 }); } }
  if (g.hp <= 0) die(B, g, u, o);
  return real;
}
function die(B, g, u, o = {}) {
  const run = B.run, G = MONS[g.k];
  if (B.zone && B.zone.k === 'moon' && !g.rose && !g.boss && lane(g.x) === B.zone.lane) { g.rose = 1; g.hp = g.max * .35; g.y = Math.max(-10, g.y - 30); B.fx.push({ t: 'rise', x: g.x, y: g.y }); return; }
  if (g.dead) return; g.dead = 1;
  g.hp = 0; B.kills++; C.rushUp(run, run.twist === 'fog' ? 2 : 1); if (B.t - B.comboT > .8) B.combo = 0; B.comboT = B.t; if (++B.combo % 5 === 0) { B.fx.push({ t: 'combo', x: g.x, y: g.y, n: B.combo }); if (B.combo >= 10) C.emit(run, 'chain'); }
  run.stats.kills++; C.emit(run, 'kill'); if (u && u.f === 'you') C.emit(run, 'mykill');
  const lv = run.hunter.lv; C.gainXp(run, g.boss ? 8 : g.elite ? 3 : 1); C.charge(run, g.boss ? 20 : 2.5); C.palCharge(run, g.boss ? 15 : 1.2); if (run.hunter.lv > lv) B.fx.push({ t: 'level', x: B.me.x, y: B.me.y, n: run.hunter.lv });
  if ((g.boss || g.elite) && !run.fallen.includes(g.k) && !G.gen) run.fallen.unshift(g.k); else if (!run.fallen.includes(g.k) && !G.thief && g.k === B.star) run.fallen.push(g.k);
  B.pops++;
  let coin = g.boss ? 30 : g.elite ? 10 : B.pops % 3 === 0 ? 1 : 0;
  if (u && u.s.midas && C.rnd(B) < u.s.midas) coin += 2;
  if (o.ult && C.M(run, 'tooth')) coin += C.M(run, 'tooth');
  if (g.gold) { coin += 45; C.rushUp(run, C.lim.rush(run)); B.fx.push({ t: 'golden', x: g.x, y: g.y }); }
  if (g.stole) coin += g.stole;
  if (coin) { run.coins += coin; B.fx.push({ t: 'coin', x: g.x, y: g.y, n: coin }); }
  B.fx.push({ t: 'die', x: g.x, y: g.y, k: g.k, r: g.r, big: g.big, ult: o.ult });
  const boom = C.M(run, 'domino') + (run.twist === 'unstable' ? .25 : 0);
  if (boom) { B.fx.push({ t: 'boom', x: g.x, y: g.y, r: 58, fam: 'pyro' }); for (const t of foes(B)) if (t !== g && Math.hypot(t.x - g.x, t.y - g.y) < 66 + t.r * .4) { if (C.M(run, 'dominoBurn')) { t.burn = Math.max(t.burnT > 0 ? t.burn : 0, g.max * .06); t.burnT = 3; } hurtMon(B, t, g.max * boom, null, { dot: 1, show: 1 }); } }
  if (G.split) for (let i = 0; i < G.split; i++) spawn(B, 'slime', { x: g.x + (i ? 16 : -16), y: g.y });
}
function hurtUnit(B, u, dmg, g) {
  if (u.dead) return;
  let d = dmg * (1 - u.s.armor);
  if (u.shield > 0) { const a = Math.min(u.shield, d); u.shield -= a; d -= a; }
  u.hp -= d; u.hurt = .15;
  if (g && u.s.thorns) hurtMon(B, g, dmg * u.s.thorns, u, { dot: 1, show: 1 });
  if (u.hp <= 0) {
    if (u.rev) { u.rev = false; u.hp = u.max * .4; B.fx.push({ t: 'rev', x: u.x, y: u.y }); return; }
    if (u.shade) { u.hp = 0; u.dead = true; u.back = u.s.back; B.fx.push({ t: 'unshade', x: u.x, y: u.y }); return; }
    if (C.M(B.run, 'breath') && !u.dead) { u.dead = true; const k = C.hunterStats(B.run).atk * C.M(B.run, 'breath'); B.fx.push({ t: 'breath', x: u.x, y: u.y }); for (const t of foes(B)) hurtMon(B, t, k, null, { dot: 1, show: 1 }); }
    u.hp = 0; u.dead = true; B.ko++; B.fx.push({ t: 'ko', x: u.x, y: u.y, f: u.f });
  }
}

function status(B, g, s) {
  const k = g.boss ? .4 : g.elite ? .7 : 1;
  if (s.slow) { g.slow = Math.max(g.slowT > 0 ? g.slow : 0, s.slow * (g.boss ? .5 : 1)); g.slowT = 2; }
  if (s.burn) { const wet = B.run.stage === 3 ? 1.25 : 1; g.burn = Math.max(g.burnT > 0 ? g.burn : 0, s.atk * s.burn * wet); g.burnT = 3; }
  if (s.vuln) { g.vul = Math.max(g.vulT > 0 ? g.vul : 0, s.vuln); g.vulT = 3; }
  if (s.freeze && C.rnd(B) < s.freeze * k && g.frz <= 0) { g.frz = 1.4 * k; B.fx.push({ t: 'frz', x: g.x, y: g.y }); }
  if (s.stun && C.rnd(B) < s.stun * k && g.frz <= 0) g.frz = .9 * k;
  if (s.knock && !g.boss) g.y = Math.max(-10, g.y - s.knock * (g.elite ? .5 : 1));
}

function land(B, u, g, x, y) {
  const s = u.s, hit = new Set();
  const one = (t, k) => { if (hit.has(t) || t.hp <= 0) return; hit.add(t); hurtMon(B, t, s.atk * k, u); if (t.hp > 0) status(B, t, s); };
  if (g && g.hp > 0) one(g, 1);
  if (s.splash) { B.fx.push({ t: 'boom', x, y, r: s.splash, fam: famOf(u.f) }); for (const t of foes(B)) if ((t.x - x) ** 2 + (t.y - y) ** 2 < (s.splash + t.r * .5) ** 2) one(t, .75); }
  if (s.pierce) {
    const next = foes(B).filter(t => !hit.has(t) && Math.abs(t.x - x) < 70 && t.y < y + 16).sort((a, b) => b.y - a.y).slice(0, s.pierce);
    for (const t of next) one(t, .8);
    if (next.length) B.fx.push({ t: 'line', x, y, x2: next[next.length - 1].x, y2: next[next.length - 1].y });
  }
  if (s.chain) {
    let from = { x, y };
    for (let i = 0; i < s.chain; i++) { const t = foes(B).filter(t => !hit.has(t)).sort((a, b) => (a.x - from.x) ** 2 + (a.y - from.y) ** 2 - (b.x - from.x) ** 2 - (b.y - from.y) ** 2)[0]; if (!t || Math.hypot(t.x - from.x, t.y - from.y) > 150) break; one(t, .75); B.fx.push({ t: 'arc', x: from.x, y: from.y, x2: t.x, y2: t.y }); from = t; }
  }
}

function actUnit(B, u, us) {
  const s = u.s;
  let did = false;
  if (s.heal) {
    const hurt = us.filter(t => t.hp < t.max * .97 || (s.over && t.shield < t.max * s.over)).sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, s.healN);
    if (hurt.length && (hurt[0].hp < hurt[0].max * .97 || s.over)) {
      for (const t of hurt) { const h = s.atk * s.heal * 1.25; const room = t.max - t.hp; t.hp = Math.min(t.max, t.hp + h); if (s.over && h > room) t.shield = Math.min(t.max * s.over, t.shield + h - room); B.fx.push({ t: 'heal', x: t.x, y: t.y, n: h, x0: u.x, y0: u.y }); }
      did = true;
    }
  }
  if (!did || s.both) {
    const inR = foes(B).filter(g => g.y > -6 && Math.hypot(g.x - u.x, g.y - u.y) - g.r * .6 < s.rng);
    if (!inR.length) return did;
    inR.sort((a, b) => b.y - a.y); u.tx = inR[0].x; u.ty = inR[0].y; // where the figure leaps on the screen
    if (s.rng < 110) { const g = inR[0]; land(B, u, g, g.x, g.y); }
    else for (let i = 0; i < s.shots; i++) { const g = inR[i % inR.length]; B.shots.push({ u, g, x: u.x, y: u.y - 16, tx: g.x, ty: g.y, fam: famOf(u.f), v: 430, off: (i - (s.shots - 1) / 2) * 10 }); }
    did = true;
  }
  return did;
}

// You dashes to whichever enemy is closest to the wall. Enemies cannot catch you.
function actMe(B) {
  const m = B.me, st = C.hunterStats(B.run), s = m.s = { ...st, leech: 0, shatter: 0, zap: 0, again: 0, midas: 0, stun: 0, freeze: 0, vuln: 0, knock: 0, pierce: 0, chain: 0 };
  if (m.act > 0) m.act -= DT; m.cd -= DT * s.spd * (B.slowAll > 0 ? .7 : 1);
  const g = foes(B).filter(g => g.y > 24).sort((a, b) => b.y - a.y)[0], tx = g ? g.x + (m.x < g.x ? -1 : 1) * (g.r + 9) : 200, ty = g ? g.y + 5 : WALL - 14;
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), v = (g ? 620 : 260) * DT;
  if (g && m.cd > .12) return; // stays where the last strike ended until the next one is ready
  if (d > v) { m.x += dx / d * v; m.y += dy / d * v; m.dash = 1; } else { m.x = tx; m.y = ty; m.dash = 0; }
  if (g && d <= v + 4 && m.cd <= 0) { m.cd = 1; m.act = .2; m.dir = g.x < m.x ? -1 : 1; B.fx.push({ t: 'slash', x: g.x, y: g.y, d: m.dir }); land(B, m, g, g.x, g.y); }
}
// War Cry: every enemy on the field is struck at once. The player decides when.
function overdrive(B) {
  const run = B.run; if (B.done || run.ult < 100 || !foes(B).length) return false;
  if (!B.me.s) actMe(B);
  run.ult = 0; C.emit(run, 'ult'); B.fx.push({ t: 'ult', x: B.me.x, y: B.me.y, at: foes(B).map(g => [g.x, g.y]) });
  const s = B.me.s, k = s.atk * s.ultMul;
  for (const g of foes(B)) { hurtMon(B, g, k * (g.boss ? 1.6 : 1), B.me, { ult: 1 }); if (g.hp > 0) { status(B, g, s); g.frz = Math.max(g.frz, g.boss ? .5 : 1.2); } }
  if (s.ultHeal) for (const u of alive(B)) { u.hp = Math.min(u.max, u.hp + u.max * s.ultHeal); B.fx.push({ t: 'heal', x: u.x, y: u.y, n: u.max * s.ultHeal, x0: B.me.x, y0: B.me.y }); }
  return true;
}
// Your companion's power. Strength follows your level, so it never goes stale.
const strike = (B, atk) => ({ f: 'pal', s: { atk, crit: .1, critDmg: 2, boss: 0, leech: 0, shatter: 0, execute: 0, zap: 0, again: 0, midas: 0 } });
function partner(B) {
  const run = B.run, k = run.pal; if (B.done || !k || run.pw < 100 || !foes(B).length) return false;
  const a = C.hunterStats(run).atk, who = strike(B, a), on = foes(B).filter(g => g.y > -6), at = []; if (!on.length) return false;
  run.pw = 0; C.emit(run, 'pal');
  if (k === 'wren') for (let i = 0; i < 14; i++) { const l = foes(B).filter(g => g.y > -6); if (!l.length) break; const g = C.pick(B, l); at.push([g.x, g.y]); hurtMon(B, g, a * 2, who); }
  if (k === 'bram') { for (const g of on) { g.y = Math.max(-10, g.y - (g.boss ? 45 : 120)); g.frz = Math.max(g.frz, .5); at.push([g.x, g.y]); } for (const u of alive(B)) u.shield = Math.max(u.shield, u.max * .4); }
  if (k === 'tessa') { const n = [0, 0, 0, 0]; for (const g of on) n[lane(g.x)] += g.hp; const l = n.indexOf(Math.max(...n)); at.push([l * 100 + 50, 160]); for (const g of on) if (Math.abs(g.x - (l * 100 + 50)) < 72) { hurtMon(B, g, a * 9, who); if (g.hp > 0) g.frz = Math.max(g.frz, g.boss ? .7 : 1.8); } }
  if (k === 'iggy') for (const g of on) { g.burn = Math.max(g.burnT > 0 ? g.burn : 0, a * 1.7); g.burnT = 5; at.push([g.x, g.y]); }
  if (k === 'odile') for (const u of B.units) { if (u.dead) { u.dead = false; u.hp = u.max * .6; u.stun = 0; } else u.hp = Math.min(u.max, u.hp + u.max * .5); at.push([u.x, u.y]); }
  if (k === 'linnea') for (const g of on) { g.frz = Math.max(g.frz, g.boss ? 1 : 3); at.push([g.x, g.y]); }
  if (k === 'aurel') { for (let i = 0; i < 2; i++) { const p = C.arrive(run, C.drawn(run, C.pick(B, MM.FAMS), 1)); if (p.at?.z === 'board') at.push([colX(p.at.i), rowY(p.at.i)]); } sync(B); }
  B.fx.push({ t: 'pal', k, at });
  return true;
}
// Lines won during a fight call that hero's ultimate, wherever the hero is. Several lines at once make every one of them stronger.
function cast(B, res) {
  const run = B.run; if (B.done) return 0;
  const a = C.hunterStats(run).atk, n = res.lines.length, k = 1 + .35 * Math.max(0, n - 1), th = C.M(run, 'thunder');
  const bolts = (res.col == null ? th : 0) + (res.sparks || 0);
  for (let i = 0; i < bolts; i++) { const l = foes(B).filter(g => g.y > -6); if (!l.length) break; const g = C.pick(B, l); B.fx.push({ t: 'bolt', x: g.x, y: g.y }); hurtMon(B, g, a * 3 * (1 + C.M(run, 'spell')), strike(B, a)); }
  let guest = 0;
  for (let q = 0; q < (C.M(run, 'choir') ? 2 : 1); q++) for (const l of res.lines) {
    if (l.sym === 'coin') { const on = foes(B).filter(g => g.y > -6); run.coins += on.length * 2; for (const g of on) B.fx.push({ t: 'coin', x: g.x, y: g.y, n: 2 }); B.fx.push({ t: 'gold', at: on.map(g => [g.x, g.y]) }); continue; }
    ultimate(B, l.sym === 'legend' ? FORMS[res.heroes.filter(f => run.team[FORMS[f].fam] !== FORMS[f].gen)[guest++] || C.guest(run)].gen : run.team[l.sym], k, 'line');
  }
  return n;
}
// A hero on the field lets go of a full charge.
function unleash(B, id, auto) {
  const u = B.units.find(u => u.id === id); if (B.done || !u || u.dead || u.en < 100 || !foes(B).some(g => g.y > -6)) return false;
  u.en = 0; u.rdy = 0; u.act = .3; B.run.stats.uses++; if (!auto) C.emit(B.run, 'unleash');
  ultimate(B, FORMS[u.f].gen, 1, auto ? 'self' : 'tap', u); return true;
}
// Strength follows your level and the hero's stars, so ultimates never go stale.
function ultimate(B, gen, k, by, from) {
  const run = B.run, G = GENS[gen], U = G.ult.do, on = foes(B).filter(g => g.y > -6), at = [];
  const star = from ? FORMS[from.f].star : Math.max(1, ...B.units.filter(u => who(u.f) === gen || u.d.par?.includes(gen)).map(u => FORMS[u.f].star));
  k *= 1 + C.M(run, 'spell'); const a = C.hunterStats(run).atk * (.8 + .3 * star) * k, me = { ...strike(B, a), f: gen }, soft = Math.min(1.8, k);
  const all = () => Object.values(run.stats.dmg).reduce((p, q) => p + q, 0), d0 = all(), live = () => foes(B).filter(g => g.y > -6), mark = g => at.push([g.x, g.y]);
  const cut = { t: 'cut', g: gen, by, at, v: G.ult.v, x: from?.x ?? 200, y: from?.y ?? 240, sum: 0 }; B.fx.push(cut);
  for (const g of on) if (!g.boss) g.shield = 0;
  const burn = g => { if (U.burn && g.hp > 0) { g.burn = Math.max(g.burnT > 0 ? g.burn : 0, a * U.burn); g.burnT = 4; } }, hit = (g, x) => { mark(g); hurtMon(B, g, a * x, me); if (U.exec && g.hp > 0 && !g.boss && g.hp < g.max * U.exec) { B.fx.push({ t: 'exec', x: g.x, y: g.y }); g.hp = 0; die(B, g, me); } };
  if (U.vuln) for (const g of on) { g.vul = Math.max(g.vulT > 0 ? g.vul : 0, U.vuln); g.vulT = 6; }
  if (U.arrows) for (let i = 0; i < U.arrows[0]; i++) { const l = live(); if (!l.length) break; const g = C.pick(B, l); hit(g, U.arrows[1]); burn(g); }
  if (U.big) for (const g of live().sort((p, q) => q.hp - p.hp).slice(0, U.big[0])) hit(g, U.big[1]);
  if (U.zap) for (let i = 0; i < U.zap[0]; i++) { const l = live(); if (!l.length) break; const g = C.pick(B, l); B.fx.push({ t: 'bolt', x: g.x, y: g.y }); hit(g, U.zap[1]); }
  if (U.hit) for (const g of on) if (g.hp > 0) hit(g, U.hit);
  for (const g of live()) {
    if (!U.arrows) burn(g);
    if (U.freeze) { if (!U.hit) mark(g); g.frz = Math.max(g.frz, U.freeze * soft * (g.boss ? .35 : g.elite ? .7 : 1)); }
    if (U.slow) { g.slow = Math.max(g.slowT > 0 ? g.slow : 0, U.slow * (g.boss ? .5 : 1)); g.slowT = 5; }
    if (U.knock) g.y = Math.max(-10, g.y - U.knock * (g.boss ? .33 : 1));
    if (U.burn && !U.hit) mark(g);
  }
  if (U.wake) { const d = B.units.find(u => u.dead); if (d) { d.dead = false; d.hp = d.max * .45; d.stun = 0; } }
  for (const u of alive(B)) {
    if (U.shield) u.shield = Math.max(u.shield, u.max * Math.min(.9, U.shield * soft));
    if (U.heal) u.hp = Math.min(u.max, u.hp + u.max * Math.min(.9, U.heal * soft));
    if (U.haste) u.boost = Math.max(u.boost, U.haste);
    if (U.shield || U.heal || U.haste) B.fx.push({ t: 'bless', x: u.x, y: u.y, k: U.heal ? 'heal' : U.shield ? 'shield' : 'haste' });
  }
  if (U.wall) run.hp = Math.min(C.lim.wall(run), run.hp + U.wall);
  if (U.heat) { run.heat = Math.min(1.2, run.heat + U.heat); sync(B); }
  cut.sum = all() - d0;
}
function actShade(B, u) {
  if (u.act > 0) u.act -= DT; if (u.hurt > 0) u.hurt -= DT;
  if (u.dead) { u.back -= DT; if (u.back <= 0) { const q = C.shadeStats(B.run, u.d, B.hpK, B.dmgK); u.s = { ...q, taunt: .6, armor: 0, thorns: 0, crit: .05, critDmg: 1.8, boss: 0 }; u.max = u.hp = q.maxHp; u.dead = false; u.x = u.hx; u.y = WALL - 8; B.fx.push({ t: 'shade', x: u.x, y: u.y }); } return; }
  const g = foes(B).filter(g => g.y > 40).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
  u.cd -= DT;
  const tx = g ? g.x : u.hx, ty = g ? Math.min(g.y + 22, WALL - 8) : 190, d = Math.hypot(tx - u.x, ty - u.y), v = 62 * DT, near = g && Math.hypot(g.x - u.x, g.y - u.y) < 34 + g.r * .6;
  if (!near && d > v) { u.x += (tx - u.x) / d * v; u.y += (ty - u.y) / d * v; }
  if (near && u.cd <= 0) { u.cd = 1; u.act = .2; hurtMon(B, g, u.s.atk, u); }
  u.lane = lane(u.x);
}

const RULE = { harbour: ['tide', 9, 4.5], metro: ['train', 10, 1.6], spire: ['bolt', 7, 0], keep: ['moon', 8, 6], throne: ['rift', 11, 2.4] };
function hazard(B, us) {
  const id = STAGES[B.run.stage].id, R = RULE[id];
  if (B.zone) { B.zone.t -= DT; if (B.zone.t <= 0) { const z = B.zone; B.zone = null; if (z.k === 'train') train(B, us, z.lane, z.by); if (z.k === 'blaze') { B.fx.push({ t: 'blaze', lane: z.lane }); for (const u of us) if (u.lane === z.lane) hurtUnit(B, u, u.max * .28, null); } if (z.k === 'rift') { for (const [k, i] of [['slime', -18], ['goblin', 18]]) spawn(B, k, { x: z.lane * 100 + 50 + i, y: 58 }); B.fx.push({ t: 'cast', x: z.lane * 100 + 50, y: 58 }); } } }
  if (!R) return;
  B.hz -= DT;
  if (B.hz > 0 || B.zone || R[0] === 'rift' && !B.queue.length) return; // no reinforcements once the last enemy is out
  B.hz = R[1];
  if (R[0] === 'bolt') {
    const g = foes(B).filter(g => g.y > 0).sort((a, b) => b.hp - a.hp)[0];
    if (g) { B.fx.push({ t: 'bolt', x: g.x, y: g.y }); hurtMon(B, g, g.max * (g.boss ? .03 : .22), null); }
    const u = us.length && C.pick(B, us); if (u) { u.boost = 4; B.fx.push({ t: 'zap', x: u.x, y: u.y }); }
  } else B.zone = { k: R[0], lane: C.ri(B, 4), t: R[2], T: R[2] };
}
function train(B, us, l, boss) {
  B.fx.push({ t: 'train', lane: l });
  for (const g of foes(B)) if (lane(g.x) === l && !g.boss) hurtMon(B, g, g.max * .3, null);
  for (const u of us) if (u.lane === l) hurtUnit(B, u, u.max * (boss ? .3 : .16), null);
}

function bossAct(B, g, us) {
  g.ab -= DT; if (g.ab > 0) return;
  const gen = MONS[g.k].gen;
  if (gen) { // an enemy general does what his class does
    g.ab = 7.5; B.fx.push({ t: 'cast', x: g.x, y: g.y, k: g.k }); const c = GENS[gen].fam;
    if (c === 'archer') for (const u of us) { if (u.cell > 3) { hurtUnit(B, u, u.max * .13, null); B.fx.push({ t: 'spit', x: g.x, y: g.y, x2: u.x, y2: u.y }); } }
    if (c === 'guard') { g.shield = g.max * .1; g.smax = g.shield; }
    if (c === 'breaker') { for (const u of us) if (u.cell < 4) u.stun = 1.4; B.fx.push({ t: 'beat', x: g.x, y: g.y }); }
    if (c === 'pyro' && us.length && !B.zone) B.zone = { k: 'blaze', lane: C.pick(B, us).lane, t: 1.7, T: 1.7 };
    if (c === 'cleric') for (const o of foes(B)) o.hp = Math.min(o.max, o.hp + o.max * .06);
    if (c === 'frost') B.slowAll = 3.2;
    return;
  }
  if (g.k === 'slimeking') { g.ab = 6; for (let i = 0; i < 3; i++) spawn(B, 'slime', { x: g.x - 50 + i * 50, y: g.y - 8 }); B.fx.push({ t: 'cast', x: g.x, y: g.y }); }
  if (g.k === 'titan') { g.ab = 7.5; for (const u of us) if (u.cell < 4) u.stun = 1.5; B.fx.push({ t: 'beat', x: g.x, y: g.y }); }
  if (g.k === 'conductor') { g.ab = 8; if (us.length && !B.zone) { B.zone = { k: 'train', lane: C.pick(B, us).lane, t: 1.6, T: 1.6, by: 1 }; } B.fx.push({ t: 'cast', x: g.x, y: g.y }); }
  if (g.k === 'queen') { g.ab = 8; g.shield = g.max * .11; g.smax = g.shield; B.fx.push({ t: 'cast', x: g.x, y: g.y }); }
  if (g.k === 'king') { g.ab = 8.5; const k = B.star && MONS[B.star].c < 3.7 ? B.star : 'goblin'; for (const i of [-1, 1]) { const o = spawn(B, k, { x: Math.max(30, Math.min(370, g.x + i * 56)), y: g.y + 4 }); o.hp *= .6; o.rose = 1; B.fx.push({ t: 'rise', x: o.x, y: o.y }); } B.fx.push({ t: 'cast', x: g.x, y: g.y }); }
  if (g.k === 'dragon') { g.ab = 8; B.run.curse = Math.min(5, B.run.curse + 1); B.slowAll = 3; B.fx.push({ t: 'eat', x: g.x, y: g.y }); }
}

function step(B) {
  if (B.done) return B;
  const run = B.run; B.t += DT;
  while (B.queue.length && B.queue[0].t <= B.t) { const e = B.queue.shift(); spawn(B, e.k, e); }
  const us = alive(B), rage = B.t > 45 ? 1 + (B.t - 45) * .03 : 1;
  hazard(B, us);
  if (B.slowAll > 0) B.slowAll -= DT;
  const flood = B.zone && B.zone.k === 'tide' ? B.zone.lane : -1;

  for (const u of us) {
    if (u.hurt > 0) u.hurt -= DT; if (u.act > 0) u.act -= DT; if (u.boost > 0) u.boost -= DT;
    if (u.s.regen) u.hp = Math.min(u.max, u.hp + u.max * u.s.regen * DT);
    // Energy for the ultimate. A full hero glows until it is tapped, and lets go by itself after a while.
    if (u.en < 100) { if (foes(B).length) u.en = Math.min(100, u.en + EN * DT * (1 + C.M(run, 'en'))); if (u.en >= 100) { u.rdy = 0; B.fx.push({ t: 'ready', x: u.x, y: u.y, id: u.id }); } }
    else if ((u.rdy += DT) > (B.auto ? .4 : B.wait) && foes(B).some(g => g.y > 60)) {
      // With Auto on, heroes let go one after another, and wait a little for a crowd.
      if (!B.auto) unleash(B, u.id, true); else if (B.t >= B.nx && (u.rdy > 3 || foes(B).filter(g => g.y > 20).length > 2 || foes(B).some(g => g.boss || g.elite))) { B.nx = B.t + 1.1; unleash(B, u.id, true); }
    }
    if (u.stun > 0) { u.stun -= DT; continue; }
    u.cd -= DT * u.s.spd * (u.boost > 0 ? 1.5 : 1) * (B.slowAll > 0 ? .7 : 1) * (u.lane === flood ? .65 : 1);
    if (u.cd <= 0) { if (actUnit(B, u, us)) { u.cd = 1; u.act = .22; } else u.cd = .1; }
  }

  actMe(B); for (const u of B.shades) actShade(B, u); C.charge(run, DT * 1.5);

  for (const s of B.shots) {
    if (s.g.hp > 0) { s.tx = s.g.x; s.ty = s.g.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), m = s.v * DT;
    s.a = Math.atan2(dy, dx);
    if (d <= m + 4) { s.hit = 1; if (s.g.hp <= 0) s.g = null; land(B, s.u, s.g, s.tx, s.ty); } else { s.x += dx / d * m; s.y += dy / d * m; }
  }
  B.shots = B.shots.filter(s => !s.hit);

  const wall = us.concat(B.shades.filter(u => !u.dead));
  const drums = B.mons.filter(g => g.k === 'drummer' && g.hp > 0);
  for (const g of B.mons) {
    if (g.hp <= 0) continue;
    const G = MONS[g.k];
    if (g.hurt > 0) g.hurt -= DT; if (g.act > 0) g.act -= DT;
    if (g.burnT > 0) { g.burnT -= DT; g.bt = (g.bt || 0) + DT; if (g.bt >= .5) { g.bt = 0; hurtMon(B, g, g.burn * .5, null, { dot: 1, show: 1 }); if (g.hp <= 0) continue; } }
    if (g.vulT > 0) g.vulT -= DT; if (g.slowT > 0) g.slowT -= DT;
    if (g.frz > 0) { g.frz -= DT; continue; }
    let sp = g.spd * rage * (g.slowT > 0 ? 1 - g.slow : 1) * (lane(g.x) === flood ? .65 : 1), as = rage * (g.slowT > 0 ? 1 - g.slow * .6 : 1);
    if (g.k !== 'drummer' && drums.some(d => Math.hypot(d.x - g.x, d.y - g.y) < 85)) { sp *= 1.3; as *= 1.3; }
    if (!wall.length) sp *= 2.5; // nobody left to stop them, so do not drag it out
    if (g.boss) bossAct(B, g, us);
    if (G.healer) { g.hc = (g.hc || 0) + DT; if (g.hc > 2) { g.hc = 0; for (const o of foes(B)) if (o !== g && Math.hypot(o.x - g.x, o.y - g.y) < 80 && o.hp < o.max) { o.hp = Math.min(o.max, o.hp + o.max * (o.boss ? .01 : G.healer)); B.fx.push({ t: 'gheal', x: o.x, y: o.y }); } } }

    // Who is in the way? Tanks also pull mons from the lanes next to them.
    let tgt = null;
    if (!G.thief) {
      const here = wall.filter(u => !u.dead && !(g.fly && u.cell < 4) && !(G.run && !g.boss && !(u.s.taunt > .7)));
      const reach = G.rng ? G.rng * (g.elite ? 1.1 : 1) : 40 + g.r * .5;
      let best = 1e9;
      for (const u of here) {
        const dy = u.y - g.y, dx = Math.abs(u.x - g.x);
        if (dy < -14) continue;
        const wide = g.boss ? 400 : 52 + u.s.taunt * 26 + (G.rng ? 60 : 0);
        if (dx > wide) continue;
        const d = Math.hypot(dx * .7, dy) - u.s.taunt * 22;
        if (d < best) { best = d; tgt = u; }
      }
      if (tgt) {
        const d = Math.hypot(tgt.x - g.x, tgt.y - g.y);
        if (d <= reach) {
          g.cd -= DT * as;
          if (g.cd <= 0) {
            g.cd = g.boss ? 1.5 : 1.05; g.act = .2;
            if (G.rng) B.fx.push({ t: 'spit', x: g.x, y: g.y, x2: tgt.x, y2: tgt.y });
            hurtUnit(B, tgt, g.atk * rage, g);
            if (g.boss) for (const u of wall) if (u !== tgt && Math.abs(u.x - tgt.x) < 110 && Math.abs(u.y - tgt.y) < 20) hurtUnit(B, u, g.atk * .45 * rage, null);
          }
          continue;
        }
        // Walk toward the target once it is close, otherwise straight down.
        if (d < 120) g.x += Math.sign(tgt.x - g.x) * Math.min(Math.abs(tgt.x - g.x), sp * .7 * DT);
      }
    }
    g.y += sp * DT;
    if (g.y >= WALL) {
      const d = g.boss ? 9 : (G.dmg || 1) + (g.elite ? 2 : 0);
      if (g.gold) { B.fx.push({ t: 'escape', x: g.x, y: g.y }); g.hp = 0; g.gone = 1; continue; }
      if (G.thief) { const n = Math.min(run.coins, G.thief + (g.elite ? 10 : 0)); run.coins -= n; run.stats.stolen += n; B.fx.push({ t: 'steal', x: g.x, y: g.y, n }); g.hp = 0; g.gone = 1; continue; }
      run.hp -= d; B.lost += d; B.fx.push({ t: 'leak', x: g.x, y: g.y, n: d });
      if (g.boss) g.y = -14; else { g.hp = 0; g.gone = 1; }
      if (run.hp <= 0) { run.hp = 0; B.done = { win: false, lost: B.lost, ko: B.ko }; return B; }
    }
  }
  B.mons = B.mons.filter(g => g.hp > 0);
  if (!B.queue.length && !B.mons.length) B.done = { win: true, lost: B.lost, ko: B.ko };
  return B;
}

MM.battle = { risk, smash, cast, unleash, ultimate, overdrive, partner, W, ROW, WALL, DT, colX, rowY, lane, start, step, sync, preview, growth };
})();
