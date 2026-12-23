// Everything that opens as a sheet: choosing a run, rewards, upgrades, cookbook, settings, results.
(() => {
const MM = globalThis.MM, { FAMS, SYMS, FAM, FLAV, FLAV_AT, FORMS, TRAITS, CHARMS, GHOSTS, STAGES, DIFFS, STALLS, UPS, ACH, DAILY } = MM, C = MM.core, A = MM.art, SV = MM.save, au = MM.audio;
const $ = s => document.querySelector(s), sheet = $('#sheet'), box = $('#sheet-in'), toasts = $('#toasts');
const U = MM.ui = {}, app = () => MM.app, S = () => SV.S;
const NAME = { ...Object.fromEntries(FAMS.map(f => [f, FAM[f].name])), chilli: 'Chilli', coin: 'Coin', smoke: 'Smoke' };
U.NAME = NAME;
const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');

// ---- one dialog for every sheet ----
let acts = {}, shut = null;
U.open = (html, on = {}, o = {}) => {
  const keep = o.keep && sheet.open ? box.scrollTop : 0;
  box.innerHTML = html; A.paint(box); acts = on; shut = o.close === false ? null : (o.close || (() => {}));
  const h = box.querySelector('h2'); if (h) h.id = 'sheet-title';
  if (!sheet.open) { sheet.showModal(); }
  sheet.append(toasts); box.scrollTop = keep;
  if (!o.keep) { box.tabIndex = -1; box.focus({ preventScroll: true }); }
  if (o.after) o.after(box);
};
U.close = () => { if (!sheet.open) return; const f = shut; sheet.close(); document.body.append(toasts); box.innerHTML = ''; acts = {}; shut = null; if (f) f(); MM.app && app().refresh(); };
U.isOpen = () => sheet.open;
box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a === 'close') { au.play('tap'); return U.close(); } const f = acts[b.dataset.a]; if (f) f(b.dataset.v, b); });
sheet.addEventListener('cancel', e => { e.preventDefault(); if (shut) U.close(); });
sheet.addEventListener('click', e => { if (e.target === sheet && shut) U.close(); });
const X = `<button class="ic" data-a="close" aria-label="Close">${A.icon('close', 22)}</button>`;
const head = (t, x = X) => `<div class="shead"><h2>${t}</h2>${x}</div>`;
U.toast = (html, cls = '', ms = 2200) => { while (toasts.children.length > 1) toasts.firstChild.remove(); const d = document.createElement('div'); d.className = 'toast ' + cls; d.innerHTML = html; toasts.append(d); setTimeout(() => d.remove(), ms); };
const stamps = n => `${A.icon('stamp', 18)}${n.toLocaleString('en')}`;

// ---- choosing a run ----
U.setup = () => {
  const L = S().last; if (!SV.open.stage(L.stage)) L.stage = 0; if (!SV.open.stall(L.stall)) L.stall = 0;
  const show = keep => {
    if (L.endless && !SV.open.endless(L.stage)) L.endless = false; while (!SV.open.diff(L.stage, L.diff)) L.diff--;
    const best = L.endless ? (S().end[L.stage] ? `Best: wave ${S().end[L.stage]}` : 'How far can you go?') : S().clears[L.stage + '-' + L.diff] ? `Cleared. Best ${(S().best[L.stage + '-' + L.diff] || 0).toLocaleString('en')}` : 'Not cleared yet';
    const run = S().run, x = keep ? box.querySelector('.scroller')?.scrollLeft : null;
    U.open(`${head('Where tonight?')}
      <p class="lead">${run ? `Starting here ends your saved run at wave ${run.wave}. You keep its stamps.` : 'Pick a street, a length and a stall.'}</p>
      <div class="scroller">${STAGES.map((s, i) => { const ok = SV.open.stage(i); return `<button class="place" data-a="stage" data-v="${i}" aria-pressed="${L.stage === i}" ${ok ? '' : 'disabled'}><canvas data-st="${i}" width="500" height="236"></canvas><div><h3 class="row">${ok ? '' : A.icon('lock', 17)}${s.name}</h3><p>${ok ? s.rule : `Clear ${STAGES[i - 1].name} to open this street.`}</p></div></button>`; }).join('')}</div>
      <div class="lab">Length <small>${best}</small></div>
      <div class="seg">${DIFFS.map((d, i) => `<button data-a="diff" data-v="${i}" aria-pressed="${!L.endless && L.diff === i}" ${SV.open.diff(L.stage, i) ? '' : 'disabled'}>${d.name}<small>${SV.open.diff(L.stage, i) ? d.waves + ' waves' : 'Locked'}</small></button>`).join('')}<button data-a="end" aria-pressed="${L.endless}" ${SV.open.endless(L.stage) ? '' : 'disabled'}>Endless<small>${SV.open.endless(L.stage) ? 'No limit' : 'Locked'}</small></button></div>
      <div class="lab">Stall <small>Each one stocks different tiles</small></div>
      <div class="stalls">${STALLS.map((s, i) => { const ok = SV.open.stall(i); return `<button class="stall" data-a="stall" data-v="${i}" aria-pressed="${L.stall === i}" ${ok ? '' : 'disabled'}><h3 class="row">${ok ? '' : A.icon('lock', 15)}${s.name}</h3>${ok ? s.perk : s.need.text + ' to unlock.'}</button>`; }).join('')}</div>
      <div class="foot stick"><button class="btn go" data-a="go">Open for business</button></div>`, {
      stage: v => { L.stage = +v; au.play('tap'); show(1); }, diff: v => { L.diff = +v; L.endless = false; au.play('tap'); show(1); }, end: () => { L.endless = true; au.play('tap'); show(1); }, stall: v => { L.stall = +v; au.play('tap'); show(1); },
      go: () => { U.close(); app().begin({ stage: L.stage, diff: L.endless ? 1 : L.diff, stall: L.stall, endless: L.endless, ups: S().ups }); },
    }, { keep, after: b => { b.querySelectorAll('[data-st]').forEach(e => { const g = e.getContext('2d'); g.scale(1.25, 1.25); g.translate(0, 90); A.scene(g, STAGES[e.dataset.st], 0, -90, 400); g.drawImage(A.sprite('ghost', STAGES[e.dataset.st].boss, 256), 150, -38, 104, 104); }); const sc = b.querySelector('.scroller'); if (x != null) sc.scrollLeft = x; else { const p = sc.children[L.stage]; sc.scrollLeft = p.offsetLeft - (sc.clientWidth - p.offsetWidth) / 2; } } });
  };
  show(0);
};

U.daily = () => {
  const d = SV.dailyFor(SV.day()), got = S().daily[d.date], tw = d.daily.map(id => DAILY.find(x => x.id === id));
  const past = Object.entries(S().daily).sort().reverse().filter(([k]) => k !== d.date).slice(0, 5);
  U.open(`${head('Daily special')}<p class="lead">A new one each day, the same for everyone who plays. 12 waves on ${STAGES[d.stage].name} with the ${STALLS[d.stall].name}. Upgrades are switched off, so it is a fair contest.</p>
    <div class="list">${tw.map(t => `<div class="li"><span style="color:var(--red)">${A.icon('cal', 24)}</span><span><b>${t.name}</b>${t.desc}</span><i></i></div>`).join('')}</div>
    <div class="nums"><div><b>${got ? got.score.toLocaleString('en') : '-'}</b>Best today</div><div><b>${got ? (got.win ? 'Yes' : 'No') : '-'}</b>Cleared today</div><div><b>${Object.values(S().daily).filter(x => x.win).length}</b>Days cleared</div></div>
    ${past.length ? `<div class="lab">Earlier days</div><div class="list">${past.map(([k, v]) => `<div class="li ${v.win ? '' : 'off'}">${A.icon(v.win ? 'tick' : 'cal', 20)}<span>${k}</span><span class="n">${v.score.toLocaleString('en')}</span></div>`).join('')}</div>` : ''}
    <div class="foot"><button class="btn go" data-a="go">${got ? 'Play again' : 'Start'}</button></div>`, { go: () => { U.close(); app().begin({ stage: d.stage, diff: 1, stall: d.stall, seed: d.seed, daily: d.daily, ups: {}, date: d.date }); } });
};

// ---- rewards ----
const optView = (o, run) => {
  if (o.t === 'charm') { const c = CHARMS[o.id]; return { r: c.r, pic: A.icon(charmIcon(o.id), 34), h: c.name, p: c.desc, tag: ['', 'Common', 'Rare', 'Legendary'][c.r] }; }
  if (o.t === 'add') { const k = Object.keys(o.add); return { r: k[0] === 'chilli' ? 2 : 1, pic: A.img('sym', k[0], 54), h: k.map(x => `+${o.add[x]} ${NAME[x]}`).join(', '), p: k[0] === 'chilli' ? 'A wild tile. It completes any line.' : k[0] === 'coin' ? 'A line of coins pays 34 coins.' : `Shows up more often on your reels. You have ${k.map(x => run.pantry[x]).join(' and ')} now.` }; }
  if (o.t === 'cut') return { r: 1, pic: A.img('sym', o.cut, 54), h: `Remove 3 ${NAME[o.cut]}`, p: `Fewer kinds of tile means more lines. You have ${run.pantry[o.cut]} now.` };
  if (o.t === 'swap') return { r: 1, pic: A.img('sym', o.to, 54), h: `Swap ${Math.min(3, run.pantry[o.from])} ${NAME[o.from]} for ${NAME[o.to]}`, p: 'The same number of tiles, more of what you want.' };
  if (o.t === 'coins') return { r: 1, pic: A.img('sym', 'coin', 54), h: `${o.n} coins`, p: 'Spend them on spins.' };
  if (o.t === 'fix') return { r: 1, pic: `<span style="color:var(--red)">${A.icon('heart', 36)}</span>`, h: `Repair ${o.n} health`, p: `The stall has ${run.hp} of ${C.lim.stall(run)}.` };
  return { r: FORMS[o.f].star, pic: A.img('dish', o.f, 62), h: FORMS[o.f].name, p: FORMS[o.f].desc };
};
const charmIcon = id => { const m = CHARMS[id].m, a = CHARMS[id].add; if (a) return 'crate'; if (m.holds || m.nudges || m.free || m.pot || m.fifth || m.spinDisc) return 'redo'; if (m.interest || m.lineCoin || m.waveCoin || m.hoard || m.coinMul) return 'coin'; if (m.hp || m.heal || m.stall > 0 || m.frontHp || m.revive) return 'heart'; if (m.hands || m.double || m.firstExtra || m.goldwok || m.star2 || m.traits) return 'cup'; if (m.fusion) return 'merge'; if (m.ghostSlow) return 'down'; return 'up'; };
U.charmIcon = charmIcon;
U.reward = () => {
  const run = app().run, of = run.offer, k = run.lastKind, p = run.pay;
  const lead = of.kind === 'heirloom' ? 'A family heirloom. Pick one to start with.' : `You earned ${p.base} coins${p.inter ? ` and ${p.inter} interest` : ''}. ${of.kind === 'charm' ? 'Pick one to keep for this run.' : 'Pick a change to your pantry.'}`;
  const rc = C.lim.reroll(run);
  U.open(`<div class="banner"><h2>${of.kind === 'heirloom' ? 'Before you open' : `${k === 'boss' ? 'Boss beaten' : 'Wave ' + (run.wave - 1) + ' cleared'}`}</h2><p>${lead}</p></div>
    <div class="opts">${of.opts.map((o, i) => { const v = optView(o, run); return `<button class="opt r${Math.min(3, v.r)}" data-a="take" data-v="${i}"><span class="pic">${v.pic}</span><span><h3>${v.h}</h3><p>${v.p}</p>${v.tag ? `<span class="rar">${v.tag}</span>` : ''}</span></button>`; }).join('')}</div>
    <div class="foot"><button class="btn sm" data-a="re" ${run.coins < rc ? 'disabled' : ''}>${A.icon('redo', 18)}Reroll ${rc ? `<span class="row" style="gap:3px">${A.icon('coin', 15)}${rc}</span>` : 'free'}</button><button class="btn sm" data-a="pan">${A.icon('crate', 18)}Pantry</button></div>`, {
    take: v => { au.play('buy'); app().take(+v); }, re: () => { if (C.reroll(run)) { au.play('lever'); app().save(); U.reward(); } else au.play('no'); }, pan: () => U.pantry(U.reward),
  }, { close: false });
};

// ---- dish choices ----
const dishOpt = (f, a, v, note = '') => `<button class="opt r${FORMS[f].star >= 3 ? 3 : FORMS[f].star}" data-a="${a}" data-v="${v}"><span class="pic">${A.img('dish', f, 62)}</span><span><h3>${FORMS[f].name}</h3><p>${FORMS[f].desc}</p>${note}</span></button>`;
U.evolve = u => {
  const o = C.evoOptions(u);
  U.open(`${head(`${FORMS[u.f].name} earned a star`)}<p class="lead">Choose what it becomes. The next star follows the same path.</p><div class="opts">${o.map((f, i) => dishOpt(f, 'go', i)).join('')}</div>`, { go: v => { const id = u.id; shut = null; app().evolve(id, +v); U.close(); } });
};
U.pot = () => {
  const run = app().run; U.open(`${head('Simmer pot')}<p class="lead">Pick any dish. The pot fills again when spins come up empty.</p><div class="opts">${C.potChoices(run).map(f => dishOpt(f, 'go', f)).join('')}</div>`, { go: f => { U.close(); app().pot(f); } });
};

// ---- during a run ----
U.pantry = back => {
  const run = app().run, all = SYMS.map(s => [s, s === 'smoke' ? run.smoke : run.pantry[s] || 0]).filter(x => x[1]), sum = all.reduce((a, x) => a + x[1], 0);
  U.open(`${head('Your pantry', back ? '' : X)}<p class="lead">Every reel draws from these ${sum} tiles. More of one kind means more lines of it.</p>
    <div class="pan">${all.sort((a, b) => b[1] - a[1]).map(([s, n]) => `<div class="hbar">${A.img('sym', s, 38)}<div><span><b>${NAME[s]}</b></span><div class="bar"><i style="width:${n / sum * 100}%"></i></div></div><em>${n} (${Math.round(n / sum * 100)}%)</em></div>`).join('')}</div>
    <div class="lab">Charms <small>${run.charms.length || 'None yet'}</small></div><div class="list">${run.charms.map(id => `<div class="li"><span style="color:var(--teal)">${A.icon(charmIcon(id), 24)}</span><span><b>${CHARMS[id].name}</b>${CHARMS[id].desc}</span><i></i></div>`).join('')}</div>
    ${back ? '<div class="foot"><button class="btn go" data-a="back">Back to rewards</button></div>' : ''}`, { back }, back ? { close: back } : {});
};
U.flavours = () => {
  const run = app().run, f = C.flavours(run), k = 1 + C.M(run, 'flav');
  const val = (x, t) => { const v = FLAV[x].v[t] * 100 * k; return FLAV[x].text(Number.isInteger(+v.toFixed(1)) ? v.toFixed(0) : v.toFixed(1)); };
  U.open(`${head('Flavours')}<p class="lead">Different dishes that share a flavour help the whole field. Copies of the same dish count once.</p><div class="list">${Object.keys(FLAV).map(x => `<div class="li ${f[x].tier ? '' : 'off'}"><i style="width:22px;height:22px;border-radius:50%;background:${FLAV[x].col};border:3px solid var(--ink)"></i><span><b>${FLAV[x].name}</b>${FLAV_AT.map((n, t) => `<span style="${f[x].tier > t ? 'font-weight:900;color:var(--ink)' : ''}">${n} dishes: ${val(x, t)}</span>`).join('<br>')}<br>From: ${FAMS.filter(q => FAM[q].fl.includes(x)).map(q => FAM[q].name).join(', ')}</span><span class="n">${f[x].n}</span></div>`).join('')}</div>`);
};
U.wave = () => {
  const run = app().run, p = MM.battle.preview(run), keys = [...new Set(Object.keys(p))];
  U.open(`${head('Wave ' + run.wave)}<p class="lead">${STAGES[run.stage].rule}</p><div class="list">${keys.map(k => { const id = k.replace('*', ''), g = GHOSTS[id]; return `<div class="li">${A.img('ghost', id, 48)}<span><b>${g.name}${k.endsWith('*') ? ' (elite)' : g.boss ? ' (boss)' : ''}</b>${g.desc}</span><span class="n">x${p[k]}</span></div>`; }).join('')}</div>`);
};
U.pause = () => {
  const run = app().run;
  U.open(`${head('Paused')}<p class="lead">${run.daily ? 'Daily special' : STAGES[run.stage].name + ', ' + (run.endless ? 'Endless' : DIFFS[run.diff].name)}. ${app().B ? 'If you leave now, this wave starts again from its beginning.' : 'Your run is saved.'}</p>
    ${settingRows()}
    <div class="foot"><button class="btn go" data-a="close">Keep playing</button><button class="btn" data-a="home">Main menu</button></div><div class="foot" style="margin-top:10px"><button class="btn sm" data-a="help">${A.icon('help', 18)}How to play</button><button class="btn sm" data-a="end">Close the stall</button></div>`, {
    ...settingActs(() => U.pause()), home: () => { U.close(); app().home(); }, help: () => U.help(U.pause),
    end: () => U.open(`${head('Close the stall?', '')}<p class="lead">This ends the run at wave ${run.wave}. You keep the stamps you earned.</p><div class="foot"><button class="btn red" data-a="yes">End this run</button><button class="btn" data-a="no">Keep playing</button></div>`, { yes: () => { shut = null; U.close(); app().giveUp(); }, no: U.close }),
  });
};

// ---- results ----
U.over = (r, extra) => {
  const run = r, o = run.over, st = run.stats, top = Object.entries(st.dmg).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = top[0]?.[1] || 1;
  toasts.replaceChildren();
  U.open(`<div class="banner ${o.win ? 'gold' : 'bad'}"><div class="row">${A.img('dish', top[0]?.[0] || 'satay', 78)}</div><h2>${o.win ? 'Sold out!' : run.endless || run.gaveUp ? 'Closing time' : 'The ghosts got in'}</h2><p>${o.win ? `${STAGES[run.stage].name} is safe tonight.` : `You held ${o.waves} ${o.waves === 1 ? 'wave' : 'waves'}. Spend your stamps and go again.`}</p></div>
    <div class="nums"><div><b>${o.waves}</b>Waves</div><div><b>${o.score.toLocaleString('en')}</b>${extra.best ? 'New best' : 'Score'}</div><div><b>+${extra.stamps}</b>Stamps</div></div>
    ${extra.news.length ? `<div class="list">${extra.news.map(n => `<div class="li"><span style="color:var(--red)">${A.icon(n[0], 24)}</span><span><b>${n[1]}</b>${n[2]}</span><i></i></div>`).join('')}</div>` : ''}
    ${top.length ? `<div class="lab">Best dishes <small>by damage</small></div>${top.map(([f, n]) => `<div class="hbar">${A.img('dish', f, 38)}<div><span><b>${FORMS[f].name}</b>${MM.draw.fmt(n)}</span><div class="bar"><i style="width:${n / mx * 100}%"></i></div></div></div>`).join('')}` : ''}
    <p class="lead" style="margin:14px 0 0">${st.spins} spins, ${st.lines} lines, best spin ${st.best} ${st.best === 1 ? 'line' : 'lines'}, ${st.kills} ghosts, ${st.fused} fusions.</p>
    <div class="foot stick"><button class="btn go" data-a="again">${o.win && !run.daily ? 'Next run' : 'Try again'}</button><button class="btn" data-a="ups">Upgrades</button><button class="btn" data-a="home">Main menu</button></div>`, {
    again: () => { shut = null; U.close(); app().home(); run.daily ? U.daily() : U.setup(); }, ups: () => { shut = null; U.close(); app().home(); U.upgrades(); }, home: () => { shut = null; U.close(); app().home(); },
  }, { close: () => app().home() });
};

// ---- long term ----
U.upgrades = keep => {
  const s = S(), groups = [...new Set(UPS.map(u => u.g))];
  U.open(`${head('Upgrades')}<p class="row d" style="gap:6px;font-size:22px;margin-top:4px">${stamps(s.stamps)} stamps</p><p class="lead">These help every run except the daily special.</p>
    ${groups.map(g => `<div class="lab">${g}</div><div class="ups">${UPS.filter(u => u.g === g).map(u => { const n = s.ups[u.id] || 0, c = u.cost[n], full = n >= u.max; return `<div class="up"><div><h3>${u.name}<span class="pips2" role="img" aria-label="${n} of ${u.max}">${Array.from({ length: u.max }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span></h3><p>${u.desc}${u.max > 1 ? ' per level' : ''}</p></div><button class="btn sm ${!full && s.stamps >= c ? 'go' : ''}" data-a="buy" data-v="${u.id}" ${full || s.stamps < c ? 'disabled' : ''} aria-label="${full ? u.name + ', done' : `Buy ${u.name} for ${c} stamps`}">${full ? 'Done' : stamps(c)}</button></div>`; }).join('')}</div>`).join('')}`, {
    buy: id => { const u = UPS.find(x => x.id === id), n = s.ups[id] || 0; if (n >= u.max || s.stamps < u.cost[n]) return; s.stamps -= u.cost[n]; s.ups[id] = n + 1; au.play('buy'); SV.persist(); U.upgrades(true); },
  }, { keep });
};
U.book = (tab = 'dish') => {
  const s = S(), T = { dish: 'Dishes', fuse: 'Fusions', ghost: 'Ghosts', charm: 'Charms' };
  const fus = Object.values(FORMS).filter(f => f.star === 4), dishes = Object.values(FORMS).filter(f => f.star !== 4);
  const n = { dish: [dishes.filter(f => s.seen[f.id]).length, dishes.length], fuse: [fus.filter(f => s.seen[f.id]).length, fus.length], ghost: [Object.keys(s.ghosts).length, Object.keys(GHOSTS).length], charm: [Object.keys(s.charms).length, Object.keys(CHARMS).length] };
  const li = (ok, kind, id, h, p) => `<div class="li ${ok ? '' : 'off'}">${ok ? A.img(kind, id, 54) : A.img('dark', (kind === 'ghost' ? '!' : '.') + id, 54)}<span><b>${ok ? h : 'Not found yet'}</b>${p}</span><i></i></div>`;
  const stars = k => `<span class="stars">${'★'.repeat(k)}</span> `;
  const rows = {
    dish: () => dishes.sort((a, b) => a.star - b.star || 0).map(f => li(s.seen[f.id], 'dish', f.id, f.name, f.star === 5 ? (s.seen[f.id] ? 'Chef. ' + f.desc : 'Line up 3 chillies.') : stars(f.star) + (s.seen[f.id] ? f.desc : f.star === 1 ? `Cook ${FAM[f.fam].name}.` : `Raise ${FAM[f.fam].name} to ${f.star} stars.`))).join(''),
    fuse: () => fus.map(f => li(s.seen[f.id], 'dish', f.id, f.name, `${FAM[f.fam].name} + ${FAM[f.fam2].name}, both at 2 stars.${s.seen[f.id] ? '<br>' + f.desc : ''}`)).join(''),
    ghost: () => Object.entries(GHOSTS).map(([k, g]) => li(s.ghosts[k], 'ghost', k, g.name, s.ghosts[k] ? g.desc : g.boss ? 'A boss.' : `Appears from wave ${g.from}.`)).join(''),
    charm: () => Object.entries(CHARMS).sort((a, b) => a[1].r - b[1].r).map(([k, c]) => `<div class="li ${s.charms[k] ? '' : 'off'}"><span style="color:${['', 'var(--teal)', 'var(--mango2)', 'var(--red)'][c.r]}">${A.icon(s.charms[k] ? charmIcon(k) : 'lock', 26)}</span><span><b>${s.charms[k] ? c.name : 'Not found yet'}</b>${s.charms[k] ? c.desc : ''}</span><span class="rar">${['', 'Common', 'Rare', 'Legendary'][c.r]}</span></div>`).join(''),
  };
  U.open(`${head('Cookbook')}<p class="lead">${n[tab][0]} of ${n[tab][1]} found.</p><div class="seg" style="margin-bottom:12px">${Object.keys(T).map(k => `<button data-a="tab" data-v="${k}" aria-pressed="${k === tab}">${T[k]}<small>${n[k][0]}/${n[k][1]}</small></button>`).join('')}</div><div class="list">${rows[tab]()}</div>`, { tab: v => { au.play('tap'); U.book(v); } });
};
U.awards = () => {
  const s = S(), done = ACH.filter(a => s.ach[a.id]);
  U.open(`${head('Awards')}<p class="lead">${done.length} of ${ACH.length} earned. Each one pays stamps, and some open new stalls.</p><div class="list">${[...ACH.filter(a => !s.ach[a.id]), ...done].map(a => { const st = STALLS.find(x => x.need?.a === a.id), ok = s.ach[a.id]; return `<div class="li ${ok ? '' : 'off'}"><span style="color:${ok ? 'var(--mango2)' : 'var(--soft)'}">${A.icon(ok ? 'cup' : 'lock', 24)}</span><span><b>${a.name}</b>${a.desc}${st ? `. Opens the ${st.name}.` : ''}</span><span class="n">${ok ? A.icon('tick', 18) : stamps(a.s)}</span></div>`; }).join('')}</div>
    <div class="nums"><div><b>${s.stats.runs}</b>Runs</div><div><b>${s.stats.wins}</b>Wins</div><div><b>${s.stats.kills.toLocaleString('en')}</b>Ghosts sent off</div></div>`);
};
const SETS = [['sound', 'Sound effects', ''], ['music', 'Music', ''], ['calm', 'Less motion', 'No shaking or spinning, fewer particles.'], ['quick', 'Quick feed', 'Dropping a 1 star dish on its own kind feeds it at once.']];
const settingRows = () => SETS.map(([k, n, d]) => `<div class="setl"><span id="s-${k}">${n}${d ? `<small>${d}</small>` : ''}</span><button class="sw" role="switch" aria-checked="${S().set[k]}" aria-labelledby="s-${k}" data-a="set" data-v="${k}"></button></div>`).join('');
const settingActs = () => ({ set: (k, b) => { S().set[k] = !S().set[k]; b.setAttribute('aria-checked', S().set[k]); app().settings(); au.play('tap'); SV.persist(); } });
U.settings = () => U.open(`${head('Settings')}${settingRows()}
  <div class="lab">Save code</div><p class="lead" id="codehelp">Your progress is saved on this device. Copy this code to move it to another one, or paste a code here.</p>
  <textarea id="code" aria-label="Save code" spellcheck="false">${SV.code()}</textarea>
  <div class="foot"><button class="btn sm" data-a="copy">Copy code</button><button class="btn sm" data-a="paste">Use pasted code</button><button class="btn sm" data-a="wipe">Start over</button></div>
  <p class="lead" style="margin-top:16px">Keys: <kbd>S</kbd> spin, <kbd>1</kbd> to <kbd>9</kbd> hold, <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> nudge, <kbd>F</kbd> start the wave, <kbd>X</kbd> speed, <kbd>P</kbd> pause.</p>`, {
  ...settingActs(),
  copy: () => { const t = $('#code'); t.select(); const ok = () => U.toast('Code copied'), no = () => U.toast('The code is selected. Copy it with your keyboard or the menu.'); navigator.clipboard?.writeText ? navigator.clipboard.writeText(t.value).then(ok, no) : no(); },
  paste: () => { const o = SV.decode($('#code').value); const h = $('#codehelp'); if (!o) { h.textContent = 'That code did not work. Check that you copied all of it, starting with MM1.'; h.style.color = 'var(--red)'; au.play('no'); return; } o.run = S().run; app().swap(o); U.close(); U.toast('Progress loaded', 'gold'); },
  wipe: () => U.open(`${head('Start over?', '')}<p class="lead">This removes all progress: stamps, upgrades, awards and the cookbook. It cannot be undone, so copy your save code first if you are unsure.</p><div class="foot"><button class="btn red" data-a="yes">Remove everything</button><button class="btn" data-a="no">Keep my progress</button></div>`, { yes: () => { const n = SV.fresh(); n.set = { ...S().set }; app().swap(n); U.close(); U.toast('Fresh start'); }, no: () => U.settings() }),
});
U.help = back => U.open(`${head('How to play', back ? '' : X)}<ul class="how">
  <li>${A.img('sym', 'satay', 54)}<span><b>Spin to cook</b>Three of a kind in any row, column or diagonal cooks that dish. Chilli is wild. Each spin in a wave costs more than the last.</span></li>
  <li>${A.img('sym', 'chilli', 54)}<span><b>Bend your luck</b>Tap tiles to hold them. The top row shows what comes next: tap it to pull that reel down one step. Empty spins fill the simmer pot, which gives you any dish you like.</span></li>
  <li>${A.img('dish', 'rotiA2', 54)}<span><b>Feed to grow</b>Drag a dish onto its own kind. 2 feeds earn a second star, 4 more a third. Any other dish counts for half. Traits pass along.</span></li>
  <li>${A.img('dish', 'satay_roti', 54)}<span><b>Fuse two families</b>Drag a dish with 2 stars onto one from another family. There are 15 recipes, and each keeps the flavours of both.</span></li>
  <li>${A.img('ghost', 'sheet', 54)}<span><b>Hold the line</b>Tanks go in front, the rest behind. Dishes that fall come back next wave. You can still spin, feed and swap while ghosts attack.</span></li>
  <li>${A.img('sym', 'coin', 54)}<span><b>Save a little</b>After each wave you earn 1 coin of interest for every 10 you kept, up to 10.</span></li></ul>
  ${back ? '<div class="foot"><button class="btn go" data-a="back">Back</button></div>' : '<div class="foot"><button class="btn go" data-a="close">Got it</button></div>'}`, { back }, back ? { close: back } : {});
U.esc = esc;
})();
