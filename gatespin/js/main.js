// The page itself: reels, drag and drop, the battle loop, tips, awards.
(() => {
const MM = globalThis.MM, { FAMS, SYMS, FAM, FORMS, GENS, RAR, KINGS, OATHS, FEATS, RELICS, MONS, STAGES, UPS, ACH, MARKS, POWERS, TWISTS, DUOS, NEWR, DEPTHS } = MM;
const C = MM.core, BT = MM.battle, A = MM.art, D = MM.draw, U = MM.ui, SV = MM.save, au = MM.audio;
const $ = s => document.querySelector(s), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const wait = ms => new Promise(r => setTimeout(r, ms));
let foe = null, run = null, B = null, view = 'home', acc = 0, last = 0, clock = 0, slow = 0, userPause = false, spinning = null, ending = false;
const ui = { sel: null, drag: null, over: null, kbd: null };
const S = () => SV.S, calm = () => S().set.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
const same = (p, q) => p && q && p.z === q.z && p.i === q.i;
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// ---------- machine ----------
const mach = $('#machine');
mach.innerHTML = `<div class="reels">${[0, 1, 2].map(k => `<div class="col"><button class="peek" data-n="${k}"></button>${[0, 1, 2].map(r => `<button class="cell" data-h="${r * 3 + k}"></button>`).join('')}</div>`).join('')}<svg class="lines" aria-hidden="true"></svg></div>
  <div class="ctl"><button class="gift" id="gift"></button><p class="note" id="note"></p><button class="btn go spin" id="spin"></button><div id="bottom"></div></div>`;
const cols = [...mach.querySelectorAll('.col')], peeks = [...mach.querySelectorAll('.peek')], cells = Array.from({ length: 9 }, (_, i) => mach.querySelector(`[data-h="${i}"]`)), lines = mach.querySelector('.lines');
const tile = s => `<canvas class="spr" data-k="sym" data-i="${U.sym(s)}" width="136" height="136" aria-hidden="true"></canvas>`;
function put(e, s, extra = '') { const k = U.sym(s) + extra; if (e.dataset.s === k) return; e.dataset.s = k; e.innerHTML = tile(s) + extra; A.paint(e); }

const badge = k => k ? `<span class="mk" style="background:${MARKS[k].col}">${A.icon(MARKS[k].icon, 13)}</span>` : '';
function drawMachine(grid = run.grid, mk = run.mk) {
  const lh = C.lim.holds(run), busy = !!spinning;
  // Hint at the one pair most worth holding: two of a kind that share a line whose third tile can still change.
  let near = []; if (run.spins && !busy && lh > 1 && !run.held.length) { let top = 0; for (const l of C.lines(run)) for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const p = [l[a], l[b]], [x, y] = p.map(i => grid[i]); if (p.some(i => run.used.includes(i) || grid[i] === 'curse') || x !== y && x !== 'wild' && y !== 'wild') continue; const sc = 2 + (x === 'wild') * .5 + (y === 'wild') * .5 + (p.includes(4) ? .2 : 0) - (x === 'coin' || y === 'coin' ? .3 : 0) + (run.deck[x === 'wild' ? y : x] || 0) * .06; if (sc > top) { top = sc; near = p; } } }
  cells.forEach((e, i) => { put(e, grid[i], badge(mk[i])); const h = run.held.includes(i), ck = run.used.includes(i); e.className = 'cell' + (h ? ' held' : '') + (ck && !busy ? ' used' : '') + (near.includes(i) ? ' pair' : ''); e.setAttribute('aria-pressed', h); e.setAttribute('aria-label', `Row ${Math.floor(i / 3) + 1}, reel ${i % 3 + 1}: ${mk[i] ? MARKS[mk[i]].name + ' ' : ''}${U.nm(grid[i])}${h ? ', held' : ck ? ', already used' : ''}`); });
  const can = C.canNudge(run);
  peeks.forEach((e, k) => { put(e, run.peek[k], badge(run.pmk[k]) + (can ? A.icon('down', 17) : '')); e.className = 'peek' + (can ? ' can' : ''); e.disabled = !can; e.setAttribute('aria-label', `Nudge reel ${k + 1} down. Next rune: ${U.nm(run.peek[k])}`); });
}
function drawControls() {
  const gift = $('#gift'), need = C.lim.gift(run), full = C.giftReady(run), cost = C.lim.spin(run), sp = $('#spin');
  gift.className = 'gift' + (full ? ' full' : ''); gift.innerHTML = full ? 'Free summon. Tap to pick' : `Free summon<span class="pips">${Array.from({ length: need }, (_, i) => `<i class="${i < run.dry ? 'f' : ''}"></i>`).join('')}</span>`; gift.disabled = !full;
  const red = C.blood(run), broke = run.coins < cost && !red, rn = B ? run.rushN : 0, need2 = C.lim.rush(run); sp.disabled = broke && !spinning;
  const h = `${rn ? 'Rush' : 'Spin'}<small>${red ? A.icon('heart', 15) + 2 : cost ? A.icon('coin', 16) + cost : rn > 1 ? `Free x${rn}` : 'Free'}</small>${B ? `<span class="rushbar"><i style="width:${rn >= 3 ? 100 : run.rush / need2 * 100}%"></i></span>` : ''}${run.hot > 1 ? `<span class="hot">${A.icon('flame', 15)}${run.hot}</span>` : ''}`; sp.classList.toggle('free', !cost && (run.hot > 0 || rn > 0 || run.gratis)); sp.classList.toggle('rush', rn > 0); if (sp.dataset.h !== h) { sp.innerHTML = h; sp.dataset.h = h; } sp.setAttribute('aria-label', (rn ? 'Rush spin, free' : red ? 'Spin for 2 barrier health' : cost ? `Spin for ${cost} coins` : 'Spin for free') + (run.hot > 1 ? `. ${run.hot} wins in a row` : ''));
  const lh = C.lim.holds(run);
  if (performance.now() > quipT) $('#note').textContent = rn ? 'Free spin! A line calls that ultimate.' : B && need2 - run.rush <= 3 && !run.rushN ? `${plural(Math.max(1, Math.ceil(need2 - run.rush)), 'kill')} to a free Rush spin.` : broke ? (B ? `${plural(Math.max(1, Math.ceil(need2 - run.rush)), 'kill')} to a free Rush spin.` : 'Out of coins. Time to fight.') : !run.spins ? (B ? 'A line calls that ultimate.' : 'Match 3 in a line.') : lh ? `Hold ${run.held.length}/${lh}. ${plural(run.nudges, 'nudge')} left.` : `${plural(run.nudges, 'nudge')} left.`;
  const bot = $('#bottom'), key = B ? 'b' + S().set.speed + userPause : 'p';
  if (bot.dataset.k !== key) { bot.dataset.k = key; bot.innerHTML = B ? `<div class="fightbar"><button class="btn teal sm" data-b="speed" aria-label="Battle speed ${S().set.speed} times">${S().set.speed}x</button><button class="btn teal sm" data-b="hold" aria-label="${userPause ? 'Resume' : 'Pause'} the fight">${A.icon(userPause ? 'play' : 'pause', 20)}</button></div>` : `<button class="btn teal start" data-b="fight">Start wave</button>`; }
}
// Clunk talks now and then, in the line under the free summon.
let quipT = 0;
function quip(k, chance = 1) {
  if (!run || U.isOpen() || S().stats.spins < 6 || tip || Math.random() > chance || performance.now() < quipT) return; const q = MM.QUIPS[k];
  $('#note').innerHTML = `${A.img('pal', 'clunk', 34)}<span>${q[Math.random() * q.length | 0]}</span>`; A.paint($('#note')); quipT = performance.now() + 2600; clearTimeout(quip.h); quip.h = setTimeout(() => view === 'game' && run && drawControls(), 2650);
}
function drawHud() {
  const h = $('#hud'), tot = C.waves(run), w = run.phase === 'reward' ? run.wave - 1 || 1 : run.wave;
  if (!h.dataset.ok) { h.dataset.ok = 1; h.innerHTML = `<span class="wave" id="h-w"></span><span class="gap"></span><span class="stat hp" id="h-hp">${A.img('ui', 'heart', 26)}<span></span></span><span class="gap" style="max-width:8px"></span><span class="stat" id="h-c">${A.img('ui', 'coin', 26)}<span></span></span><span class="gap"></span><button class="ic" data-b="deck" aria-label="Deck and relics">${A.img('ui', 'deck', 36)}</button><button class="ic" data-b="pause" aria-label="Pause and settings">${A.icon('gear', 24)}</button>`; A.paint(h); }
  $('#h-w').textContent = 'Wave ' + w + (tot < 99 ? '/' + tot : '');
  for (const [id, v, lab] of [['#h-hp', run.hp, 'Barrier health'], ['#h-c', run.coins, 'Coins']]) { const e = $(id), s = e.lastElementChild; e.setAttribute('aria-label', lab + ' ' + v); if (s.textContent !== String(v)) { if (s.textContent) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } s.textContent = v; } }
}
// The next pair worth merging: a fresh hero, and the strongest one of the same class.
const feedables = () => { const out = []; for (const z of ['bench', 'board']) run[z].forEach((u, i) => { if (!u || FORMS[u.f].star !== 1 || u.xp) return; let best = null, bp = -1; for (const y of ['board', 'bench']) run[y].forEach((v, j) => { if (!v || v === u || !C.canMerge(v, u)) return; if (FORMS[v.f].star === 1 && !v.xp && (y === 'bench' && z === 'board' || (y === z && j > i))) return; const p = FORMS[v.f].star * 100 + v.lv * 10 + v.xp + (y === 'board') * .5; if (p > bp) { bp = p; best = { z: y, i: j }; } }); if (best) out.push([{ z, i }, best]); }); return out; };
function drawOver() {
  const e = $('#over'), o = run.order, f = C.kings(run), sworn = C.oaths(run); let h = '';
  drawMe(); drawPal();
  if (ui.sel) { e.innerHTML = ''; e.dataset.h = ''; return; }
  if (!B) { const p = BT.preview(run), ks = [...new Set(Object.keys(p))], big = ks.some(k => MONS[k.replace('*', '')].boss) ? 'Boss' : ks.some(k => k.endsWith('*')) ? 'Elite' : 'Next'; h += `<button class="chip mons" data-b="wave" aria-label="See the next wave"><b>${big}</b>${ks.sort((a, b) => (MONS[b.replace('*', '')].boss || 0) - (MONS[a.replace('*', '')].boss || 0)).slice(0, 5).map(k => A.img('mon', k.replace('*', ''), 32)).join('')}</button>`; }
  if (run.twist && !B) { const w = TWISTS[run.twist]; h += `<button class="chip twist" data-b="wave" aria-label="${w.name}. ${w.desc}">${A.icon(w.icon, 16)}<b>${w.name}</b></button>`; }
  if (o && !B) h += `<span class="chip ${o.done ? 'done' : ''}">${o.done ? A.icon('tick', 15) + 'Quest done' : `${o.text}${o.n > 1 ? ` <b>${Math.min(o.have, o.n)}/${o.n}</b>` : ''} <span class="row" style="gap:3px;color:var(--go)">${A.icon('coin', 14)}${o.hard ? 60 : 35}</span>`}</span>`;
  const fl = Object.keys(f).filter(k => f[k].tier); if (!B && (fl.length || sworn.length)) h += `<button class="chip" data-b="kings" aria-label="Kingdom bonuses">${fl.map(k => `<span class="row" style="gap:5px"><i class="kg" style="background:${KINGS[k].col}">${KINGS[k].zh}</i>${KINGS[k].name} ${f[k].n}</span>`).join('')}${sworn.length ? `<span class="row" style="gap:4px;color:var(--go2)">${A.icon('merge', 15)}${sworn.length === 1 ? sworn[0].name : sworn.length + ' oaths'}</span>` : ''}</button>`;
  if (feedables().length) h += `<button class="chip on" data-b="feedall">${A.icon('merge', 16)}Merge all doubles</button>`;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; A.paint(e); }
}
// Your portrait: level, experience and the Overdrive charge.
function drawMe() {
  const e = $('#me'), h = run.hunter, full = !!B && !ending && run.ult >= 100, k = 'you' + run.rank, u = Math.round(run.ult);
  if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = `<span class="ring"><span class="face">${A.img('hero', k, 116)}</span></span><b></b><span class="xp"><i></i></span><span class="n"></span>`; A.paint(e); }
  e.hidden = !!ui.sel && innerWidth >= 820; e.className = full ? 'full' : ''; e.style.setProperty('--u', u); e.querySelector('b').textContent = full ? 'Overdrive' : 'Lv ' + h.lv; e.querySelector('.xp i').style.width = h.xp / C.xpNeed(h.lv) * 100 + '%';
  const n = e.querySelector('.n'); n.hidden = !run.shades.length; n.textContent = run.shades.length;
  e.setAttribute('aria-label', full ? 'Use Overdrive' : `Your hunter, level ${h.lv}. Overdrive ${u}%. ${plural(run.shades.length, 'shade')}`);
}
function drawPal() {
  const e = $('#pal'), k = run.pal, full = !!B && !ending && run.pw >= 100; e.hidden = !k || !!ui.sel && innerWidth >= 820; if (!k) return;
  if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = `<span class="ring"><span class="face">${A.img('pal', k, 100)}</span></span><b></b>`; A.paint(e); }
  e.className = full ? 'full' : ''; e.style.setProperty('--u', Math.round(run.pw)); e.querySelector('b').textContent = full ? 'Use power' : MM.PALS[k].short; e.setAttribute('aria-label', full ? `Use ${MM.PALS[k].pow}` : `${MM.PALS[k].name}. Power ${Math.round(run.pw)}%`);
}
function partner() { if (B && !ending && !userPause && BT.partner(B)) { hideTip(['pal']); slow = .45; drain(); send(B.fx.splice(0)); drawPal(); refresh(); } else au.play('no'); }
function overdrive() { if (B && !ending && !userPause && BT.overdrive(B)) { hideTip(['ult']); slow = .35; drain(); send(B.fx.splice(0)); drawMe(); drawHud(); } else au.play('no'); }
function drawCard() {
  const e = $('#card'); let h = '';
  if (ui.sel && innerWidth >= 820) $('#toasts').replaceChildren();
  if (ui.sel) { const u = C.at(run, ui.sel); if (!u) { ui.sel = null; return drawCard(); }
    const F = FORMS[u.f], G = GENS[F.gen], s = C.stats(run, u, ui.sel.z === 'board' ? ui.sel.i : 4), nd = C.need(u), left = +(nd - u.xp).toFixed(1), l = B && B.units.find(x => x.id === u.id), nx = F.star > 2 ? (u.lv % 2 === 1 && u.pw.length < 4 ? 'a new power' : 'level ' + (u.lv + 1)) : `star ${F.star + 1}${F.star === 2 ? ' and a power' : ''}`;
    h = `<div class="info hero" style="--k:${RAR[G.rar].col}"><div class="art" style="background-image:url(${A.src('card-' + F.gen)});background-position:50% ${Math.round(A.FACE[F.gen][1] * 100 - 8)}%"></div><button class="ic x" data-b="unsel" aria-label="Close">${A.icon('close', 18)}</button>
      <div class="txt"><h3>${U.rar(G.rar)} ${F.name}</h3><div class="stars" role="img" aria-label="${F.star} of 3 stars">${'\u2605'.repeat(F.star)}${u.lv ? ` Lv ${u.lv}` : ''}</div><p>${F.desc}</p>
      <p class="ultl">${A.icon('bolt', 17)}<span><b>${G.ult.name}</b>${G.ult.desc}</span></p>
      <div class="tags"><span class="tag">Damage ${D.fmt(s.atk)}</span><span class="tag">Health ${D.fmt(s.maxHp)}</span>${l && !l.dead ? `<span class="tag">Energy ${Math.floor(l.en / 10) * 10}%</span>` : ''}</div>
      <div class="row mrg"><div style="flex:1">${left} more for ${nx}<div class="bar" style="margin-top:3px"><i style="width:${Math.min(100, u.xp / nd * 100)}%"></i></div></div><button class="ic" data-b="mergehelp" aria-label="How merging works">${A.icon('help', 22)}</button><button class="btn sm" data-b="sell">Sell ${C.sellValue(u)}</button></div>
      ${u.pw.length ? `<div class="pws">${u.pw.map((k, i) => `<div style="--p:${POWERS[k].col}"><span><b>${POWERS[k].name}</b>${POWERS[k].desc}</span><button class="btn sm" data-b="repow" data-i="${i}" ${run.coins < C.rerollCost(run) ? 'disabled' : ''} aria-label="Reroll ${POWERS[k].name} for ${C.rerollCost(run)} coins">${A.icon('redo', 16)}${C.rerollCost(run)}</button></div>`).join('')}</div>` : ''}
      </div></div>`; }
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; A.paint(e); }
}
// ---------- big pictures ----------
// The strongest moments fill the screen for about a second, and the fight waits for them. Tapping skips one.
let cutEnd = 0, cutFree = 0, stripFree = 0, held = [];
const cutEl = $('#cut');
function bigCut(o) {
  const full = o.full, ms = (full ? 1250 : 820) * [1, 1, .75, .6][S().set.speed], a = o.gen && A.FACE[o.gen];
  cutEl.className = ''; void cutEl.offsetWidth; cutEl.style.setProperty('--d', ms + 'ms'); cutEl.style.setProperty('--k', o.col);
  cutEl.innerHTML = `<div class="veil"></div><div class="band"><div class="pic" style="background-image:url(${A.src(o.gen ? 'card-' + o.gen : o.pic)});${a ? `--fx:${Math.round(a[0] * 100)}%;--fy:${Math.round(a[1] * 100)}%` : ''}"></div><div class="streak"></div></div>${o.zh ? `<div class="zh">${o.zh}</div>` : ''}<div class="nm"><small>${o.small || ''}</small><b>${o.name}</b></div><div class="flash"></div>`;
  cutEl.className = 'on ' + (full ? 'full' : 'half') + (o.cls ? ' ' + o.cls : ''); cutEnd = performance.now() + ms * .8; clearTimeout(bigCut.h); bigCut.h = setTimeout(() => { cutEl.className = ''; cutEl.innerHTML = ''; }, ms);
}
const skipCut = () => { if (performance.now() < cutEnd) { cutEnd = 0; clearTimeout(bigCut.h); cutEl.className = ''; cutEl.innerHTML = ''; } };
addEventListener('pointerdown', skipCut, true);
function ultCut(f) {
  const G = GENS[f.g], t = performance.now(), top = G.rar === 'UR' || G.rar === 'SSR', gap = f.by === 'tap' ? 2500 : 6500;
  if (S().set.cuts && !calm() && t > cutFree && !U.isOpen()) { cutFree = t + gap; bigCut({ gen: f.g, zh: G.zh, small: G.name, name: G.ult.name, col: RAR[G.rar].col, full: top }); au.play(top ? 'fuse' : 'great'); return true; }
  if (t > stripFree) { stripFree = t + 900; D.strip(f.g, G.ult.name, G.name); } else D.text(f.x, f.y - 70, G.ult.name, RAR[G.rar].col, 17, 1.1); return false;
}
// Sends effects to the screen. What belongs to a big picture waits until it has gone by.
function send(list) { for (const f of list) { if (held.length || performance.now() < cutEnd) { held.push(f); continue; } if (f.t === 'cut' && ultCut(f)) { held.push({ ...f, shown: 1 }); continue; } fx1(f); } }
function fx1(f) { D.fx(f); if (f.t === 'die' && f.r > 30) slow = .55; if (f.t === 'cut') { slow = Math.max(slow, .16); if (tip?.id === 'glow') hideTip(['glow']); } }
function flush() { const l = held; held = []; if (l[0]?.shown) fx1(l.shift()); send(l); }

function refresh() { if (view !== 'game' || !run) return; if (!spinning) { drawMachine(); } drawControls(); drawHud(); drawCard(); drawOver(); tips(); }

// ---------- events from the rules ----------
function grant(id) { const s = S(); if (s.ach[id]) return; const a = ACH.find(x => x.id === id); s.ach[id] = 1; s.gems += a.s; news.push(['cup', a.name, `${a.desc}. +${plural(a.s, 'crystal')}.`]); au.play('ach'); U.toast(`<b>${a.name}</b>${a.desc}. +${a.s} crystals`, 'gold', 3200); }
// What owning more heroes is worth.
// It runs when a summon has been shown, or when a run ends.
function collect() { const g = S().gen, n = Object.keys(g).length; if (n >= 12) grant('col12'); if (n >= 24) grant('col24'); if (Object.keys(g).some(x => GENS[x].rar === 'UR')) grant('ur1'); if (Object.values(g).some(x => x > MM.PLUS)) grant('plus5'); }
let news = [];
const EV = { line: 'line1', multi2: 'double', multi3: 'feast', multi5: 'five', star2: 'star2', star3: 'star3', oath: 'oath1', legend: 'legend', lv5: 'lv5', bond4: 'bond4', clean5: 'clean5', rich: 'rich', shade: 'shade1', shadeboss: 'shadeboss', shades4: 'shades4', hot6: 'hot6', pal: 'pal1', cast: 'cast1', cast3: 'cast3', chain: 'chain', duo: 'duo1', wonder: 'wonder', power3: 'power3' };
function drain() {
  const s = S();
  for (const e of run.ev.splice(0)) {
    if (EV[e.ev]) grant(EV[e.ev]);
    for (const q of SV.quest(e.ev, e.n)) { s.gems += q.s; s.scr++; au.play('ach'); U.toast(`<b>Daily quest complete</b>${q.text}. +${q.s} crystals, +1 scroll`, 'gold', 3200); news.push(['cal', 'Daily quest complete', `${q.text}. +${q.s} crystals and 1 scroll.`]); }
    if (e.ev === 'level') { if (e.data >= 10) grant('hunter10'); if (e.data >= 20) grant('hunter20'); }
    if (e.ev === 'line') s.stats.lines += e.n; if (e.ev === 'kill') s.stats.kills += e.n;
    if (e.ev === 'order') { s.stats.orders++; au.play('ach'); U.toast(`<b>Quest complete</b>${e.data.text}. +${e.data.hard ? 60 : 35} coins`); if (s.stats.orders >= 20) grant('orders20'); }
    if (e.ev === 'giftfull') au.play('gift');
    if (e.ev === 'rush') { au.play('rush'); $('#spin').classList.remove('ping'); void $('#spin').offsetWidth; $('#spin').classList.add('ping'); }
    if (e.ev === 'power') { const { id, k } = e.data; D.roll(id, k, () => U.toast(`<b>${POWERS[k].name}</b>${POWERS[k].desc}`, 'gold', 2800)); }
    if (e.ev === 'star3') { const u = [...run.board, ...run.bench].find(x => x?.id === e.data), G = u && GENS[FORMS[u.f].gen]; if (G && S().set.cuts && !calm()) { bigCut({ gen: G.id, zh: G.zh, small: '3 stars', name: G.name, col: RAR[G.rar].col, full: true }); cutFree = performance.now() + 4000; } }
    if (e.ev === 'oath') { const o = OATHS.find(x => x.id === e.data); au.play('fuse'); D.confetti(60); setTimeout(() => D.banner(o.name, o.text, 1), 350); U.toast(`<div class="sworn">${o.who.map(g => A.img('face', g, 54)).join('')}</div><b>${o.name}</b>${o.text}`, 'gold', 3600); A.paint($('#toasts')); }
    if (e.ev === 'duo') { const d = DUOS.find(x => x.id === e.data); au.play('fuse'); D.confetti(50); setTimeout(() => D.banner(d.name, d.desc, 1), 500); U.toast(`<b>Pair complete: ${d.name}</b>${d.desc}`, 'gold', 3600); }
  }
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
  const old = [...run.grid], om = [...run.mk]; const r = C.spin(run); if (!r) { au.play('no'); return; }
  hideTip(['spin', 'hold', 'nudge', 'rush']); S().stats.spins++; au.play('lever');
  for (const p of r.placed) if (p.at) D.hide.set(p.u.id, 1);
  const g = [...run.grid], me = spinning = { skip: [], done: false }; $('#spin').classList.add('dn'); setTimeout(() => $('#spin').classList.remove('dn'), 110);
  clearLines(); drawMachine(old, om); drawControls(); drawHud(); cells.forEach((e, i) => e.classList.toggle('held', r.held.includes(i)));
  if (!calm()) {
    // The last reel slows down when a line can still land on it.
    const hot = C.lines(run).slice(0, 8).some(l => { const [a, b, c] = l; if (c % 3 !== 2 || a % 3 !== 0 || g[a] === 'curse' || g[b] === 'curse') return false; return g[a] === g[b] || g[a] === 'wild' || g[b] === 'wild'; });
    const t = B ? [260, 370, hot ? 720 : 480] : [360, 520, hot ? 1120 : 690];
    const ticks = setInterval(() => au.play('tickr'), 60); if (hot) setTimeout(() => { if (spinning === me && !me.done) { cols[2].classList.add('hot'); au.play('hot'); } }, t[1]);
    await Promise.all([0, 1, 2].map(async k => { const pick = i => [0, 1, 2].map(r => i[r * 3 + k]); await reelTo(k, pick(old), pick(g), t[k], Array.from({ length: 4 + k * 3 }, () => SYMS[Math.random() * 7 | 0]), me.skip); au.play('stop', k); }));
    me.done = true; clearInterval(ticks); cols[2].classList.remove('hot');
  } else await wait(90);
  finishSpin(r, g);
}
async function doNudge(k) {
  if (spinning || U.isOpen() || view !== 'game') return;
  const old = [...run.grid], om = [...run.mk], r = C.nudge(run, k); if (!r) { au.play('no'); return; }
  hideTip(['nudge']); for (const p of r.placed) if (p.at) D.hide.set(p.u.id, 1);
  au.play('lever'); const me = spinning = { skip: [] }, g = [...run.grid]; clearLines(); drawMachine(old, om); drawHud();
  if (!calm()) await reelTo(k, [0, 1, 2].map(r => old[r * 3 + k]), [g[k]], 190, [], me.skip); [0, 1, 2].forEach(r => put(cells[r * 3 + k], g[r * 3 + k])); au.play('stop', k);
  finishSpin(r, g);
}
const V0 = () => Math.max(D.V.top + 130, 150);
const WORDS = ['', '', 'Double summon', 'Triple summon', 'Quad summon', 'Gate break', 'Gate break', 'Gate break', 'Gate break'];
function finishSpin(r, g) {
  spinning = null; const n = r.lines.length;
  if (view !== 'game') return;
  // In a fight every line also calls the ultimate of its hero.
  const hit = B && !ending ? BT.cast(B, r) : 0; if (B) send(B.fx.splice(0));
  if (n) {
    showLines(r.lines); au.play('win', n + Math.min(3, Math.max(0, r.hot - 1))); if (r.hot > 1) D.text(200, V0(), r.free ? `${r.hot} in a row! Next spin free` : `${r.hot} in a row`, '#ffb52e', 19, 1.3); quip(r.lines.some(l => l.sym === 'legend') ? 'legend' : n > 2 ? 'big' : r.hot > 3 ? 'hot' : 'win', n > 2 ? 1 : .22); D.jolt(n * 2.2); if (n > 1) D.banner(WORDS[n], hit ? 'Every ultimate hits harder' : n >= 3 ? 'Every hero arrives with 2 stars' : '+' + 6 * (n - 1) + ' coins', n >= 3); if (hit > 1) slow = .4; if (n >= 3) D.confetti(30 * n);
    if (r.marks.length) { const ks = [...new Set(r.marks.map(m => m[1]))]; U.toast(ks.length > 1 ? `<b>${ks.length} marks paid out</b>${ks.map(k => MARKS[k].name).join(', ')}` : `<b>${MARKS[ks[0]].name} rune</b>${MARKS[ks[0]].desc[0].toUpperCase() + MARKS[ks[0]].desc.slice(1)}`, 'gold', 2400); au.play('great'); }
    if (r.coins && r.lines.some(l => l.sym === 'coin')) { au.play('coin'); U.toast(`<b>+${r.coins} coins</b>`); }
    let sold = 0;
    r.placed.forEach((p, i) => { if (p.sold) { sold += p.sold; return; } const l = r.lines[Math.min(i, n - 1)], from = centre(cells[l.cells[1]]); D.fly(p.u, from, p.at, .22 + i * .14, (x, y) => { D.landed(x, y, FORMS[p.u.f].star); au.play('land'); const G = GENS[FORMS[p.u.f].gen]; if (run.team[G.fam] !== G.id) { D.confetti(60); au.play('fuse'); if (!calm() && S().set.cuts && !B) bigCut({ gen: G.id, zh: G.zh, small: 'A guest answers', name: G.name, col: RAR[G.rar].col, full: true }); else D.strip(G.id, G.name, 'A guest answers'); } }); });
    if (sold) U.toast(`No room. Sold the extra for ${sold} coins`);
  } else if (r.col == null) { au.play('dry'); quip(run.coins < C.lim.spin(run) ? 'broke' : 'dry', .25); }
  act();
}
function showLines(ls) {
  const R = lines.getBoundingClientRect(); lines.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`);
  const pt = i => { const b = cells[i].getBoundingClientRect(); return [b.left - R.left + b.width / 2, b.top - R.top + b.height / 2]; };
  lines.innerHTML = ls.map(l => { const d = 'M' + l.cells.map(pt).join('L'); return `<path class="u" d="${d}"/><path d="${d}"/>`; }).join('');
  clearTimeout(showLines.t); showLines.t = setTimeout(clearLines, 1100); setTimeout(() => ls.forEach(l => l.cells.forEach(i => cells[i].classList.add('win'))), 0);
}
function clearLines() { lines.innerHTML = ''; cells.forEach(e => e.classList.remove('win')); }

// ---------- moving heroes ----------
function arriveFx(res, from) { if (!res) return; if (res.sold) { U.toast(`No room. Sold it for ${res.sold} coins`); return; } D.fly(res.u, from, res.at, 0, (x, y) => { D.landed(x, y, FORMS[res.u.f].star); au.play('land'); }); }
// One rule in a fight: what glows can be tapped.
function release1(p) {
  const u = B && !ending && !userPause && p?.z === 'board' && run.board[p.i]; if (!u) return false;
  if (!BT.unleash(B, u.id)) return false; ui.sel = null; hideTip(['glow']); drain(); send(B.fx.splice(0)); refresh(); return true;
}
function tap(p) {
  if (release1(p)) return;
  if (ui.sel) { const s = ui.sel; if (same(s, p) || !p) { ui.sel = null; refresh(); return; } if (C.at(run, s) && drop(s, p)) return; }
  const u = p && C.at(run, p); ui.sel = u ? p : null; if (u) au.play('tap'); refresh();
}
// Dropping a hero on its own class merges, on another class swaps.
function drop(a, b) {
  const x = C.at(run, a), y = C.at(run, b); ui.sel = null; hideTip(['feed', 'move']);
  if (!x || same(a, b)) return false;
  if (y && C.canMerge(y, x)) { doFeed(a, b); return true; }
  if (C.move(run, a, b)) { au.play('land'); act(); } else { au.play('no'); U.toast(`You can field ${C.lim.hands(run)} heroes. Swap one, or merge it.`); refresh(); } return true;
}
function doFeed(a, b, quiet) {
  const lv0 = C.at(run, b).lv, r = C.feed(run, a, b); if (!r) return; const [x, y] = D.slotXY(b), u = r.eater, st = FORMS[u.f].star;
  if (r.up) { au.play('up'); D.glow(x, y); } else { au.play('feed'); D.landed(x, y, 1); }
  // Every merge says how it went: plain, great, perfect or a wonder.
  if (r.luck) { au.play(r.luck); D.glow(x, y, { great: '#9be08c', perfect: '#ffce4a', wonder: '#ff8fb0' }[r.luck]); D.jolt(r.luck === 'wonder' ? 10 : r.luck === 'perfect' ? 5 : 2); D.text(x, y - 104, { great: 'Great! Counts double', perfect: st > 2 ? 'Perfect! Full level' : 'Perfect! Full star', wonder: 'Wonder!' }[r.luck], { great: '#a9e8a0', perfect: '#ffce4a', wonder: '#ff8fb0' }[r.luck], r.luck === 'great' ? 18 : 23, 1.6); if (r.luck === 'wonder') { D.confetti(80); D.banner('Wonder merge', 'A full star and a new power', 1); } }
  const lvUp = !r.up && u.lv > lv0; D.text(x, y - 78, r.up ? `${st} stars!` : lvUp ? `Level ${u.lv}! Stronger by ${13 * (u.lv - lv0)}%` : `${+u.xp.toFixed(1)} of ${C.need(u)}`, r.up || lvUp ? '#ffce4a' : '#a9e8a0', r.up || lvUp ? 20 : 17, 1.2);
  if (!quiet) act(); return r;
}
function feedAll() { let n = 0, f; hideTip(['feed']); while ((f = feedables()).length && n++ < 20) if (!doFeed(f[0][0], f[0][1], 1)) break; act(); }

const cv = $('#cv'); D.attach(cv); let down = null;
cv.addEventListener('pointerdown', e => { if (U.isOpen() || !run || e.button) return; const [x, y] = D.toField(e.clientX, e.clientY), p = D.hit(x, y); down = { p, x: e.clientX, y: e.clientY, id: e.pointerId }; ui.kbd = null; try { cv.setPointerCapture(e.pointerId); } catch { /* fine without */ } });
cv.addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id) return; const [x, y] = D.toField(e.clientX, e.clientY); if (!ui.drag && down.p && C.at(run, down.p) && !D.hide.has(C.at(run, down.p).id) && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { ui.drag = { p: down.p, x, y }; ui.sel = null; drawCard(); drawOver(); } if (ui.drag) { ui.drag.x = x; ui.drag.y = y; ui.over = D.hit(x, y); } });
const release = (e, ok) => { if (!down || e.pointerId !== down.id) return; const d = ui.drag, p = down.p; down = null; ui.drag = null; const o = ui.over; ui.over = null; if (!ok) return refresh(); if (d) { if (o && !same(o, d.p)) drop(d.p, o); else refresh(); } else tap(p); };
cv.addEventListener('pointerup', e => release(e, true)); cv.addEventListener('pointercancel', e => release(e, false));
// The field can be played from the keyboard too: arrows move, Enter picks up and drops.
cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Heroes on the field. Use the arrow keys to move and Enter to pick up or drop.');
cv.addEventListener('blur', () => { ui.kbd = null; });
cv.addEventListener('keydown', e => { const k = ui.kbd || { z: 'board', i: 0 }; let { z, i } = k; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(k); return; } const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key]; if (!m) return; e.preventDefault(); if (z === 'board') { if (Math.abs(m) === 1) i = (i & 4) + ((i & 3) + m + 4) % 4; else if (i + m > 7) { z = 'bench'; i -= 4; } else i = Math.max(i & 3, i + m); } else if (Math.abs(m) === 1) i = (i + m + 5) % 5; else if (m < 0) { z = 'board'; i = 4 + Math.min(3, i); } ui.kbd = { z, i }; const u = C.at(run, ui.kbd); $('#card').setAttribute('aria-label', u ? FORMS[u.f].name : 'Empty place'); });

// ---------- battle ----------
function fight() {
  if (B || spinning || run.phase !== 'prep' || U.isOpen()) return;
  if (!C.fielded(run) && run.bench.some(Boolean)) { U.toast('Drag a hero from the bench onto the field first'); au.play('no'); return; }
  if (!C.fielded(run)) { U.toast(C.giftReady(run) ? 'Take your free hero first' : 'You need a hero on the field'); au.play('no'); return; }
  const story = !run.daily && !run.endless, last = C.waveKind(run) === 'boss' && run.wave === C.waves(run), id = `g${run.stage}_boss`;
  if (story && last && !S().scenes[id]) return U.story(id, () => { refresh(); fight(); });
  hideTip(); ui.sel = null; held = []; save(); acc = 0; userPause = false; ending = false; for (const k in BT.preview(run)) S().mons[k.replace('*', '')] = 1;
  B = BT.start(run); foe = { hp: B.hpK, dmg: B.dmgK }; const k = C.waveKind(run); au.play('start'); au.mode(k === 'boss' ? 'boss' : 'fight'); D.banner('Wave ' + run.wave, k === 'elite' ? 'An elite leads this wave' : k === 'boss' ? 'The boss is awake' : run.twist ? `${TWISTS[run.twist].name}: ${TWISTS[run.twist].desc}` : run.door === 'hollow' ? 'The Hollow is wide open' : ''); if (k === 'boss') { quip('boss'); const m = Object.keys(BT.preview(run)).find(x => MONS[x]?.boss); if (m && S().set.cuts && !calm()) { bigCut({ pic: m, small: 'Boss', name: MONS[m].name, col: '#ff4d5e', full: true, cls: 'boss' }); cutFree = performance.now() + 4000; } } run.stats.maxField = Math.max(run.stats.maxField, C.fielded(run)); refresh();
}
function endFight() {
  const b = B; ending = true; flush();
  if (b.done.win) { au.play('clear'); D.banner(b.done.lost ? 'Wave cleared' : 'Flawless', b.done.lost ? '' : 'No damage to the barrier'); if (C.waveKind(run) === 'boss') D.confetti(90); } else au.play('lose');
  setTimeout(() => { if (B !== b) return; B = null; ending = false; held = []; ui.sel = ui.drag = null; au.mode('calm'); C.endWave(run, b.done); drain(); if (run.phase === 'over') return finish(); save(); refresh(); const later = () => { if (spinning) return setTimeout(later, 120); if (view === 'game' && run.phase === 'reward' && !U.isOpen()) next(); }; later(); }, 1150);
}
function finish() {
  const s = S(), o = run.over, k = run.stage + '-' + run.diff; let best = false; const had = { ...s.clears };
  const k0 = SV.known(); s.stats.runs++; let gain = o.gems, scr = o.scrolls; for (const id of NEWR.slice(k0, SV.known())) news.push(['star', `New relic: ${RELICS[id].name}`, `${RELICS[id].desc} It can turn up from your next run.`]);
  if (run.daily) { const d = s.daily[run.date] || { score: 0, win: false }; if (!s.daily[run.date]) gain += 10; if (o.score > d.score) best = true; s.daily[run.date] = { score: Math.max(d.score, o.score), win: d.win || o.win }; if (o.win) grant('daily'); }
  else if (run.endless) { if (o.waves > (s.end[run.stage] || 0)) { best = true; s.end[run.stage] = o.waves; } if (run.wave >= 20) grant('endless20'); if (run.wave >= 40) grant('endless40'); }
  else { if (o.score > (s.best[k] || 0)) { best = true; s.best[k] = o.score; } }
  if (o.win) { s.stats.wins++; if (run.hp <= 3) grant('close'); if (run.stats.maxField <= 4) grant('small');
    if (!run.daily) { if (!had[k]) { gain += 10 + run.stage * 3 + run.diff * 5; scr += 5; s.clears[k] = 1; if (run.diff === 0 && STAGES[run.stage + 1] && !(MM.DEMO && run.stage)) news.push(['play', STAGES[run.stage + 1].name + ' is open', STAGES[run.stage + 1].rule]); if (run.diff < 2) news.push(['cup', MM.DIFFS[run.diff + 1].name + ' unlocked', `A longer raid in ${STAGES[run.stage].name}.`]); if (run.diff === 0) news.push(['redo', 'Endless unlocked', `See how long you last in ${STAGES[run.stage].name}.`]); s.last = { ...s.last, stage: run.diff === 0 && STAGES[run.stage + 1] ? run.stage + 1 : run.stage, diff: 0 }; }
      if (run.depth > s.depth) { s.depth = run.depth; gain += 10 + run.depth * 2; news.push(['down', DEPTHS[run.depth] ? `Depth ${run.depth + 1} is open` : 'You reached the bottom', DEPTHS[run.depth] ? DEPTHS[run.depth].desc : 'There is nothing below Depth 10.']); if (s.depth >= 1) grant('depth1'); if (s.depth >= 5) grant('depth5'); if (s.depth >= 10) grant('depth10'); }
      if (run.diff === 1 && !Object.keys(had).some(c => c.endsWith('-1'))) news.push(['down', 'The Depths are open', 'Choose a depth when you start a Raid or a Nightmare. Every step adds a rule and pays more.']);
      grant('clear' + run.stage); if (run.diff === 1) grant('normal'); if (run.diff === 2) grant('hard'); if (STAGES.every((_, i) => s.clears[i + '-2'])) grant('hardall'); } }
  if (run.pal) { const due = SV.talksDue(run.pal); s.pals[run.pal] = (s.pals[run.pal] || 0) + Math.floor(o.waves / 2) + (o.win ? 3 : 0); if (SV.talksDue(run.pal) > due) news.push(['heart', `${MM.PALS[run.pal].short} wants to talk`, 'Open Crew from the main menu.']); }
  for (const k of Object.keys(MM.PALS)) if (MM.PALS[k].from === run.stage && run.stage < 5 && o.win && !run.daily && gain && !Object.keys(had).some(c => c[0] === String(run.stage))) news.push(['heart', `${MM.PALS[k].name} can join you`, `${MM.PALS[k].job}. ${MM.PALS[k].pas}.`]);
  if (MM.DEMO && o.win && run.stage === 1 && !run.daily) news.push(['map', 'That was the end of the demo', 'Four more gates wait in the full game. Copy your save code from Settings to carry everything over.']);
  // The first run ends with enough scrolls for ten summons.
  if (s.stats.runs === 1) { scr = Math.max(10, scr); s.gift = 1; }
  s.gems += gain; s.scr += scr; s.run = null; SV.persist(); const n = [...news.filter(x => x[0] === 'heart' || x[0] === 'map'), ...news.filter(x => x[0] !== 'heart' && x[0] !== 'map')]; news = []; const rk = SV.rank(); if (rk > s.rk) { n.unshift(['up', `Hunter rank ${MM.RANKS[rk]}`, `You now deal ${rk * 6}% more damage in every run.`]); s.rk = rk; SV.persist(); au.play('rank'); } if (o.win) { D.confetti(140); au.play('fuse'); }
  drawHud(); const r = run, show = () => { if (o.win) au.play('fuse'); U.over(r, { best, gems: gain, scr, news: n }); }; o.win && !r.daily && !r.endless ? U.story(`g${r.stage}_win`, show) : show();
}
function loop(ts) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (view !== 'game' || !run) return; clock += dt;
  if (held.length && ts >= cutEnd) flush();
  if (B && !ending && !U.isOpen() && !userPause && !held.length && ts >= cutEnd && !document.hidden) {
    const sp = S().set.speed * (slow > 0 ? .22 : 1); if (slow > 0) slow -= dt; acc += dt * sp; const c0 = run.coins, h0 = run.hp;
    while (acc >= BT.DT && !B.done) { acc -= BT.DT; BT.step(B); if (B.fx.length) { send(B.fx.splice(0)); if (held.length) { acc = 0; break; } } }
    if (run.ev.length) drain(); const mk = run.hunter.lv * 1e6 + run.hunter.xp * 1e3 + Math.round(run.ult); const pk = Math.round(run.pw); if (pk !== loop.p) { const was = loop.p; loop.p = pk; drawPal(); if (pk >= 100 && was < 100) { au.play('hot'); tips(); } } if (mk !== loop.m) { const was = loop.u; loop.m = mk; loop.u = run.ult >= 100; drawMe(); if (loop.u && !was) { au.play('hot'); tips(); } } if (run.coins !== c0 || run.hp !== h0) { drawHud(); drawControls(); } const rk = run.rush + run.rushN * 100; if (rk !== loop.r) { loop.r = rk; if (!spinning) drawControls(); tips(); } if (run.order && run.order.have !== loop.h) { loop.h = run.order.have; drawOver(); } if (B.done) endFight(); else if (!S().tips.glow && B.units.some(u => !u.dead && u.en >= 100)) tips();
  }
  D.calm = calm(); D.frame(run, B, ui, dt, clock);
}

// ---------- tips: one at a time, each shown once ----------
const TIPS = [
  { id: 'glow', when: () => !!B && B.units.some(u => !u.dead && u.en >= 100), at: () => { const u = B.units.find(u => !u.dead && u.en >= 100); return D.toPage(u.x, u.y - 96); }, text: 'A glowing hero is full of energy. Tap it for its ultimate. Anything that glows in a fight can be tapped.' },
  { id: 'pal', when: () => !!B && run.pal && run.pw >= 100, at: () => $('#pal'), text: 'Your partner is ready. Tap their portrait to use their power.' },
  { id: 'gift', when: () => !B && C.giftReady(run) && run.wave === 1 && C.fielded(run) < 2, at: () => $('#gift'), get text() { return `${GENS[FORMS[C.units(run)[0]?.f]?.gen]?.name || 'Your leader'} is ready. Your next hero is free too. Tap here and pick one.`; } },
  { id: 'spin', when: () => !B && run.spins === 0 && !C.giftReady(run) && C.fielded(run), at: () => $('#spin'), text: 'Now spin. Three equal faces in a row, column or diagonal call that hero.' },
  { id: 'hold', when: () => run.spins > 0 && C.lim.holds(run) && mach.querySelector('.pair') && C.canSpin(run), at: () => mach.querySelector('.pair'), text: 'So close. Tap a rune to hold it, then spin again.' },
  { id: 'nudge', when: () => run.spins > 1 && run.nudges > 0, at: () => peeks[1], text: 'This row shows what comes next. Tap one to pull that reel down a step.' },
  { id: 'feed', when: () => feedables().length > 0, at: () => { const p = feedables()[0][0]; return [...D.toPage(D.slotXY(p)[0], D.slotXY(p)[1] - 84)]; }, text: 'The same hero twice. Drag one onto the other to merge. Two merges make a star, and some merges turn out lucky.' },
  { id: 'rush', when: () => !!B && run.rushN > 0, at: () => $('#spin'), text: 'Your kills earned a free Rush spin. A line in a fight calls that hero\'s ultimate at once, so spin now.' },
  { id: 'twist', when: () => !B && !!run.twist && !!$('#over .twist'), at: () => $('#over .twist'), text: 'This wave has a twist. Tap here to see what changes, then plan for it.' },
  { id: 'marks', when: () => !!mach.querySelector('.cell .mk'), at: () => mach.querySelector('.cell .mk').parentElement, text: 'A marked rune. It pays a bonus when it is part of a winning line.' },
  { id: 'fight', when: () => !B && (run.spins > 2 || !C.canSpin(run)) && C.fielded(run), at: () => mach.querySelector('.start'), text: 'Ready when you are. You can keep spinning while monsters attack.' },
  { id: 'ult', when: () => !!B && run.ult >= 100, at: () => $('#me'), text: 'Overdrive is ready. Tap your portrait to strike every monster at once.' },
];
let tip = null;
function tips() {
  // Step aside while a hero is selected; the tip comes back afterwards.
  if (tip && ui.sel) { tip = null; $('#tip').hidden = true; if (B) { userPause = false; drawControls(); } }
  if (tip || spinning || U.isOpen() || ui.sel || performance.now() < cutEnd || view !== 'game' || run.phase === 'reward' || D.hide.size && !B) { if (!tip && D.hide.size && !U.isOpen()) { clearTimeout(tips.h); tips.h = setTimeout(tips, 700); } return; }
  const t = TIPS.find(t => !S().tips[t.id] && t.when()); if (!t || (B && !['nudge', 'feed', 'glow', 'ult', 'pal', 'rush'].includes(t.id))) return; const a = t.at(); if (!a) return;
  tip = t; if (B) userPause = true; const e = $('#tip'); e.innerHTML = `${t.text}<br><button class="btn">Got it</button>`; $('#toasts').replaceChildren(); e.hidden = false; placeTip(a); drawControls();
}
function placeTip(a) {
  const e = $('#tip'), r = Array.isArray(a) ? { left: a[0], right: a[0], top: a[1], bottom: a[1] + 90 } : a.getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, (r.left + r.right) / 2 - w / 2)), above = r.top - h - 14 > 6;
  e.style.left = x + 'px'; e.style.top = (above ? r.top - h - 14 : Math.min(innerHeight - h - 8, r.bottom + 14)) + 'px'; e.className = above ? '' : 'below'; e.style.setProperty('--ax', Math.max(20, Math.min(w - 20, (r.left + r.right) / 2 - x)) + 'px');
}
function hideTip(ids) { if (ids) for (const i of ids) if (run && !S().tips[i] && (tip?.id === i || i !== 'hold' && i !== 'nudge' && i !== 'rush')) S().tips[i] = 1; if (tip && (!ids || ids.includes(tip.id))) { S().tips[tip.id] = 1; tip = null; $('#tip').hidden = true; if (B) { userPause = false; drawControls(); } } }
$('#tip').addEventListener('click', e => { if (e.target.closest('.btn')) { au.play('tap'); hideTip(); SV.persist(); setTimeout(tips, 500); } });

// ---------- screens ----------
function home() {
  const other = SV.takeWaiting(); if (other) { SV.S = other; SV.store(); app.settings(); U.toast('Progress from your other device is loaded'); }
  view = 'home'; B = null; run = null; ui.sel = ui.drag = null; held = []; skipCut(); D.clear(); $('#tip').hidden = true; tip = null; $('#game').hidden = true; $('#home').hidden = false; au.mode('calm');
  const s = S(), r = s.run, buy = UPS.filter(u => (s.ups[u.id] || 0) < u.max && s.gems >= u.cost[s.ups[u.id] || 0]).length, daily = !s.daily[SV.day()] && s.stats.runs > 0;
  const dot = (n, what) => n ? `<span class="dot" aria-label="${n} ${what}">${n}</span>` : '', t = (k, n, d) => `<button class="btn tile" data-m="${k}">${A.img('ui', k, 40)}${n}${d || ''}</button>`, rk = SV.rank();
  $('#menu').innerHTML = `<div class="hcard">${U.badge(rk)}<div><h3>Rank ${MM.RANKS[rk]} hunter</h3><div class="bar" role="img" aria-label="${Math.round(U.rankK() * 100)}% to the next rank"><i style="width:${U.rankK() * 100}%"></i></div></div><span class="purse"><span aria-label="${s.scr} scrolls">${A.img('ui', 'scroll', 26)}${s.scr.toLocaleString('en')}</span><span aria-label="${s.gems} crystals">${A.img('ui', 'gem', 24)}${s.gems.toLocaleString('en')}</span></span></div>
    <button class="btn go big ${r ? 'two' : ''}" data-m="${r ? 'resume' : 'play'}">${r ? `Continue, wave ${r.wave}` : 'Play'}</button>${r ? '<button class="btn again" data-m="play">New run</button>' : ''}
    <button class="btn half violet" data-m="summon">${A.img('ui', 'scroll', 40)}Summon${dot(s.scr, 'scrolls')}</button><button class="btn half teal" data-m="heroes">${A.img('ui', 'heroes', 40)}Heroes${dot(Object.keys(s.news).length, 'new heroes')}</button>
    ${t('daily', 'Daily', daily ? '<span class="dot" aria-label="Today is open">!</span>' : '')}${t('crew', 'Crew', dot(Object.keys(MM.PALS).reduce((a, k) => a + SV.talksDue(k), 0), 'new talks'))}${t('ups', 'Stats', dot(buy, 'you can buy'))}${t('book', 'Codex')}${t('awards', 'Awards')}`; A.paint($('#menu')); $('#home .title p').textContent = MM.DEMO ? 'Free demo: the first two gates' : 'Spin. Summon. Let the legends loose.';
  poster();
}
function poster() {
  // Your strongest hero leads the front page, with the next best beside it.
  const s = S(), best = [...s.team].sort((a, b) => SV.might(b) - SV.might(a)), lead = SV.leader(), new_ = !s.first, list = new_ ? ['guanyu', 'zhaoyun', 'lubu', 'diaochan', 'sunshangxiang'] : [lead, ...best.filter(g => g !== lead)];
  D.poster($('#poster'), STAGES[s.last.stage], [list[3], list[1], list[0], list[2], list[4]], [$('.title').getBoundingClientRect().bottom + 6, $('#menu').getBoundingClientRect().top - 6]);
}
const MENU = { play: () => { const first = done => S().first ? done() : U.first(done); !S().stats.runs && !S().run ? U.story('intro', () => first(() => app.begin({ stage: 0, diff: 0, pal: null, ups: S().ups }))) : first(() => U.setup()); }, summon: () => U.summon(), heroes: () => U.heroes(), resume: () => { const r = SV.cleanRun(S().run); if (!r) { S().run = null; U.toast('That run could not be opened, so it was closed'); return home(); } show(r); }, daily: () => U.daily(), ups: () => U.upgrades(), crew: () => U.crew(), book: () => U.book(), awards: () => U.awards(), settings: () => U.settings(), help: () => U.help() };
$('#gear').innerHTML = A.icon('gear', 26);
// The painted title. The plain word stays until it has loaded.
{ const i = new Image(); i.alt = 'Gatespin'; i.onload = () => { A.word = i; $('.title h1').replaceChildren(i); if (view === 'home') poster(); }; i.src = A.src('logo'); }
$('#home').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { au.boot(); au.play('tap'); MENU[b.dataset.m](); } });
function show(r) { run = r; news = []; held = []; A.want(Object.values(r.team)); B = null; spinning = null; userPause = false; view = 'game'; $('#home').hidden = true; $('#game').hidden = false; D.clear(); D.resize(); au.key([0, -2, 2, 3, -4, -5][run.stage]); au.mode('calm'); refresh(); if (run.phase === 'reward') next(); }
// Wren falls out of the machine after the first wave on Neon Street, and joins if nobody else has.
function next() { const meet = () => { if (!run.pal && !run.daily) { run.pal = 'wren'; run._m = null; run.plv = S().talks.wren || 0; save(); refresh(); U.toast('<b>Wren joins you</b>+1 nudge each wave', 'gold', 3000); } U.next(); }; if (run.stage === 0 && !run.daily && !run.endless && run.wave === 2 && (!S().scenes.g0_in || !run.pal)) U.story('g0_in', meet); else U.next(); }

const app = MM.app = {
  grant, collect, opened: () => { D.banner('Wave ' + run.wave, run.door && run.door !== 'odd' ? MM.DOORS[run.door].name : ''); act(); },
  door: i => { const k = C.enter(run, i); if (!k) return; au.play(k === 'hollow' || k === 'elite' ? 'boss' : 'gift'); drain(); save(); U.close(); if (run.tale) return U.next(); app.opened(); },
  get run() { return run; }, get B() { return B; }, get foe() { return foe; },
  raise: i => { const r = C.takeShade(run, i); au.play('raise'); drain(); save(); U.close(); D.confetti(0); D.banner(r.all ? 'Your shades grow' : MONS[r.k].name, r.all ? 'All of them gained a level' : r.lv > 1 ? 'Shade level ' + r.lv : 'Joins you as a shade', 1); refresh(); setTimeout(() => view === 'game' && !U.isOpen() && U.next(), 1250); },
  skill: i => { C.takeSkill(run, i); au.play('up'); drain(); save(); U.close(); refresh(); U.next(); },
  checkRank: done => { const r = SV.rank(); if (r > S().rk) { S().rk = r; SV.persist(); U.rankUp(r, done); } }, refresh: () => { if (view === 'home') { if (!U.isOpen()) home(); } else refresh(); }, save, home: () => { if (view === 'game') save(); home(); },
  settings: () => { au.set(S().set); document.body.classList.toggle('calm', S().set.calm); },
  begin: o => { const old = SV.cleanRun(S().run); if (old && !old.daily) { C.endWave(old, { win: false }); S().gems += old.over.gems; U.toast(`+${plural(old.over.gems, 'crystal')} from your last run`); } const n = S().stats.runs, r = C.newRun({ rank: o.daily ? 0 : SV.rank(), omens: true, feat: o.daily ? 99 : n, known: o.daily ? NEWR.length : SV.known(), ...(o.daily ? {} : { team: SV.teamMap(), plus: SV.plusMap(), lead: SV.leader() }), ...o }); if (o.date) r.date = o.date; S().run = null; const id = `g${r.stage}_in`, go = () => { show(r); save(); }; const fresh = o.daily ? [] : FEATS.filter(f => f.at === n); const on = () => r.stage && !o.daily && !o.endless ? U.story(id, go) : go(); fresh.length ? U.feat(fresh, on) : on(); },
  take: i => { const r = C.choose(run, i); if (!r) return; if (r.o?.t === 'relic') S().relics[r.o.id] = 1; if (r.placed?.at) arriveFx(r.placed, [200, 420]); U.close(); if (run.phase === 'reward') { drain(); save(); refresh(); return U.next(); } if (r.o?.t === 'omen') D.banner(MM.OMENS[r.o.id].name, MM.OMENS[r.o.id].desc, 1); else D.banner('Wave ' + run.wave, STAGES[run.stage].id !== 'city' && run.wave === 2 ? STAGES[run.stage].rule : run.twist ? TWISTS[run.twist].name : ''); if (run.found) { S().relics[run.found] = 1; U.toast(`<b>${RELICS[run.found].name}</b>${RELICS[run.found].desc}`, 'gold', 3000); delete run.found; } act(); },
  gift: f => { const r = C.takeGift(run, f); if (!r) return; hideTip(['gift']); au.play('gift'); arriveFx(r, centre($('#gift'))); act(); },
  giveUp: () => { B = null; run.gaveUp = true; au.mode('calm'); C.endWave(run, { win: false }); drain(); finish(); },
  swap: o => { SV.S = o; SV.persist(); app.settings(); if (view === 'home') home(); },
};

const DO = {
  fight, speed: () => { S().set.speed = S().set.speed % 3 + 1; au.play('tap'); SV.persist(); drawControls(); }, hold: () => { userPause = !userPause; au.play('tap'); drawControls(); }, deck: () => U.deck(), pause: () => U.pause(), wave: () => U.wave(), kings: () => U.kings(), pal: () => { if (B && !ending && run.pw >= 100) return partner(); au.play('tap'); U.pal(); }, me: () => { if (B && !ending && run.ult >= 100) return overdrive(); au.play('tap'); U.hunter(); }, feedall: feedAll,
  mergehelp: () => { au.play('tap'); U.merge(); }, repow: b => { if (C.rerollPower(run, ui.sel, +b.dataset.i)) { au.play('lever'); act(); } else au.play('no'); },
  unsel: () => { ui.sel = null; refresh(); }, sell: () => { const v = C.sell(run, ui.sel); ui.sel = null; au.play('coin'); U.toast(`Sold for ${v} coins`); act(); },
};
$('#game').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || U.isOpen()) return; au.boot();
  if (b.dataset.b) { if (!ending || ['pause', 'deck', 'speed'].includes(b.dataset.b)) { if (ending && b.dataset.b !== 'speed') return; if (['deck', 'pause', 'wave', 'kings'].includes(b.dataset.b)) au.play('tap'); DO[b.dataset.b](b); } return; }
  if (b.id === 'spin') return doSpin(); if (ending) return;
  if (b.id === 'gift') { if (C.giftReady(run) && !spinning) { hideTip(['gift']); U.gift(); } return; }
  if (b.dataset.n != null) return doNudge(+b.dataset.n);
  if (b.dataset.h != null && !spinning) { if (!run.spins) { U.toast('Spin first, then hold what you like'); return; } if (C.toggleHold(run, +b.dataset.h)) { au.play('hold'); hideTip(['hold']); } else { au.play('no'); const i = +b.dataset.h; U.toast(run.used.includes(i) ? 'That rune is already used' : run.grid[i] === 'curse' ? 'A curse cannot be held' : `You can hold ${plural(C.lim.holds(run), 'rune')}`); } drawMachine(); drawControls(); }
});
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || view !== 'game' || U.isOpen() || /TEXTAREA|INPUT/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
  if (k === 's') $('#spin').click(); else if (k === 'f') mach.querySelector('[data-b=fight]')?.click(); else if (k === 'd') overdrive(); else if (k === 'a') partner(); else if (k === 'x') mach.querySelector('[data-b=speed]')?.click(); else if (k === 'p' || k === 'escape') DO.pause(); else if ('qwe'.includes(k)) peeks['qwe'.indexOf(k)].click(); else if (k >= '1' && k <= '9') cells[k - 1].click();
});
addEventListener('pointerdown', () => au.boot(), { passive: true });
const fit = () => { if (view === 'game') { D.resize(); if (tip) { const a = tip.at(); if (a) placeTip(a); } } else poster(); };
new ResizeObserver(fit).observe(document.documentElement); new ResizeObserver(() => view === 'game' && D.resize()).observe($('#field'));
document.addEventListener('visibilitychange', () => { if (document.hidden) { SV.persist(); SV.store(); } });

SV.load(); app.settings(); home(); requestAnimationFrame(loop);
A.shown = () => view === 'home' && poster(); A.load(STAGES[S().last.stage], S().first ? S().team : ['guanyu', 'zhaoyun', 'lubu', 'diaochan', 'sunshangxiang']); document.fonts?.ready.then(A.shown);
// A newer copy from another device replaces this one only while the player is on the home screen.
SV.connect(() => { if (view === 'home' && !U.isOpen()) home(); });
})();
