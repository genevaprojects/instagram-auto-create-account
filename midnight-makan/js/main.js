// The page itself: reels, drag and drop, the battle loop, tips, awards.
(() => {
const MM = globalThis.MM, { FAMS, SYMS, FAM, FLAV, FORMS, TRAITS, CHARMS, GHOSTS, STAGES, STALLS, UPS, ACH } = MM;
const C = MM.core, BT = MM.battle, A = MM.art, D = MM.draw, U = MM.ui, SV = MM.save, au = MM.audio;
const $ = s => document.querySelector(s), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const wait = ms => new Promise(r => setTimeout(r, ms));
let run = null, B = null, view = 'home', acc = 0, last = 0, clock = 0, slow = 0, userPause = false, spinning = null, ending = false;
const ui = { sel: null, drag: null, over: null, kbd: null, pend: null };
const S = () => SV.S, calm = () => S().set.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
const same = (p, q) => p && q && p.z === q.z && p.i === q.i;
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// ---------- machine ----------
const mach = $('#machine');
mach.innerHTML = `<div class="reels">${[0, 1, 2].map(k => `<div class="col"><button class="peek" data-n="${k}"></button>${[0, 1, 2].map(r => `<button class="cell" data-h="${r * 3 + k}"></button>`).join('')}</div>`).join('')}<svg class="lines" aria-hidden="true"></svg></div>
  <div class="ctl"><button class="pot" id="pot"></button><p class="note" id="note"></p><button class="btn go spin" id="spin"></button><div id="bottom"></div></div>`;
const cols = [...mach.querySelectorAll('.col')], peeks = [...mach.querySelectorAll('.peek')], cells = Array.from({ length: 9 }, (_, i) => mach.querySelector(`[data-h="${i}"]`)), lines = mach.querySelector('.lines');
const tile = s => `<canvas class="spr" data-k="sym" data-i="${s}" width="136" height="136" aria-hidden="true"></canvas>`;
function put(e, s, extra = '') { const k = s + extra; if (e.dataset.s === k) return; e.dataset.s = k; e.innerHTML = tile(s) + extra; A.paint(e); }

function drawMachine(grid = run.grid) {
  const lh = C.lim.holds(run), busy = !!spinning;
  // Hint at the one pair most worth holding: two of a kind that share a line whose third tile can still change.
  let near = []; if (run.spins && !busy && lh > 1 && !run.held.length) { let top = 0; for (const l of C.LINES) for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const p = [l[a], l[b]], [x, y] = p.map(i => grid[i]); if (p.some(i => run.cooked.includes(i) || grid[i] === 'smoke') || x !== y && x !== 'chilli' && y !== 'chilli') continue; const sc = 2 + (x === 'chilli') * .5 + (y === 'chilli') * .5 + (p.includes(4) ? .2 : 0) - (x === 'coin' || y === 'coin' ? .3 : 0) + (run.pantry[x === 'chilli' ? y : x] || 0) * .06; if (sc > top) { top = sc; near = p; } } }
  cells.forEach((e, i) => { put(e, grid[i]); const h = run.held.includes(i), ck = run.cooked.includes(i); e.className = 'cell' + (h ? ' held' : '') + (ck && !busy ? ' cooked' : '') + (near.includes(i) ? ' pair' : ''); e.setAttribute('aria-pressed', h); e.setAttribute('aria-label', `Row ${Math.floor(i / 3) + 1}, reel ${i % 3 + 1}: ${U.NAME[grid[i]]}${h ? ', held' : ck ? ', already cooked' : ''}`); });
  const can = run.nudges > 0 && run.spins > 0;
  peeks.forEach((e, k) => { put(e, run.peek[k], can ? A.icon('down', 17) : ''); e.className = 'peek' + (can ? ' can' : ''); e.disabled = !can; e.setAttribute('aria-label', `Nudge reel ${k + 1} down. Next tile: ${U.NAME[run.peek[k]]}`); });
}
function drawControls() {
  const pot = $('#pot'), need = C.lim.pot(run), full = C.potReady(run), cost = C.lim.spin(run), sp = $('#spin');
  pot.className = 'pot' + (full ? ' full' : ''); pot.innerHTML = full ? 'Pot is ready. Pick a dish' : `Simmer pot<span class="pips">${Array.from({ length: need }, (_, i) => `<i class="${i < run.dry ? 'f' : ''}"></i>`).join('')}</span>`; pot.disabled = !full;
  const broke = run.coins < cost; sp.disabled = broke && !spinning;
  const h = `Spin<small>${cost ? A.icon('coin', 16) + cost : 'Free'}</small>`; if (sp.dataset.h !== h) { sp.innerHTML = h; sp.dataset.h = h; } sp.setAttribute('aria-label', cost ? `Spin for ${cost} coins` : 'Spin for free');
  const lh = C.lim.holds(run);
  $('#note').textContent = broke ? (B ? 'Not enough coins. Ghosts drop some.' : 'Out of coins. Time to open.') : !run.spins ? 'Match 3 in a line.' : lh ? `Hold ${run.held.length}/${lh}. ${plural(run.nudges, 'nudge')} left.` : `${plural(run.nudges, 'nudge')} left.`;
  const bot = $('#bottom'), key = B ? 'b' + S().set.speed + userPause : 'p';
  if (bot.dataset.k !== key) { bot.dataset.k = key; bot.innerHTML = B ? `<div class="fightbar"><button class="btn teal sm" data-b="speed" aria-label="Battle speed ${S().set.speed} times">${S().set.speed}x</button><button class="btn teal sm" data-b="hold" aria-label="${userPause ? 'Resume' : 'Pause'} the fight">${A.icon(userPause ? 'play' : 'pause', 20)}</button></div>` : `<button class="btn teal start" data-b="fight">Start wave</button>`; }
}
function drawHud() {
  const h = $('#hud'), tot = C.waves(run), w = run.phase === 'reward' ? run.wave - 1 || 1 : run.wave;
  if (!h.dataset.ok) { h.dataset.ok = 1; h.innerHTML = `<span class="wave" id="h-w"></span><span class="gap"></span><span class="stat hp" id="h-hp">${A.icon('heart', 20)}<span></span></span><span class="gap" style="max-width:18px"></span><span class="stat" id="h-c">${A.icon('coin', 20)}<span></span></span><span class="gap"></span><button class="ic" data-b="pantry" aria-label="Pantry and charms">${A.icon('crate', 24)}</button><button class="ic" data-b="pause" aria-label="Pause and settings">${A.icon('gear', 24)}</button>`; }
  $('#h-w').textContent = 'Wave ' + w + (tot < 99 ? '/' + tot : '');
  for (const [id, v, lab] of [['#h-hp', run.hp, 'Stall health'], ['#h-c', run.coins, 'Coins']]) { const e = $(id), s = e.lastElementChild; e.setAttribute('aria-label', lab + ' ' + v); if (s.textContent !== String(v)) { if (s.textContent) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } s.textContent = v; } }
}
const feedables = () => { const out = []; for (const z of ['bench', 'board']) run[z].forEach((u, i) => { if (!u || FORMS[u.f].star !== 1 || u.xp) return; const a = { z, i }; let best = null, bp = -1; for (const y of ['board', 'bench']) run[y].forEach((v, j) => { if (!v || v === u || !FORMS[v.f].fam || FORMS[v.f].fam !== FORMS[u.f].fam || C.evoReady(v)) return; if (FORMS[v.f].star === 1 && !v.xp && (y === 'bench' && z === 'board' || (y === z && j > i))) return; const p = FORMS[v.f].star * 100 + v.xp * 10 + (y === 'board'); if (p > bp) { bp = p; best = { z: y, i: j }; } }); if (best) out.push([a, best]); }); return out; };
function drawOver() {
  const e = $('#over'), o = run.order, f = C.flavours(run); let h = '';
  if (ui.sel || ui.pend) { e.innerHTML = ''; e.dataset.h = ''; return; }
  if (!B) { const p = BT.preview(run), ks = [...new Set(Object.keys(p))], big = ks.some(k => GHOSTS[k.replace('*', '')].boss) ? 'Boss' : ks.some(k => k.endsWith('*')) ? 'Elite' : 'Next'; h += `<button class="chip ghosts" data-b="wave" aria-label="See the next wave"><b>${big}</b>${ks.sort((a, b) => (GHOSTS[b.replace('*', '')].boss || 0) - (GHOSTS[a.replace('*', '')].boss || 0)).slice(0, 6).map(k => A.img('ghost', k.replace('*', ''), 32)).join('')}</button>`; }
  if (o) h += `<span class="chip ${o.done ? 'done' : ''}">${o.done ? A.icon('tick', 15) + 'Order done' : `${o.text}${o.n > 1 ? ` <b>${Math.min(o.have, o.n)}/${o.n}</b>` : ''} <span class="row" style="gap:3px;color:var(--mango)">${A.icon('coin', 14)}${o.hard ? 60 : 35}</span>`}</span>`;
  const fl = Object.keys(f).filter(k => f[k].n > 1); if (fl.length) h += `<button class="chip" data-b="flav" aria-label="Flavour bonuses">${fl.map(k => `<span class="row" style="gap:4px"><i class="fl" style="background:${FLAV[k].col}"></i>${FLAV[k].name} ${f[k].n}</span>`).join('')}</button>`;
  if (feedables().length) h += `<button class="chip on" data-b="feedall">${A.icon('merge', 16)}Feed all doubles</button>`;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; A.paint(e); }
}
function drawCard() {
  const e = $('#card'); let h = '';
  if ((ui.pend || ui.sel) && innerWidth >= 820) $('#toasts').replaceChildren();
  if (ui.pend) { const a = C.at(run, ui.pend.a), b = C.at(run, ui.pend.b), k = C.combo(a, b), fa = FORMS[a.f], fb = FORMS[b.f];
    h = `<div class="info"><h3>${fa.name} onto ${fb.name}</h3><div class="foot" style="margin-top:9px;gap:9px">${k.fuse ? `<button class="btn sm go" data-b="p-fuse">${A.img('dish', k.fuse, 32)}Fuse: ${S().seen[k.fuse] ? FORMS[k.fuse].name : 'new recipe'}</button>` : ''}<button class="btn sm" data-b="p-feed">Feed (+${k.feed})</button><button class="btn sm" data-b="p-swap">Swap places</button><button class="btn sm" data-b="p-no">Cancel</button></div></div>`;
  } else if (ui.sel) { const u = C.at(run, ui.sel); if (!u) { ui.sel = null; return drawCard(); } const F = FORMS[u.f], s = C.stats(run, u, ui.sel.z === 'board' ? ui.sel.i : 4), nd = C.need(u), ready = C.evoReady(u);
    h = `<div class="info"><div class="row sp" style="align-items:flex-start"><div><h3>${F.name}${u.lv ? ` <span class="stars">Lv ${u.lv}</span>` : ''}</h3>${F.desc}</div><button class="ic" data-b="unsel" aria-label="Close" style="margin:-8px -8px 0 0;flex:none">${A.icon('close', 18)}</button></div>
      <div class="row" style="margin-top:9px;gap:10px"><div style="flex:1">${F.star > 2 ? 'Next level' : 'Next star'} ${Math.min(u.xp, nd)}/${nd}<div class="bar" style="margin-top:3px"><i style="width:${Math.min(100, u.xp / nd * 100)}%"></i></div></div>${ready ? '<button class="btn sm go" data-b="evo">Choose star</button>' : ''}<button class="btn sm" data-b="sell">Sell ${C.sellValue(u)}</button></div>
      <div class="tags"><span class="tag">Damage ${D.fmt(s.atk)}</span><span class="tag">Health ${D.fmt(s.maxHp)}</span><span class="tag">${s.spd.toFixed(1)}/s</span>${C.flavOf(u.f).map(k => `<span class="tag"><i style="background:${FLAV[k].col}"></i>${FLAV[k].name}</span>`).join('')}</div>
      <div class="tags">${u.tr.map(t => `<span class="tag" style="background:#d3f3ea"><b>${TRAITS[t].name}</b>: ${TRAITS[t].desc}</span>`).join('')}</div></div>`; }
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; A.paint(e); }
}
function refresh() { if (view !== 'game' || !run) return; if (!spinning) { drawMachine(); } drawControls(); drawHud(); drawCard(); drawOver(); tips(); }

// ---------- events from the rules ----------
function grant(id) { const s = S(); if (s.ach[id]) return; const a = ACH.find(x => x.id === id); s.ach[id] = 1; s.stamps += a.s; news.push(['cup', a.name, `${a.desc}. +${plural(a.s, 'stamp')}.`]); au.play('ach'); U.toast(`<b>${a.name}</b>${a.desc}. +${a.s} stamps`, 'gold', 3200); const st = STALLS.find(x => x.need?.a === id); if (st) { news.push(['lock', st.name + ' unlocked', st.perk]); U.toast(`<b>${st.name} unlocked</b>${st.perk}`, '', 3200); } }
let news = [];
const EV = { line: 'line1', multi2: 'double', multi3: 'feast', multi5: 'jackpot', star2: 'star2', star3: 'star3', fuse: 'fuse1', chef: 'chef', lv5: 'lv5', flav4: 'flav4', clean5: 'clean5', rich: 'rich' };
function drain() {
  const s = S();
  for (const e of run.ev.splice(0)) {
    if (EV[e.ev]) grant(EV[e.ev]);
    if (e.ev === 'line') s.stats.lines += e.n; if (e.ev === 'kill') s.stats.kills += e.n;
    if (e.ev === 'order') { s.stats.orders++; au.play('ach'); U.toast(`<b>Order complete</b>${e.data.text}. +${e.data.hard ? 60 : 35} coins`); if (s.stats.orders >= 20) grant('orders20'); }
    if (e.ev === 'potfull') au.play('pot');
  }
  for (const f of run.seen) if (!s.seen[f]) { s.seen[f] = 1; if (FORMS[f].star >= 4) U.toast(`<b>New in the cookbook</b>${FORMS[f].name}`, 'gold', 3000); }
  const fu = Object.keys(s.seen).filter(f => FORMS[f].star === 4).length; if (fu >= 5) grant('fuse5'); if (fu >= 15) grant('fuse15'); if (MM.CHEFS.every(f => s.seen[f])) grant('chef3');
  if (s.stats.kills >= 500) grant('kill500'); if (s.stats.kills >= 5000) grant('kill5000');
}
// The run is saved between waves only, so a reload during a fight starts that wave again.
function save() { S().run = run && !B && run.phase !== 'over' ? JSON.parse(JSON.stringify(run)) : S().run; SV.persist(); }
const act = () => { if (B) BT.sync(B); drain(); if (!B) save(); refresh(); };

// ---------- spinning ----------
const centre = e => { const r = e.getBoundingClientRect(); return D.toField(r.left + r.width / 2, r.top + r.height / 2); };
const STEP = () => cells[3].offsetTop - cells[0].offsetTop;
async function reelTo(k, from, to, ms, extra, skip) {
  const st = STEP(), strip = el(`<div class="strip">${[...to, ...extra, ...from].map(s => `<div>${tile(s)}</div>`).join('')}</div>`); A.paint(strip); cols[k].append(strip);
  const an = strip.animate([{ transform: `translateY(${-(to.length + extra.length) * st}px)` }, { transform: 'translateY(0)' }], { duration: ms, easing: extra.length ? 'cubic-bezier(.25,.6,.35,1)' : 'ease-out', fill: 'both' });
  skip.push(() => an.finish()); try { await an.finished; } catch { /* removed */ }
  [0, 1, 2].forEach(r => put(cells[r * 3 + k], to[r] ?? from[r])); strip.remove();
}
async function doSpin() {
  if (spinning) { spinning.skip.forEach(f => f()); return; }
  if (U.isOpen() || view !== 'game' || run.phase === 'reward' || run.phase === 'over') return;
  const old = [...run.grid]; const r = C.spin(run); if (!r) { au.play('no'); return; }
  ui.pend = null; hideTip(['spin', 'hold', 'nudge']); S().stats.spins++; au.play('lever');
  for (const p of r.placed) if (p.at) D.hide.set(p.u.id, 1);
  const g = [...run.grid], me = spinning = { skip: [], done: false }; $('#spin').classList.add('dn'); setTimeout(() => $('#spin').classList.remove('dn'), 110);
  clearLines(); drawMachine(old); drawControls(); drawHud(); cells.forEach((e, i) => e.classList.toggle('held', r.held.includes(i)));
  if (!calm()) {
    // The last reel slows down when a line can still land on it.
    const hot = C.LINES.some(l => { const [a, b, c] = l; if (c % 3 !== 2 || a % 3 !== 0 || g[a] === 'smoke' || g[b] === 'smoke') return false; return g[a] === g[b] || g[a] === 'chilli' || g[b] === 'chilli'; });
    const t = B ? [260, 370, hot ? 720 : 480] : [360, 520, hot ? 1120 : 690];
    const ticks = setInterval(() => au.play('tickr'), 60); if (hot) setTimeout(() => { if (spinning === me && !me.done) { cols[2].classList.add('hot'); au.play('hot'); } }, t[1]);
    await Promise.all([0, 1, 2].map(async k => { const pick = i => [0, 1, 2].map(r => i[r * 3 + k]); await reelTo(k, pick(old), pick(g), t[k], Array.from({ length: 4 + k * 3 }, () => SYMS[Math.random() * 7 | 0]), me.skip); au.play('stop', k); }));
    me.done = true; clearInterval(ticks); cols[2].classList.remove('hot');
  } else await wait(90);
  finishSpin(r, g);
}
async function doNudge(k) {
  if (spinning || U.isOpen() || view !== 'game') return;
  const old = [...run.grid], r = C.nudge(run, k); if (!r) { au.play('no'); return; }
  hideTip(['nudge']); for (const p of r.placed) if (p.at) D.hide.set(p.u.id, 1);
  au.play('lever'); const me = spinning = { skip: [] }, g = [...run.grid]; clearLines(); drawMachine(old); drawHud();
  if (!calm()) await reelTo(k, [0, 1, 2].map(r => old[r * 3 + k]), [g[k]], 190, [], me.skip); [0, 1, 2].forEach(r => put(cells[r * 3 + k], g[r * 3 + k])); au.play('stop', k);
  finishSpin(r, g);
}
const WORDS = ['', '', 'Two plates!', 'Feast!', 'Banquet!', 'Full house!', 'Full house!', 'Full house!', 'Full house!'];
function finishSpin(r, g) {
  spinning = null; const n = r.lines.length;
  if (view !== 'game') return;
  if (n) {
    showLines(r.lines); au.play('win', n); D.jolt(n * 2.2); if (n > 1) D.banner(WORDS[n], n >= 3 ? 'Every dish arrives with 2 stars' : '+' + 6 * (n - 1) + ' coins', n >= 3); if (n >= 3) D.confetti(30 * n);
    if (r.coins && r.lines.some(l => l.sym === 'coin')) { au.play('coin'); U.toast(`<b>+${r.coins} coins</b>`); }
    let sold = 0;
    r.placed.forEach((p, i) => { if (p.sold) { sold += p.sold; return; } const l = r.lines[Math.min(i, n - 1)], from = centre(cells[l.cells[1]]); D.fly(p.u, from, p.at, .22 + i * .14, (x, y) => { D.landed(x, y, FORMS[p.u.f].star); au.play('land'); if (FORMS[p.u.f].chef) { D.banner(FORMS[p.u.f].name + '!', FORMS[p.u.f].desc, 1); D.confetti(60); au.play('fuse'); } }); });
    if (sold) U.toast(`No room. Sold the extra for ${sold} coins`);
  } else if (r.col == null) au.play('dry');
  act();
}
function showLines(ls) {
  const R = lines.getBoundingClientRect(); lines.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`);
  const pt = i => { const b = cells[i].getBoundingClientRect(); return [b.left - R.left + b.width / 2, b.top - R.top + b.height / 2]; };
  lines.innerHTML = ls.map(l => { const [a, b] = [pt(l.cells[0]), pt(l.cells[2])], d = `M${a}L${b}`; return `<path class="u" d="${d}"/><path d="${d}"/>`; }).join('');
  clearTimeout(showLines.t); showLines.t = setTimeout(clearLines, 1100); setTimeout(() => ls.forEach(l => l.cells.forEach(i => cells[i].classList.add('win'))), 0);
}
function clearLines() { lines.innerHTML = ''; cells.forEach(e => e.classList.remove('win')); }

// ---------- moving dishes ----------
function arriveFx(res, from) { if (!res) return; if (res.sold) { U.toast(`No room. Sold it for ${res.sold} coins`); return; } D.fly(res.u, from, res.at, 0, (x, y) => { D.landed(x, y, FORMS[res.u.f].star); au.play('land'); }); }
function tap(p) {
  if (ui.pend) { ui.pend = null; refresh(); return; }
  if (ui.sel) { const s = ui.sel; if (same(s, p) || !p) { ui.sel = null; refresh(); return; } if (C.at(run, s) && drop(s, p)) return; }
  const u = p && C.at(run, p); ui.sel = u ? p : null; if (u) au.play('tap'); refresh();
}
function drop(a, b) {
  const x = C.at(run, a), y = C.at(run, b); ui.sel = null; hideTip(['feed', 'fuse', 'move']);
  if (!x || same(a, b)) return false;
  if (!y) { if (C.move(run, a, b)) { au.play('land'); act(); } else { au.play('no'); U.toast(`You can field ${C.lim.hands(run)} dishes. Swap one, or feed it.`); refresh(); } return true; }
  const k = C.combo(x, y);
  if (S().set.quick && !k.fuse && FORMS[x.f].star === 1 && FORMS[x.f].fam === FORMS[y.f].fam) { doFeed(a, b); return true; }
  ui.pend = { a, b }; au.play('tap'); refresh(); return true;
}
function doFeed(a, b, quiet) {
  const f0 = C.at(run, b).f, r = C.feed(run, a, b); if (!r) return; const [x, y] = D.slotXY(b), up = r.eater.f !== f0;
  if (up || r.evolve) { au.play('up'); D.glow(x, y); } else { au.play('feed'); D.landed(x, y, 1); }
  D.text(x, y - 40, up ? FORMS[r.eater.f].name + '!' : '+' + r.pts, up ? '#ffc93c' : '#a9e8a0', up ? 19 : 17, 1);
  if (quiet) return r; act(); if (r.evolve) U.evolve(r.eater);
}
function doFuse(a, b) {
  const u = C.fuse(run, a, b); if (!u) return; const [x, y] = D.slotXY(b); hideTip(['fuse']);
  au.play('fuse'); D.jolt(9); D.glow(x, y, '#ff8fb0'); D.confetti(50); D.banner(FORMS[u.f].name, FORMS[u.f].desc, 1); slow = .5; act();
}
function feedAll() { let n = 0, f; hideTip(['feed']); while ((f = feedables()).length && n++ < 20) { const r = doFeed(f[0][0], f[0][1], 1); if (!r || r.evolve) { act(); if (r) U.evolve(r.eater); return; } } act(); }

const cv = $('#cv'); D.attach(cv); let down = null;
cv.addEventListener('pointerdown', e => { if (U.isOpen() || !run || e.button) return; const [x, y] = D.toField(e.clientX, e.clientY), p = D.hit(x, y); down = { p, x: e.clientX, y: e.clientY, id: e.pointerId }; ui.kbd = null; try { cv.setPointerCapture(e.pointerId); } catch { /* fine without */ } });
cv.addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id) return; const [x, y] = D.toField(e.clientX, e.clientY); if (!ui.drag && down.p && C.at(run, down.p) && !D.hide.has(C.at(run, down.p).id) && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { ui.drag = { p: down.p, x, y }; ui.sel = ui.pend = null; drawCard(); drawOver(); } if (ui.drag) { ui.drag.x = x; ui.drag.y = y; ui.over = D.hit(x, y); } });
const release = (e, ok) => { if (!down || e.pointerId !== down.id) return; const d = ui.drag, p = down.p; down = null; ui.drag = null; const o = ui.over; ui.over = null; if (!ok) return refresh(); if (d) { if (o && !same(o, d.p)) drop(d.p, o); else refresh(); } else tap(p); };
cv.addEventListener('pointerup', e => release(e, true)); cv.addEventListener('pointercancel', e => release(e, false));
// The street can be played from the keyboard too: arrows move, Enter picks up and drops.
cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Dishes on the street. Use the arrow keys to move and Enter to pick up or drop.');
cv.addEventListener('blur', () => { ui.kbd = null; });
cv.addEventListener('keydown', e => { const k = ui.kbd || { z: 'board', i: 0 }; let { z, i } = k; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(k); return; } const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key]; if (!m) return; e.preventDefault(); if (z === 'board') { if (Math.abs(m) === 1) i = (i & 4) + ((i & 3) + m + 4) % 4; else if (i + m > 7) { z = 'bench'; i -= 4; } else i = Math.max(i & 3, i + m); } else if (Math.abs(m) === 1) i = (i + m + 5) % 5; else if (m < 0) { z = 'board'; i = 4 + Math.min(3, i); } ui.kbd = { z, i }; const u = C.at(run, ui.kbd); $('#card').setAttribute('aria-label', u ? FORMS[u.f].name : 'Empty place'); });

// ---------- battle ----------
function fight() {
  if (B || spinning || run.phase !== 'prep' || U.isOpen()) return;
  if (!C.fielded(run) && run.bench.some(Boolean)) { U.toast('Drag a dish from the counter onto the street first'); au.play('no'); return; }
  if (!C.fielded(run)) { U.toast(C.potReady(run) ? 'Pick a dish from the pot first' : 'You need a dish on the street'); au.play('no'); return; }
  hideTip(); ui.sel = ui.pend = null; save(); acc = 0; userPause = false; ending = false; for (const k in BT.preview(run)) S().ghosts[k.replace('*', '')] = 1;
  B = BT.start(run); const k = C.waveKind(run); au.play('start'); au.mode(k === 'boss' ? 'boss' : 'fight'); D.banner('Wave ' + run.wave, k === 'elite' ? 'Something bigger is out there' : k === 'boss' ? 'Boss night' : ''); run.stats.maxField = Math.max(run.stats.maxField, C.fielded(run)); refresh();
}
function endFight() {
  const b = B; ending = true;
  if (b.done.win) { au.play('clear'); D.banner(b.done.lost ? 'Wave cleared' : 'Spotless!', b.done.lost ? '' : 'No damage to the stall'); if (C.waveKind(run) === 'boss') D.confetti(90); } else au.play('lose');
  setTimeout(() => { if (B !== b) return; B = null; ending = false; ui.sel = ui.pend = ui.drag = null; au.mode('calm'); C.endWave(run, b.done); drain(); if (run.phase === 'over') return finish(); save(); refresh(); const later = () => { if (spinning) return setTimeout(later, 120); if (view === 'game' && run.phase === 'reward' && !U.isOpen()) U.reward(); }; later(); }, 1150);
}
function finish() {
  const s = S(), o = run.over, k = run.stage + '-' + run.diff; let best = false; const had = { ...s.clears }, stalls = STALLS.map((_, i) => SV.open.stall(i));
  s.stats.runs++; let gain = o.stamps;
  if (run.daily) { const d = s.daily[run.date] || { score: 0, win: false }; if (!s.daily[run.date]) gain += 10; if (o.score > d.score) best = true; s.daily[run.date] = { score: Math.max(d.score, o.score), win: d.win || o.win }; if (o.win) grant('daily'); }
  else if (run.endless) { if (o.waves > (s.end[run.stage] || 0)) { best = true; s.end[run.stage] = o.waves; } if (run.wave >= 20) grant('endless20'); if (run.wave >= 40) grant('endless40'); }
  else { if (o.score > (s.best[k] || 0)) { best = true; s.best[k] = o.score; } }
  if (o.win) { s.stats.wins++; s.stalls[run.stall] = 1; if (run.hp <= 3) grant('close'); if (run.stats.maxField <= 4) grant('small'); if (STALLS.every((_, i) => s.stalls[i])) grant('allstalls');
    if (!run.daily) { if (!had[k]) { gain += 10 + run.stage * 3 + run.diff * 5; s.clears[k] = 1; if (run.diff === 0 && STAGES[run.stage + 1]) news.push(['play', STAGES[run.stage + 1].name + ' is open', STAGES[run.stage + 1].rule]); if (run.diff < 2) news.push(['cup', MM.DIFFS[run.diff + 1].name + ' unlocked', `A longer night on ${STAGES[run.stage].name}.`]); if (run.diff === 0) news.push(['redo', 'Endless unlocked', `See how long you last on ${STAGES[run.stage].name}.`]); s.last = { ...s.last, stage: run.diff === 0 && STAGES[run.stage + 1] ? run.stage + 1 : run.stage, diff: 0 }; }
      grant('clear' + run.stage); if (run.diff === 1) grant('normal'); if (run.diff === 2) grant('hard'); if (STAGES.every((_, i) => s.clears[i + '-2'])) grant('hardall'); } }
  s.stamps += gain; s.run = null; SV.persist(); const n = news; news = []; if (o.win) { D.confetti(140); au.play('fuse'); }
  drawHud(); U.over(run, { best, stamps: gain, news: n });
}
function loop(ts) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (view !== 'game' || !run) return; clock += dt;
  if (B && !ending && !U.isOpen() && !userPause && !ui.pend && !document.hidden) {
    const sp = S().set.speed * (slow > 0 ? .22 : 1); if (slow > 0) slow -= dt; acc += dt * sp; const c0 = run.coins, h0 = run.hp;
    while (acc >= BT.DT && !B.done) { acc -= BT.DT; BT.step(B); for (const f of B.fx.splice(0)) { D.fx(f); if (f.t === 'die' && f.r > 30) slow = .55; } }
    if (run.ev.length) drain(); if (run.coins !== c0 || run.hp !== h0) { drawHud(); drawControls(); } if (run.order && run.order.have !== loop.h) { loop.h = run.order.have; drawOver(); } if (B.done) endFight();
  }
  D.calm = calm(); D.frame(run, B, ui, dt, clock);
}

// ---------- tips: one at a time, each shown once ----------
const TIPS = [
  { id: 'pot', when: () => !B && C.potReady(run) && !C.fielded(run), at: () => $('#pot'), text: 'The pot is full, so your first dish is a free pick. Tap here. Roti is a good first tank.' },
  { id: 'spin', when: () => !B && run.spins === 0 && C.fielded(run), at: () => $('#spin'), text: 'Now spin. Three in a row, column or diagonal cooks that dish.' },
  { id: 'hold', when: () => run.spins > 0 && C.lim.holds(run) && mach.querySelector('.pair') && C.canSpin(run), at: () => mach.querySelector('.pair'), text: 'So close. Tap a tile to hold it, then spin again.' },
  { id: 'nudge', when: () => run.spins > 1 && run.nudges > 0, at: () => peeks[1], text: 'This row shows what comes next. Tap one to pull that reel down a step.' },
  { id: 'feed', when: () => feedables().length > 0, at: () => { const p = feedables()[0][0]; return [...D.toPage(D.slotXY(p)[0], D.slotXY(p)[1] - 44)]; }, text: 'You have two of a kind. Drag one onto the other to feed it. Two feeds earn a star.' },
  { id: 'fight', when: () => !B && (run.spins > 2 || !C.canSpin(run)) && C.fielded(run), at: () => mach.querySelector('.start'), text: 'Ready when you are. You can keep spinning while ghosts attack.' },
  { id: 'fuse', when: () => { const t = [...run.board, ...run.bench].filter(u => u && (FORMS[u.f].star === 2 || FORMS[u.f].star === 3)); return new Set(t.map(u => FORMS[u.f].fam)).size > 1; }, at: () => { const i = run.board.findIndex(u => u && FORMS[u.f].star === 2); return i < 0 ? null : D.toPage(D.slotXY({ z: 'board', i })[0], D.slotXY({ z: 'board', i })[1] - 50); }, text: 'Two different dishes with 2 stars can fuse. Drag one onto the other.' },
];
let tip = null;
function tips() {
  // Step aside while a dish is selected; the tip comes back afterwards.
  if (tip && (ui.sel || ui.pend)) { tip = null; $('#tip').hidden = true; if (B) { userPause = false; drawControls(); } }
  if (tip || spinning || U.isOpen() || ui.sel || ui.pend || view !== 'game' || run.phase === 'reward' || D.hide.size && !B) { if (!tip && D.hide.size && !U.isOpen()) { clearTimeout(tips.h); tips.h = setTimeout(tips, 700); } return; }
  const t = TIPS.find(t => !S().tips[t.id] && t.when()); if (!t || (B && !['nudge', 'feed', 'fuse'].includes(t.id))) return; const a = t.at(); if (!a) return;
  tip = t; if (B) userPause = true; const e = $('#tip'); e.innerHTML = `${t.text}<br><button class="btn">Got it</button>`; e.hidden = false; placeTip(a); drawControls();
}
function placeTip(a) {
  const e = $('#tip'), r = Array.isArray(a) ? { left: a[0], right: a[0], top: a[1], bottom: a[1] + 90 } : a.getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, (r.left + r.right) / 2 - w / 2)), above = r.top - h - 14 > 6;
  e.style.left = x + 'px'; e.style.top = (above ? r.top - h - 14 : Math.min(innerHeight - h - 8, r.bottom + 14)) + 'px'; e.className = above ? '' : 'below'; e.style.setProperty('--ax', Math.max(20, Math.min(w - 20, (r.left + r.right) / 2 - x)) + 'px');
}
function hideTip(ids) { if (ids) for (const i of ids) if (run && !S().tips[i] && (tip?.id === i || i !== 'hold' && i !== 'nudge')) S().tips[i] = 1; if (tip && (!ids || ids.includes(tip.id))) { S().tips[tip.id] = 1; tip = null; $('#tip').hidden = true; if (B) { userPause = false; drawControls(); } } }
$('#tip').addEventListener('click', e => { if (e.target.closest('.btn')) { au.play('tap'); hideTip(); SV.persist(); setTimeout(tips, 500); } });

// ---------- screens ----------
function home() {
  const other = SV.takeWaiting(); if (other) { SV.S = other; SV.store(); app.settings(); U.toast('Progress from your other device is loaded'); }
  view = 'home'; B = null; run = null; ui.sel = ui.pend = ui.drag = null; D.clear(); $('#tip').hidden = true; tip = null; $('#game').hidden = true; $('#home').hidden = false; au.mode('calm');
  const s = S(), r = s.run, buy = UPS.filter(u => (s.ups[u.id] || 0) < u.max && s.stamps >= u.cost[s.ups[u.id] || 0]).length, new_ = !s.daily[SV.day()];
  const t = (k, i, n, dot) => `<button class="btn tile" data-m="${k}">${A.icon(i, 26)}${n}${dot ? `<span class="dot" aria-label="${dot} you can buy">${dot}</span>` : ''}</button>`;
  $('#menu').innerHTML = `<button class="btn go big" data-m="${r ? 'resume' : 'play'}">${r ? `Continue, wave ${r.wave}` : 'Play'}</button><button class="btn half" data-m="${r ? 'play' : 'help'}">${r ? 'New run' : 'How to play'}</button><button class="btn half teal" data-m="daily">${A.icon('cal', 20)}Daily</button>${t('ups', 'up', 'Upgrades', buy)}${t('book', 'book', 'Cookbook')}${t('awards', 'cup', 'Awards')}${t('settings', 'gear', 'Settings')}`;
  poster();
}
function poster() { const s = S(), got = Object.keys(s.seen).filter(f => FORMS[f].star > 3), base = ['tehA2', 'durian', 'satayB2', 'rotiA2', 'ais'], crew = base.map((f, i) => i !== 2 && got[i % Math.max(1, got.length)] && got.length > i ? got[i] : f); D.poster($('#poster'), STAGES[s.last.stage], crew, [$('.title').getBoundingClientRect().bottom + 6, $('#menu').getBoundingClientRect().top - 6]); }
const MENU = { play: () => (!S().stats.runs && !S().run ? app.begin({ stage: 0, diff: 0, stall: 0, ups: S().ups }) : U.setup()), resume: () => { const r = SV.cleanRun(S().run); if (!r) { S().run = null; U.toast('That run could not be opened, so it was closed'); return home(); } show(r); }, daily: () => U.daily(), ups: () => U.upgrades(), book: () => U.book(), awards: () => U.awards(), settings: () => U.settings(), help: () => U.help() };
$('#menu').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { au.boot(); au.play('tap'); MENU[b.dataset.m](); } });
function show(r) { run = r; news = []; B = null; spinning = null; userPause = false; view = 'game'; $('#home').hidden = true; $('#game').hidden = false; D.clear(); D.resize(); au.key([0, -2, 3, 5, -4][run.stage]); au.mode('calm'); refresh(); if (run.phase === 'reward') U.reward(); }

const app = MM.app = {
  get run() { return run; }, get B() { return B; }, refresh: () => { if (view === 'home') { if (!U.isOpen()) home(); } else refresh(); }, save, home: () => { if (view === 'game') save(); home(); },
  settings: () => { au.set(S().set); document.body.classList.toggle('calm', S().set.calm); },
  begin: o => { const old = SV.cleanRun(S().run); if (old && !old.daily) { C.endWave(old, { win: false }); S().stamps += old.over.stamps; U.toast(`+${plural(old.over.stamps, 'stamp')} from your last run`); } const r = C.newRun(o); if (o.date) r.date = o.date; S().run = null; show(r); save(); },
  take: i => { const r = C.choose(run, i); if (!r) return; if (r.o?.t === 'charm') S().charms[r.o.id] = 1; if (r.placed?.at) arriveFx(r.placed, [200, 420]); U.close(); D.banner('Wave ' + run.wave, STAGES[run.stage].id !== 'lane' && run.wave === 2 ? STAGES[run.stage].rule : ''); act(); },
  evolve: (id, i) => { const u = [...run.board, ...run.bench].find(x => x && x.id === id); if (!u || !C.evolve(run, u, i)) return; for (const z of ['board', 'bench']) { const k = run[z].indexOf(u); if (k >= 0) { const [x, y] = D.slotXY({ z, i: k }); D.glow(x, y); D.text(x, y - 44, FORMS[u.f].name + '!', '#ffc93c', 19, 1.2); } } au.play('up'); ui.sel = null; act(); },
  pot: f => { const r = C.servePot(run, f); if (!r) return; hideTip(['pot']); au.play('pot'); arriveFx(r, centre($('#pot'))); act(); },
  giveUp: () => { B = null; run.gaveUp = true; au.mode('calm'); C.endWave(run, { win: false }); drain(); finish(); },
  swap: o => { SV.S = o; SV.persist(); app.settings(); if (view === 'home') home(); },
};

const DO = {
  fight, speed: () => { S().set.speed = S().set.speed % 3 + 1; au.play('tap'); SV.persist(); drawControls(); }, hold: () => { userPause = !userPause; au.play('tap'); drawControls(); }, pantry: () => U.pantry(), pause: () => U.pause(), wave: () => U.wave(), flav: () => U.flavours(), feedall: feedAll,
  unsel: () => { ui.sel = null; refresh(); }, sell: () => { const v = C.sell(run, ui.sel); ui.sel = null; au.play('coin'); U.toast(`Sold for ${v} coins`); act(); }, evo: () => { const u = C.at(run, ui.sel); ui.sel = null; U.evolve(u); },
  'p-feed': () => { const p = ui.pend; ui.pend = null; doFeed(p.a, p.b); }, 'p-fuse': () => { const p = ui.pend; ui.pend = null; doFuse(p.a, p.b); }, 'p-swap': () => { const p = ui.pend; ui.pend = null; C.move(run, p.a, p.b); au.play('land'); act(); }, 'p-no': () => { ui.pend = null; refresh(); },
};
$('#game').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || U.isOpen()) return; au.boot();
  if (b.dataset.b) { if (!ending || ['pause', 'pantry', 'speed'].includes(b.dataset.b)) { if (ending && b.dataset.b !== 'speed') return; if (['pantry', 'pause', 'wave', 'flav'].includes(b.dataset.b)) au.play('tap'); DO[b.dataset.b](); } return; }
  if (b.id === 'spin') return doSpin(); if (ending) return;
  if (b.id === 'pot') { if (C.potReady(run) && !spinning) { hideTip(['pot']); U.pot(); } return; }
  if (b.dataset.n != null) return doNudge(+b.dataset.n);
  if (b.dataset.h != null && !spinning) { if (!run.spins) { U.toast('Spin first, then hold what you like'); return; } if (C.toggleHold(run, +b.dataset.h)) { au.play('hold'); hideTip(['hold']); } else { au.play('no'); const i = +b.dataset.h; U.toast(run.cooked.includes(i) ? 'That tile is already cooked' : run.grid[i] === 'smoke' ? 'Smoke cannot be held' : `You can hold ${plural(C.lim.holds(run), 'tile')}`); } drawMachine(); drawControls(); }
});
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || view !== 'game' || U.isOpen() || /TEXTAREA|INPUT/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
  if (k === 's') $('#spin').click(); else if (k === 'f') mach.querySelector('[data-b=fight]')?.click(); else if (k === 'x') mach.querySelector('[data-b=speed]')?.click(); else if (k === 'p' || k === 'escape') DO.pause(); else if ('qwe'.includes(k)) peeks['qwe'.indexOf(k)].click(); else if (k >= '1' && k <= '9') cells[k - 1].click();
});
addEventListener('pointerdown', () => au.boot(), { passive: true });
const fit = () => { if (view === 'game') { D.resize(); if (tip) { const a = tip.at(); if (a) placeTip(a); } } else poster(); };
new ResizeObserver(fit).observe(document.documentElement); new ResizeObserver(() => view === 'game' && D.resize()).observe($('#field'));
document.addEventListener('visibilitychange', () => { if (document.hidden) { SV.persist(); SV.store(); } });

SV.load(); app.settings(); home(); requestAnimationFrame(loop);
document.fonts?.ready.then(() => { if (view === 'home') poster(); });
// A newer copy from another device replaces this one only while the player is on the home screen.
SV.connect(() => { if (view === 'home' && !U.isOpen()) home(); });
})();
