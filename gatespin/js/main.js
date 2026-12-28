// The page itself: reels, drag and drop, the battle loop, tips, awards.
(() => {
const MM = globalThis.MM, { FAMS, SYMS, FAM, FORMS, GENS, RAR, KINGS, OATHS, FEATS, RELICS, MONS, STAGES, UPS, ACH, MARKS, POWERS, TWISTS, DUOS, NEWR, DEPTHS, NODES } = MM;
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
  <div class="ctl"><button class="gift" id="gift"></button><p class="note" id="note"></p><button class="btn go spin" id="spin"></button><button class="btn allin" id="allin" data-b="allin" hidden></button><div id="bottom"></div></div>`;
const cols = [...mach.querySelectorAll('.col')], peeks = [...mach.querySelectorAll('.peek')], cells = Array.from({ length: 9 }, (_, i) => mach.querySelector(`[data-h="${i}"]`)), lines = mach.querySelector('.lines');
const tile = s => `<canvas class="spr" data-k="sym" data-i="${U.sym(s)}" width="136" height="136" aria-hidden="true"></canvas>`;
function put(e, s, extra = '') { const k = U.sym(s) + extra; if (e.dataset.s === k) return; e.dataset.s = k; e.innerHTML = tile(s) + extra; A.paint(e); }

const badge = k => k ? `<span class="mk" style="background:${MARKS[k].col}">${A.icon(MARKS[k].icon, 13)}</span>` : '';
function drawMachine(grid = run.grid, mk = run.mk) {
  const busy = !!spinning;
  const near = busy ? [] : C.hint(run);
  cells.forEach((e, i) => { put(e, grid[i], badge(mk[i])); const h = run.held.includes(i), ck = run.used.includes(i); e.className = 'cell' + (h ? ' held' : '') + (ck && !busy ? ' used' : '') + (near.includes(i) ? ' pair' : ''); e.setAttribute('aria-pressed', h); e.setAttribute('aria-label', `Row ${Math.floor(i / 3) + 1}, reel ${i % 3 + 1}: ${mk[i] ? MARKS[mk[i]].name + ' ' : ''}${U.nm(grid[i])}${h ? ', held' : ck ? ', already used' : ''}`); });
  const can = C.canNudge(run);
  peeks.forEach((e, k) => { put(e, run.peek[k], badge(run.pmk[k]) + (can ? A.icon('down', 17) : '')); e.className = 'peek' + (can ? ' can' : ''); e.disabled = !can; e.setAttribute('aria-label', `Nudge reel ${k + 1} down. Next tile: ${U.nm(run.peek[k])}`); });
}
function drawControls() {
  const road = run.phase === 'road', gift = $('#gift'), need = C.lim.gift(run), full = C.giftReady(run), cost = C.lim.spin(run), sp = $('#spin');
  gift.className = 'gift' + (full ? ' full' : ''); gift.innerHTML = full ? 'Free summon. Tap to pick' : `Free summon<span class="pips">${Array.from({ length: need }, (_, i) => `<i class="${i < run.dry ? 'f' : ''}"></i>`).join('')}</span>`; gift.disabled = !full;
  const red = C.blood(run), broke = run.coins < cost && !red, rn = B ? run.rushN : 0, need2 = C.lim.rush(run); sp.disabled = broke && !spinning;
  const h = `${rn ? 'Rush' : 'Spin'}<small>${red ? A.icon('heart', 15) + 2 : cost ? A.icon('coin', 16) + cost : rn > 1 ? `Free x${rn}` : 'Free'}</small>${B ? `<span class="rushbar"><i style="width:${rn >= 3 ? 100 : run.rush / need2 * 100}%"></i></span>` : ''}${run.hot > 1 ? `<span class="hot">${A.icon('flame', 15)}${run.hot}</span>` : ''}`; sp.classList.toggle('free', !cost && (run.hot > 0 || rn > 0 || run.gratis)); sp.classList.toggle('rush', rn > 0); if (sp.dataset.h !== h) { sp.innerHTML = h; sp.dataset.h = h; } sp.setAttribute('aria-label', (rn ? 'Rush spin, free' : red ? 'Spin for 2 wall health' : cost ? `Spin for ${cost} coins` : 'Spin for free') + (run.hot > 1 ? `. ${run.hot} wins in a row` : ''));
  const lh = C.lim.holds(run);
  if (performance.now() > quipT) $('#note').textContent = road && !run.spins ? (broke ? 'Out of coins. Onward to earn more.' : 'Take your time. Spin, merge, fuse.') : run.trial && !B ? 'Here they come.' : rn ? 'Free spin! A line calls that ultimate.' : B && need2 - run.rush <= 3 && !run.rushN ? `${plural(Math.max(1, Math.ceil(need2 - run.rush)), 'kill')} to a free Rush spin.` : broke ? (B ? `${plural(Math.max(1, Math.ceil(need2 - run.rush)), 'kill')} to a free Rush spin.` : road ? 'Out of coins. Onward to earn more.' : 'Out of coins. Time to fight.') : !run.spins ? (B ? 'A line calls that ultimate.' : 'Match 3 in a line.') : lh ? `Hold ${run.held.length}/${lh}. ${plural(run.nudges, 'nudge')} left.` : `${plural(run.nudges, 'nudge')} left.`;
  const al = $('#allin'), left = allin ? 0 : canAll() ? C.spinsLeft(run) : 0; al.hidden = !allin && !left; mach.classList.toggle('has-all', !al.hidden); { const t = allin ? 'Stop' : `All in <small>${left} spins</small>`; if (al.dataset.h !== t) { al.dataset.h = t; al.innerHTML = t; al.setAttribute('aria-label', allin ? 'Stop spinning' : `All in: spin ${left} times and merge on the way`); } }
  const bot = $('#bottom'), key = B ? 'b' + S().set.speed + userPause : road ? 'r' : 'p';
  if (bot.dataset.k !== key) { bot.dataset.k = key; bot.innerHTML = B ? `<div class="fightbar"><button class="btn sm" data-b="speed" aria-label="Battle speed ${S().set.speed} times">${S().set.speed}x</button><button class="btn sm" data-b="hold" aria-label="${userPause ? 'Resume' : 'Pause'} the fight">${A.icon(userPause ? 'play' : 'pause', 20)}</button></div>` : `<button class="btn ${road ? 'go' : 'teal'} start" data-b="${road ? 'road' : 'fight'}">${road ? A.icon('map', 20) + 'Onward' : 'Fight'}</button>`; }
}
// Gulp the toad talks now and then, in the line under the free summon.
let quipT = 0;
function quip(k, chance = 1) {
  if (!run || U.isOpen() || S().stats.spins < 6 || tip || Math.random() > chance || performance.now() < quipT) return; const q = MM.QUIPS[k];
  $('#note').innerHTML = `${A.img('pal', 'clunk', 34)}<span>${q[Math.random() * q.length | 0]}</span>`; A.paint($('#note')); quipT = performance.now() + 2600; clearTimeout(quip.h); quip.h = setTimeout(() => view === 'game' && run && drawControls(), 2650);
}
function drawHud() {
  const h = $('#hud'), n = C.rows(run) + 1;
  if (!h.dataset.ok) { h.dataset.ok = 1; h.innerHTML = `<button class="wave" id="h-w" data-b="road"></button><span class="gap"></span><span class="stat hp" id="h-hp">${A.img('ui', 'heart', 26)}<span></span></span><span class="gap" style="max-width:8px"></span><button class="stat" id="h-c" data-b="purse">${A.img('ui', 'coin', 26)}<span></span></button><span class="gap"></span><button class="ic" data-b="deck" aria-label="Deck and relics">${A.img('ui', 'deck', 36)}</button><button class="ic" data-b="pause" aria-label="Pause and settings">${A.icon('gear', 24)}</button>`; A.paint(h); }
  { const e = $('#h-w'), x = run.tryOut ? 'Try out' : run.march ? 'March ' + run.march : `Act ${run.act + 1}<small>${Math.max(1, (run.node?.r ?? 0) + 1)}/${n}</small>${A.icon('map', 17)}`; if (e.dataset.h !== x) { e.dataset.h = x; e.innerHTML = x; e.setAttribute('aria-label', run.trial ? x : `Act ${run.act + 1}, step ${(run.node?.r ?? 0) + 1} of ${n}. Open the map`); e.disabled = !!run.trial; } }
  for (const [id, v, lab] of [['#h-hp', run.hp, 'Wall health'], ['#h-c', run.coins, 'What coins, silver and scrolls are for. Coins']]) { const e = $(id), s = e.lastElementChild; e.setAttribute('aria-label', lab + ' ' + v); if (s.textContent !== String(v)) { if (s.textContent) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } s.textContent = v; } }
}
const feedables = () => C.doubles(run, !!B);
// Asking whether the team could be better takes a moment, so the answer is kept until something changes.
function untidy() { const k = [run.phase, C.lim.hands(run), run.spot, run.relics.length, ...run.board, ...run.bench].map(u => u?.id ? [u.id, u.f, u.lv, u.xp, u.pw.length].join(':') : u).join('|'); if (untidy.k !== k) { untidy.k = k; untidy.v = C.untidy(run); } return untidy.v; }
function drawOver() {
  const e = $('#over'), o = run.order, f = C.kings(run), sworn = C.oaths(run); let h = '';
  drawMe(); drawPal();
  if (ui.sel) { e.innerHTML = ''; e.dataset.h = ''; return; }
  if (!B && run.phase === 'prep') { const p = BT.preview(run), ks = [...new Set(Object.keys(p))], big = ks.some(k => MONS[k.replace('*', '')].boss) ? 'General' : ks.some(k => k.endsWith('*')) ? 'Elite' : 'Next'; h += `<button class="chip mons" data-b="wave" aria-label="${run.trial ? '' : 'Danger ' + C.danger(run) + '. '}See who is coming"><b>${big === 'Next' && !run.trial ? 'Danger' : big}</b>${run.trial ? '' : `<em class="dng">${C.danger(run)}</em>`}${ks.sort((a, b) => (MONS[b.replace('*', '')].boss || 0) - (MONS[a.replace('*', '')].boss || 0)).slice(0, 4).map(k => A.img('mon', k.replace('*', ''), 32)).join('')}</button>`; }
  if (run.twist && !B) { const w = TWISTS[run.twist]; h += `<button class="chip twist" data-b="wave" aria-label="${w.name}. ${w.desc}">${A.icon(w.icon, 16)}<b>${w.name}</b></button>`; }
  if (o && !B && !run.trial) h += `<span class="chip ${o.done ? 'done' : ''}">${o.done ? A.icon('tick', 15) + 'Quest done' : `${o.text}${o.n > 1 ? ` <b>${Math.min(o.have, o.n)}/${o.n}</b>` : ''} <span class="row" style="gap:3px;color:var(--go)">${A.icon('coin', 14)}${o.hard ? 60 : 35}</span>`}</span>`;
  const fl = Object.keys(f).filter(k => f[k].tier); if (!B && (fl.length || sworn.length)) h += `<button class="chip" data-b="kings" aria-label="Kingdom bonuses">${fl.map(k => `<span class="row" style="gap:5px"><i class="kg" style="background:${KINGS[k].col}">${KINGS[k].zh}</i>${KINGS[k].name} ${f[k].n}</span>`).join('')}${sworn.length ? `<span class="row" style="gap:4px;color:var(--go2)">${A.icon('merge', 15)}${sworn.length === 1 ? sworn[0].name : sworn.length + ' oaths'}</span>` : ''}</button>`;
  const fz = C.fusePairs(run).length; if (fz) h += `<button class="chip fusec" data-b="fuse" aria-label="Fuse two heroes">${A.icon('flame', 16)}${B ? 'Fuse' : 'Fuse heroes'}</button>`;
  if (!allin && !autoOn() && !run.trial && untidy()) h += B ? `<button class="chip on" data-b="feedall" aria-label="Merge all doubles from the bench">${A.icon('merge', 16)}Merge</button>` : `<button class="chip on" data-b="feedall" aria-label="Optimise: merge all doubles and field your best team">${A.icon('merge', 16)}Optimise</button>`;
  if (!run.tryOut && S().stats.spins >= 6) h += `<button class="chip autoc" data-b="auto" role="switch" aria-checked="${!!S().set.auto}" aria-label="Auto: merge, place and fight for me">Auto<i></i></button>`;
  e.className = B ? 'on' : ''; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; A.paint(e); }
}
// Your portrait: level, experience and the War Cry charge.
function drawMe() {
  const e = $('#me'), h = run.hunter, full = !!B && !ending && run.ult >= 100, k = 'you' + run.rank, u = Math.round(run.ult);
  if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = `<span class="ring"><span class="face">${A.img('hero', k, 116)}</span></span><b></b><span class="xp"><i></i></span><span class="n"></span>`; A.paint(e); }
  e.hidden = !!ui.sel && innerWidth >= 820; e.className = full ? 'full' : ''; e.style.setProperty('--u', u); e.querySelector('b').textContent = full ? 'War Cry' : 'Lv ' + h.lv; e.querySelector('.xp i').style.width = h.xp / C.xpNeed(h.lv) * 100 + '%';
  const n = e.querySelector('.n'); n.hidden = !run.shades.length; n.textContent = run.shades.length;
  e.setAttribute('aria-label', full ? 'Use War Cry' : `You, level ${h.lv}. War Cry ${u}%. ${plural(run.shades.length, 'ghost soldier')}`);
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
    const F = FORMS[u.f], G = GENS[F.gen], s = C.stats(run, u, ui.sel.z === 'board' ? ui.sel.i : 4), nd = C.need(u), left = +(nd - u.xp).toFixed(1), l = B && B.units.find(x => x.id === u.id), fz = F.star === 3 && C.fusePairs(run).some(q => q.includes(u)), nx = F.star > 2 ? (u.lv % 2 === 1 && u.pw.length < C.cap(u) ? 'a new power' : 'level ' + (u.lv + 1)) : `star ${F.star + 1}${F.star === 2 ? ' and a power' : ''}`;
    h = `<div class="info hero" style="--k:${RAR[G.rar].col}"><div class="art" style="background-image:url(${A.src('card-' + F.gen)});background-position:50% ${Math.round(A.FACE[F.gen][1] * 100 - 8)}%"></div><button class="ic x" data-b="unsel" aria-label="Close">${A.icon('close', 18)}</button>
      <div class="txt"><h3>${U.rar(G.rar)} ${F.name}</h3><div class="row starrow">${U.stars(F.star, G.rar)}${u.lv ? `<b>Lv ${u.lv}</b>` : ''}${U.role(G)}</div><p>${F.desc}</p>
      <p class="ultl">${A.icon('bolt', 17)}<span><b>${G.ult.name}</b>${G.ult.desc}</span></p>
      <div class="tags"><span class="tag">Damage ${D.fmt(s.atk)}</span><span class="tag">Health ${D.fmt(s.maxHp)}</span>${l && !l.dead ? `<span class="tag">Energy ${Math.floor(l.en / 10) * 10}%</span>` : ''}</div>
      <div class="row mrg"><div style="flex:1">${left} more for ${nx}<div class="bar" style="margin-top:3px"><i style="width:${Math.min(100, u.xp / nd * 100)}%"></i></div></div><button class="ic" data-b="mergehelp" aria-label="How merging works">${A.icon('help', 22)}</button><button class="btn sm" data-b="sell">Sell ${C.sellValue(u)}</button></div>${fz ? `<button class="btn sm fusec wide" data-b="fuse">${A.icon('flame', 18)}Fuse into someone new</button>` : ''}
      ${u.pw.length ? `<div class="pws">${u.pw.map((k, i) => `<div style="--p:${POWERS[k].col}"><span><b>${POWERS[k].name}</b>${POWERS[k].desc}</span><button class="btn sm" data-b="repow" data-i="${i}" ${run.coins < C.rerollCost(run) ? 'disabled' : ''} aria-label="Reroll ${POWERS[k].name} for ${C.rerollCost(run)} coins">${A.icon('redo', 16)}${C.rerollCost(run)}</button></div>`).join('')}</div>` : ''}
      </div></div>`; }
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; A.paint(e); }
}
// ---------- big pictures ----------
// The strongest moments fill the screen for about a second, and the fight waits for them. Tapping skips one.
let cutEnd = 0, cutLast = -9999, stripFree = 0, held = [];
// In one battle each hero gets the full scene once, and a short one after that.
const cutEl = $('#cut'), cutSeen = new Set();
function bigCut(o) {
  const full = o.full, ms = (o.ur ? 1850 : full ? 1250 : 820) * [1, 1, .75, .6][S().set.speed], a = o.gen && A.FACE[o.gen];
  cutEl.className = ''; void cutEl.offsetWidth; cutEl.style.setProperty('--d', ms + 'ms'); cutEl.style.setProperty('--k', o.col);
  cutEl.innerHTML = `<div class="veil"></div><div class="band"><div class="pic" style="background-image:url(${A.src(o.gen ? 'card-' + o.gen : o.pic)});${a ? `--fx:${Math.round(a[0] * 100)}%;--fy:${Math.round(a[1] * 100)}%` : ''}"></div><div class="streak"></div></div>${o.zh ? `<div class="zh">${o.zh}</div>` : ''}<div class="nm"><small>${o.small || ''}</small><b>${o.name}</b></div><div class="flash"></div>`;
  // UR and mythic heroes: their eyes cut across the dark first, then the whole picture breaks through.
  if (o.ur) cutEl.insertAdjacentHTML('beforeend', `<div class="eyes">${[0, 1, 2].map(i => `<i style="background-image:url(${A.src('card-' + o.gen)});background-position:50% ${Math.max(0, Math.round((a ? a[1] : .2) * 100) - 12 + i * 5)}%"></i>`).join('')}</div><div class="sparks">${Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--r:${(i * 13) % 9 / 10}"></i>`).join('')}</div>`);
  cutEl.className = 'on ' + (full ? 'full' : 'half') + (o.ur ? ' ur' : '') + (o.cls ? ' ' + o.cls : ''); cutEnd = performance.now() + ms * .8; clearTimeout(bigCut.h); bigCut.h = setTimeout(() => { cutEl.className = ''; cutEl.innerHTML = ''; }, ms);
}
const skipCut = () => { if (performance.now() < cutEnd) { cutEnd = 0; clearTimeout(bigCut.h); cutEl.className = ''; cutEl.innerHTML = ''; } };
addEventListener('pointerdown', skipCut, true);
function ultCut(f) {
  const G = GENS[f.g], t = performance.now(), ur = G.rar === 'UR' || G.rar === 'M', top = (ur || G.rar === 'SSR') && !cutSeen.has(f.g), gap = f.by === 'tap' ? 2500 : ur && top ? 4500 : 6500;
  if (S().set.cuts && !calm() && t > cutLast + gap && !U.isOpen()) { cutLast = t; bigCut({ gen: f.g, zh: G.zh, small: G.name, name: G.ult.name, col: RAR[G.rar].col, full: top, ur: ur && top }); au.play(ur && top ? 'legend' : top ? 'fuse' : 'great'); cutSeen.add(f.g); return true; }
  if (t > stripFree) { stripFree = t + 900; D.strip(f.g, G.ult.name, G.name); } else { D.text(f.x, f.y - 90, G.ult.name, RAR[G.rar].col, 17, 1.1); } return false;
}
// Sends effects to the screen. What belongs to a big picture waits until it has gone by.
function send(list) { for (const f of list) { if (held.length || performance.now() < cutEnd) { held.push(f); continue; } if (f.t === 'cut' && ultCut(f)) { held.push({ ...f, shown: 1 }); continue; } fx1(f); } }
// A blow that matters stops the world for a blink, the way the old arcade games did.
let stop = 0, stopFree = 0; const freeze = (s, gap = 0) => { if (calm() || clock < stopFree) return; stop = Math.max(stop, s); stopFree = clock + gap; };
function fx1(f) { D.fx(f); if (f.t === 'cut' && f.sum > 0 && RAR[GENS[f.g].rar].k > 1.2) D.total(f.sum, GENS[f.g].name, RAR[GENS[f.g].rar].col); if (f.t === 'die') { if (f.r > 30) { slow = .8; freeze(.16); D.slam('K.O.', 104, 1.5); } else if (f.r > 20) freeze(.07, .3); } if (f.t === 'num' && f.crit) freeze(.035, .5); if (f.t === 'ult' || f.t === 'cut') freeze(.08, .2); if (f.t === 'cut') { slow = Math.max(slow, .16); if (tip?.id === 'glow') hideTip(['glow']); } }
function flush() { const l = held; held = []; if (l[0]?.shown) fx1(l.shift()); send(l); }

function refresh() { if (view !== 'game' || !run) return; autoSoon(); if (!spinning) { drawMachine(); } drawControls(); drawHud(); drawCard(); drawOver(); tips(); }

// ---------- events from the rules ----------
function grant(id) { const s = S(); if (s.ach[id]) return; const a = ACH.find(x => x.id === id); s.ach[id] = 1; s.silver += a.s; news.push(['cup', a.name, `${a.desc}. +${a.s} silver.`]); au.play('ach'); U.toast(`<b>${a.name}</b>${a.desc}. +${a.s} silver`, 'gold', 3200); }
// What owning more heroes is worth.
// It runs when a summon has been shown, or when a run ends.
function collect() { const g = S().gen, n = Object.keys(g).length; if (n >= 12) grant('col12'); if (n >= 24) grant('col24'); if (Object.keys(g).some(x => GENS[x].rar === 'UR')) grant('ur1'); if (Object.values(g).some(x => x > MM.PLUS)) grant('plus5'); }
let news = [];
const EV = { line: 'line1', multi2: 'double', multi3: 'feast', multi5: 'five', star2: 'star2', star3: 'star3', oath: 'oath1', legend: 'legend', lv5: 'lv5', bond4: 'bond4', clean5: 'clean5', rich: 'rich', shade: 'shade1', shadeboss: 'shadeboss', shades4: 'shades4', hot6: 'hot6', pal: 'pal1', cast: 'cast1', cast3: 'cast3', chain: 'chain', duo: 'duo1', wonder: 'wonder', power3: 'power3' };
function drain() {
  const s = S();
  for (const e of run.ev.splice(0)) {
    if (EV[e.ev]) grant(EV[e.ev]);
    for (const q of SV.quest(e.ev, e.n)) { s.silver += q.s; s.scr++; au.play('ach'); U.toast(`<b>Daily quest complete</b>${q.text}. +${q.s} silver, +1 scroll`, 'gold', 3200); news.push(['cal', 'Daily quest complete', `${q.text}. +${q.s} silver and 1 scroll.`]); }
    if (e.ev === 'level') { if (e.data >= 10) grant('hunter10'); if (e.data >= 20) grant('hunter20'); }
    if (e.ev === 'line') s.stats.lines += e.n; if (e.ev === 'kill') s.stats.kills += e.n;
    if (e.ev === 'order') { s.stats.orders++; au.play('ach'); U.toast(`<b>Quest complete</b>${e.data.text}. +${e.data.hard ? 60 : 35} coins`); if (s.stats.orders >= 20) grant('orders20'); }
    if (e.ev === 'giftfull') au.play('gift');
    if (e.ev === 'rush') { au.play('rush'); $('#spin').classList.remove('ping'); void $('#spin').offsetWidth; $('#spin').classList.add('ping'); }
    if (e.ev === 'power') { const { id, k } = e.data; D.roll(id, k, () => allin || U.toast(`<b>${POWERS[k].name}</b>${POWERS[k].desc}`, 'gold', 2800)); }
    if (e.ev === 'beat' && e.data === 'lubu') grant('lububeat');
    if (e.ev === 'star3') { const u = [...run.board, ...run.bench].find(x => x?.id === e.data), G = u && GENS[FORMS[u.f].gen]; if (G && S().set.cuts && !calm()) { bigCut({ gen: G.id, zh: G.zh, small: '3 stars', name: G.name, col: RAR[G.rar].col, full: true, ur: D.lux(u.f) }); cutLast = performance.now(); } }
    if (e.ev === 'oath') { const o = OATHS.find(x => x.id === e.data); au.play('fuse'); D.confetti(60); U.toast(`<div class="sworn">${o.who.map(g => A.img('face', g, 54)).join('')}</div><b>${o.name}</b>${o.text}`, 'gold', 3600); A.paint($('#toasts')); }
    if (e.ev === 'duo') { const d = DUOS.find(x => x.id === e.data); au.play('fuse'); D.confetti(50); setTimeout(() => D.banner(d.name, d.desc, 1), 500); U.toast(`<b>Pair complete: ${d.name}</b>${d.desc}`, 'gold', 3600); }
  }
  if (s.stats.kills >= 500) grant('kill500'); if (s.stats.kills >= 5000) grant('kill5000');
}
// The run is saved between battles only, so a reload during a fight starts that battle again. Marches and tryouts are never saved.
function save() { if (run?.trial) return SV.persist(); S().run = run && !B && run.phase !== 'over' ? JSON.parse(JSON.stringify(run)) : S().run; SV.persist(); }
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
async function doSpin(fast) {
  if (spinning) { spinning.skip.forEach(f => f()); return; }
  if (U.isOpen() || view !== 'game' || run.phase === 'reward' || run.phase === 'over') return;
  const old = [...run.grid], om = [...run.mk]; const r = C.spin(run); if (!r) { au.play('no'); return; }
  hideTip(['spin', 'hold', 'nudge', 'rush']); S().stats.spins++; if (!fast) au.play('lever');
  if (!fast) for (const p of r.placed) if (p.at) D.hide.set(p.u.id, 1);
  const g = [...run.grid], me = spinning = { skip: [], done: false }; $('#spin').classList.add('dn'); setTimeout(() => $('#spin').classList.remove('dn'), 110);
  clearLines(); drawMachine(old, om); drawControls(); drawHud(); cells.forEach((e, i) => e.classList.toggle('held', r.held.includes(i)));
  if (!calm()) {
    // The last reel slows down when a line can still land on it.
    const hot = C.lines(run).slice(0, 8).some(l => { const [a, b, c] = l; if (c % 3 !== 2 || a % 3 !== 0 || g[a] === 'curse' || g[b] === 'curse') return false; return g[a] === g[b] || g[a] === 'wild' || g[b] === 'wild'; });
    const t = fast > 5 ? [70, 105, hot ? 300 : 140] : fast ? [110, 160, hot ? 380 : 210] : B ? [260, 370, hot ? 720 : 480] : [360, 520, hot ? 1120 : 690];
    const ticks = setInterval(() => au.play('tickr'), 60); if (hot) setTimeout(() => { if (spinning === me && !me.done) { cols[2].classList.add('hot'); au.play('hot'); } }, t[1]);
    await Promise.all([0, 1, 2].map(async k => { const pick = i => [0, 1, 2].map(r => i[r * 3 + k]); await reelTo(k, pick(old), pick(g), t[k], Array.from({ length: 4 + k * 3 }, () => SYMS[Math.random() * 7 | 0]), me.skip); au.play('stop', k); }));
    me.done = true; clearInterval(ticks); cols[2].classList.remove('hot');
  } else await wait(90);
  finishSpin(r, g, fast); return r;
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
const WORDS = ['', '', 'Double summon', 'Triple summon', 'Quad summon', 'Grand summon', 'Grand summon', 'Grand summon', 'Grand summon'];
function finishSpin(r, g, fast) {
  spinning = null; const n = r.lines.length;
  if (view !== 'game') return;
  // In a fight every line also calls the ultimate of its hero.
  const hit = B && !ending ? BT.cast(B, r) : 0; if (B) send(B.fx.splice(0));
  // An all-in shows the lines and who came, and leaves out everything that would slow it down.
  if (fast) { if (n) { showLines(r.lines); au.play('win', n); D.jolt(n * 2); r.placed.forEach(p => { pop(p); const G = GENS[FORMS[p.u.f].gen]; if (run.team[G.fam] !== G.id) { D.confetti(60); au.play('fuse'); D.strip(G.id, G.name, 'A guest answers'); } }); if (n > 2) D.confetti(30 * n); } else au.play('dry'); return act(); }
  if (n) {
    showLines(r.lines); au.play('win', n + Math.min(3, Math.max(0, r.hot - 1))); if (r.hot > 1) D.text(200, V0(), r.free ? `${r.hot} in a row! Next spin free` : `${r.hot} in a row`, '#ffb52e', 19, 1.3); quip(r.lines.some(l => l.sym === 'legend') ? 'legend' : n > 2 ? 'big' : r.hot > 3 ? 'hot' : 'win', n > 2 ? 1 : .22); D.jolt(n * 2.2); if (n > 1) D.banner(WORDS[n], hit ? 'Every ultimate hits harder' : n >= 3 ? 'Every hero arrives with 2 stars' : '+' + 6 * (n - 1) + ' coins', n >= 3); if (hit > 1) slow = .4; if (n >= 3) D.confetti(30 * n);
    if (r.marks.length) { const ks = [...new Set(r.marks.map(m => m[1]))]; U.toast(ks.length > 1 ? `<b>${ks.length} marks paid out</b>${ks.map(k => MARKS[k].name).join(', ')}` : `<b>${MARKS[ks[0]].name} tile</b>${MARKS[ks[0]].desc[0].toUpperCase() + MARKS[ks[0]].desc.slice(1)}`, 'gold', 2400); au.play('great'); }
    if (r.coins && r.lines.some(l => l.sym === 'coin')) { au.play('coin'); U.toast(`<b>+${r.coins} coins</b>`); }
    let sold = 0;
    r.placed.forEach((p, i) => { if (p.sold) { sold += p.sold; return; } const l = r.lines[Math.min(i, n - 1)], from = centre(cells[l.cells[1]]); D.fly(p.u, from, p.at, .22 + i * .14, (x, y) => { D.landed(x, y, FORMS[p.u.f].star); au.play('land'); const G = GENS[FORMS[p.u.f].gen]; if (run.team[G.fam] !== G.id) { D.confetti(60); au.play('fuse'); if (!calm() && S().set.cuts && !B) bigCut({ gen: G.id, zh: G.zh, small: 'A guest answers', name: G.name, col: RAR[G.rar].col, full: true, ur: D.lux(p.u.f) }); else D.strip(G.id, G.name, 'A guest answers'); if (metIn !== run) { metIn = run; met = new Set(); } met.add(G.id); } proud(p.u.f, p.at); }); });
    if (r.placed.some(p => p.into)) U.toast('<b>No room, so they stacked</b>That counts half. Merge first, or turn on Auto, and nothing is wasted.');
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
function arriveFx(res, from) { if (!res) return; if (res.sold) { U.toast(`No room. Sold it for ${res.sold} coins`); return; } D.fly(res.u, from, res.at, 0, (x, y) => { D.landed(x, y, FORMS[res.u.f].star); au.play('land'); proud(res.u.f, res.at); }); }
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
// Dropping a hero on its own class merges, on another class swaps. Two heroes with 3 stars can also become one new hero.
function drop(a, b) {
  const x = C.at(run, a), y = C.at(run, b); ui.sel = null; hideTip(['feed', 'move']);
  if (!x || same(a, b)) return false;
  if (y && C.canMerge(y, x)) { doFeed(a, b); return true; }
  const swap = () => { if (C.move(run, a, b)) { au.play('land'); act(); } };
  if (y && C.canFuse(x, y)) { U.fuse(a, b, swap); return true; }
  if (C.move(run, a, b)) { au.play('land'); act(); } else { au.play('no'); U.toast(`You can field ${C.lim.hands(run)} heroes. Swap one, or merge it.`); refresh(); } return true;
}
function doFeed(a, b, quiet) {
  if (quiet) D.soul(C.at(run, a).f, D.slotXY(a), D.slotXY(b));
  const lv0 = C.at(run, b).lv, r = C.feed(run, a, b); if (!r) return; const [x, y] = D.slotXY(b), u = r.eater, st = FORMS[u.f].star;
  if (r.up) { au.play('up'); D.glow(x, y); } else { au.play('feed'); D.landed(x, y, 1); }
  // Every merge says how it went: plain, great, perfect or a wonder.
  if (r.luck) { au.play(r.luck); D.glow(x, y, { great: '#9be08c', perfect: '#ffce4a', wonder: '#ff8fb0' }[r.luck]); D.jolt(r.luck === 'wonder' ? 10 : r.luck === 'perfect' ? 5 : 2); D.text(x, y - 104, { great: 'Great! Counts double', perfect: 'Perfect! Counts three times', wonder: 'Wonder!' }[r.luck], { great: '#a9e8a0', perfect: '#ffce4a', wonder: '#ff8fb0' }[r.luck], r.luck === 'great' ? 18 : 23, 1.6); if (r.luck === 'wonder') { D.confetti(80); D.banner('Wonder merge', 'Counts three times, and a new power', 1); } }
  const lvUp = !r.up && u.lv > lv0; D.text(x, y - 78, r.up ? `${st} stars!` : lvUp ? `Level ${u.lv}! Stronger by ${13 * (u.lv - lv0)}%` : `${+u.xp.toFixed(1)} of ${C.need(u)}`, r.up || lvUp ? '#ffce4a' : '#a9e8a0', r.up || lvUp ? 20 : 17, 1.2);
  if (!quiet) act(); return r;
}
// One tap merges every double and puts the strongest team on the field, everyone in the right row.
function optimise(quiet) {
  hideTip(['feed', 'auto']); ui.sel = null; const was = places(), r = C.tidy(run, (a, b) => doFeed(a, b, 1)); seen = army();
  if (r.moved && !allin) { au.play('land'); const now = places(); for (const [id, q] of now) { const p = was.get(id); if (p && !same(p.at, q.at)) D.glide(q.u, D.slotXY(p.at), q.at); } } if (!B && !allin && (r.moved || r.merged)) D.sweep();
  if (!quiet && !r.merged && r.moved) U.toast('Best team on the field'); act(); return r;
}
// With Auto on this happens by itself whenever somebody new has arrived. What the player moves by hand stays until then.
const places = () => new Map(['board', 'bench'].flatMap(z => run[z].map((u, i) => u && [u.id, { u, at: { z, i } }]).filter(Boolean)));
let seen = ''; const army = () => [...run.board, ...run.bench].map(u => u ? u.id : 0).filter(Boolean).sort((a, b) => a - b).join(), autoOn = () => !!S().set.auto && !run.trial;
function autoSoon() {
  if (!autoOn() || view !== 'game' || ending || run.phase === 'over' || seen === army()) return; clearTimeout(autoSoon.h);
  autoSoon.h = setTimeout(() => { if (!run || view !== 'game' || !autoOn() || ending || run.phase === 'over' || seen === army()) return; if (spinning || allin || ui.drag || U.isOpen() || D.hide.size || tip) return autoSoon(); optimise(1); }, 350);
}
// All in: spins until the coins are gone, merging on the way. Any tap on the machine stops it.
let allin = null;
const canAll = () => !B && !run.trial && (run.phase === 'road' || run.phase === 'prep') && S().stats.spins >= 6 && C.spinsLeft(run) > 2;
async function allIn() {
  if (allin) { allin.stop = true; return; } if (spinning || !canAll() || U.isOpen()) return;
  const me = allin = { stop: false }, r0 = run; let n = 0, h = 0, m = 0; const three = C.units(run).filter(u => FORMS[u.f].star > 2).length; hideTip(['allin', 'spin', 'hold', 'nudge', 'gift']); ui.sel = null; au.play('great'); S().tips.hold = S().tips.nudge = 1;
  const on = () => !me.stop && run === r0 && view === 'game' && !B && !U.isOpen() && (run.phase === 'road' || run.phase === 'prep');
  while (on() && n < 99 && C.spinsLeft(run)) {
    const g = C.allReady(run); if (g) { h++; pop(g); au.play('gift'); }
    const r = await doSpin(n + 1); if (!r) break; n++; h += r.placed.length; if (run !== r0 || view !== 'game') break;
    await wait(calm() ? 60 : r.lines.length ? 200 : 40); if (run !== r0 || view !== 'game' || U.isOpen()) break;
    m += optimise(1).merged; while (performance.now() < cutEnd) await wait(60);
  }
  allin = null; if (run !== r0 || view !== 'game') return; seen = army(); if (n) { au.play('ach'); $('#toasts').replaceChildren(); const up = C.units(run).filter(u => FORMS[u.f].star > 2).length - three; U.toast(`<b>All in: ${plural(n, 'spin')}</b>${h ? `${h === 1 ? '1 hero' : h + ' heroes'} came, ${plural(m, 'merge')}${up > 0 ? `, ${up} new with 3 stars` : ''}.` : 'Nobody came this time.'}`, 'gold', 3200); } refresh();
}
const pop = p => { if (!p.at) return; const [x, y] = D.slotXY(p.at); D.landed(x, y, FORMS[p.u.f].star); proud(p.u.f, p.at); };
// A UR hero never just turns up: the first time on a journey it fills the screen, after that it comes down in a pillar of light.
let metIn = null, met = new Set();
function proud(f, at) {
  if (!D.lux(f)) return; const G = GENS[FORMS[f].gen]; if (metIn !== run) { metIn = run; met = new Set(); } D.enter(f, at);
  if (!met.has(G.id)) { met.add(G.id); if (S().set.cuts && !calm() && !B) { au.play('legend'); bigCut({ gen: G.id, zh: G.zh, small: `${G.rar === 'UR' ? 'UR' : 'Mythic'} joins the field`, name: G.name, col: RAR[G.rar].col, full: true, ur: 1 }); } }
}

const crack = id => { if (!BT.smash(B, id)) return; hideTip(['jar']); send(B.fx.splice(0)); drawHud(); refresh(); };
const cv = $('#cv'); D.attach(cv); let down = null;
cv.addEventListener('pointerdown', e => { if (U.isOpen() || !run || e.button) return; if (allin) { allin.stop = true; return; } const [x, y] = D.toField(e.clientX, e.clientY), j = !ending && !userPause && D.jar(B, x, y); if (j) return crack(j.id); const p = D.hit(x, y); down = { p, x: e.clientX, y: e.clientY, id: e.pointerId }; ui.kbd = null; try { cv.setPointerCapture(e.pointerId); } catch { /* fine without */ } });
cv.addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id) return; const [x, y] = D.toField(e.clientX, e.clientY); if (!ui.drag && down.p && C.at(run, down.p) && !D.hide.has(C.at(run, down.p).id) && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { ui.drag = { p: down.p, x, y }; ui.sel = null; drawCard(); drawOver(); } if (ui.drag) { ui.drag.x = x; ui.drag.y = y; ui.over = D.hit(x, y); } });
const release = (e, ok) => { if (!down || e.pointerId !== down.id) return; const d = ui.drag, p = down.p; down = null; ui.drag = null; const o = ui.over; ui.over = null; if (!ok) return refresh(); if (d) { if (o && !same(o, d.p)) drop(d.p, o); else refresh(); } else tap(p); };
cv.addEventListener('pointerup', e => release(e, true)); cv.addEventListener('pointercancel', e => release(e, false));
// The field can be played from the keyboard too: arrows move, Enter picks up and drops.
cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Heroes on the field. Use the arrow keys to move and Enter to pick up or drop.');
cv.addEventListener('blur', () => { ui.kbd = null; });
cv.addEventListener('keydown', e => { const k = ui.kbd || { z: 'board', i: 0 }; let { z, i } = k; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(k); return; } const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key]; if (!m) return; e.preventDefault(); if (z === 'board') { if (Math.abs(m) === 1) i = (i & 4) + ((i & 3) + m + 4) % 4; else if (i + m > 7) { z = 'bench'; i -= 4; } else i = Math.max(i & 3, i + m); } else if (Math.abs(m) === 1) i = (i + m + 5) % 5; else if (m < 0) { z = 'board'; i = 4 + Math.min(3, i); } ui.kbd = { z, i }; const u = C.at(run, ui.kbd); $('#card').setAttribute('aria-label', u ? FORMS[u.f].name : 'Empty place'); });

// ---------- battle ----------
function fight() {
  if (allin || B || spinning || run.phase !== 'prep' || U.isOpen()) return;
  if (!C.fielded(run) && run.bench.some(Boolean)) { U.toast('Drag a hero from the bench onto the field first'); au.play('no'); return; }
  if (!C.fielded(run)) { U.toast(C.giftReady(run) ? 'Take your free hero first' : 'You need a hero on the field'); au.play('no'); return; }
  const story = !run.daily && !run.endless, last = C.waveKind(run) === 'boss' && C.lastAct(run) && !run.trial, id = `g${run.stage}_boss`;
  if (story && last && !S().scenes[id]) return U.story(id, () => { refresh(); fight(); });
  if (autoOn() && seen !== army()) optimise(1);
  hideTip(); ui.sel = null; held = []; save(); acc = 0; userPause = false; ending = false; for (const k in BT.preview(run)) S().mons[k.replace('*', '')] = 1;
  cutSeen.clear(); B = BT.start(run); B.dmg0 = { ...run.stats.dmg }; { const l = run.board.map((u, i) => u && D.lux(u.f) && [u, i, C.power(run, u, i)]).filter(Boolean).sort((a, b) => b[2] - a[2])[0]; if (l) D.enter(l[0].f, { z: 'board', i: l[1] }, .55); } foe = { hp: B.hpK, dmg: B.dmgK }; const k = C.waveKind(run); au.play('start'); au.mode(k === 'boss' ? 'boss' : 'fight'); D.banner(run.tryOut ? GENS[run.tryOut].name : run.march ? 'March ' + run.march : k === 'boss' ? 'General' : k === 'elite' ? 'Elite battle' : 'Battle ' + (run.fights + 1), run.tryOut ? 'Tap when glowing' : k === 'elite' ? 'A strong one leads them' : k === 'boss' ? MONS[C.bossOf(run)].name + ' is here' : run.twist ? `${TWISTS[run.twist].name}: ${TWISTS[run.twist].desc}` : ''); if (k === 'boss') { quip('boss'); const m = Object.keys(BT.preview(run)).find(x => MONS[x]?.boss); if (m && S().set.cuts && !calm()) { const g = MONS[m].gen; bigCut(g ? { gen: g, zh: MONS[m].zh, small: 'Enemy general', name: MONS[m].name, col: '#ff4d5e', full: true } : { pic: m, zh: MONS[m].zh, small: 'Enemy general', name: MONS[m].name, col: '#ff4d5e', full: true, cls: 'boss' }); cutLast = performance.now(); } } run.stats.maxField = Math.max(run.stats.maxField, C.fielded(run)); refresh();
}
// Whoever did the most damage takes the credit.
function mvp(b) {
  const now = run.stats.dmg, l = Object.keys(now).map(k => [k, now[k] - (b.dmg0[k] || 0)]), all = l.reduce((a, x) => a + x[1], 0), top = l.filter(x => GENS[x[0]]).sort((a, c) => c[1] - a[1])[0], head = b.done.lost ? 'Victory' : 'Flawless';
  if (!top || !(top[1] > 0)) return D.banner(head, b.done.lost ? '' : 'The wall was not touched'); const G = GENS[top[0]]; D.strip(G.id, head, `${G.name} dealt ${Math.round(top[1] / all * 100)}% of the damage`, 1.5); if (['UR', 'M'].includes(G.rar)) D.confetti(40);
}
// Auto also plays the fight: companion, War Cry and the free spins, one at a time so each can be seen. Heroes do theirs in the rules.
let autoAt = 0;
function autoFight() {
  B.auto = !!S().set.auto && !run.tryOut; if (!B.auto || clock < autoAt || spinning || tip || ui.drag || ui.sel) return; const near = B.mons.filter(g => g.hp > 0 && g.y > 10), boss = near.some(g => g.boss);
  if (run.ult >= 100 && (near.length > 3 || boss)) overdrive(); else if (run.pal && run.pw >= 100 && (near.length > 2 || boss)) partner(); else if (run.rushN && near.length) { run.held = []; for (const i of C.hint(run)) C.toggleHold(run, i); doSpin(); } else return; autoAt = clock + 1.5;
}
function endFight() {
  // A hero scene that is still on the screen plays out first, so the victory is never hidden behind it.
  const b = B, left = cutEnd - performance.now(); ending = true; if (left > 0) return setTimeout(() => B === b && wonIt(b), left + 180); wonIt(b);
}
function wonIt(b) {
  flush();
  if (b.done.win) { au.play('clear'); mvp(b); if (C.waveKind(run) === 'boss') D.confetti(90); } else au.play('lose');
  setTimeout(() => { if (B !== b) return; B = null; ending = false; held = []; ui.sel = ui.drag = null; au.mode('calm'); C.endWave(run, b.done); drain(); if (run.phase === 'over') return run.trial ? trialEnd() : finish(); save(); refresh(); const later = () => { if (spinning) return setTimeout(later, 120); if (view === 'game' && (run.phase === 'reward' || run.phase === 'road') && !U.isOpen()) next(); }; later(); }, 1450);
}
// A march or a tryout is over: no map, no rewards to pick, straight to the result.
function trialEnd() {
  const r = run, win = r.over.win; if (r.tryOut) { const g = r.tryOut; app.home(); return U.hero(g); }
  const got = win ? MM.march.prize(r.march) : null, s = S(); if (win) { MM.march.won(r.march); s.silver += got.silver; s.scr += got.scr; for (const [n, id] of [[10, 'march10'], [30, 'march30'], [60, 'march60']]) if (s.march.n >= n) grant(id); D.confetti(100); au.play('fuse'); }
  SV.persist(); U.marchEnd(r, win, got);
}
function finish() {
  const s = S(), o = run.over, k = run.stage + '-' + run.diff; let best = false; const had = { ...s.clears };
  const k0 = SV.known(); s.stats.runs++; let gain = o.silver, scr = o.scrolls; for (const id of NEWR.slice(k0, SV.known())) news.push(['star', `New relic: ${RELICS[id].name}`, `${RELICS[id].desc} It can turn up from your next run.`]);
  if (run.daily) { const d = s.daily[run.date] || { score: 0, win: false }; if (!s.daily[run.date]) gain += 100; if (o.score > d.score) best = true; s.daily[run.date] = { score: Math.max(d.score, o.score), win: d.win || o.win }; if (o.win) grant('daily'); }
  else if (run.endless) { if (o.waves > (s.end[run.stage] || 0)) { best = true; s.end[run.stage] = o.waves; } if (o.waves >= 20) grant('endless20'); if (o.waves >= 40) grant('endless40'); }
  else { if (o.score > (s.best[k] || 0)) { best = true; s.best[k] = o.score; }
    // Getting further than ever pays, so a journey that ends early still moves you on.
    const far = had[k] ? C.waves(run) : s.far[k] || 0; if (o.waves > far) { const n = Math.round((o.waves - far) * 12 * MM.DIFFS[run.diff].pay * (1 + run.stage * .15)); gain += n; s.far[k] = o.waves; news.push(['map', `Further than ever: step ${o.waves}`, `+${n} silver for ${plural(o.waves - far, 'new step')} on this campaign.`]); } }
  if (o.win) { s.stats.wins++; if (run.hp <= 3) grant('close'); if (run.stats.maxField <= 4) grant('small');
    if (!run.daily) { if (!had[k]) { gain += 100 + run.stage * 30 + run.diff * 50; scr += 5; s.clears[k] = 1; if (run.diff === 0 && STAGES[run.stage + 1] && !(MM.DEMO && run.stage)) news.push(['play', STAGES[run.stage + 1].name + ' is open', STAGES[run.stage + 1].rule]); if (run.diff < 2) news.push(['cup', MM.DIFFS[run.diff + 1].name + ' unlocked', `A longer road through ${STAGES[run.stage].name}, with tougher enemies and more silver.`]); if (run.diff === 0) news.push(['redo', 'Endless unlocked', `A road without an end through ${STAGES[run.stage].name}.`]); s.last = { ...s.last, stage: run.diff === 0 && STAGES[run.stage + 1] ? run.stage + 1 : run.stage, diff: 0 }; }
      if (run.depth > s.depth) { s.depth = run.depth; gain += 100 + run.depth * 20; news.push(['down', DEPTHS[run.depth] ? `Trial ${run.depth + 1} is open` : 'You beat every trial', DEPTHS[run.depth] ? DEPTHS[run.depth].desc : 'There is no Trial 11.']); if (s.depth >= 1) grant('depth1'); if (s.depth >= 5) grant('depth5'); if (s.depth >= 10) grant('depth10'); }
      if (run.diff === 1 && !Object.keys(had).some(c => c.endsWith('-1'))) news.push(['fight', 'Trials are open', 'Choose one when you start a campaign on Hard or Nightmare. Each trial adds a rule and pays more.']);
      grant('clear' + run.stage); if (run.diff === 1) grant('normal'); if (run.diff === 2) grant('hard'); if (STAGES.every((_, i) => s.clears[i + '-2'])) grant('hardall'); } }
  if (run.pal) { const due = SV.talksDue(run.pal); s.pals[run.pal] = (s.pals[run.pal] || 0) + Math.floor(o.waves / 2) + (o.win ? 3 : 0); if (SV.talksDue(run.pal) > due) news.push(['heart', `${MM.PALS[run.pal].short} wants to talk`, 'Open Friends from the main menu.']); }
  for (const k of Object.keys(MM.PALS)) if (MM.PALS[k].from === run.stage && run.stage < 5 && o.win && !run.daily && gain && !Object.keys(had).some(c => c[0] === String(run.stage))) news.push(['heart', `${MM.PALS[k].name} can join you`, `${MM.PALS[k].job}. ${MM.PALS[k].pas}.`]);
  if (MM.DEMO && o.win && run.stage === 1 && !run.daily) news.push(['map', 'That was the end of the demo', 'Four more campaigns wait in the full game. Copy your save code from Settings to carry everything over.']);
  // The first run ends with enough scrolls for ten summons.
  if (s.stats.runs === 1) { scr = Math.max(10, scr); s.gift = 1; }
  s.silver += gain; s.scr += scr; s.run = null; SV.persist(); const n = [...news.filter(x => x[0] === 'heart' || x[0] === 'map'), ...news.filter(x => x[0] !== 'heart' && x[0] !== 'map')]; news = []; const rk = SV.rank(); if (rk > s.rk) { n.unshift(['up', `New rank: ${MM.RANKS[rk]}`, `You now deal ${rk * 6}% more damage in every campaign.`]); s.rk = rk; SV.persist(); au.play('rank'); } if (o.win) { D.confetti(140); au.play('fuse'); }
  drawHud(); const r = run, show = () => { if (o.win) au.play('fuse'); U.over(r, { best, silver: gain, scr, news: n }); }; o.win && !r.daily && !r.endless ? U.story(`g${r.stage}_win`, show) : show();
}
function loop(ts) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; if (view === 'home' && !U.isOpen() && !document.hidden) MM.road.frame(dt, calm()); if (view !== 'game' || !run) return; clock += dt;
  if (held.length && ts >= cutEnd) flush();
  if (stop > 0) { stop -= dt; D.calm = calm(); D.frame(run, B, ui, 0, clock); return; }
  if (B && !ending && !U.isOpen() && !userPause && !held.length && ts >= cutEnd && !document.hidden) {
    autoFight(); const sp = S().set.speed * (slow > 0 ? .22 : 1); if (slow > 0) slow -= dt; acc += dt * sp; const c0 = run.coins, h0 = run.hp;
    while (acc >= BT.DT && !B.done) { acc -= BT.DT; BT.step(B); if (B.fx.length) { send(B.fx.splice(0)); if (held.length) { acc = 0; break; } } }
    if (run.ev.length) drain(); const mk = run.hunter.lv * 1e6 + run.hunter.xp * 1e3 + Math.round(run.ult); const pk = Math.round(run.pw); if (pk !== loop.p) { const was = loop.p; loop.p = pk; drawPal(); if (pk >= 100 && was < 100) { au.play('hot'); tips(); } } if (mk !== loop.m) { const was = loop.u; loop.m = mk; loop.u = run.ult >= 100; drawMe(); if (loop.u && !was) { au.play('hot'); tips(); } } if (run.coins !== c0 || run.hp !== h0) { drawHud(); drawControls(); } const rk = run.rush + run.rushN * 100; if (rk !== loop.r) { loop.r = rk; if (!spinning) drawControls(); tips(); } if (run.order && run.order.have !== loop.h) { loop.h = run.order.have; drawOver(); } if (B.done) endFight(); else if (!S().tips.glow && B.units.some(u => !u.dead && u.en >= 100)) tips();
  }
  D.calm = calm(); D.frame(run, B, ui, dt, clock);
}

// ---------- tips: one at a time, each shown once ----------
const TIPS = [
  { id: 'jar', when: () => !!B && B.jars.some(j => B.t > j.t + .4), at: () => { const j = B.jars.find(j => B.t > j.t + .4); if (!j) return null; return D.toPage(j.x, j.y - 34); }, text: 'A supply jar. Tap it to smash it: buns heal your heroes, a chest pays coins, wine fills their energy.' },
  { id: 'glow', when: () => !!B && B.units.some(u => !u.dead && u.en >= 100), at: () => { const u = B.units.find(u => !u.dead && u.en >= 100); return D.toPage(u.x, u.y - 96); }, text: 'A glowing hero is full of energy. Tap it for its ultimate. Anything that glows in a fight can be tapped.' },
  { id: 'pal', when: () => !!B && run.pal && run.pw >= 100, at: () => $('#pal'), text: 'Your companion is ready. Tap their portrait to use their power.' },
  { id: 'gift', when: () => !B && C.giftReady(run) && run.fights === 0 && C.fielded(run) < 2, at: () => $('#gift'), get text() { return `${GENS[FORMS[C.units(run)[0]?.f]?.gen]?.name || 'Your leader'} is ready. Your next hero is free too. Tap here and pick one.`; } },
  { id: 'spin', when: () => !B && run.spins === 0 && !C.giftReady(run) && C.fielded(run), at: () => $('#spin'), text: 'Now spin. Three equal faces in a row, column or diagonal call that hero.' },
  { id: 'hold', when: () => run.spins > 0 && C.lim.holds(run) && mach.querySelector('.pair') && C.canSpin(run), at: () => mach.querySelector('.pair'), text: 'So close. Tap a tile to hold it, then spin again.' },
  { id: 'nudge', when: () => run.spins > 1 && run.nudges > 0, at: () => peeks[1], text: 'This row shows what comes next. Tap one to pull that reel down a step.' },
  { id: 'feed', when: () => !autoOn() && feedables().length > 0, at: () => { const p = feedables()[0][0]; return [...D.toPage(D.slotXY(p)[0], D.slotXY(p)[1] - 84)]; }, text: 'The same hero twice. Drag one onto the other: two of the same make 2 stars. The third star takes many more, so choose who you grow. Some merges turn out lucky.' },
  { id: 'allin', when: () => !B && !$('#allin').hidden && C.spinsLeft(run) > 4, at: () => $('#allin'), text: 'Plenty of coins. All in spins until they run out, holds good pairs and merges on the way. Tap again to stop. Spinning by hand gets more out of each coin.' },
  { id: 'auto', when: () => !B && S().stats.runs > 0 && !S().set.auto && !!$('#over .autoc') && !!$('#over [data-b=feedall]'), at: () => $('#over .autoc'), text: 'Tired of dragging? Optimise merges every double and fields your best team once. Auto keeps doing it for you.' },
  { id: 'fuse', when: () => !B && !!$('#over .chip.fusec'), at: () => $('#over .chip.fusec'), text: 'Two different heroes with 3 stars can fuse into someone new and much stronger. Tap here to see who. The first fusion of a journey is free.' },
  { id: 'rush', when: () => !!B && run.rushN > 0, at: () => $('#spin'), text: 'Your kills earned a free Rush spin. A line in a fight calls that hero\'s ultimate at once, so spin now.' },
  { id: 'twist', when: () => !B && !!run.twist && !!$('#over .twist'), at: () => $('#over .twist'), text: 'This battle has a twist. Tap here to see what changes, then plan for it.' },
  { id: 'marks', when: () => !!mach.querySelector('.cell .mk'), at: () => mach.querySelector('.cell .mk').parentElement, text: 'A marked tile. It pays a bonus when it is part of a winning line.' },
  { id: 'road', when: () => !B && run.phase === 'road' && !spinning, at: () => mach.querySelector('.start'), text: 'No rush. Every stop makes spins cheap again, so spin, merge and fuse here for as long as you like. Tap Onward to open the map.' },
  { id: 'fight', when: () => !B && run.phase === 'prep' && (run.spins > 2 || !C.canSpin(run)) && C.fielded(run), at: () => mach.querySelector('.start'), text: 'Ready when you are. You can keep spinning during the battle.' },
  { id: 'ult', when: () => !!B && run.ult >= 100, at: () => $('#me'), text: 'Your War Cry is ready. Tap your portrait to strike every enemy at once.' },
];
let tip = null;
function tips() {
  // Step aside while a hero is selected; the tip comes back afterwards.
  if (tip && ui.sel) { tip = null; $('#tip').hidden = true; if (B) { userPause = false; drawControls(); } }
  if (tip || spinning || allin || U.isOpen() || ui.sel || performance.now() < cutEnd || view !== 'game' || run.phase === 'reward' || run.trial && !B || D.hide.size && !B) { if (!tip && D.hide.size && !U.isOpen()) { clearTimeout(tips.h); tips.h = setTimeout(tips, 700); } return; }
  const t = TIPS.find(t => !S().tips[t.id] && t.when()); if (!t || (B && !['nudge', 'feed', 'glow', 'ult', 'pal', 'rush', 'jar'].includes(t.id))) return; const a = t.at(); if (!a) return;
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
  const s = S(), r = s.run, M = MM.march, buy = UPS.filter(u => (s.ups[u.id] || 0) < u.max && s.silver >= u.cost[s.ups[u.id] || 0]).length, daily = !s.daily[SV.day()] && s.stats.runs > 0, known = s.stats.runs > 0;
  const dot = (n, what) => n ? `<span class="dot" aria-label="${n} ${what}">${n > 99 ? '99+' : n}</span>` : '', t = (k, n, d, pic = k) => `<button class="btn tile" data-m="${k}">${A.img('ui', pic, 40)}${n}${d || ''}</button>`, rk = SV.rank(), pay = (k, n, what) => `<span aria-label="${n} ${what}">${A.img('ui', k, 24)}${D.fmt(n)}</span>`;
  M.begin(); $('#purse').innerHTML = `<button class="rankb" data-m="awards" aria-label="Rank: ${MM.RANKS[rk]}. ${Math.round(U.rankK() * 100)}% to the next rank">${U.badge(rk)}<span class="bar"><i style="width:${U.rankK() * 100}%"></i></span></button><button class="purse" data-m="purse">${pay('silver', s.silver, 'silver')}${pay('scroll', s.scr, 'scrolls')}${A.icon('help', 19)}</button>`; A.paint($('#purse'));
  $('#menu').innerHTML = `${known ? `<div class="marchbar"><button class="chestb" data-m="chest" id="chest"></button><button class="btn sm marchb" data-m="march">${A.img('ui', 'fight', 34)}<span>March ${M.next()}<small>${M.open(M.next()) ? STAGES[M.region(M.next())].name : 'Road closed'}</small></span></button></div>` : ''}
    <button class="btn go big ${r ? 'two' : ''}" data-m="${r ? 'resume' : 'play'}">${r ? `Continue<small>Act ${r.act + 1}, step ${(r.node?.r ?? 0) + 1}</small>` : known ? 'Campaign' : 'Play'}</button>${r ? '<button class="btn again" data-m="play">New campaign</button>' : ''}
    <button class="btn half violet" data-m="summon">${A.img('ui', 'scroll', 40)}Summon${dot(s.scr, 'scrolls')}</button><button class="btn half teal" data-m="heroes">${A.img('ui', 'heroes', 40)}Heroes${dot(Object.keys(s.news).length, 'new heroes')}</button>
    ${t('daily', 'Daily', daily ? '<span class="dot" aria-label="Today is open">!</span>' : '')}${t('crew', 'Friends', dot(Object.keys(MM.PALS).reduce((a, k) => a + SV.talksDue(k), 0), 'new talks'))}${t('ups', 'Stats', dot(buy, 'you can buy'))}${t('book', 'Codex')}${t('awards', 'Awards')}`; A.paint($('#menu')); $('#home .title p').textContent = MM.DEMO ? 'Free demo: the first two campaigns' : 'Spin. Summon. Fuse. Conquer.'; chest();
  poster();
}
// The chest on the front page shows how long the team has been on the road.
function chest() { const e = $('#chest'); if (!e) return; const h = MM.march.hours(), full = h >= MM.march.HOURS, m = Math.floor(h * 60), x = `${A.img('ui', 'chest', 58)}<span class="ct"><b>${full ? 'Chest full' : h < 1 / 60 ? 'Just set out' : (m >= 60 ? Math.floor(m / 60) + ' h ' : '') + m % 60 + ' min'}</b><span class="bar"><i style="width:${h / MM.march.HOURS * 100}%"></i></span></span>`; if (e.dataset.h !== x) { e.dataset.h = x; e.innerHTML = x; A.paint(e); } e.classList.toggle('full', full); }
setInterval(() => view === 'home' && !U.isOpen() && chest(), 20000);
// Your team marches across the front page, with your leader in front.
function poster() {
  const s = S(), best = [...s.team].sort((a, b) => SV.might(b) - SV.might(a)), lead = SV.leader(), list = !s.first ? ['guanyu', 'zhaoyun', 'lubu', 'diaochan', 'sunshangxiang'] : [lead, ...best.filter(g => g !== lead)];
  const side = innerWidth > innerHeight && innerHeight <= 520; MM.road.set({ team: list, region: MM.march.region(MM.march.next()), n: MM.march.next(), side, top: $('.title').getBoundingClientRect().bottom, bottom: side ? innerHeight - 6 : $('#menu').getBoundingClientRect().top }); MM.road.frame(0, calm());
}
const MENU = { play: () => { const first = done => S().first ? done() : U.first(done); !S().stats.runs && !S().run ? U.story('intro', () => first(() => app.begin({ stage: 0, diff: 0, pal: null, ups: S().ups }))) : first(() => U.setup()); }, purse: () => U.purse(), chest: () => U.march(true), march: () => MM.march.open(MM.march.next()) ? app.march() : U.march(), summon: () => U.summon(), heroes: () => U.heroes(), resume: () => { const r = SV.cleanRun(S().run); if (!r) { S().run = null; U.toast('That journey could not be opened, so it was closed'); return home(); } show(r); }, daily: () => U.daily(), ups: () => U.upgrades(), crew: () => U.crew(), book: () => U.book(), awards: () => U.awards(), settings: () => U.settings(), help: () => U.help() };
$('#gear').innerHTML = A.icon('gear', 26);
// The painted title. The plain word stays until it has loaded.
{ const i = new Image(); i.alt = 'Gatespin'; i.onload = () => { A.word = i; $('.title h1').replaceChildren(i); if (view === 'home') poster(); }; i.src = A.src('logo'); }
$('#home').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { au.boot(); au.play('tap'); MENU[b.dataset.m](); } });
function show(r) { run = r; news = []; held = []; A.want(Object.values(r.team)); B = null; spinning = null; userPause = false; view = 'game'; $('#home').hidden = true; $('#game').hidden = false; D.clear(); D.resize(); au.key([0, -2, 2, 3, -4, -5][run.stage]); au.mode('calm'); refresh(); if (run.phase === 'reward' || run.phase === 'road') next(); }
// Yan the post rider turns up after the first battle in the hills, and joins if nobody else has.
function next() { const meet = () => { if (!run.pal && !run.daily) { run.pal = 'wren'; run._m = null; run.plv = S().talks.wren || 0; save(); refresh(); U.toast('<b>Yan joins you</b>+1 nudge each battle', 'gold', 3000); } U.next(); }; if (run.stage === 0 && !run.daily && !run.endless && !run.trial && run.act === 0 && run.fights === 1 && (!S().scenes.g0_in || !run.pal)) U.story('g0_in', meet); else U.next(); }

const app = MM.app = {
  grant, collect, next, opened: () => { D.banner(run.node.k === 'boss' ? 'General' : NODES[run.node.k].name, run.node.k === 'boss' ? MONS[C.bossOf(run)].name : run.path.length === 1 && run.act === 0 && run.stage ? STAGES[run.stage].rule : run.twist ? TWISTS[run.twist].name : ''); act(); },
  // One step on the map.
  walk: c => { const k = C.walk(run, c); if (!k) return; au.play(k === 'boss' || k === 'elite' ? 'boss' : k === 'chest' || k === 'shop' ? 'gift' : 'start'); drain(); save(); if (run.phase === 'prep') { U.close(); app.opened(); } else U.next(); },
  rest: (what, p) => { const r = C.rest(run, what, p); if (!r) return au.play('no'); drain(); save(); U.quiet(); refresh();
    if (what === 'fix') { au.play('heal'); U.toast(`<b>Wall repaired</b>+${r.hp} health`, 'gold'); } else { const [x, y] = D.slotXY(p); D.glow(x, y); au.play('up'); D.text(x, y - 90, what === 'train' ? `+${r.pts} merges` : POWERS[r.k].name, '#ffce4a', 20, 1.3); }
    setTimeout(() => view === 'game' && !U.isOpen() && U.next(), calm() ? 500 : 1300); },
  buy: i => { const r = C.buy(run, i); if (!r) return au.play('no'); au.play('buy'); if (r.o.t === 'relic') S().relics[r.o.id] = 1; if (r.placed?.sold) U.toast(`No room. Sold it for ${r.placed.sold} coins`); drain(); save(); refresh(); U.shop(1); },
  leave: () => { C.leave(run); save(); U.next(); },
  // Two heroes with 3 stars become one new hero.
  fuse: (a, b) => { const r = C.fuse(run, a, b); if (!r) return au.play('no'); const G = GENS[r.id], s = S(), fresh = !s.myth[r.id], m0 = SV.mastery(s.myth[r.id] || 0); s.myth[r.id] = (s.myth[r.id] || 0) + 1; const m1 = SV.mastery(s.myth[r.id]); hideTip(['fuse']); U.close(); ui.sel = null; au.play('fuse');
    if (S().set.cuts && !calm()) { bigCut({ gen: r.id, zh: G.zh, small: fresh ? 'New mythic hero' : 'Fusion', name: G.name, col: RAR.M.col, full: true, ur: 1 }); cutLast = performance.now(); }
    const [x, y] = D.slotXY(r.at || b); D.glow(x, y); D.confetti(120); D.jolt(9); quip('fuse', .7); U.toast(m1 > m0 ? `<b>${G.name}: mastery ${m1}</b>Stronger in every journey from now on` : `<b>${G.name}</b>${G.d[0]}`, 'gold', 3600);
    grant('fuse1'); const n = Object.keys(s.myth).length; if (n >= 5) grant('fuse5'); if (n >= 15) grant('fuse15'); act(); },
  march: () => { const M = MM.march; if (!M.open(M.next())) return U.march(); show(M.setup()); go1(); }, tryOut: id => { show(MM.march.tryOut(id)); go1(); },
  get run() { return run; }, get B() { return B; }, get foe() { return foe; },
  raise: i => { const r = C.takeShade(run, i); au.play('raise'); drain(); save(); U.close(); D.confetti(0); D.banner(r.all ? 'Your ghosts grow' : MONS[r.k].name, r.all ? 'All of them gained a level' : r.lv > 1 ? 'Ghost soldier, level ' + r.lv : 'Joins your ghost soldiers', 1); refresh(); setTimeout(() => view === 'game' && !U.isOpen() && U.next(), 1250); },
  skill: i => { C.takeSkill(run, i); au.play('up'); drain(); save(); U.close(); refresh(); U.next(); },
  checkRank: done => { const r = SV.rank(); if (r > S().rk) { S().rk = r; SV.persist(); U.rankUp(r, done); } }, refresh: () => { if (view === 'home') { if (!U.isOpen()) home(); } else refresh(); }, save, home: () => { if (view === 'game') save(); home(); },
  settings: () => { au.set(S().set); document.body.classList.toggle('calm', S().set.calm); },
  begin: o => { const old = SV.cleanRun(S().run); if (old && !old.daily) { C.endWave(old, { win: false }); S().silver += old.over.silver; S().scr += old.over.scrolls; U.toast(`<b>Your last journey is over</b>+${old.over.silver} silver, +${plural(old.over.scrolls, 'scroll')}`); } const n = S().stats.runs, r = C.newRun({ rank: o.daily ? 0 : SV.rank(), omens: true, feat: o.daily ? 99 : n, known: o.daily ? NEWR.length : SV.known(), ...(o.daily ? {} : { team: SV.teamMap(), plus: SV.plusMap(), lvl: S().lv, lead: SV.leader() }), rate: MM.march.rate().silver, ...o }); if (o.date) r.date = o.date; S().run = null; const id = `g${r.stage}_in`, go = () => { show(r); save(); }; const fresh = o.daily ? [] : FEATS.filter(f => f.at === n); const on = () => r.stage && !o.daily && !o.endless ? U.story(id, go) : go(); fresh.length ? U.feat(fresh, on) : on(); },
  take: i => { const r = C.choose(run, i); if (!r) return; if (r.o?.t === 'relic') S().relics[r.o.id] = 1; if (r.placed?.at) arriveFx(r.placed, [200, 420]); U.close(); if (run.phase === 'reward') { drain(); save(); refresh(); return U.next(); } if (r.o?.t === 'omen') D.banner(MM.OMENS[r.o.id].name, MM.OMENS[r.o.id].desc, 1); if (run.found) { S().relics[run.found] = 1; U.toast(`<b>${RELICS[run.found].name}</b>${RELICS[run.found].desc}`, 'gold', 3000); delete run.found; } act(); setTimeout(() => view === 'game' && !U.isOpen() && run.phase === 'road' && U.next(), r.placed?.at && !calm() ? 1100 : r.o?.t === 'omen' && !calm() ? 1200 : 60); },
  gift: f => { const r = C.takeGift(run, f); if (!r) return; hideTip(['gift']); au.play('gift'); arriveFx(r, centre($('#gift'))); act(); },
  giveUp: () => { B = null; if (run.trial) { const t = run.tryOut; home(); return t && U.hero(t); } run.gaveUp = true; au.mode('calm'); C.endWave(run, { win: false }); drain(); finish(); },
  swap: o => { SV.S = o; SV.persist(); app.settings(); if (view === 'home') home(); },
};

// Marches start by themselves.
const go1 = () => setTimeout(() => view === 'game' && run?.trial && !B && fight(), calm() ? 300 : 900);
const DO = {
  fight, road: () => { if (B || run.trial || run.phase === 'reward') return; au.play('tap'); ui.sel = null; U.road(run.phase !== 'road'); }, fuse: () => { au.play('tap'); const s = ui.sel; ui.sel = null; U.fuse(s); }, speed: () => { S().set.speed = S().set.speed % 3 + 1; au.play('tap'); SV.persist(); drawControls(); }, hold: () => { userPause = !userPause; au.play('tap'); drawControls(); }, deck: () => U.deck(), purse: () => U.purse(), pause: () => U.pause(), wave: () => U.wave(), kings: () => U.kings(), pal: () => { if (B && !ending && run.pw >= 100) return partner(); au.play('tap'); U.pal(); }, me: () => { if (B && !ending && run.ult >= 100) return overdrive(); au.play('tap'); U.hunter(); }, feedall: () => optimise(), allin: allIn, auto: () => { S().set.auto = !S().set.auto; seen = ''; hideTip(['auto']); au.play('tap'); SV.persist(); refresh(); if (S().set.auto) U.toast('<b>Auto is on</b>Doubles merge, your best heroes take the field, and glowing powers go off by themselves. Fusing stays your choice.'); },
  mergehelp: () => { au.play('tap'); U.merge(); }, repow: b => { if (C.rerollPower(run, ui.sel, +b.dataset.i)) { au.play('lever'); act(); } else au.play('no'); },
  unsel: () => { ui.sel = null; refresh(); }, sell: () => { const v = C.sell(run, ui.sel); ui.sel = null; au.play('coin'); U.toast(`Sold for ${v} coins`); act(); },
};
$('#game').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || U.isOpen()) return; au.boot();
  if (allin && b.dataset.b !== 'allin') { allin.stop = true; return; }
  if (b.dataset.b) { if (!ending || ['pause', 'deck', 'speed'].includes(b.dataset.b)) { if (ending && b.dataset.b !== 'speed') return; if (['deck', 'pause', 'wave', 'kings', 'purse'].includes(b.dataset.b)) au.play('tap'); DO[b.dataset.b](b); } return; }
  if (allin) { allin.stop = true; return; }
  if (b.id === 'spin') return doSpin(); if (ending) return;
  if (b.id === 'gift') { if (C.giftReady(run) && !spinning) { hideTip(['gift']); U.gift(); } return; }
  if (b.dataset.n != null) return doNudge(+b.dataset.n);
  if (b.dataset.h != null && !spinning) { if (!run.spins) { U.toast('Spin first, then hold what you like'); return; } if (C.toggleHold(run, +b.dataset.h)) { au.play('hold'); hideTip(['hold']); } else { au.play('no'); const i = +b.dataset.h; U.toast(run.used.includes(i) ? 'That tile is already used' : run.grid[i] === 'curse' ? 'A curse cannot be held' : `You can hold ${plural(C.lim.holds(run), 'tile')}`); } drawMachine(); drawControls(); }
});
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || view !== 'game' || U.isOpen() || /TEXTAREA|INPUT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === 'm') return DO.road();
  if (k === 's') $('#spin').click(); else if (k === 'v') { if (!$('#allin').hidden) $('#allin').click(); } else if (k === 'o') $('#over [data-b=feedall]')?.click(); else if (k === 't') $('#over .autoc')?.click(); else if (k === 'f') mach.querySelector('.start')?.click(); else if (k === 'd') overdrive(); else if (k === 'a') partner(); else if (k === 'g') { const j = B && !ending && !userPause && B.jars.find(j => B.t >= j.t); if (j) crack(j.id); } else if (k === 'x') mach.querySelector('[data-b=speed]')?.click(); else if (k === 'p' || k === 'escape') DO.pause(); else if ('qwe'.includes(k)) peeks['qwe'.indexOf(k)].click(); else if (k >= '1' && k <= '9') cells[k - 1].click();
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
