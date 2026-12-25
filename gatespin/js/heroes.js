// Heroes you own: the first legend, the summon hall, the collection and one page for each hero.
(() => {
const MM = globalThis.MM, { FAMS, GENS, RAR, KINGS, KING_AT, OATHS, PITY, PLUS, PLUSK, FIRST } = MM, A = MM.art, SV = MM.save, au = MM.audio, U = MM.ui;
const S = () => SV.S, app = () => MM.app, wait = ms => new Promise(r => setTimeout(r, ms)), pct = x => Math.round(x * 100) + '%';
const still = () => S().set.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
U.JOB = { archer: 'Archer. Shoots from the back', guard: 'Guard. Holds the front', breaker: 'Fighter. Hits hard up close', pyro: 'Fire. Burns whole groups', cleric: 'Healer. Keeps the others alive', frost: 'Ice. Slows and freezes' };
const ORDER = ['UR', 'SSR', 'SR', 'R'];
const rar = U.rar = r => `<span class="rr ${r}">${r}</span>`;
const pips = n => `<span class="plus" role="img" aria-label="Rank ${n} of ${PLUS}">${Array.from({ length: PLUS }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
const art = id => `background-image:url(${A.src('card-' + id)})`;
const force = team => Math.round(team.reduce((a, g) => a + SV.might(g), 0) * 1000);
const tally = team => { const n = {}; for (const g of team) n[GENS[g].king] = (n[GENS[g].king] || 0) + 1; return n; };
const sworn = team => OATHS.filter(o => o.who.every(g => team.includes(g)));
U.kingLine = team => [...Object.entries(tally(team)).filter(([, n]) => n >= KING_AT[0]).map(([k, n]) => `${KINGS[k].name} ${n}`), ...sworn(team).map(o => o.name)].join(', ') || 'No bonus yet';
U.oathList = (list, on) => list.length ? `<div class="list">${list.map(o => `<div class="li oath ${o.who.every(g => on.has(g)) ? '' : 'off'}"><span class="faces">${o.who.map(g => `<span class="${on.has(g) ? '' : 'no'}">${A.img('face', g, 44)}</span>`).join('')}</span><span><b>${o.name}</b>${o.text}</span></div>`).join('')}</div>` : '';
// One card, used in the collection and in the hall.
const card = (id, o = {}) => { const G = GENS[id]; return `<${o.a ? 'button' : 'div'} class="gcard ${G.rar} ${o.cls || ''}" style="--k:${RAR[G.rar].col}" ${o.a ? `data-a="${o.a}" data-v="${id}"` : ''} aria-label="${G.name}, ${G.rar}${o.off ? ', not found yet' : ''}"><span class="ga ${o.off ? 'off' : ''}" style="${art(id)}"></span>${rar(G.rar)}${o.tag || ''}<span class="gn"><b>${G.name}</b>${o.sub || ''}</span></${o.a ? 'button' : 'div'}>`; };

// ---- the first legend ----
U.first = done => {
  let at = FIRST[0];
  const show = first => { const G = GENS[at]; U.open(`<div class="gart" style="${art(at)}"></div><div class="zhs" aria-hidden="true">${G.zh}</div>
    <div class="gtxt"><p class="over">A legend answers. Who fights at your side?</p><h2>${rar(G.rar)} ${G.name}</h2><p class="ttl">${G.title}. ${U.JOB[G.fam]}.</p><p class="ultl">${A.icon('bolt', 18)}<span><b>${G.ult.name}</b>${G.ult.desc}</span></p>
      <div class="trio">${FIRST.map(g => `<button data-a="see" data-v="${g}" aria-pressed="${g === at}" aria-label="${GENS[g].name}">${A.img('face', g, 78)}<b>${GENS[g].name}</b></button>`).join('')}</div>
      <button class="btn go wide" data-a="take">Fight with ${G.name}</button></div>`, { see: g => { at = g; au.play('tap'); show(); }, take: () => { S().first = at; SV.own(at); app().collect(); SV.persist(); au.play('fuse'); U.quiet(); done(); } }, { close: false, cls: 'gen', keep: !first }); };
  A.want(FIRST); show(1);
};
// New rules, one short card each, before the run that brings them.
U.feat = (list, done) => U.open(`<div class="banner"><h2>New in this run</h2><p>${list.length > 1 ? 'Two things join' : 'One thing joins'} the game now.</p></div><div class="list">${list.map(f => `<div class="li feat"><span style="color:var(--go)">${A.icon(f.icon, 34)}</span><span><b>${f.name}</b>${f.desc}</span><i></i></div>`).join('')}</div><div class="foot"><button class="btn go" data-a="ok">Got it</button></div>`, { ok: () => { au.play('tap'); U.quiet(); done(); } }, { close: false });

// ---- the collection ----
U.heroes = (_, back) => {
  const s = S(), n = SV.owned(), on = new Set(s.team), best = SV.bestTeam(), same = best.every((g, i) => g === s.team[i] || SV.might(g) === SV.might(s.team[i]) && 0);
  const all = Object.keys(GENS).sort((a, b) => ORDER.indexOf(GENS[a].rar) - ORDER.indexOf(GENS[b].rar) || FAMS.indexOf(GENS[a].fam) - FAMS.indexOf(GENS[b].fam)), t = tally(s.team), go = back ? { close: back } : {};
  U.open(`${U.head('Heroes')}<p class="lead">${n} of 24 found. One hero of each class makes your team. Their faces are the runes on your reels.</p>
    <div class="teambox"><div class="row sp"><b>Your team</b><span class="force">${A.icon('sword', 17)}${force(s.team).toLocaleString('en')}</span></div>
      <div class="team6">${s.team.map(g => `<button data-a="see" data-v="${g}" aria-label="${GENS[g].name}" style="--k:${RAR[GENS[g].rar].col}">${A.img('face', g, 60)}</button>`).join('')}</div>
      <div class="row wrap">${Object.entries(t).filter(([, x]) => x >= KING_AT[0]).map(([k, x]) => { const v = KINGS[k].v[x >= KING_AT[1] ? 1 : 0]; return `<span class="chip"><i class="kg" style="background:${KINGS[k].col}">${KINGS[k].zh}</i>${KINGS[k].text(Math.round(v * 100))}</span>`; }).join('')}${sworn(s.team).map(o => `<span class="chip">${A.icon('merge', 15)}<b>${o.name}</b></span>`).join('')}</div>
      ${same ? '<small class="okk">This is the strongest team you have.</small>' : '<button class="btn go sm" data-a="best">Use the best team</button>'}</div>
    <div class="cards">${all.map(g => { const x = s.gen[g]; return card(g, { a: 'see', off: !x, tag: s.news[g] ? '<span class="tg new">New</span>' : on.has(g) ? `<span class="tg">${SV.leader() === g ? A.icon('star', 15) + 'Leader' : A.icon('tick', 15) + 'Team'}</span>` : '', sub: x ? pips(x - 1) : '<small>Not found yet</small>' }); }).join('')}</div>
    <div class="lab">Oaths <small>${sworn(s.team).length} in this team</small></div>${U.oathList(OATHS, on)}`, {
    see: g => { au.play('tap'); U.hero(g, back); }, best: () => { S().team = best; SV.persist(); au.play('up'); U.heroes(0, back); },
  }, { ...go, cls: 'big' });
};
U.hero = (id, back) => {
  const s = S(), G = GENS[id], x = s.gen[id] || 0, i = FAMS.indexOf(G.fam), inn = s.team[i] === id, list = Object.keys(GENS).filter(g => s.gen[g] || g === id), k = list.indexOf(id), tie = OATHS.filter(o => o.who.includes(id));
  if (s.news[id]) { delete s.news[id]; SV.persist(); } A.want([id]);
  const step = d => { au.play('tap'); U.hero(list[(k + d + list.length) % list.length], back); }, up = () => U.heroes(0, back);
  U.open(`<div class="gart ${x ? '' : 'off'}" style="${art(id)}"></div><div class="zhs" aria-hidden="true">${G.zh}</div><button class="ic gx" data-a="up" aria-label="Back to all heroes">${A.icon('close', 22)}</button>${list.length > 1 ? `<button class="ic gl" data-a="prev" aria-label="Hero before">${A.icon('play', 22)}</button><button class="ic gr" data-a="nxt" aria-label="Next hero">${A.icon('play', 22)}</button>` : ''}
    <div class="gtxt"><h2>${rar(G.rar)} ${G.name}</h2><p class="ttl">${G.title}. ${U.JOB[G.fam]}.</p>
      <div class="row sp wrap" style="margin:8px 0 10px"><span class="row"><i class="kg" style="background:${KINGS[G.king].col}">${KINGS[G.king].zh}</i>${KINGS[G.king].name}</span>${x ? `<span class="row">Rank ${x > 1 ? '+' + (x - 1) : '0'} ${pips(x - 1)}</span>` : '<span>Not found yet</span>'}</div>
      ${x ? `<button class="btn wide go" data-a="${inn ? 'lead' : 'join'}" ${inn && SV.leader() === id ? 'disabled' : ''}>${!inn ? `Put in the team for ${GENS[s.team[i]].name}` : SV.leader() === id ? 'Leads your team' : 'Make leader'}</button>${inn ? '<p class="lead" style="margin:6px 0 2px">The leader starts every run on the field.</p>' : ''}` : ''}
      ${['SSR', 'UR'].includes(G.rar) ? `<button class="btn wide sm" data-a="wish" aria-pressed="${s.wish === id}">${A.icon('star', 18)}${s.wish === id ? 'Your wish in the summon hall' : 'Wish for this hero'}</button>` : ''}
      <p class="ultl">${A.icon('bolt', 18)}<span><b>${G.ult.name}</b>${G.ult.desc}</span></p>
      <div class="list kit">${G.d.map((d, j) => `<div class="li"><span class="stars">${'★'.repeat(j + 1)}</span><span>${d}</span><i></i></div>`).join('')}</div>
      <p class="bio">${G.bio}</p>
      ${tie.length ? U.oathList(tie, new Set(s.team)) : ''}
      <p class="lead">${x ? x > PLUS ? 'Highest rank. More copies turn into crystals.' : `Each copy you summon raises the rank and makes ${G.name} ${pct(PLUSK)} stronger.` : `Found in the summon hall: ${pct(RAR[G.rar].p / MM.byRar(G.rar).length)} a scroll.`}</p></div>`, {
    up, prev: () => step(-1), nxt: () => step(1),
    join: () => { S().team[i] = id; SV.persist(); au.play('up'); U.hero(id, back); }, lead: () => { S().lead = id; SV.persist(); au.play('fuse'); U.hero(id, back); }, wish: () => { S().wish = S().wish === id ? null : id; S().sure = false; SV.persist(); au.play('tap'); U.hero(id, back); },
  }, { cls: 'gen', close: up });
};

// ---- the summon hall ----
// Scrolls come from playing and nothing here costs money. Chances and the certain summons are always on the screen.
U.summon = () => {
  const s = S(), star = s.wish || ORDER.slice(0, 2).flatMap(r => MM.byRar(r)).find(g => !s.gen[g]) || 'lubu', G = GENS[star], uL = PITY.UR - s.due.UR, sL = PITY.SSR - s.due.SSR; A.want([star]);
  U.open(`<div class="hallbg" style="background-image:url(${A.src('hall')})"></div>
    <div class="stop"><span class="purse"><span aria-label="${s.scr} scrolls">${A.img('ui', 'scroll', 28)}${s.scr}</span><span aria-label="${s.gems} crystals">${A.img('ui', 'gem', 25)}${s.gems.toLocaleString('en')}</span></span><button class="ic gx" data-a="close" aria-label="Close">${A.icon('close', 22)}</button></div>
    <div class="altar"><h2 class="sr">Summon hall</h2><button class="feature" data-a="see" data-v="${star}" style="--k:${RAR[G.rar].col}" aria-label="About ${G.name}"><span class="ga" style="${art(star)}"></span><span class="zhs">${G.zh}</span><span class="ft">${rar(G.rar)}<b>${G.name}</b><small>${s.wish ? 'Your wish' : s.gen[star] ? G.title : 'Waiting for you'}</small></span></button></div>
    <div class="pullbox"><p>${s.gift ? '<b>Your first ten hold a UR hero, for certain.</b>' : `<b>SSR</b> or better in ${sL === 1 ? 'the next summon' : `${sL} or fewer`}. <b>UR</b> in ${uL} or fewer.`}</p>
      <div class="two2"><button class="btn violet" data-a="one" ${s.scr < 1 ? 'disabled' : ''}>Summon 1<small>${A.img('ui', 'scroll', 22)}1</small></button><button class="btn go" data-a="ten" ${s.scr < 10 ? 'disabled' : ''}>Summon 10<small>${A.img('ui', 'scroll', 22)}10</small></button></div>
      <div class="two2"><button class="btn sm" data-a="odds">Chances</button><button class="btn sm" data-a="buy" ${s.gems < SV.PRICE ? 'disabled' : ''} aria-label="Trade ${SV.PRICE} crystals for 1 scroll">${A.img('ui', 'gem', 20)}${SV.PRICE} for ${A.img('ui', 'scroll', 22)}1</button></div>
      ${s.scr < 1 ? '<p class="sm">Every run pays scrolls, and so does every daily quest.</p>' : ''}</div>`, {
    see: g => { au.play('tap'); U.hero(g); }, odds: () => { au.play('tap'); U.odds(); }, buy: () => { if (SV.trade()) { SV.persist(); au.play('buy'); U.summon(); } else au.play('no'); },
    one: () => { const p = SV.pull(); p && reveal([p]); }, ten: () => { const p = SV.ten(); p && reveal(p); },
  }, { cls: 'gen hall', close: () => app().refresh() });
};
U.odds = () => U.open(`${U.head('Chances', '')}<div class="list">${ORDER.map(r => `<div class="li"><span>${rar(r)}</span><span><b>${pct(RAR[r].p)}</b>${MM.byRar(r).map(g => GENS[g].name).join(', ')}</span><i></i></div>`).join('')}</div>
  <p class="lead" style="margin-top:12px">You get an SSR or UR hero in every ${PITY.SSR} summons and a UR hero in every ${PITY.UR}, at the latest. Heroes of one rarity are equally likely.</p><p class="lead">Wish for one SSR or UR hero on that hero's page. When that rarity comes up, half of them are your wish. If one is not, the next one is.</p><p class="lead">Scrolls are earned by playing. They cannot be bought with money.</p><div class="foot"><button class="btn go" data-a="back">Back</button></div>`, { back: () => { au.play('tap'); U.summon(); } }, { close: () => U.summon() });

// The reveal: a beam in the colour of the best hero, then the cards turn over one by one. A new SSR or UR gets the whole screen.
let turn = 0;
async function reveal(got) {
  const me = ++turn, fast = still(), top = ORDER.find(r => got.some(p => p.rar === r)), one = got.length === 1; SV.persist(); A.want(got.map(p => p.id));
  const here = () => me === turn && U.isOpen(), note = p => p.fresh ? '<small class="nw">New hero</small>' : p.gems ? `<small>+${p.gems} crystals</small>` : `<small>Rank +${p.plus}</small>`;
  let skip = false, next = null; const box = document.querySelector('#sheet-in');
  U.open(`<div class="hallbg" style="background-image:url(${A.src('hall')})"></div><div class="beam" style="--k:${RAR[top].col}"><i></i><i></i><i></i></div>
    <div class="pulls ${one ? 'one' : ''}">${got.map((p, i) => `<div class="flip" data-i="${i}" style="--k:${RAR[p.rar].col}"><div class="bk">${A.img('ui', 'scroll', one ? 120 : 54)}</div>${card(p.id, { sub: note(p) })}</div>`).join('')}</div>
    <div class="splash" hidden></div><div class="pullend"><button class="btn sm" data-a="skip">Skip</button></div>`, {
    skip: () => { skip = true; next?.(); }, more: () => { au.play('tap'); U.summon(); }, again: () => { const p = SV.ten(); p && reveal(p); }, team: () => U.heroes(0, U.summon),
  }, { cls: 'gen hall pull', close: false });
  const big = p => new Promise(ok => { const G = GENS[p.id], e = box.querySelector('.splash'); next = () => { next = null; e.hidden = true; e.innerHTML = ''; ok(); }; e.style.setProperty('--k', RAR[G.rar].col); e.hidden = false; e.onclick = () => next?.(); e.innerHTML = `<div class="rays"></div><div class="gart" style="${art(p.id)}"></div><div class="zhs">${G.zh}</div><div class="sname">${rar(G.rar)}<h3>${G.name}</h3><p>${G.title}</p><p class="say1">${G.bio}</p><small>${p.fresh ? p.joined ? 'New. Steps into your team' : 'New hero' : 'Rank +' + p.plus}. Tap to go on.</small></div>`; au.play('fuse'); setTimeout(() => au.play('great'), 220); });
  au.play('cast', 2); await wait(fast ? 60 : 950); if (!here()) return; box.querySelector('.beam')?.remove(); if (['SSR', 'UR'].includes(top)) au.play('perfect');
  for (let i = 0; i < got.length; i++) {
    const p = got[i], lux = ['SSR', 'UR'].includes(p.rar), e = box.querySelector(`.flip[data-i="${i}"]`); if (!here() || !e) return;
    if (lux && !skip) { e.classList.add('hot'); au.play('hot'); await wait(fast ? 30 : 520); if (!here()) return; if (p.fresh || p.rar === 'UR') await big(p); if (!here()) return; }
    e.classList.remove('hot'); e.classList.add('done'); if (!skip) { au.play(lux ? 'up' : 'stop', 1); await wait(fast ? 20 : one ? 380 : 170); }
  }
  if (!here()) return; app().collect(); SV.persist(); const s = S(), joined = got.filter(p => p.joined).map(p => GENS[p.id].name);
  box.querySelector('.pullend').innerHTML = `${joined.length ? `<p>${joined.length > 2 ? joined.length + ' new heroes' : joined.join(' and ')} joined your team.</p>` : ''}<div class="two2"><button class="btn" data-a="team">Your heroes</button>${s.scr >= 10 ? '<button class="btn go" data-a="again">Summon 10 more</button>' : '<button class="btn go" data-a="more">Done</button>'}</div>`; U.shutWith(U.summon); box.querySelector('.pullend .go').focus({ preventScroll: true });
}
})();
