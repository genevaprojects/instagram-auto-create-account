// Progress: one plain object, kept in the browser and, when signed in on claude.ai, in the player's private data.
(() => {
const MM = globalThis.MM, { STAGES, DIFFS, LOADS, UPS, ACH, FORMS, MONS, RELICS, SKILLS, DAILY, RANK_AT } = MM;
const KEY = 'gatespin';
const fresh = () => ({ v: 1, t: 0, gems: 0, ups: {}, ach: {}, seen: {}, mons: {}, relics: {}, clears: {}, best: {}, end: {}, depth: 0, daily: {}, loads: {}, dq: null, rk: 0, pals: {}, talks: {}, scenes: {},
  stats: { runs: 0, wins: 0, kills: 0, lines: 0, spins: 0, orders: 0 }, set: { sound: true, music: true, calm: false, quick: true, speed: 1 }, tips: {}, last: { stage: 0, diff: 0, load: 0, endless: false, pal: 'wren' }, run: null });

const num = (x, max = 1e9) => Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0;
const okId = (map, id) => Object.prototype.hasOwnProperty.call(map, id);
// Saves can come from a pasted code, so every field is rebuilt from known ids rather than trusted.
function clean(o) {
  const s = fresh(); if (!o || typeof o !== 'object' || o.v !== 1) return null;
  s.t = num(o.t, 1e14); s.gems = num(o.gems, 1e6);
  for (const u of UPS) { const n = num(o.ups?.[u.id], u.max); if (n) s.ups[u.id] = n; }
  for (const a of ACH) if (o.ach?.[a.id]) s.ach[a.id] = 1;
  for (const [k, map] of [['seen', FORMS], ['mons', MONS], ['relics', RELICS]]) for (const id in o[k] || {}) if (okId(map, id)) s[k][id] = 1;
  STAGES.forEach((_, i) => { DIFFS.forEach((_, d) => { if (o.clears?.[i + '-' + d]) s.clears[i + '-' + d] = 1; const b = num(o.best?.[i + '-' + d]); if (b) s.best[i + '-' + d] = b; }); const e = num(o.end?.[i], 9999); if (e) s.end[i] = e; });
  LOADS.forEach((_, i) => { if (o.loads?.[i]) s.loads[i] = 1; });
  for (const d of Object.keys(o.daily || {}).sort().slice(-30)) if (/^\d{4}-\d\d-\d\d$/.test(d)) s.daily[d] = { score: num(o.daily[d]?.score), win: !!o.daily[d]?.win };
  if (o.dq && /^\d{4}-\d\d-\d\d$/.test(o.dq.d)) s.dq = { d: o.dq.d, v: [0, 1, 2].map(i => num(o.dq.v?.[i], 9999)) };
  s.rk = num(o.rk, 5); s.depth = num(o.depth, 10);
  for (const k in MM.PALS) { const n = num(o.pals?.[k], 999), t = num(o.talks?.[k], 3); if (n) s.pals[k] = n; if (t) s.talks[k] = t; }
  for (const k in MM.SCENES) if (o.scenes?.[k]) s.scenes[k] = 1;
  for (const k in s.stats) s.stats[k] = num(o.stats?.[k]);
  for (const k of ['sound', 'music', 'calm', 'quick']) if (typeof o.set?.[k] === 'boolean') s.set[k] = o.set[k];
  s.set.speed = [1, 2, 3].includes(o.set?.speed) ? o.set.speed : 1;
  for (const k in o.tips || {}) if (/^[a-z]{1,12}$/.test(k)) s.tips[k] = 1;
  const L = o.last || {}; s.last = { stage: num(L.stage, 5), diff: num(L.diff, 2), load: num(L.load, 5), endless: !!L.endless, depth: num(L.depth, 10), pal: okId(MM.PALS, L.pal) ? L.pal : 'wren' };
  s.run = cleanRun(o.run);
  return s;
}
// A run is only resumed if it is whole; otherwise it is dropped and the rest of the save survives.
function cleanRun(r) {
  try {
    if (!r || r.v !== 1 || !STAGES[r.stage] || !DIFFS[r.diff] || !LOADS[r.load] || !['prep', 'reward'].includes(r.phase)) return null;
    if (r.board.length !== 8 || r.bench.length !== 5 || r.grid.length !== 9 || r.peek.length !== 3) return null;
    for (const u of [...r.board, ...r.bench]) if (u && (!okId(FORMS, u.f) || !Array.isArray(u.tr) || u.tr.some(t => !okId(MM.TRAITS, t)) || (u.pw && (!Array.isArray(u.pw) || u.pw.length > 4 || u.pw.some(p => !okId(MM.POWERS, p)))) || !Number.isFinite(u.mass + u.xp + u.lv))) return null;
    if (![...r.grid, ...r.peek].every(s => MM.SYMS.includes(s)) || !r.relics.every(c => okId(RELICS, c)) || (r.daily || []).some(d => !DAILY.find(x => x.id === d))) return null;
    const h = r.hunter; if (!h || ![h.lv, h.xp, r.ult, r.picks, r.rank].every(Number.isFinite) || Object.entries(h.skills).some(([k, n]) => !okId(SKILLS, k) || !Number.isFinite(n))) return null;
    if ((r.skillOpts || []).some(k => !okId(SKILLS, k)) || (r.picks > 0 && r.phase === 'reward' && !r.skillOpts)) return null;
    if (![...(r.raise || []), ...r.fallen, ...r.shades.map(s => s.k)].every(k => okId(MONS, k)) || r.shades.some(s => !Number.isFinite(s.lv))) return null;
    for (const k in r.deck) if (!MM.SYMS.includes(k) || !Number.isFinite(r.deck[k])) return null;
    for (const k in r.ups) if (!UPS.find(u => u.id === k) || !Number.isFinite(r.ups[k])) return null;
    if (![r.coins, r.hp, r.wave, r.spins, r.nudges, r.dry, r.rs, r.table].every(Number.isFinite)) return null;
    // Runs saved before partners and doors existed carry on without them.
    r = { pal: null, plv: 0, pw: 0, hot: 0, cold: null, gratis: false, door: null, doors: null, tale: null, tales: [], next: {}, omen: null, twist: null, marks: {}, mk: Array(9).fill(null), pmk: [null, null, null], rush: 0, rushN: 0, heat: 0, depth: 0, known: MM.NEWR.length, spot: null, unl: 0, prr: 0, ...r };
    if ((r.omen && !okId(MM.OMENS, r.omen)) || (r.twist && !okId(MM.TWISTS, r.twist)) || r.mk.length !== 9 || r.pmk.length !== 3 || ![...r.mk, ...r.pmk].every(k => k === null || okId(MM.MARKS, k)) || Object.entries(r.marks).some(([k, n]) => !okId(MM.MARKS, k) || !Number.isFinite(n))) return null;
    if (![r.rush, r.rushN, r.heat, r.unl, r.prr, r.known, r.spot ?? 0].every(Number.isFinite) || !(Number.isInteger(r.depth) && r.depth >= 0 && r.depth <= 10)) return null;
    if ((r.pal && !okId(MM.PALS, r.pal)) || (r.door && !okId(MM.DOORS, r.door)) || (r.tale && !okId(MM.EVENTS, r.tale)) || !(r.doors || []).every(k => okId(MM.DOORS, k)) || !r.tales.every(k => okId(MM.EVENTS, k))) return null;
    if (![r.plv, r.pw, r.hot, r.cold ?? 0, ...Object.values(r.next)].every(Number.isFinite)) return null;
    if (r.phase === 'reward' && !(r.offer && r.offer.opts.length) && !(r.doors && r.doors.length) && !r.tale) return null;
    if (r.order && !MM.ORDERS.find(o => o.id === r.order.id)) return null;
    if (r.order) r.order = { ...MM.ORDERS.find(o => o.id === r.order.id), have: num(r.order.have), done: !!r.order.done };
    for (const o of r.offer?.opts || []) if (!['relic', 'add', 'cut', 'swap', 'coins', 'fix', 'hero', 'omen', 'mark'].includes(o.t) || (o.t === 'omen' && !okId(MM.OMENS, o.id)) || (o.t === 'mark' && !okId(MM.MARKS, o.k)) || (o.t === 'relic' && !okId(RELICS, o.id)) || (o.t === 'hero' && !okId(FORMS, o.f)) || [...Object.keys(o.add || {}), o.cut, o.from, o.to].some(k => k && !MM.SYMS.includes(k)) || [...Object.values(o.add || {}), o.n || 0].some(n => !Number.isFinite(n))) return null;
    const copy = JSON.parse(JSON.stringify(r)); copy.ev = []; copy.over = null; return copy;
  } catch { return null; }
}

let S = fresh(), cloud = null, busy = false, again = false, waiting = null;
function load() { try { S = clean(JSON.parse(localStorage.getItem(KEY))) || fresh(); } catch { S = fresh(); } return S; }
function store() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window: the save code still works */ } }
function persist() { S.t = Date.now(); store(); clearTimeout(persist.h); persist.h = setTimeout(push, 2500); }
async function push() {
  if (!cloud || waiting) return; if (busy) { again = true; return; }
  busy = true; try { await cloud.set({ json: JSON.stringify(S) }); } catch { /* the browser copy is still good */ }
  busy = false; if (again) { again = false; push(); }
}
// Spins only ever go up, so the copy with more of them is the one that is further along.
const ahead = (a, b) => a.stats.spins !== b.stats.spins ? a.stats.spins > b.stats.spins : a.t > b.t;
// Looks for a copy saved by another device. It never writes until that copy has been read,
// and a copy that is further along waits in `waiting` until the player is on the home screen.
async function connect(found) {
  try {
    if (!globalThis.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const doc = db.doc('data/users/' + id + '/gatespin'), snap = await doc.get();
    if (!snap.exists) { if (snap.metadata?.fromCache) return; cloud = doc; if (S.t) push(); return; }
    const o = clean(JSON.parse(snap.data().json)); if (!o) return;
    cloud = doc; if (ahead(o, S)) { waiting = o; found(); } else if (ahead(S, o)) push();
  } catch { cloud = null; }
}
const takeWaiting = () => { const o = waiting; waiting = null; return o && ahead(o, S) ? o : null; };
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const code = () => 'GS1.' + b64(JSON.stringify({ ...S, run: null }));
function decode(t) { try { t = t.replace(/\s/g, ''); if (!t.startsWith('GS1.') || t.length > 60000) return null; return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(4)), c => c.charCodeAt(0))))); } catch { return null; } }

const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// The same date gives everyone the same gate, deck, reels and twists.
function dailyFor(date) {
  const h = i => (MM.core.hash('gate' + date + i) >>> 0), a = h(1) % DAILY.length; let b = h(2) % (DAILY.length - 1); if (b >= a) b++;
  return { date, seed: 'daily' + date, stage: h(3) % (MM.DEMO ? 2 : 4), load: h(4) % 5, daily: [DAILY[a].id, DAILY[b].id], pal: Object.keys(MM.PALS)[h(5) % 6] };
}
// Three small goals a day, the same for everyone. Progress counts in every kind of run.
function questsFor(date) {
  const pool = [...MM.DQ], out = []; let h = MM.core.hash('quest' + date) >>> 0;
  while (out.length < 3) { out.push(pool.splice(h % pool.length, 1)[0]); h = MM.core.hash(date + h) >>> 0; }
  return out;
}
// Counts an event and returns the quests it just finished.
function quest(ev, n, date = day()) {
  if (S.dq?.d !== date) S.dq = { d: date, v: [0, 0, 0] };
  return questsFor(date).filter((q, i) => { if (q.ev !== ev || S.dq.v[i] >= q.n) return false; S.dq.v[i] = Math.min(q.n, S.dq.v[i] + n); return S.dq.v[i] === q.n; });
}
// Hunter rank grows with everything that lasts: stats bought, gates cleared, awards earned.
const rankPts = (s = S) => Object.values(s.ups).reduce((a, b) => a + b, 0) + 3 * Object.keys(s.clears).length + Object.keys(s.ach).length;
const rank = (s = S) => RANK_AT.filter(n => rankPts(s) >= n).length - 1;
const open = { stage: i => i === 0 || !(MM.DEMO && i > 1) && DIFFS.some((_, d) => S.clears[i - 1 + '-' + d]), diff: (i, d) => d === 0 || !!S.clears[i + '-' + (d - 1)], endless: i => DIFFS.some((_, d) => S.clears[i + '-' + d]), load: i => !LOADS[i].need || !!S.ach[LOADS[i].need.a],
  pal: k => k === 'aurel' ? !!S.scenes.end_name : MM.PALS[k].from < 0 || DIFFS.some((_, d) => S.clears[MM.PALS[k].from + '-' + d]) };
// Depths open once any gate is cleared on Raid, then one at a time.
open.depth = n => n === 0 || n <= S.depth + 1 && n <= MM.DEPTHS.length && STAGES.some((_, i) => S.clears[i + '-1']);
// Relics found so far: three at first, one more after every run.
const known = () => Math.min(MM.NEWR.length, 3 + S.stats.runs);
// Friendship: how many talks are waiting to be read.
const talksDue = k => open.pal(k) ? MM.PAL_AT.filter(n => (S.pals[k] || 0) >= n).length - (S.talks[k] || 0) : 0;

MM.save = { get S() { return S; }, set S(v) { S = v; }, fresh, clean, cleanRun, load, store, persist, connect, takeWaiting, ahead, code, decode, day, dailyFor, questsFor, quest, open, known, talksDue, rank, rankPts };
})();
