// Progress: one plain object, kept in the browser and, when signed in on claude.ai, in the player's private data.
(() => {
const MM = globalThis.MM, { STAGES, DIFFS, STALLS, UPS, ACH, FORMS, GHOSTS, CHARMS, DAILY } = MM;
const KEY = 'midnight-makan';
const fresh = () => ({ v: 1, t: 0, stamps: 0, ups: {}, ach: {}, seen: {}, ghosts: {}, charms: {}, clears: {}, best: {}, end: {}, daily: {}, stalls: {},
  stats: { runs: 0, wins: 0, kills: 0, lines: 0, spins: 0, orders: 0 }, set: { sound: true, music: true, calm: false, quick: true, speed: 1 }, tips: {}, last: { stage: 0, diff: 0, stall: 0, endless: false }, run: null });

const num = (x, max = 1e9) => Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0;
const okId = (map, id) => Object.prototype.hasOwnProperty.call(map, id);
// Saves can come from a pasted code, so every field is rebuilt from known ids rather than trusted.
function clean(o) {
  const s = fresh(); if (!o || typeof o !== 'object' || o.v !== 1) return null;
  s.t = num(o.t, 1e14); s.stamps = num(o.stamps, 1e6);
  for (const u of UPS) { const n = num(o.ups?.[u.id], u.max); if (n) s.ups[u.id] = n; }
  for (const a of ACH) if (o.ach?.[a.id]) s.ach[a.id] = 1;
  for (const [k, map] of [['seen', FORMS], ['ghosts', GHOSTS], ['charms', CHARMS]]) for (const id in o[k] || {}) if (okId(map, id)) s[k][id] = 1;
  STAGES.forEach((_, i) => { DIFFS.forEach((_, d) => { if (o.clears?.[i + '-' + d]) s.clears[i + '-' + d] = 1; const b = num(o.best?.[i + '-' + d]); if (b) s.best[i + '-' + d] = b; }); const e = num(o.end?.[i], 9999); if (e) s.end[i] = e; });
  STALLS.forEach((_, i) => { if (o.stalls?.[i]) s.stalls[i] = 1; });
  for (const d of Object.keys(o.daily || {}).sort().slice(-30)) if (/^\d{4}-\d\d-\d\d$/.test(d)) s.daily[d] = { score: num(o.daily[d]?.score), win: !!o.daily[d]?.win };
  for (const k in s.stats) s.stats[k] = num(o.stats?.[k]);
  for (const k of ['sound', 'music', 'calm', 'quick']) if (typeof o.set?.[k] === 'boolean') s.set[k] = o.set[k];
  s.set.speed = [1, 2, 3].includes(o.set?.speed) ? o.set.speed : 1;
  for (const k in o.tips || {}) if (/^[a-z]{1,12}$/.test(k)) s.tips[k] = 1;
  const L = o.last || {}; s.last = { stage: num(L.stage, 4), diff: num(L.diff, 2), stall: num(L.stall, 5), endless: !!L.endless };
  s.run = cleanRun(o.run);
  return s;
}
// A run is only resumed if it is whole; otherwise it is dropped and the rest of the save survives.
function cleanRun(r) {
  try {
    if (!r || r.v !== 1 || !STAGES[r.stage] || !DIFFS[r.diff] || !STALLS[r.stall] || !['prep', 'reward'].includes(r.phase)) return null;
    if (r.board.length !== 8 || r.bench.length !== 5 || r.grid.length !== 9 || r.peek.length !== 3) return null;
    for (const u of [...r.board, ...r.bench]) if (u && (!okId(FORMS, u.f) || !Array.isArray(u.tr) || u.tr.some(t => !okId(MM.TRAITS, t)) || !Number.isFinite(u.mass + u.xp + u.lv))) return null;
    if (![...r.grid, ...r.peek].every(s => MM.SYMS.includes(s)) || !r.charms.every(c => okId(CHARMS, c)) || (r.daily || []).some(d => !DAILY.find(x => x.id === d))) return null;
    for (const k in r.pantry) if (!MM.SYMS.includes(k) || !Number.isFinite(r.pantry[k])) return null;
    for (const k in r.ups) if (!UPS.find(u => u.id === k) || !Number.isFinite(r.ups[k])) return null;
    if (![r.coins, r.hp, r.wave, r.spins, r.nudges, r.dry, r.rs, r.table].every(Number.isFinite)) return null;
    if (r.phase === 'reward' && !(r.offer && r.offer.opts.length)) return null;
    if (r.order && !MM.ORDERS.find(o => o.id === r.order.id)) return null;
    if (r.order) r.order = { ...MM.ORDERS.find(o => o.id === r.order.id), have: num(r.order.have), done: !!r.order.done };
    for (const o of r.offer?.opts || []) if (!['charm', 'add', 'cut', 'swap', 'coins', 'fix', 'dish'].includes(o.t) || (o.t === 'charm' && !okId(CHARMS, o.id)) || (o.t === 'dish' && !okId(FORMS, o.f)) || [...Object.keys(o.add || {}), o.cut, o.from, o.to].some(k => k && !MM.SYMS.includes(k)) || [...Object.values(o.add || {}), o.n || 0].some(n => !Number.isFinite(n))) return null;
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
    const doc = db.doc('data/users/' + id + '/save'), snap = await doc.get();
    if (!snap.exists) { if (snap.metadata?.fromCache) return; cloud = doc; if (S.t) push(); return; }
    const o = clean(JSON.parse(snap.data().json)); if (!o) return;
    cloud = doc; if (ahead(o, S)) { waiting = o; found(); } else if (ahead(S, o)) push();
  } catch { cloud = null; }
}
const takeWaiting = () => { const o = waiting; waiting = null; return o && ahead(o, S) ? o : null; };
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const code = () => 'MM1.' + b64(JSON.stringify({ ...S, run: null }));
function decode(t) { try { t = t.replace(/\s/g, ''); if (!t.startsWith('MM1.') || t.length > 60000) return null; return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(4)), c => c.charCodeAt(0))))); } catch { return null; } }

const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// The same date gives everyone the same street, stall, reels and twists.
function dailyFor(date) {
  const h = i => (MM.core.hash('makan' + date + i) >>> 0), a = h(1) % DAILY.length; let b = h(2) % (DAILY.length - 1); if (b >= a) b++;
  return { date, seed: 'daily' + date, stage: h(3) % 3, stall: h(4) % 5, daily: [DAILY[a].id, DAILY[b].id] };
}
const open = { stage: i => i === 0 || DIFFS.some((_, d) => S.clears[i - 1 + '-' + d]), diff: (i, d) => d === 0 || !!S.clears[i + '-' + (d - 1)], endless: i => DIFFS.some((_, d) => S.clears[i + '-' + d]), stall: i => !STALLS[i].need || !!S.ach[STALLS[i].need.a] };

MM.save = { get S() { return S; }, set S(v) { S = v; }, fresh, clean, cleanRun, load, store, persist, connect, takeWaiting, ahead, code, decode, day, dailyFor, open };
})();
