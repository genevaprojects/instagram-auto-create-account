// Progress: one plain object, kept in the browser and, when signed in on claude.ai, in the player's private data.
(() => {
const MM = globalThis.MM, { STAGES, DIFFS, UPS, ACH, FORMS, GENS, RAR, PITY, PLUS, STARTERS, FAMS, MONS, RELICS, SKILLS, DAILY, RANK_AT } = MM;
const KEY = 'gatespin';
const fresh = () => ({ v: 1, t: 0, ups: {}, ach: {}, old: 0, mons: {}, relics: {}, clears: {}, best: {}, far: {}, end: {}, depth: 0, daily: {}, dq: null, rk: 0, pals: {}, talks: {}, scenes: {},
  // Heroes: how many copies were found, the team, scrolls, and what the next pulls are owed.
  gen: Object.fromEntries(STARTERS.map(g => [g, 1])), team: [...STARTERS], scr: 0, pulls: 0, due: { SSR: 0, UR: 0 }, wish: null, sure: false, first: null, lead: null, gift: 0, news: {},
  // The road: marches won, when the chest was last emptied, today's quick marches, silver, one training level per class, and how often each mythic hero was made.
  march: { n: 0, at: 0, day: null, quick: 0 }, silver: 0, lv: Object.fromEntries(FAMS.map(f => [f, 1])), myth: {},
  stats: { runs: 0, wins: 0, kills: 0, lines: 0, spins: 0, orders: 0 }, set: { sound: true, music: true, calm: false, cuts: true, auto: false, speed: 1 }, tips: {}, last: { stage: 0, diff: 0, endless: false, pal: 'wren' }, run: null });

const num = (x, max = 1e9) => Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0;
const okId = (map, id) => Object.prototype.hasOwnProperty.call(map, id);
// Saves can come from a pasted code, so every field is rebuilt from known ids rather than trusted.
function clean(o) {
  const s = fresh(); if (!o || typeof o !== 'object' || o.v !== 1) return null;
  s.t = num(o.t, 1e14);
  for (const u of UPS) { const n = num(o.ups?.[u.id], u.max); if (n) s.ups[u.id] = n; }
  for (const a of ACH) if (o.ach?.[a.id]) s.ach[a.id] = 1;
  for (const [k, map] of [['mons', MONS], ['relics', RELICS]]) for (const id in o[k] || {}) if (okId(map, id)) s[k][id] = 1;
  STAGES.forEach((_, i) => { DIFFS.forEach((_, d) => { if (o.clears?.[i + '-' + d]) s.clears[i + '-' + d] = 1; const b = num(o.best?.[i + '-' + d]); if (b) s.best[i + '-' + d] = b; const f = num(o.far?.[i + '-' + d], 99); if (f) s.far[i + '-' + d] = f; }); const e = num(o.end?.[i], 9999); if (e) s.end[i] = e; });
  // Awards that no longer exist still count towards your rank.
  s.old = num(o.old, 9); if (!o.gen) { s.old = ['fuse1', 'fuse5', 'fuse15', 'legend3', 'allloads'].filter(k => o.ach?.[k]).length; for (const k of ['fuse1', 'fuse5', 'fuse15']) delete s.ach[k]; }
  for (const g of MM.HEROES) { const n = num(o.gen?.[g], PLUS + 1); if (n) s.gen[g] = n; if (o.news?.[g] && s.gen[g]) s.news[g] = 1; }
  s.march = { n: num(o.march?.n, 9999), at: Math.min(num(o.march?.at, 1e14), Date.now()), day: /^\d{4}-\d\d-\d\d$/.test(o.march?.day) ? o.march.day : null, quick: num(o.march?.quick, 9) }; s.silver = num(num(o.silver) + num(o.gems, 1e6) * 10); // there used to be jade as well: each piece became ten silver
  for (const f of FAMS) s.lv[f] = Math.max(1, num(o.lv?.[f], 200)); for (const g of MM.MYTH) { const n = num(o.myth?.[g], 999); if (n) s.myth[g] = n; }
  s.scr = num(o.scr, 1e5); s.pulls = num(o.pulls); s.due = { SSR: num(o.due?.SSR, PITY.SSR - 1), UR: num(o.due?.UR, PITY.UR - 1) }; s.sure = !!o.sure; s.gift = num(o.gift, 1);
  if (okId(GENS, o.wish) && ['SSR', 'UR'].includes(GENS[o.wish].rar)) s.wish = o.wish; if (MM.FIRST.includes(o.first)) s.first = o.first;
  s.team = FAMS.map((f, i) => { const g = o.team?.[i]; return okId(GENS, g) && GENS[g].fam === f && s.gen[g] ? g : bestOf(f, s); });
  if (s.team.includes(o.lead)) s.lead = o.lead;
  // A save from before the heroes: thank-you scrolls for the runs already played.
  if (!o.gen && num(o.stats?.runs)) { s.scr = 20 + Math.min(40, num(o.stats.runs) * 2); s.gift = 1; }
  for (const d of Object.keys(o.daily || {}).sort().slice(-30)) if (/^\d{4}-\d\d-\d\d$/.test(d)) s.daily[d] = { score: num(o.daily[d]?.score), win: !!o.daily[d]?.win };
  if (o.dq && /^\d{4}-\d\d-\d\d$/.test(o.dq.d)) s.dq = { d: o.dq.d, v: [0, 1, 2].map(i => num(o.dq.v?.[i], 9999)) };
  s.rk = num(o.rk, 5); s.depth = num(o.depth, 10);
  for (const k in MM.PALS) { const n = num(o.pals?.[k], 999), t = num(o.talks?.[k], 3); if (n) s.pals[k] = n; if (t) s.talks[k] = t; }
  for (const k in MM.SCENES) if (o.scenes?.[k]) s.scenes[k] = 1;
  for (const k in s.stats) s.stats[k] = num(o.stats?.[k]);
  for (const k of ['sound', 'music', 'calm', 'cuts', 'auto']) if (typeof o.set?.[k] === 'boolean') s.set[k] = o.set[k];
  s.set.speed = [1, 2, 3].includes(o.set?.speed) ? o.set.speed : 1;
  for (const k in o.tips || {}) if (/^[a-z]{1,12}$/.test(k)) s.tips[k] = 1;
  const L = o.last || {}; s.last = { stage: num(L.stage, 5), diff: num(L.diff, 2), endless: !!L.endless, depth: num(L.depth, 10), pal: okId(MM.PALS, L.pal) ? L.pal : 'wren' };
  s.run = cleanRun(o.run);
  return s;
}
// The strongest hero of a class that has been found.
const might = (g, s = S) => RAR[GENS[g].rar].k * (1 + MM.PLUSK * ((s.gen[g] || 1) - 1));
const bestOf = (f, s = S) => MM.HEROES.filter(g => GENS[g].fam === f && s.gen[g]).sort((a, b) => might(b, s) - might(a, s))[0];
// The leader: the one the player chose, else the first legend, else the strongest.
const leader = () => [S.lead, S.first].find(g => g && S.team.includes(g)) || [...S.team].sort((a, b) => might(b) - might(a))[0];
const teamMap = () => Object.fromEntries(FAMS.map((f, i) => [f, S.team[i]]));
// Making the same mythic hero again raises its mastery, up to 5, and it stays raised.
const MASTER = [2, 5, 9, 14, 20], mastery = n => MASTER.filter(x => n >= x).length;
const plusMap = () => ({ ...Object.fromEntries(Object.entries(S.gen).map(([g, n]) => [g, n - 1])), ...Object.fromEntries(Object.entries(S.myth).map(([g, n]) => [g, mastery(n)])) });
// The six that work best together: tries every mix and counts strength, kingdoms and oaths.
function bestTeam(s = S) {
  const opt = FAMS.map(f => MM.HEROES.filter(g => GENS[g].fam === f && s.gen[g])); let top = null, val = -1;
  const go = (i, t) => {
    if (i === 6) { const n = {}; for (const g of t) n[GENS[g].king] = (n[GENS[g].king] || 0) + 1;
      const v = t.reduce((a, g) => a + might(g, s), 0) / 6 * (1 + Object.values(n).reduce((a, x) => a + (x >= 4 ? .2 : x >= 2 ? .08 : 0), 0) + MM.OATHS.filter(o => o.who.every(g => t.includes(g))).reduce((a, o) => a + Object.values(o.m).reduce((x, y) => x + Math.min(.25, y), 0) * .7, 0)); if (v > val) { val = v; top = [...t]; } return; }
    for (const g of opt[i]) go(i + 1, [...t, g]);
  }; go(0, []); return top;
}
// ---- summoning ----
// Scrolls are only ever earned by playing. `rand` is a number from 0 to 1, passed in so tests can fix it.
function pull(rand = Math.random) {
  if (S.scr < 1) return null; S.scr--; S.pulls++;
  S.due.SSR++; S.due.UR++; const x = rand(); let rar = x < RAR.UR.p ? 'UR' : x < RAR.UR.p + RAR.SSR.p ? 'SSR' : x < RAR.UR.p + RAR.SSR.p + RAR.SR.p ? 'SR' : 'R';
  if (S.due.UR >= PITY.UR) rar = 'UR'; else if (S.due.SSR >= PITY.SSR && rar !== 'UR') rar = 'SSR';
  if (rar === 'UR') { S.due.UR = 0; S.due.SSR = 0; } if (rar === 'SSR') S.due.SSR = 0;
  // A wish comes true every second time at the latest.
  let id; const w = S.wish && GENS[S.wish].rar === rar;
  if (w && (S.sure || rand() < .5)) { id = S.wish; S.sure = false; } else { const all = MM.byRar(rar).filter(g => !w || g !== S.wish); id = all[Math.min(all.length - 1, Math.floor(rand() * all.length))]; if (w) S.sure = true; }
  return { ...own(id), rar };
}
// Ten at once. The gift after the first run holds a UR hero, if luck has not brought one by the seventh scroll.
function ten(rand) { if (S.scr < 10) return null; const out = []; for (let i = 0; i < 10; i++) { if (S.gift && i === 6 && !out.some(p => p.rar === 'UR')) S.due.UR = PITY.UR - 1; out.push(pull(rand)); } S.gift = 0; return out; }
// As many as there are scrolls for, up to 100 in one go.
function many(n, rand) { n = Math.min(n, S.scr, 100); const out = S.gift && n >= 10 ? ten(rand) : []; while (out.length < n) out.push(pull(rand)); return out; }
// The same hero more than once lies on one pile. The rarest pile comes last.
function piles(got) {
  const m = new Map(), ord = ['R', 'SR', 'SSR', 'UR']; for (const p of got) { const q = m.get(p.id); if (!q) m.set(p.id, { ...p, n: 1, silver: p.silver || 0 }); else { q.n++; q.plus = Math.max(q.plus, p.plus); q.silver += p.silver || 0; q.fresh ||= p.fresh; q.joined ||= p.joined; } }
  return [...m.values()].sort((a, b) => ord.indexOf(a.rar) - ord.indexOf(b.rar));
}
// Adds a hero, raises its rank, or pays silver once it cannot go higher.
function own(id) {
  const n = S.gen[id] || 0; if (n > PLUS) { const c = RAR[GENS[id].rar].dup; S.silver += c; return { id, silver: c, plus: PLUS }; }
  S.gen[id] = n + 1; if (!n) S.news[id] = 1;
  // A new hero steps into the team when it is stronger than the one who is there.
  const i = FAMS.indexOf(GENS[id].fam); let joined = false; if (!n && might(id) > might(S.team[i])) { S.team[i] = id; joined = true; }
  return { id, fresh: !n, plus: n, joined };
}
const owned = () => Object.keys(S.gen).length;

const okOpt = o => !(!['relic', 'add', 'cut', 'swap', 'coins', 'fix', 'hero', 'omen', 'mark'].includes(o.t) || (o.t === 'omen' && !okId(MM.OMENS, o.id)) || (o.t === 'mark' && !okId(MM.MARKS, o.k)) || (o.t === 'relic' && !okId(RELICS, o.id)) || (o.t === 'hero' && !okId(FORMS, o.f)) || [...Object.keys(o.add || {}), o.cut, o.from, o.to].some(k => k && !MM.SYMS.includes(k)) || [...Object.values(o.add || {}), o.n || 0].some(n => !Number.isFinite(n)));
// A run is only resumed if it is whole; otherwise it is dropped and the rest of the save survives.
function cleanRun(r) {
  try {
    if (!r || r.v !== 1 || !STAGES[r.stage] || !DIFFS[r.diff] || !['prep', 'reward', 'road'].includes(r.phase) || r.trial) return null;
    if (r.board.length !== 8 || r.bench.length !== 5 || r.grid.length !== 9 || r.peek.length !== 3) return null;
    // Runs from before the heroes have no team, runs from before the journey have no map. Both are closed.
    if (!r.team || !FAMS.every(f => okId(GENS, r.team[f]) && GENS[r.team[f]].fam === f) || Object.entries(r.plus).some(([g, n]) => !okId(GENS, g) || !(n >= 0 && n <= PLUS)) || !Number.isFinite(r.feat) || !r.sworn.every(id => MM.OATHS.some(o => o.id === id))) return null;
    // Journeys from before silver was paid battle by battle keep the length they started with.
    if (!r.got) { r.got = { silver: 0, scr: 0 }; r.rate = 45; if (r.map && r.map.length !== MM.core.rows(r) + 1) r.rows = r.map.length - 1; }
    const rows = r.map && Array.isArray(r.map) ? r.map : null; if (!rows || rows.length !== MM.core.rows(r) + 1 || !(Number.isInteger(r.act) && r.act >= 0 && r.act < 99) || !Number.isFinite(r.fights)) return null;
    rows.forEach((row, i) => { const w = rows[i + 1]?.length || 0; if (!Array.isArray(row) || row.length > 4 || row.some(N => N && (!okId(MM.NODES, N.k) || !Array.isArray(N.to) || N.to.some(c => !rows[i + 1]?.[c])))) throw 0; });
    if (r.node ? !rows[r.node.r]?.[r.node.c] || rows[r.node.r][r.node.c].k !== r.node.k : r.phase === 'prep') return null;
    if (!Array.isArray(r.path) || !r.path.every(Number.isInteger) || !r.beat.every(g => okId(GENS, g)) || !r.fused.every(g => okId(GENS, g)) || (r.joined && !okId(GENS, r.joined)) || Object.entries(r.lvl).some(([f, n]) => !FAMS.includes(f) || !(n >= 1 && n <= 999))) return null;
    if ((r.camp && !Number.isFinite(r.camp.pts)) || (r.shop && r.shop.items.some(o => !Number.isFinite(o.c) || !okOpt(o)))) return null;
    for (const u of [...r.board, ...r.bench]) if (u && (!okId(FORMS, u.f) || !Array.isArray(u.pw) || u.pw.length > 6 || (u.par && !u.par.every(g => okId(GENS, g))) || !Number.isFinite(u.plus ?? 0) || u.pw.some(p => !okId(MM.POWERS, p)) || !Number.isFinite(u.mass + u.xp + u.lv))) return null;
    if (![...r.grid, ...r.peek].every(s => MM.SYMS.includes(s)) || !r.relics.every(c => okId(RELICS, c)) || (r.daily || []).some(d => !DAILY.find(x => x.id === d))) return null;
    const h = r.hunter; if (!h || ![h.lv, h.xp, r.ult, r.picks, r.rank].every(Number.isFinite) || Object.entries(h.skills).some(([k, n]) => !okId(SKILLS, k) || !Number.isFinite(n))) return null;
    if ((r.skillOpts || []).some(k => !okId(SKILLS, k)) || (r.picks > 0 && r.phase === 'reward' && !r.skillOpts)) return null;
    if (![...(r.raise || []), ...r.fallen, ...r.shades.map(s => s.k)].every(k => okId(MONS, k)) || r.shades.some(s => !Number.isFinite(s.lv))) return null;
    for (const k in r.deck) if (!MM.SYMS.includes(k) || !Number.isFinite(r.deck[k])) return null;
    for (const k in r.ups) if (!UPS.find(u => u.id === k) || !Number.isFinite(r.ups[k])) return null;
    if (![r.got.silver, r.got.scr, r.rate, r.rows ?? 0, r.coins, r.hp, r.wave, r.spins, r.nudges, r.dry, r.rs, r.table].every(Number.isFinite)) return null;
    if ((r.omen && !okId(MM.OMENS, r.omen)) || (r.twist && !okId(MM.TWISTS, r.twist)) || r.mk.length !== 9 || r.pmk.length !== 3 || ![...r.mk, ...r.pmk].every(k => k === null || okId(MM.MARKS, k)) || Object.entries(r.marks).some(([k, n]) => !okId(MM.MARKS, k) || !Number.isFinite(n))) return null;
    if (![r.rush, r.rushN, r.heat, r.unl, r.prr, r.known, r.spot ?? 0].every(Number.isFinite) || !(Number.isInteger(r.depth) && r.depth >= 0 && r.depth <= 10)) return null;
    if ((r.pal && !okId(MM.PALS, r.pal)) || (r.tale && !okId(MM.EVENTS, r.tale)) || !r.tales.every(k => okId(MM.EVENTS, k))) return null;
    if (![r.plv, r.pw, r.hot, r.cold ?? 0, ...Object.values(r.next)].every(Number.isFinite)) return null;
    if (r.phase === 'reward' && !(r.offer && r.offer.opts.length) && !r.tale && !r.camp && !r.shop) return null;
    if (r.order && !MM.ORDERS.find(o => o.id === r.order.id)) return null;
    if (r.order) r.order = { ...MM.ORDERS.find(o => o.id === r.order.id), have: num(r.order.have), done: !!r.order.done };
    if (!(r.offer?.opts || []).every(okOpt)) return null;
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
// The same date gives everyone the same place, team, reels and twists.
function dailyFor(date) {
  const h = i => (MM.core.hash('gate' + date + i) >>> 0), a = h(1) % DAILY.length; let b = h(2) % (DAILY.length - 1); if (b >= a) b++;
  return { date, seed: 'daily' + date, stage: h(3) % (MM.DEMO ? 2 : 4), daily: [DAILY[a].id, DAILY[b].id], pal: Object.keys(MM.PALS)[h(5) % 6],
    team: Object.fromEntries(MM.FAMS.map((f, i) => { const all = MM.HEROES.filter(g => GENS[g].fam === f); return [f, all[h(7 + i) % all.length]]; })) };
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
// Your rank grows with everything that lasts: stats bought, campaigns cleared, marches won, awards earned.
const rankPts = (s = S) => Object.values(s.ups).reduce((a, b) => a + b, 0) + Math.floor(s.march.n / 5) + 3 * Object.keys(s.clears).length + Object.keys(s.ach).length + s.old;
const rank = (s = S) => RANK_AT.filter(n => rankPts(s) >= n).length - 1;
const open = { stage: i => i === 0 || !(MM.DEMO && i > 1) && DIFFS.some((_, d) => S.clears[i - 1 + '-' + d]), diff: (i, d) => d === 0 || !!S.clears[i + '-' + (d - 1)], endless: i => DIFFS.some((_, d) => S.clears[i + '-' + d]),
  pal: k => k === 'aurel' ? !!S.scenes.end_name : MM.PALS[k].from < 0 || DIFFS.some((_, d) => S.clears[MM.PALS[k].from + '-' + d]) };
// Trials open once any campaign is cleared on Hard, then one at a time.
open.depth = n => n === 0 || n <= S.depth + 1 && n <= MM.DEPTHS.length && STAGES.some((_, i) => S.clears[i + '-1']);
// Relics found so far: three at first, one more after every run.
const known = () => Math.min(MM.NEWR.length, 3 + S.stats.runs);
// Friendship: how many talks are waiting to be read.
const talksDue = k => open.pal(k) ? MM.PAL_AT.filter(n => (S.pals[k] || 0) >= n).length - (S.talks[k] || 0) : 0;

MM.save = { mastery, MASTER, might, bestOf, bestTeam, teamMap, plusMap, leader, pull, ten, many, piles, own, owned, get S() { return S; }, set S(v) { S = v; }, fresh, clean, cleanRun, load, store, persist, connect, takeWaiting, ahead, code, decode, day, dailyFor, questsFor, quest, open, known, talksDue, rank, rankPts };
})();
