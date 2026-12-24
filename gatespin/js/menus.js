// Everything that opens as a sheet: choosing a run, rewards, upgrades, guide, settings, results.
(() => {
const MM = globalThis.MM, { FAMS, SYMS, FAM, BOND, BOND_AT, FORMS, TRAITS, SKILLS, RELICS, MONS, STAGES, RANKS, RANK_AT, RANK_COL, DIFFS, LOADS, UPS, ACH, DAILY, OMENS, MARKS, TWISTS, POWERS, DUOS, NEWR, DEPTHS, SPELLS, LUCK } = MM, C = MM.core, A = MM.art, SV = MM.save, au = MM.audio;
const $ = s => document.querySelector(s), sheet = $('#sheet'), box = $('#sheet-in'), toasts = $('#toasts');
const U = MM.ui = {}, app = () => MM.app, S = () => SV.S;
const NAME = { ...Object.fromEntries(FAMS.map(f => [f, FAM[f].name])), wild: 'Wild rune', coin: 'Coin', curse: 'Curse' };
U.NAME = NAME;
const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');

// ---- one dialog for every sheet ----
let acts = {}, shut = null;
U.open = (html, on = {}, o = {}) => {
  const keep = o.keep && sheet.open ? box.scrollTop : 0;
  sheet.className = o.cls || ''; U.tapNext = null; box.innerHTML = html; A.paint(box); acts = on; shut = o.close === false ? null : (o.close || (() => {}));
  const h = box.querySelector('h2'); if (h) h.id = 'sheet-title';
  if (!sheet.open) { sheet.showModal(); }
  sheet.append(toasts); box.scrollTop = keep;
  if (!o.keep) { box.tabIndex = -1; box.focus({ preventScroll: true }); }
  if (o.after) o.after(box);
};
U.close = () => { if (!sheet.open) return; const f = shut; sheet.close(); document.body.append(toasts); box.innerHTML = ''; acts = {}; shut = null; if (f) f(); MM.app && app().refresh(); };
// Closes without telling anyone, for a scene that hands over to the next thing.
U.quiet = () => { shut = null; if (!sheet.open) return; sheet.close(); document.body.append(toasts); box.innerHTML = ''; acts = {}; sheet.className = ''; };
U.isOpen = () => sheet.open;
box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b && U.tapNext) return U.tapNext(); if (!b || b.disabled) return; if (b.dataset.a === 'close') { au.play('tap'); return U.close(); } const f = acts[b.dataset.a]; if (f) f(b.dataset.v, b); });
sheet.addEventListener('cancel', e => { e.preventDefault(); if (shut) U.close(); });
sheet.addEventListener('click', e => { if (e.target === sheet && shut) U.close(); });
const X = `<button class="ic" data-a="close" aria-label="Close">${A.icon('close', 22)}</button>`;
const head = (t, x = X) => `<div class="shead"><h2>${t}</h2>${x}</div>`; U.head = head;
U.toast = (html, cls = '', ms = 2200) => { for (const e of [...toasts.children]) if (e.dataset.h === html) e.remove(); while (toasts.children.length > 1) toasts.firstChild.remove(); const d = document.createElement('div'); d.className = 'toast ' + cls; d.innerHTML = html; d.dataset.h = html; toasts.append(d); setTimeout(() => d.remove(), ms); };
const gems = n => `${A.img('ui', 'gem', 22)}${n.toLocaleString('en')}`;

const badge = (r, s = '') => `<span class="rank" style="color:${RANK_COL[r]}${s}">${RANKS[r]}</span>`; U.badge = badge;
// ---- choosing a run ----
U.setup = () => {
  const L = S().last; if (!SV.open.stage(L.stage)) L.stage = 0; if (!SV.open.pal(L.pal)) L.pal = 'wren'; if (!SV.open.load(L.load)) L.load = 0;
  const show = keep => {
    if (L.endless && !SV.open.endless(L.stage)) L.endless = false; while (!SV.open.diff(L.stage, L.diff)) L.diff--; const dp = SV.open.depth(1) && !L.endless && L.diff > 0; if (!SV.open.depth(L.depth || 0)) L.depth = S().depth;
    const best = L.endless ? (S().end[L.stage] ? `Best: wave ${S().end[L.stage]}` : 'How far can you go?') : S().clears[L.stage + '-' + L.diff] ? `Cleared. Best ${(S().best[L.stage + '-' + L.diff] || 0).toLocaleString('en')}` : 'Not cleared yet';
    const run = S().run, x = keep ? box.querySelector('.scroller')?.scrollLeft : 0;
    U.open(`${head('Choose a gate')}
      <p class="lead">${run ? `Starting here ends your saved run at wave ${run.wave}. You keep its crystals.` : 'Pick a gate, a length, a partner and a deck.'}</p>
      ${U.map(L.stage)}${U.place(L.stage)}
      <div class="lab">Length <small>${best}</small></div>
      <div class="seg">${DIFFS.map((d, i) => `<button data-a="diff" data-v="${i}" aria-pressed="${!L.endless && L.diff === i}" ${SV.open.diff(L.stage, i) ? '' : 'disabled'}>${d.name}<small>${SV.open.diff(L.stage, i) ? d.waves + ' waves' : 'Locked'}</small></button>`).join('')}<button data-a="end" aria-pressed="${L.endless}" ${SV.open.endless(L.stage) ? '' : 'disabled'}>Endless<small>${SV.open.endless(L.stage) ? 'No limit' : 'Locked'}</small></button></div>
      ${dp ? `<div class="lab">Depth <small>${L.depth ? `+${L.depth * 12}% crystals` : 'For an extra challenge'}</small></div><div class="depth"><button class="btn" data-a="dn" ${L.depth ? '' : 'disabled'} aria-label="Shallower">${A.icon('up', 20)}</button><div><b>${L.depth ? 'Depth ' + L.depth : 'Surface'}</b>${L.depth ? DEPTHS[L.depth - 1].desc + (L.depth > 1 ? ' And every rule above it.' : '') + ` Plus ${L.depth * 10}% monster health.` : 'No extra rules.'}</div><button class="btn" data-a="dp" ${SV.open.depth((L.depth || 0) + 1) ? '' : 'disabled'} aria-label="Deeper">${A.icon('down', 20)}</button></div>` : ''}
      <div class="lab">Partner <small>Comes with you</small></div>${U.pals(L.pal)}
      <div class="lab">Starting deck <small>Each plays differently</small></div>
      <div class="loads">${LOADS.map((s, i) => { const ok = SV.open.load(i); return `<button class="load" data-a="load" data-v="${i}" aria-pressed="${L.load === i}" ${ok ? '' : 'disabled'}><h3 class="row">${ok ? '' : A.icon('lock', 15)}${s.name}</h3>${ok ? s.perk : s.need.text + ' to unlock.'}</button>`; }).join('')}</div>
      <div class="foot stick"><button class="btn go" data-a="go">Enter the gate</button></div>`, {
      stage: v => { L.stage = +v; au.play('tap'); show(1); }, diff: v => { L.diff = +v; L.endless = false; au.play('tap'); show(1); }, end: () => { L.endless = true; au.play('tap'); show(1); }, load: v => { L.load = +v; au.play('tap'); show(1); }, pal: v => { L.pal = v; au.play('tap'); show(1); }, dn: () => { L.depth--; au.play('tap'); show(1); }, dp: () => { L.depth = (L.depth || 0) + 1; au.play('tap'); show(1); },
      go: () => { U.close(); U.start(); },
    }, { keep, after: b => { U.drawMap(b); b.querySelector('.scroller').scrollLeft = x; } });
  };
  show(0);
};

U.start = () => { const L = S().last; app().begin({ stage: L.stage, diff: L.endless ? 1 : L.diff, load: L.load, endless: L.endless, depth: !L.endless && L.diff > 0 ? L.depth || 0 : 0, pal: L.pal, plv: S().talks[L.pal] || 0, ups: S().ups }); };
U.daily = () => {
  const d = SV.dailyFor(SV.day()), got = S().daily[d.date], tw = d.daily.map(id => DAILY.find(x => x.id === id));
  const past = Object.entries(S().daily).sort().reverse().filter(([k]) => k !== d.date).slice(0, 5);
  U.open(`${head('Daily')}<div class="lab" style="margin-top:10px">Daily quests <small>Count in every run</small></div>
    <div class="list">${SV.questsFor(d.date).map((q, i) => { const v = S().dq?.d === d.date ? S().dq.v[i] : 0, ok = v >= q.n; return `<div class="li ${ok ? 'off' : ''}"><span style="color:${ok ? 'var(--go)' : 'var(--cyan)'}">${A.icon(ok ? 'tick' : 'sword', 22)}</span><span><b>${q.text}</b><div class="bar" style="margin-top:4px"><i style="width:${v / q.n * 100}%"></i></div></span><span class="n">${ok ? 'Done' : `${v}/${q.n}`} ${gems(q.s)}</span></div>`; }).join('')}</div>
    <div class="lab">Daily gate</div><p class="lead">The same for everyone who plays today. 12 waves in ${STAGES[d.stage].name} with the ${LOADS[d.load].name} and ${MM.PALS[d.pal].name}. Stats and rank are switched off, so it is a fair contest.</p>
    <div class="list">${tw.map(t => `<div class="li"><span style="color:var(--pink)">${A.icon('bolt', 24)}</span><span><b>${t.name}</b>${t.desc}</span><i></i></div>`).join('')}</div>
    <div class="nums"><div><b>${got ? got.score.toLocaleString('en') : '-'}</b>Best today</div><div><b>${got ? (got.win ? 'Yes' : 'No') : '-'}</b>Cleared today</div><div><b>${Object.values(S().daily).filter(x => x.win).length}</b>Days cleared</div></div>
    ${past.length ? `<div class="lab">Earlier days</div><div class="list">${past.map(([k, v]) => `<div class="li ${v.win ? '' : 'off'}">${A.icon(v.win ? 'tick' : 'cal', 20)}<span>${k}</span><span class="n">${v.score.toLocaleString('en')}</span></div>`).join('')}</div>` : ''}
    <div class="foot"><button class="btn go" data-a="go">${got ? 'Enter again' : 'Enter the daily gate'}</button></div>`, { go: () => { U.close(); app().begin({ pal: d.pal, stage: d.stage, diff: 1, load: d.load, seed: d.seed, daily: d.daily, ups: {}, date: d.date }); } });
};

// ---- rewards ----
const optView = (o, run) => {
  if (o.t === 'relic') {
    const c = RELICS[o.id], mine = DUOS.filter(d => d.a === o.id || d.b === o.id), full = mine.find(d => run.relics.includes(d.a === o.id ? d.b : d.a)), half = mine[0];
    return { r: c.r, pic: A.icon(relicIcon(o.id), 34), h: c.name, p: c.desc, tag: ['', 'Common', 'Rare', 'Legendary'][c.r], duo: full ? `<b>Completes ${full.name}</b>${full.desc}` : half ? `Pairs with ${RELICS[half.a === o.id ? half.b : half.a].name}` : '', full };
  }
  if (o.t === 'omen') return { r: 2, pic: A.icon(omenIcon(o.id), 34), h: OMENS[o.id].name, p: OMENS[o.id].desc };
  if (o.t === 'mark') { const m = MARKS[o.k]; return { r: 2, pic: `<span class="mk big" style="background:${m.col}">${A.icon(m.icon, 30)}</span>`, h: `Mark ${o.n} runes: ${m.name}`, p: `In a winning line, ${m.stay ? 'or until then, it' : 'it'} ${m.desc}.`.replace('In a winning line, or until then, it stays', 'It stays') }; }
  if (o.t === 'add') { const k = Object.keys(o.add); return { r: k[0] === 'wild' ? 2 : 1, pic: A.img('sym', k[0], 54), h: k.map(x => `+${o.add[x]} ${NAME[x]}`).join(', '), p: k[0] === 'wild' ? 'It completes any line. Three in a row summon a legend.' : k[0] === 'coin' ? 'A line of coins pays 34 coins.' : `Shows up more often on your reels. You have ${k.map(x => run.deck[x]).join(' and ')} now.` }; }
  if (o.t === 'cut') return { r: 1, pic: A.img('sym', o.cut, 54), h: `Remove 3 ${NAME[o.cut]}`, p: `Fewer kinds of rune means more lines. You have ${run.deck[o.cut]} now.` };
  if (o.t === 'swap') return { r: 1, pic: A.img('sym', o.to, 54), h: `Swap ${Math.min(3, run.deck[o.from])} ${NAME[o.from]} for ${NAME[o.to]}`, p: 'The same number of runes, more of what you want.' };
  if (o.t === 'coins') return { r: 1, pic: A.img('sym', 'coin', 54), h: `${o.n} coins`, p: 'Spend them on spins.' };
  if (o.t === 'fix') return { r: 1, pic: A.img('ui', 'heart', 58), h: `Repair ${o.n} health`, p: `The barrier has ${run.hp} of ${C.lim.wall(run)}.` };
  return { r: FORMS[o.f].star, pic: A.img('hero', o.f, 62), h: FORMS[o.f].name, p: FORMS[o.f].desc };
};
const omenIcon = k => ({ twins: 'merge', lone: 'sword', school: 'book', glass: 'heart', storm: 'bolt', vault: 'coin', loan: 'star', cursed: 'skull', parade: 'skull', gilded: 'coin', echoes: 'merge', loose: 'redo', hunter: 'crate', rush: 'flame' })[k];
const relicIcon = id => { const m = RELICS[id].m, a = RELICS[id].add; if (a) return 'crate'; if (m.domino || m.breath) return 'flame'; if (m.thunder || m.rush || m.choir || m.spell) return 'bolt'; if (m.rails || m.corners || m.tilt) return 'redo'; if (m.bell) return 'merge'; if (m.hexwild) return 'star'; if (m.tooth) return 'coin'; if (m.blood) return 'heart'; if (m.holds || m.nudges || m.free || m.gift || m.fifth || m.spinDisc) return 'redo'; if (Object.keys(m).some(k => k[0] === 'h' && k[1] === '_') && !m.solo) return 'sword'; if (m.shades || m.s_pow) return 'skull'; if (m.u_rate) return 'bolt'; if (m.interest || m.lineCoin || m.waveCoin || m.hoard || m.coinMul) return 'coin'; if (m.hp || m.heal || m.wall > 0 || m.frontHp || m.revive) return 'heart'; if (m.hands || m.double || m.firstExtra || m.crown || m.star2 || m.traits) return 'cup'; if (m.fusion) return 'merge'; if (m.monSlow) return 'down'; return 'up'; };
U.relicIcon = relicIcon;
U.reward = () => {
  const run = app().run, of = run.offer, k = run.lastKind, p = run.pay;
  const omen = of.kind === 'omen', first = omen || of.kind === 'heirloom', lead = omen ? 'Pick one. It changes this whole run.' : of.kind === 'heirloom' ? 'A relic from home. Pick one to start with.' : `You earned ${p.base} coins${p.inter ? ` and ${p.inter} interest` : ''}. ${of.kind === 'relic' ? 'Pick one to keep for this run.' : 'Pick a change to your deck.'}`;
  const rc = C.lim.reroll(run);
  U.open(`<div class="banner"><h2>${omen ? 'Choose an omen' : first ? 'Before you enter' : `${k === 'boss' ? 'Boss defeated' : 'Wave ' + (run.wave - 1) + ' cleared'}`}</h2><p>${lead}</p></div>
    <div class="opts">${of.opts.map((o, i) => { const v = optView(o, run); return `<button class="opt r${Math.min(3, v.r)}" data-a="take" data-v="${i}"><span class="pic">${v.pic}</span><span><h3>${v.h}</h3><p>${v.p}</p>${v.tag ? `<span class="rar">${v.tag}</span>` : ''}${v.duo ? `<span class="duo ${v.full ? 'full' : ''}">${A.icon('merge', 15)}<span>${v.duo}</span></span>` : ''}</span></button>`; }).join('')}</div>
    <div class="foot">${omen ? '' : `<button class="btn sm" data-a="re" ${run.coins < rc ? 'disabled' : ''}>${A.icon('redo', 18)}Reroll ${rc ? `<span class="row" style="gap:3px">${A.icon('coin', 15)}${rc}</span>` : 'free'}</button>`}<button class="btn sm" data-a="pan">${A.icon('crate', 18)}Deck</button></div>`, {
    take: v => { au.play('buy'); app().take(+v); }, re: () => { if (C.reroll(run)) { au.play('lever'); app().save(); U.reward(); } else au.play('no'); }, pan: () => U.deck(U.reward),
  }, { close: false });
};

// Raising a fallen monster, then the hunter's skill, then the reward: one sheet at a time.
U.next = () => { const run = app().run; if (!run || run.phase !== 'reward') return; run.raise ? U.raise() : run.picks && run.skillOpts ? U.skill() : run.doors ? U.doors() : run.tale ? U.event() : U.reward(); };
const shadeLine = (run, k, lv) => { const q = C.shadeStats(run, { k, lv }, app().foe?.hp || 1, app().foe?.dmg || 1); return `Damage ${MM.draw.fmt(q.atk)}, health ${MM.draw.fmt(q.maxHp)}.`; };
U.raise = () => {
  const run = app().run, full = run.shades.length >= C.lim.shades(run), low = full && run.shades.reduce((a, b) => b.lv < a.lv ? b : a);
  U.open(`<div class="banner"><h2>Raise the fallen</h2><p>One of them will get up and fight for you. Shades return after every knockout.</p></div>
    <div class="opts">${run.raise.map((k, i) => { const own = run.shades.find(s => s.k === k), lv = own ? own.lv + 1 : 1; return `<button class="opt ${MONS[k].boss ? 'r3' : 'r2'}" data-a="go" data-v="${i}"><span class="pic" style="background:#6a55d8">${A.img('shade', k, 64)}</span><span><h3>${own ? `${MONS[k].name} to level ${lv}` : MONS[k].name}</h3><p>${shadeLine(run, k, lv)}${!own && full ? ` Replaces your ${MONS[low.k].name}.` : ''}</p>${MONS[k].boss ? '<span class="rar">Boss</span>' : ''}</span></button>`; }).join('')}
    ${run.shades.length ? `<button class="opt" data-a="go" data-v="-1"><span class="pic">${A.icon('up', 34)}</span><span><h3>Strengthen your shades</h3><p>Every shade you have gains a level.</p></span></button>` : ''}</div>
    <p class="lead" style="margin:14px 0 0">You command ${run.shades.length} of ${C.lim.shades(run)} shades.</p>`, { go: i => app().raise(+i) }, { close: false });
};
U.skill = () => {
  const run = app().run, h = run.hunter;
  U.open(`<div class="banner"><div class="row">${A.img('hero', 'you' + run.rank, 74)}</div><h2>Level ${h.lv}</h2><p>Pick a skill${run.picks > 1 ? `. ${run.picks} to choose` : ''}.</p></div>
    <div class="opts">${run.skillOpts.map((k, i) => { const n = h.skills[k] || 0; return `<button class="opt" data-a="go" data-v="${i}"><span class="pic" style="color:var(--cyan)">${A.icon(skillIcon(k), 34)}</span><span><h3>${SKILLS[k].name}${SKILLS[k].max > 1 ? ` <span class="pips2" role="img" aria-label="Level ${n} of ${SKILLS[k].max}">${Array.from({ length: SKILLS[k].max }, (_, j) => `<i class="${j < n ? 'f' : ''}"></i>`).join('')}</span>` : ''}</h3><p>${SKILLS[k].desc}</p></span></button>`; }).join('')}</div>`, { go: i => app().skill(+i) }, { close: false });
};
const skillIcon = k => { const m = Object.keys(SKILLS[k].m)[0]; return m[0] === 'u' && m[1] === '_' ? 'bolt' : m === 's_pow' || m === 'shades' ? 'skull' : m === 'hp' ? 'heart' : m === 'waveCoin' ? 'coin' : m === 'dmg' ? 'up' : 'sword'; };
U.hunter = () => {
  const run = app().run, h = run.hunter, q = C.hunterStats(run), need = C.xpNeed(h.lv), sk = Object.keys(h.skills);
  U.open(`${head('Your hunter')}<div class="row" style="gap:14px;margin:8px 0 4px">${A.img('hero', 'you' + run.rank, 86)}<div style="flex:1"><div class="row">${badge(run.rank)}<h3 style="font-size:21px">Level ${h.lv}</h3></div><div class="bar" style="margin-top:8px"><i style="width:${h.xp / need * 100}%"></i></div><small style="font-size:14px;color:var(--soft)">${h.xp}/${need} to the next level</small></div></div>
    <div class="nums"><div><b>${MM.draw.fmt(q.atk)}</b>Damage</div><div><b>${q.spd.toFixed(1)}</b>Hits a second</div><div><b>${Math.round(q.crit * 100)}%</b>Critical</div></div>
    <p class="lead">You hunt whatever is closest to the barrier and cannot be hurt. Every kill gives experience. Every second level gives a skill. When Overdrive is full, tap your portrait to strike everything at once.</p>
    <div class="lab">Skills <small>${sk.length || 'None yet'}</small></div><div class="list">${sk.map(k => `<div class="li"><span style="color:var(--cyan)">${A.icon(skillIcon(k), 24)}</span><span><b>${SKILLS[k].name}</b>${SKILLS[k].desc}</span><span class="n">${SKILLS[k].max > 1 ? `x${h.skills[k]}` : ''}</span></div>`).join('')}</div>
    <div class="lab">Shades <small>${run.shades.length} of ${C.lim.shades(run)}</small></div><div class="list">${run.shades.map(s => `<div class="li">${A.img('shade', s.k, 48)}<span><b>${MONS[s.k].name}</b>${shadeLine(run, s.k, s.lv)}</span><span class="n">Lv ${s.lv}</span></div>`).join('') || '<p class="lead" style="margin:0">Defeat an elite or a boss to raise your first one.</p>'}</div>`);
};
U.rankUp = (r, done) => { au.play('rank'); U.open(`<div class="rankup"><p class="lead" style="margin:0">Hunter rank</p>${badge(r)}<h2>You reached rank ${RANKS[r]}</h2><p class="lead">You now deal ${r * 6}% more damage in every run${r > 1 ? '' : ', and your outfit changes with each rank'}.</p>${A.img('hero', 'you' + r, 150).replace('class="spr"', 'class="spr" style="margin:auto;width:150px;height:150px"')}</div><div class="foot"><button class="btn go" data-a="ok">Continue</button></div>`, { ok: () => { shut = null; U.close(); done(); } }, { close: done }); };

// ---- hero choices ----
const heroOpt = (f, a, v, note = '') => `<button class="opt r${FORMS[f].star >= 3 ? 3 : FORMS[f].star}" data-a="${a}" data-v="${v}"><span class="pic">${A.img('hero', f, 100)}</span><span><h3>${FORMS[f].name}</h3><p>${FORMS[f].desc}</p>${note}</span></button>`;
U.evolve = u => {
  const o = C.evoOptions(u);
  U.open(`${head(`${FORMS[u.f].name} earned a star`)}<p class="lead">Choose what it becomes. The next star follows the same path.</p><div class="opts">${o.map((f, i) => heroOpt(f, 'go', i)).join('')}</div>`, { go: v => { const id = u.id; shut = null; app().evolve(id, +v); U.close(); } });
};
U.gift = () => {
  const run = app().run; U.open(`${head('Free summon')}<p class="lead">Pick any hero. It charges again each time a spin comes up empty.</p><div class="opts">${C.giftChoices(run).map(f => heroOpt(f, 'go', f)).join('')}</div>`, { go: f => { U.close(); app().gift(f); } });
};

// ---- during a run ----
U.deck = back => {
  const run = app().run, all = SYMS.map(s => [s, s === 'curse' ? run.curse : run.deck[s] || 0]).filter(x => x[1]), sum = all.reduce((a, x) => a + x[1], 0);
  U.open(`${head('Your deck', back ? '' : X)}<p class="lead">Every reel draws from these ${sum} runes. More of one kind means more lines of it.</p>
    <div class="pan">${all.sort((a, b) => b[1] - a[1]).map(([s, n]) => `<div class="hbar">${A.img('sym', s, 38)}<div><span><b>${NAME[s]}</b></span><div class="bar"><i style="width:${n / sum * 100}%"></i></div></div><em>${n} (${Math.round(n / sum * 100)}%)</em></div>`).join('')}</div>
    ${run.omen ? `<div class="lab">Omen</div><div class="list"><div class="li"><span style="color:var(--violet)">${A.icon(omenIcon(run.omen), 24)}</span><span><b>${OMENS[run.omen].name}</b>${OMENS[run.omen].desc}</span><i></i></div></div>` : ''}
    ${Object.keys(run.marks).length ? `<div class="lab">Marked runes <small>Pay in a winning line</small></div><div class="list">${Object.entries(run.marks).map(([k, n]) => `<div class="li"><span class="mk mid" style="background:${MARKS[k].col}">${A.icon(MARKS[k].icon, 17)}</span><span><b>${MARKS[k].name}</b>${MARKS[k].desc[0].toUpperCase() + MARKS[k].desc.slice(1)}.</span><span class="n">x${n}</span></div>`).join('')}</div>` : ''}
    ${run.depth ? `<div class="lab">Depth ${run.depth}</div><div class="list">${DEPTHS.slice(0, run.depth).map(d => `<div class="li"><span style="color:var(--pink)">${A.icon('down', 20)}</span><span>${d.desc}</span><i></i></div>`).join('')}</div>` : ''}
    ${C.duos(run).length ? `<div class="lab">Pairs <small>${C.duos(run).length} complete</small></div><div class="list">${C.duos(run).map(d => `<div class="li"><span style="color:var(--go)">${A.icon('merge', 24)}</span><span><b>${d.name}</b>${d.desc}</span><i></i></div>`).join('')}</div>` : ''}
    <div class="lab">Relics <small>${run.relics.length || 'None yet'}</small></div><div class="list">${run.relics.map(id => `<div class="li"><span style="color:var(--cyan)">${A.icon(relicIcon(id), 24)}</span><span><b>${RELICS[id].name}</b>${RELICS[id].desc}</span><i></i></div>`).join('')}</div>
    ${back ? '<div class="foot"><button class="btn go" data-a="back">Back to rewards</button></div>' : ''}`, { back }, back ? { close: back } : {});
};
// The whole of merging on one page. It opens from every hero card.
U.merge = (back) => {
  const step = (n, h, p) => `<li><span class="stepn">${n}</span><span><b>${h}</b>${p}</span></li>`, pc = k => Math.round(LUCK[k] * 100) + '%';
  U.open(`${head('How merging works', back ? '' : X)}<p class="lead">Drag one hero onto another. The one you drop is used up, and the one below grows.</p>
    <ul class="how steps">${step('2', 'Two merges: a second star', 'You choose one of two paths. The hero gets much stronger.')}${step('4', 'Four more: a third star', 'And the hero rolls its first random power.')}${step('+', 'After that: levels', 'Each level adds 13% damage and health. Every second level rolls another power, up to 4.')}${step('x', 'Two classes with 2 stars: a fusion', 'A new hero with the bonds of both. It keeps their powers and rolls one more.')}</ul>
    <p class="lead">The same class counts for 1. Another class counts for half. Traits and powers pass to the hero that stays.</p>
    <div class="lab">Lucky merges <small>${app()?.run ? Math.round(C.luckOf(app().run) * 100) + '% now' : 'Every merge can be one'}</small></div>
    <div class="list"><div class="li"><b style="color:#a9e8a0">Great</b><span>Counts double.</span><span class="n">${pc('great')}</span></div><div class="li"><b style="color:var(--go)">Perfect</b><span>Fills the whole star or level at once.</span><span class="n">${pc('perfect')}</span></div><div class="li"><b style="color:var(--pink)">Wonder</b><span>Fills it, and rolls a random power.</span><span class="n">${pc('wonder')}</span></div></div>
    <p class="lead" style="margin-top:10px">Every plain merge raises the chance of a lucky one by ${pc('pity')}, until you get it.</p>
    <div class="lab">Powers a hero can roll <small>Tap a hero to reroll one</small></div><div class="list">${Object.values(POWERS).map(p => `<div class="li"><i style="width:20px;height:20px;border-radius:50%;background:${p.col};border:2px solid #fff"></i><span><b>${p.name}</b>${p.desc}</span><i></i></div>`).join('')}</div>
    <div class="foot"><button class="btn go" data-a="${back ? 'back' : 'close'}">${back ? 'Back' : 'Got it'}</button></div>`, { back }, back ? { close: back } : {});
};
U.bonds = () => {
  const run = app().run, f = C.bonds(run), k = 1 + C.M(run, 'bond');
  const val = (x, t) => { const v = BOND[x].v[t] * 100 * k; return BOND[x].text(Number.isInteger(+v.toFixed(1)) ? v.toFixed(0) : v.toFixed(1)); };
  U.open(`${head('Bonds')}<p class="lead">Different heroes that share a bond help the whole field. Copies of the same hero count once.</p><div class="list">${Object.keys(BOND).map(x => `<div class="li ${f[x].tier ? '' : 'off'}"><i style="width:22px;height:22px;border-radius:50%;background:${BOND[x].col};border:2px solid #fff"></i><span><b>${BOND[x].name}</b>${BOND_AT.map((n, t) => `<span style="${f[x].tier > t ? 'font-weight:900;color:#fff' : ''}">${n} heroes: ${val(x, t)}</span>`).join('<br>')}<br>From: ${FAMS.filter(q => FAM[q].fl.includes(x)).map(q => FAM[q].name).join(', ')}</span><span class="n">${f[x].n}</span></div>`).join('')}</div>`);
};
U.wave = () => {
  const run = app().run, p = MM.battle.preview(run), keys = [...new Set(Object.keys(p))];
  U.open(`${head('Wave ' + run.wave)}<p class="lead">${STAGES[run.stage].rule}</p>${run.twist ? `<div class="twistbox">${A.icon(TWISTS[run.twist].icon, 26)}<span><b>${TWISTS[run.twist].name}</b>${TWISTS[run.twist].desc}</span></div>` : ''}<div class="list">${keys.map(k => { const id = k.replace('*', ''), g = MONS[id]; return `<div class="li">${A.img('mon', id, 48)}<span><b>${g.name}${k.endsWith('*') ? ' (elite)' : g.boss ? ' (boss)' : ''}</b>${g.desc}</span><span class="n">x${p[k]}</span></div>`; }).join('')}</div>`);
};
U.pause = () => {
  const run = app().run;
  U.open(`${head('Paused')}<p class="lead">${run.daily ? 'Daily gate' : STAGES[run.stage].name + ', ' + (run.endless ? 'Endless' : DIFFS[run.diff].name)}. ${app().B ? 'If you leave now, this wave starts again from its beginning.' : 'Your run is saved.'}</p>
    ${settingRows()}
    <div class="foot"><button class="btn go" data-a="close">Keep playing</button><button class="btn" data-a="home">Main menu</button></div><div class="foot" style="margin-top:10px"><button class="btn sm" data-a="help">${A.icon('help', 18)}How to play</button><button class="btn sm" data-a="end">Leave the gate</button></div>`, {
    ...settingActs(() => U.pause()), home: () => { U.close(); app().home(); }, help: () => U.help(U.pause),
    end: () => U.open(`${head('Leave the gate?', '')}<p class="lead">This ends the run at wave ${run.wave}. You keep the crystals you earned.</p><div class="foot"><button class="btn red" data-a="yes">End this run</button><button class="btn" data-a="no">Keep playing</button></div>`, { yes: () => { shut = null; U.close(); app().giveUp(); }, no: U.close }),
  });
};

// ---- results ----
U.over = (r, extra) => {
  const run = r, o = run.over, st = run.stats, top = Object.entries(st.dmg).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = top[0]?.[1] || 1;
  toasts.replaceChildren();
  U.open(`<div class="banner ${o.win ? 'gold' : 'bad'}"><div class="row">${A.img('hero', 'you' + run.rank, 78)}</div><h2>${o.win ? 'Gate cleared' : run.endless || run.gaveUp ? 'Out of the gate' : 'The barrier broke'}</h2><p>${o.win ? `${STAGES[run.stage].name} is closed. You reached level ${run.hunter.lv}.` : `You held ${o.waves} ${o.waves === 1 ? 'wave' : 'waves'}. You reached level ${run.hunter.lv}. Spend your crystals and go again.`}</p></div>
    <div class="nums"><div><b>${o.waves}</b>Waves</div><div><b>${o.score.toLocaleString('en')}</b>${extra.best ? 'New best' : 'Score'}</div><div><b>+${extra.gems}</b>Crystals</div></div>
    ${run.pal ? `<div class="quote">${U.face(run.pal, 62)}<p>${o.win ? MM.PALS[run.pal].win : MM.PALS[run.pal].lose}</p></div>` : ''}
    ${extra.news.length ? `<div class="list">${extra.news.map(n => `<div class="li"><span style="color:var(--go)">${A.icon(n[0], 24)}</span><span><b>${n[1]}</b>${n[2]}</span><i></i></div>`).join('')}</div>` : ''}
    ${U.goals()}
    ${top.length ? `<div class="lab">Who did the work <small>by damage</small></div>${top.map(([f, n]) => `<div class="hbar">${f === 'pal' ? U.face(run.pal || 'wren', 38) : f === 'you' ? A.img('hero', 'you' + run.rank, 38) : f === 'shade' ? A.img('shade', run.shades[0]?.k || 'goblin', 38) : A.img('hero', f, 38)}<div><span><b>${f === 'pal' ? MM.PALS[run.pal || 'wren'].short : f === 'you' ? 'You' : f === 'shade' ? 'Your shades' : FORMS[f].name}</b>${MM.draw.fmt(n)}</span><div class="bar"><i style="width:${n / mx * 100}%"></i></div></div></div>`).join('')}` : ''}
    <p class="lead" style="margin:14px 0 0">${st.spins} spins, ${st.lines} lines, best spin ${st.best} ${st.best === 1 ? 'line' : 'lines'}, ${st.kills} monsters, ${st.fused} fusions.</p>
    <div class="foot stick"><button class="btn go" data-a="again">${o.win && !run.daily ? 'Next run' : 'Go again'}</button><button class="btn" data-a="ups">Stats</button><button class="btn" data-a="home">Main menu</button></div>`, {
    again: () => { shut = null; U.close(); app().home(); run.daily ? U.daily() : o.win || S().stats.runs < 2 ? U.setup() : U.start(); }, ups: () => { shut = null; U.close(); app().home(); U.upgrades(); }, home: () => { shut = null; U.close(); app().home(); },
  }, { close: () => app().home() });
};

// ---- long term ----
// The three things the player is closest to, so there is always a reason for one more run.
U.goals = () => {
  const s = S(), g = [], kn = SV.known(), up = UPS.map(u => ({ u, c: u.cost[s.ups[u.id] || 0] })).filter(x => (s.ups[x.u.id] || 0) < x.u.max).sort((a, b) => a.c - b.c)[0], rk = SV.rank();
  if (kn < NEWR.length) g.push(['star', 'Next relic', 'Finish one more run', .5]);
  if (up) g.push(['gem', s.gems >= up.c ? `${up.u.name} is ready to buy` : up.u.name, `${Math.min(s.gems, up.c)} of ${up.c} crystals`, Math.min(1, s.gems / up.c)]);
  if (rk < 5) g.push(['up', `Rank ${RANKS[rk + 1]}`, `${RANK_AT[rk + 1] - SV.rankPts()} more points`, U.rankK()]);
  for (const k of Object.keys(MM.PALS)) if (SV.open.pal(k) && s.pals[k] && !SV.talksDue(k)) { const n = MM.PAL_AT.find(n => n > s.pals[k]); if (n) g.push(['heart', `${MM.PALS[k].short} has a story`, `${s.pals[k]} of ${n} friendship`, s.pals[k] / n]); }
  if (SV.open.depth(1) && s.depth < DEPTHS.length) g.push(['down', `Clear Depth ${s.depth + 1}`, DEPTHS[s.depth].desc, s.depth / DEPTHS.length]);
  const best = g.sort((a, b) => b[3] - a[3]).slice(0, 3); return best.length ? `<div class="lab">Almost there</div><div class="list">${best.map(x => `<div class="li"><span style="color:var(--cyan)">${A.icon(x[0], 24)}</span><span><b>${x[1]}</b>${x[2]}<div class="bar" style="margin-top:5px"><i style="width:${x[3] * 100}%"></i></div></span><i></i></div>`).join('')}</div>` : '';
};
U.rankK = () => { const r = SV.rank(), a = RANK_AT[r], b = RANK_AT[r + 1]; return b ? (SV.rankPts() - a) / (b - a) : 1; };
U.upgrades = keep => {
  const s = S(), groups = [...new Set(UPS.map(u => u.g))];
  U.open(`${head('Your stats')}<div class="row" style="gap:12px;margin:8px 0">${badge(SV.rank())}<div style="flex:1"><b>${SV.rank() < 5 ? `${RANK_AT[SV.rank() + 1] - SV.rankPts()} more points to rank ${RANKS[SV.rank() + 1]}` : 'The highest rank there is'}</b><div class="bar" style="margin-top:4px"><i style="width:${U.rankK() * 100}%"></i></div></div><span class="row d" style="gap:5px;font-size:22px">${gems(s.gems)}</span></div><p class="lead">Every level you train, award you earn and gate you clear counts towards your rank. Stats help every run except the daily gate.</p>
    ${groups.map(g => `<div class="lab">${g}</div><div class="ups">${UPS.filter(u => u.g === g).map(u => { const n = s.ups[u.id] || 0, c = u.cost[n], full = n >= u.max; return `<div class="up"><div><h3>${u.name}<span class="pips2" role="img" aria-label="${n} of ${u.max}">${Array.from({ length: u.max }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span></h3><p>${u.desc}${u.max > 1 ? ' per level' : ''}</p></div><button class="btn sm ${!full && s.gems >= c ? 'go' : ''}" data-a="buy" data-v="${u.id}" ${full || s.gems < c ? 'disabled' : ''} aria-label="${full ? u.name + ', done' : `Buy ${u.name} for ${c} crystals`}">${full ? 'Done' : gems(c)}</button></div>`; }).join('')}</div>`).join('')}`, {
    buy: id => { const u = UPS.find(x => x.id === id), n = s.ups[id] || 0; if (n >= u.max || s.gems < u.cost[n]) return; s.gems -= u.cost[n]; s.ups[id] = n + 1; au.play('buy'); SV.persist(); U.upgrades(true); app().checkRank(() => U.upgrades()); },
  }, { keep });
};
U.book = (tab = 'hero') => {
  const s = S(), T = { hero: 'Heroes', fuse: 'Fusions', mon: 'Monsters', relic: 'Relics' };
  const fus = Object.values(FORMS).filter(f => f.star === 4), heroes = Object.values(FORMS).filter(f => f.star !== 4);
  const n = { hero: [heroes.filter(f => s.seen[f.id]).length, heroes.length], fuse: [fus.filter(f => s.seen[f.id]).length, fus.length], mon: [Object.keys(s.mons).length, Object.keys(MONS).length], relic: [Object.keys(s.relics).length, Object.keys(RELICS).length] };
  const li = (ok, kind, id, h, p) => `<div class="li ${ok ? '' : 'off'}">${ok ? A.img(kind, id, 84) : A.img('dark', (kind === 'mon' ? '!' : '.') + id, 84)}<span><b>${ok ? h : 'Not found yet'}</b>${p}</span><i></i></div>`;
  const stars = k => `<span class="stars">${'★'.repeat(k)}</span> `;
  const rows = {
    hero: () => heroes.sort((a, b) => a.star - b.star || 0).map(f => li(s.seen[f.id], 'hero', f.id, f.name, f.star === 5 ? (s.seen[f.id] ? 'Legend. ' + f.desc : 'Line up 3 wild runes.') : stars(f.star) + (s.seen[f.id] ? f.desc : f.star === 1 ? `Line up 3 ${FAM[f.fam].name} runes.` : `Raise ${FAM[f.fam].name} to ${f.star} stars.`))).join(''),
    fuse: () => fus.map(f => li(s.seen[f.id], 'hero', f.id, f.name, `${FAM[f.fam].name} + ${FAM[f.fam2].name}, both at 2 stars.${s.seen[f.id] ? '<br>' + f.desc : ''}`)).join(''),
    mon: () => Object.entries(MONS).map(([k, g]) => li(s.mons[k], 'mon', k, g.name, s.mons[k] ? `${g.desc}<br><i>${MM.MON_LORE[k]}</i>` : g.boss ? 'A boss.' : `Appears from wave ${g.from}.`)).join(''),
    relic: () => Object.entries(RELICS).sort((a, b) => a[1].r - b[1].r).map(([k, c]) => `<div class="li ${s.relics[k] ? '' : 'off'}"><span style="color:${['', 'var(--cyan)', 'var(--violet)', 'var(--go)'][c.r]}">${A.icon(s.relics[k] ? relicIcon(k) : 'lock', 26)}</span><span><b>${s.relics[k] ? c.name : 'Not found yet'}</b>${s.relics[k] ? c.desc : NEWR.indexOf(k) >= SV.known() ? `Turns up after ${NEWR.indexOf(k) - SV.known() + 1} more ${NEWR.indexOf(k) - SV.known() ? 'runs' : 'run'}.` : ''}</span><span class="rar">${['', 'Common', 'Rare', 'Legendary'][c.r]}</span></div>`).join('') + `<div class="lab">Pairs <small>Hold both in one run</small></div>` + DUOS.map(d => `<div class="li ${s.relics[d.a] && s.relics[d.b] ? '' : 'off'}"><span style="color:var(--go)">${A.icon('merge', 24)}</span><span><b>${s.relics[d.a] && s.relics[d.b] ? d.name : 'Unknown pair'}</b>${s.relics[d.a] ? RELICS[d.a].name : '?'} and ${s.relics[d.b] ? RELICS[d.b].name : '?'}${s.relics[d.a] && s.relics[d.b] ? '. ' + d.desc : ''}</span><i></i></div>`).join(''),
  };
  U.open(`${head('Codex')}<p class="lead">${n[tab][0]} of ${n[tab][1]} found.</p><div class="seg" style="margin-bottom:12px">${Object.keys(T).map(k => `<button data-a="tab" data-v="${k}" aria-pressed="${k === tab}">${T[k]}<small>${n[k][0]}/${n[k][1]}</small></button>`).join('')}</div><div class="list">${rows[tab]()}</div>`, { tab: v => { au.play('tap'); U.book(v); } });
};
U.awards = () => {
  const s = S(), done = ACH.filter(a => s.ach[a.id]);
  U.open(`${head('Awards')}<p class="lead">${done.length} of ${ACH.length} earned. Each one pays crystals and counts towards your rank. Some open new decks.</p><div class="list">${[...ACH.filter(a => !s.ach[a.id]), ...done].map(a => { const st = LOADS.find(x => x.need?.a === a.id), ok = s.ach[a.id]; return `<div class="li ${ok ? '' : 'off'}"><span style="color:${ok ? 'var(--go)' : 'var(--soft)'}">${ok ? A.img('ui', 'awards', 34) : A.icon('lock', 24)}</span><span><b>${a.name}</b>${a.desc}${st ? `. Opens the ${st.name}.` : ''}</span><span class="n">${ok ? A.icon('tick', 18) : gems(a.s)}</span></div>`; }).join('')}</div>
    <div class="nums"><div><b>${s.stats.runs}</b>Runs</div><div><b>${s.stats.wins}</b>Wins</div><div><b>${s.stats.kills.toLocaleString('en')}</b>Monsters defeated</div></div>`);
};
const SETS = [['sound', 'Sound effects', ''], ['music', 'Music', ''], ['calm', 'Less motion', 'No shaking or spinning, fewer particles.'], ['quick', 'Quick merge', 'Dropping a 1 star hero on its own class merges it at once.']];
const settingRows = () => SETS.map(([k, n, d]) => `<div class="setl"><span id="s-${k}">${n}${d ? `<small>${d}</small>` : ''}</span><button class="sw" role="switch" aria-checked="${S().set[k]}" aria-labelledby="s-${k}" data-a="set" data-v="${k}"></button></div>`).join('');
const settingActs = () => ({ set: (k, b) => { S().set[k] = !S().set[k]; b.setAttribute('aria-checked', S().set[k]); app().settings(); au.play('tap'); SV.persist(); } });
U.settings = () => U.open(`${head('Settings')}${settingRows()}
  <div class="lab">Save code</div><p class="lead" id="codehelp">Your progress is saved on this device. Copy this code to move it to another one, or paste a code here.</p>
  <textarea id="code" aria-label="Save code" spellcheck="false">${SV.code()}</textarea>
  <div class="foot"><button class="btn sm" data-a="copy">Copy code</button><button class="btn sm" data-a="paste">Use pasted code</button><button class="btn sm" data-a="wipe">Start over</button></div>
  <div class="foot">${document.fullscreenEnabled ? `<button class="btn sm" data-a="full">${document.fullscreenElement ? 'Leave full screen' : 'Full screen'}</button>` : ''}<button class="btn sm" data-a="credits">Credits and privacy</button>${MM.DESKTOP ? '<button class="btn sm" data-a="quit">Quit game</button>' : ''}</div>
  <p class="lead" style="margin-top:16px">Keys: <kbd>S</kbd> spin, <kbd>1</kbd> to <kbd>9</kbd> hold, <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> nudge, <kbd>F</kbd> start the wave, <kbd>D</kbd> Overdrive, <kbd>A</kbd> partner, <kbd>X</kbd> speed, <kbd>P</kbd> pause.</p>`, {
  ...settingActs(), credits: () => U.credits(), quit: () => { app().save(); window.close(); },
  full: () => { au.play('tap'); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => U.close(), () => U.toast('Full screen is not allowed here')); },
  copy: () => { const t = $('#code'); t.select(); const ok = () => U.toast('Code copied'), no = () => U.toast('The code is selected. Copy it with your keyboard or the menu.'); navigator.clipboard?.writeText ? navigator.clipboard.writeText(t.value).then(ok, no) : no(); },
  paste: () => { const o = SV.decode($('#code').value); const h = $('#codehelp'); if (!o) { h.textContent = 'That code did not work. Check that you copied all of it, starting with GS1.'; h.style.color = 'var(--pink)'; au.play('no'); return; } o.run = S().run; app().swap(o); U.close(); U.toast('Progress loaded', 'gold'); },
  wipe: () => U.open(`${head('Start over?', '')}<p class="lead">This removes all progress: crystals, stats, rank, awards and the codex. It cannot be undone, so copy your save code first if you are unsure.</p><div class="foot"><button class="btn red" data-a="yes">Remove everything</button><button class="btn" data-a="no">Keep my progress</button></div>`, { yes: () => { const n = SV.fresh(); n.set = { ...S().set }; app().swap(n); U.close(); U.toast('Fresh start'); }, no: () => U.settings() }),
});
U.credits = () => U.open(`${head('Credits and privacy')}<div class="opts"><div class="placeinfo"><h3>Made with</h3><p>The code, drawings, story, music and sound of Gatespin were made with the help of AI (Claude by Anthropic, and Higgsfield for the painted pictures) and directed and published by a person. Nothing is generated by AI while you play. Every sound is played by a small synthesiser inside the game.</p></div>
  <div class="placeinfo"><h3>Fonts</h3><p>Chakra Petch by Cadson Demak and Exo 2 by Natanael Gama and others, used under the SIL Open Font Licence 1.1.</p></div>
  <div class="placeinfo"><h3>Privacy</h3><p>Your progress stays on your device${globalThis.claude?.use ? ', with a private copy in your own Claude account' : ''}. The game has no adverts, no tracking, no accounts and nothing to buy inside it.</p></div></div><div class="foot"><button class="btn go" data-a="back">Back</button></div>`, { back: () => { au.play('tap'); U.settings(); } });
U.help = back => U.open(`${head('How to play', back ? '' : X)}<ul class="how">
  <li>${A.img('sym', 'archer', 54)}<span><b>Spin to summon</b>Three of a kind in any row, column or diagonal summons that hero. The bright star rune is wild. Each spin in a wave costs more than the last.</span></li>
  <li>${A.img('sym', 'wild', 54)}<span><b>Bend your luck</b>Tap runes to hold them. The top row shows what comes next: tap it to pull that reel down one step. Empty spins charge a free summon, which gives you any hero you like.</span></li>
  <li>${A.img('hero', 'guardA2', 54)}<span><b>Merge to grow</b>Drag a hero onto its own class. 2 merges earn a second star, 4 more a third. Every merge can turn out lucky, and a hero with 3 stars rolls random powers.<br><button class="linkb" data-a="merge">${A.icon('help', 17)}All about merging</button></span></li>
  <li>${A.img('sym', 'pyro', 54)}<span><b>Spin in the fight</b>Kills earn free Rush spins. A line in a fight summons its hero and casts that class's spell on the field.</span></li>
  <li>${A.img('hero', 'archer_guard', 54)}<span><b>Fuse two classes</b>Drag a hero with 2 stars onto one from another class. There are 15 fusions, and each keeps the bonds of both.</span></li>
  <li>${A.img('hero', 'you1', 54)}<span><b>Level up</b>You fight too. Kills give experience, and every second level gives a skill. When your portrait glows, tap it for Overdrive.</span></li>
  <li>${A.img('pal', 'wren', 54)}<span><b>Bring a partner</b>Lines charge your partner's power. When their portrait glows in a fight, tap it. Win on 3 spins in a row and the next spin is free.</span></li>
  <li>${A.img('shade', 'knight', 54)}<span><b>Raise the fallen</b>After an elite or a boss, one monster joins you as a shade and fights in front.</span></li>
  <li>${A.img('mon', 'goblin', 54)}<span><b>Hold the barrier</b>Tanks go in front, the rest behind. Heroes that fall come back next wave. You can still spin, merge and swap while monsters attack.</span></li>
  <li>${A.img('sym', 'coin', 54)}<span><b>Save a little</b>After each wave you earn 1 coin of interest for every 10 you kept, up to 10.</span></li></ul>
  ${back ? '<div class="foot"><button class="btn go" data-a="back">Back</button></div>' : '<div class="foot"><button class="btn go" data-a="close">Got it</button></div>'}`, { back, merge: () => { au.play('tap'); U.merge(() => U.help(back)); } }, back ? { close: back } : {});
U.esc = esc;
})();
