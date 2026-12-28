// Heroes you own: the first legend, the summon hall, the collection, the fusion book and one page for each hero.
(() => {
const MM = globalThis.MM, { FAMS, GENS, RAR, KINGS, KING_AT, OATHS, PITY, PLUS, PLUSK, FIRST, FORMS, FAM } = MM, A = MM.art, SV = MM.save, au = MM.audio, U = MM.ui;
const S = () => SV.S, app = () => MM.app, wait = ms => new Promise(r => setTimeout(r, ms)), pct = x => Math.round(x * 100) + '%';
const still = () => S().set.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
U.JOB = { archer: 'Archer. Shoots from the back', guard: 'Guard. Holds the front', breaker: 'Fighter. Hits hard up close', pyro: 'Fire. Burns whole groups', cleric: 'Healer. Keeps the others alive', frost: 'Ice. Slows and freezes' };
const ORDER = ['UR', 'SSR', 'SR', 'R'];
const rar = U.rar = r => `<span class="rr ${r}">${RAR[r].name}</span>`;
// Stars wear the colour of the rarity, everywhere: blue R, purple SR, gold SSR, red UR, green Mythic.
U.stars = (n, r) => `<span class="stars" role="img" aria-label="${n} ${n === 1 ? 'star' : 'stars'}, ${RAR[r].name}" style="color:${RAR[r].col}">${'\u2605'.repeat(n)}</span>`;
U.role = G => `<span class="roleb">${G.role}</span>`;
// ---- what a hero is good at ----
// Five bars, worked out from the same numbers the battle uses, at 3 stars with the ultimate counted in.
const BARS = [['dmg', 'Damage'], ['mob', 'Crowds'], ['tough', 'Toughness'], ['help', 'Support'], ['hold', 'Control']];
const traits = U.traits = id => { const G=GENS[id],F=FORMS[G.rar==='M'?id:id+3],B=F.base||FAM[F.fam],u=G.ult.do,m=k=>F[k]??(F.base?0:B[k])??0,K=RAR[G.rar].k*(F.star>3?1.35:1);
 const hit=B.atk*(F.atkMul||1)*B.spd*(F.spdMul||1)*(1+(F.crit||0)*.6)*(1+(F.execute||0))*(1+m('burn')*.35)*(1+(F.zap||0)*.4)*K*(F.shots?1+(F.shots-1)*.45:1);
 const ultOne=(u.big?u.big[1]*1.1:0)+(u.hit||0)+(u.arrows?u.arrows[1]*.8:0)+(u.zap?u.zap[1]:0)+(u.burn||0)*.8+(u.exec||0)*8;
 const reach=1+m('splash')/52+(F.pierce||0)*.4+(F.shots?F.shots*.42:0)+(F.chain||0)*.55, ultAll=(u.hit||0)*1.1+(u.burn||0)*.9+(u.arrows?u.arrows[0]*u.arrows[1]*.13:0)+(u.zap?u.zap[0]*u.zap[1]*.13:0)+(u.big?1:0);
 const lg=(x,a,b)=>Math.max(1,Math.min(10,Math.round(1+9*Math.log(x/a)/Math.log(b/a))));
 return {dmg:lg(hit*(1+ultOne*.16),7,85),mob:lg(hit**.45*reach*(1+ultAll*.12),4,50),tough:lg(B.hp*(F.hpMul||1)/(1-(F.armor||0))*(F.revive?1.6:1)*(1+(F.leech||0)*2+(F.over||0)*.3)*K*(1+(u.shield||0)*.4),60,1000),
 help:Math.max(1,Math.min(10,Math.round(1+(m('heal')?m('heal')*1.1:0)+(F.healN?1:0)+(F.auraSpd||0)*8+(F.auraDmg||0)*8+(F.shieldAll||0)*9+(F.vuln||0)*5+(u.heal||0)*4+(u.haste||0)*.22+(u.shield||0)*1.8+(u.wake?.7:0)+(u.wall||0)*.3+(u.heat||0)*7))),
 hold:Math.max(1,Math.min(10,Math.round(1+m('slow')*4.5+(F.freeze||0)*9+(F.stun||0)*8+(F.knock||0)*.06+(F.taunt||0)*.5+(u.freeze||0)*1.2+(u.knock||0)*.02+(u.slow||0)*2)))};};
// With a second hero, a line on each bar shows where that one stands.
const barsOf = (id, vs) => { const a = traits(id), b = vs && vs !== id && traits(vs); return `<div class="tbars">${BARS.map(([k, n]) => `<div><span>${n}</span><i role="img" aria-label="${a[k]} of 10${b ? `, ${GENS[vs].name} has ${b[k]}` : ''}"><b style="width:${a[k] * 10}%;background:${RAR[GENS[id].rar].col}"></b>${b ? `<u style="left:${b[k] * 10}%"></u>` : ''}</i><em>${b ? (a[k] === b[k] ? '=' : `<span class="${a[k] > b[k] ? 'more' : 'less'}">${a[k] > b[k] ? '+' : '-'}${Math.abs(a[k] - b[k])}</span>`) : a[k]}</em></div>`).join('')}</div>${b ? `<small class="vs">The line shows ${GENS[vs].name}, who is in your team now.</small>` : ''}`; };
const pips = n => `<span class="plus" role="img" aria-label="Rank ${n} of ${PLUS}">${Array.from({ length: PLUS }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
const art = id => `background-image:url(${A.src('card-' + id)})`;
const force = team => Math.round(team.reduce((a, g) => a + SV.might(g), 0) * 1000);
const tally = team => { const n = {}; for (const g of team) n[GENS[g].king] = (n[GENS[g].king] || 0) + 1; return n; };
const sworn = team => OATHS.filter(o => o.who.every(g => team.includes(g)));
U.kingLine = team => [...Object.entries(tally(team)).filter(([, n]) => n >= KING_AT[0]).map(([k, n]) => `${KINGS[k].name} ${n}`), ...sworn(team).map(o => o.name)].join(', ') || 'No bonus yet';
U.oathList = (list, on) => list.length ? `<div class="list">${list.map(o => `<div class="li oath ${o.who.every(g => on.has(g)) ? '' : 'off'}"><span class="faces">${o.who.map(g => `<span class="${on.has(g) ? '' : 'no'}">${A.img('face', g, 44)}</span>`).join('')}</span><span><b>${o.name}</b>${o.text}</span></div>`).join('')}</div>` : '';
// One card, used in the collection and in the hall.
const card = (id, o = {}) => { const G = GENS[id]; return `<${o.a ? 'button' : 'div'} class="gcard ${G.rar} ${o.cls || ''}" style="--k:${RAR[G.rar].col}" ${o.a ? `data-a="${o.a}" data-v="${id}"` : ''} aria-label="${G.name}, ${G.rar}${o.off ? ', not found yet' : ''}"><span class="ga ${o.off ? 'off' : ''}" style="${art(id)}"></span>${rar(G.rar)}${o.n > 1 ? `<span class="cnt" aria-label="${o.n} copies">x${o.n}</span>` : ''}${o.tag || ''}<span class="gn"><b>${G.name}</b>${o.sub || ''}</span></${o.a ? 'button' : 'div'}>`; };

// ---- the first legend ----
U.first = done => {
  let at = FIRST[0];
  const show = first => { const G = GENS[at]; U.open(`<div class="gart" style="${art(at)}"></div><div class="zhs" aria-hidden="true">${G.zh}</div>
    <div class="gtxt"><p class="over">A legend answers. Who fights at your side?</p><h2>${rar(G.rar)} ${G.name}</h2><p class="ttl">${U.role(G)} ${U.JOB[G.fam]}.</p><p class="why">${G.why}</p>${barsOf(at)}
      <div class="trio">${FIRST.map(g => `<button data-a="see" data-v="${g}" aria-pressed="${g === at}" aria-label="${GENS[g].name}">${A.img('face', g, 78)}<b>${GENS[g].name}</b></button>`).join('')}</div>
      <button class="btn go wide" data-a="take">Fight with ${G.name}</button></div>`, { see: g => { at = g; au.play('tap'); show(); }, take: () => { S().first = at; SV.own(at); app().collect(); SV.persist(); au.play('fuse'); U.quiet(); done(); } }, { close: false, cls: 'gen', keep: !first }); };
  A.want(FIRST); show(1);
};
// New rules, one short card each, before the run that brings them.
U.feat = (list, done) => U.open(`<div class="banner"><h2>New on this journey</h2><p>${list.length > 1 ? 'Two things join' : 'One thing joins'} the game now.</p></div><div class="list">${list.map(f => `<div class="li feat"><span style="color:var(--go)">${A.icon(f.icon, 34)}</span><span><b>${f.name}</b>${f.desc}</span><i></i></div>`).join('')}</div><div class="foot"><button class="btn go" data-a="ok">Got it</button></div>`, { ok: () => { au.play('tap'); U.quiet(); done(); } }, { close: false });

// ---- the collection ----
U.heroes = (_, back, tab = 'own', keep) => {
  const s = S(), n = SV.owned(), on = new Set(s.team), best = SV.bestTeam(), same = best.every((g, i) => g === s.team[i] || SV.might(g) === SV.might(s.team[i]) && 0);
  const all = [...MM.HEROES].sort((a, b) => ORDER.indexOf(GENS[a].rar) - ORDER.indexOf(GENS[b].rar) || FAMS.indexOf(GENS[a].fam) - FAMS.indexOf(GENS[b].fam)), t = tally(s.team), go = back ? { close: back } : {};
  const again = () => U.heroes(0, back, tab, true), sub = tab === 'own' ? `<p class="lead">${n} of 24 found. One hero of each class makes your team. Their faces are the tiles on your reels.</p>
    
    <div class="teambox"><div class="row sp"><b>Your team</b><span class="force">${A.icon('sword', 17)}${force(s.team).toLocaleString('en')}</span></div>
      <div class="team6">${s.team.map(g => `<button data-a="see" data-v="${g}" aria-label="${GENS[g].name}" style="--k:${RAR[GENS[g].rar].col}">${A.img('face', g, 60)}</button>`).join('')}</div>
      <div class="row wrap">${Object.entries(t).filter(([, x]) => x >= KING_AT[0]).map(([k, x]) => { const v = KINGS[k].v[x >= KING_AT[1] ? 1 : 0]; return `<span class="chip"><i class="kg" style="background:${KINGS[k].col}">${KINGS[k].zh}</i>${KINGS[k].text(Math.round(v * 100))}</span>`; }).join('')}${sworn(s.team).map(o => `<span class="chip">${A.icon('merge', 15)}<b>${o.name}</b></span>`).join('')}</div>
      ${same ? '<small class="okk">This is the strongest team you have.</small>' : '<button class="btn go sm" data-a="best">Use the best team</button>'}</div>
    <div class="cards">${all.map(g => { const x = s.gen[g]; return card(g, { a: 'see', off: !x, tag: s.news[g] ? '<span class="tg new">New</span>' : on.has(g) ? `<span class="tg">${SV.leader() === g ? A.icon('star', 15) + 'Leader' : A.icon('tick', 15) + 'Team'}</span>` : '', n: x, sub: `<small>${GENS[g].role}</small>${x ? pips(x - 1) : ''}` }); }).join('')}</div>
    <div class="lab">Oaths <small>${sworn(s.team).length} in this team</small></div>${U.oathList(OATHS, on)}` : tab === 'train' ? U.training() : `<p class="lead">On a journey, two heroes with 3 stars and different classes can fuse into one mythic hero. There is one for every pair of classes. Fusing the same one again raises its mastery, and each step makes it ${pct(PLUSK)} stronger for good.</p>${U.fuseList()}`;
  const T = { own: ['Heroes', n + '/24'], myth: ['Fusions', Object.keys(s.myth).length + '/15'], train: ['Training', 'Lv ' + Math.min(...FAMS.map(f => s.lv[f]))] };
  U.open(`${U.head('Heroes')}<div class="seg" style="margin:4px 0 12px">${Object.entries(T).map(([k, [a, b]]) => `<button data-a="tab" data-v="${k}" aria-pressed="${k === tab}">${a}<small>${b}</small></button>`).join('')}</div>${sub}`, {
    tab: v => { au.play('tap'); U.heroes(0, back, v); }, myth: g => { au.play('tap'); U.hero(g, back); }, ...U.trainActs(again),
    see: g => { au.play('tap'); U.hero(g, back); }, best: () => { S().team = best; SV.persist(); au.play('up'); U.heroes(0, back); },
  }, { ...go, cls: 'big', keep });
};
U.hero = (id, back) => {
  const s = S(), G = GENS[id]; if (G.of) return myth(id, back); const x = s.gen[id] || 0, i = FAMS.indexOf(G.fam), inn = s.team[i] === id, list = MM.HEROES.filter(g => s.gen[g] || g === id), k = list.indexOf(id), tie = OATHS.filter(o => o.who.includes(id));
  if (s.news[id]) { delete s.news[id]; SV.persist(); } A.want([id]);
  const step = d => { au.play('tap'); U.hero(list[(k + d + list.length) % list.length], back); }, up = () => U.heroes(0, back);
  U.open(`<div class="gart ${x ? '' : 'off'}" style="${art(id)}"></div><div class="zhs" aria-hidden="true">${G.zh}</div><button class="ic gx" data-a="up" aria-label="Back to all heroes">${A.icon('close', 22)}</button>${list.length > 1 ? `<button class="ic gl" data-a="prev" aria-label="Hero before">${A.icon('play', 22)}</button><button class="ic gr" data-a="nxt" aria-label="Next hero">${A.icon('play', 22)}</button>` : ''}
    <div class="gtxt"><h2>${rar(G.rar)} ${G.name}</h2><p class="ttl">${U.role(G)} ${U.JOB[G.fam]}.</p><p class="why">${G.why}</p>${barsOf(id, s.team[i])}
      <div class="row sp wrap" style="margin:10px 0"><span class="row"><i class="kg" style="background:${KINGS[G.king].col}">${KINGS[G.king].zh}</i>${KINGS[G.king].name}</span>${x ? `<span class="row">Rank ${x > 1 ? '+' + (x - 1) : '0'} ${pips(x - 1)}</span>` : '<span>Not found yet</span>'}</div>
      ${x ? `<button class="btn wide go" data-a="${inn ? 'lead' : 'join'}" ${inn && SV.leader() === id ? 'disabled' : ''}>${!inn ? `Put in the team for ${GENS[s.team[i]].name}` : SV.leader() === id ? 'Leads your team' : 'Make leader'}</button>${inn ? '<p class="lead" style="margin:6px 0 2px">The leader starts every journey on the field.</p>' : ''}` : ''}
      <div class="two2"><button class="btn sm" data-a="try">${A.icon('fight', 18)}Try in a fight</button>${['SSR', 'UR'].includes(G.rar) ? `<button class="btn sm" data-a="wish" aria-pressed="${s.wish === id}">${A.icon('star', 18)}${s.wish === id ? 'Your wish' : 'Wish for'}</button>` : ''}</div>
      <p class="ultl">${A.icon('bolt', 18)}<span><b>${G.ult.name}</b>${G.ult.desc}</span></p>
      <div class="list kit">${G.d.map((d, j) => `<div class="li">${U.stars(j + 1, G.rar)}<span>${d}</span><i></i></div>`).join('')}</div>
      <p class="bio"><b>${G.title}.</b> ${G.bio}</p>
      <div class="lab">Can become <small>with another 3 star hero</small></div><div class="become">${FAMS.filter(f => f !== G.fam).map(f => { const m = MM.mythOf(G.fam, f), k = s.myth[m]; return `<button data-a="myth" data-v="${m}" aria-label="${GENS[m].name}, with ${FAM[f].name}" class="${k ? '' : 'un'}">${A.img('face', m, 54)}<b>${k ? GENS[m].name : '?'}</b><small>+ ${FAM[f].name}</small></button>`; }).join('')}</div>
      ${tie.length ? U.oathList(tie, new Set(s.team)) : ''}
      <p class="lead">${x ? x > PLUS ? 'Highest rank. More copies turn into silver.' : `Each copy you summon raises the rank and makes ${G.name} ${pct(PLUSK)} stronger.` : `Found in the summon hall: ${pct(RAR[G.rar].p / MM.byRar(G.rar).length)} a scroll.`}</p></div>`, {
    up, prev: () => step(-1), nxt: () => step(1), try: () => { U.quiet(); app().tryOut(id); }, myth: m => { au.play('tap'); U.hero(m, back); },
    join: () => { S().team[i] = id; SV.persist(); au.play('up'); U.hero(id, back); }, lead: () => { S().lead = id; SV.persist(); au.play('fuse'); U.hero(id, back); }, wish: () => { S().wish = S().wish === id ? null : id; S().sure = false; SV.persist(); au.play('tap'); U.hero(id, back); },
  }, { cls: 'gen', close: up });
};

// A mythic hero cannot be summoned, so its page says how to make it.
function myth(id, back) {
  const G = GENS[id], n = S().myth[id] || 0, m = SV.mastery(n), nx = SV.MASTER[m], [a, b] = G.of, i = MM.MYTH.indexOf(id), step = d => { au.play('tap'); U.hero(MM.MYTH[(i + d + 15) % 15], back); }, up = () => U.heroes(0, back, 'myth'); A.want([id]);
  U.open(`<div class="gart ${n ? '' : 'off'}" style="${art(id)}"></div><div class="zhs" aria-hidden="true">${G.zh}</div><button class="ic gx" data-a="up" aria-label="Back to all fusions">${A.icon('close', 22)}</button><button class="ic gl" data-a="prev" aria-label="Hero before">${A.icon('play', 22)}</button><button class="ic gr" data-a="nxt" aria-label="Next hero">${A.icon('play', 22)}</button>
    <div class="gtxt"><h2>${rar('M')} ${n ? G.name : 'Not found yet'}</h2><p class="ttl">${U.role(G)} ${FAM[a].name} and ${FAM[b].name} in one.</p>
      <div class="mix">${A.img('face', S().team[FAMS.indexOf(a)], 58)}<b>+</b>${A.img('face', S().team[FAMS.indexOf(b)], 58)}<span>Bring any ${FAM[a].name} and any ${FAM[b].name} to 3 stars on a journey, then fuse them.</span></div>
      <p class="why">${G.why}</p>${barsOf(id)}
      ${n ? `<div class="row sp" style="margin:10px 0"><span>Fused ${n} ${n === 1 ? 'time' : 'times'}</span><span class="row">Mastery ${m} ${pips(m)}</span></div>${nx ? `<p class="lead">${nx - n} more for mastery ${m + 1}: ${pct(PLUSK)} stronger on every journey.</p>` : ''}<button class="btn sm wide" data-a="try">${A.icon('fight', 18)}Try in a fight</button>` : ''}
      <p class="ultl">${A.icon('bolt', 18)}<span><b>${G.ult.name}</b>${G.ult.desc}</span></p><div class="list kit"><div class="li">${U.stars(4, 'M')}<span>${G.d[0]}</span><i></i></div></div><p class="bio"><b>${G.title}.</b> ${G.bio}</p></div>`, { up, prev: () => step(-1), nxt: () => step(1), try: () => { U.quiet(); app().tryOut(id); } }, { cls: 'gen', close: up });
}

// ---- the summon hall ----
// Scrolls come from playing and nothing here costs money. Chances and the certain summons are always on the screen.
U.summon = () => {
  const s = S(), star = s.wish || ORDER.slice(0, 2).flatMap(r => MM.byRar(r)).find(g => !s.gen[g]) || 'lubu', G = GENS[star], uL = PITY.UR - s.due.UR, sL = PITY.SSR - s.due.SSR; A.want([star]);
  U.open(`<div class="hallbg" style="background-image:url(${A.src('hall')})"></div>
    <div class="stop"><span class="purse"><span aria-label="${s.scr} scrolls">${A.img('ui', 'scroll', 28)}${s.scr}</span></span><button class="ic gx" data-a="close" aria-label="Close">${A.icon('close', 22)}</button></div>
    <div class="altar"><h2 class="sr">Summon hall</h2><button class="feature" data-a="see" data-v="${star}" style="--k:${RAR[G.rar].col}" aria-label="About ${G.name}"><span class="ga" style="${art(star)}"></span><span class="zhs">${G.zh}</span><span class="ft">${rar(G.rar)}<b>${G.name}</b><small>${G.role}. ${s.wish ? 'Your wish' : s.gen[star] ? 'In your army' : 'Waiting for you'}</small></span></button></div>
    <div class="pullbox"><p>${s.gift ? '<b>Your first ten hold a UR hero, for certain.</b>' : `<b>SSR</b> or better in ${sL === 1 ? 'the next summon' : `${sL} or fewer`}. <b>UR</b> in ${uL} or fewer.`}</p>
      <div class="two2"><button class="btn violet" data-a="one" ${s.scr < 1 ? 'disabled' : ''}>Summon 1<small>${A.img('ui', 'scroll', 22)}1</small></button><button class="btn go" data-a="ten" ${s.scr < 10 ? 'disabled' : ''}>Summon 10<small>${A.img('ui', 'scroll', 22)}10</small></button></div>
      ${s.scr > 10 ? `<button class="btn red wide all" data-a="all">Summon all ${Math.min(100, s.scr)}<small>${A.img('ui', 'scroll', 22)}${Math.min(100, s.scr)}</small></button>` : ''}
      <div class="two2"><button class="btn sm" data-a="odds">Chances</button><button class="btn sm" data-a="purse">Get scrolls</button></div></div>`, {
    see: g => { au.play('tap'); U.hero(g); }, odds: () => { au.play('tap'); U.odds(); }, purse: () => { au.play('tap'); U.purse(U.summon); },
    one: () => { const p = SV.pull(); p && reveal([p]); }, ten: () => { const p = SV.ten(); p && reveal(p); }, all: () => { const p = SV.many(100); p.length && reveal(p); },
  }, { cls: 'gen hall', close: () => app().refresh() });
};
U.odds = () => U.open(`${U.head('Chances', '')}<div class="list">${ORDER.map(r => `<div class="li"><span>${rar(r)}</span><span><b>${pct(RAR[r].p)}</b>${MM.byRar(r).map(g => GENS[g].name).join(', ')}</span><i></i></div>`).join('')}</div>
  <p class="lead" style="margin-top:12px">You get an SSR or UR hero in every ${PITY.SSR} summons and a UR hero in every ${PITY.UR}, at the latest. Heroes of one rarity are equally likely.</p><p class="lead">Wish for one SSR or UR hero on that hero's page. When that rarity comes up, half of them are your wish. If one is not, the next one is.</p><p class="lead">Scrolls are earned by playing. They cannot be bought with money.</p><div class="foot"><button class="btn go" data-a="back">Back</button></div>`, { back: () => { au.play('tap'); U.summon(); } }, { close: () => U.summon() });

// The reveal: a beam in the colour of the best hero, then the cards turn over one by one. A new SSR or UR gets the whole screen.
let turn = 0;
// The same hero more than once lies on one pile, and the rarest pile turns last. Cards are as big as the screen allows.
const fit = n => { const W = Math.min(innerWidth, innerWidth > innerHeight ? 1100 : 760) - 26, H = innerHeight - 160; let best = [1, 0]; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), w = Math.min(190, (W - 12 * (c - 1)) / c, (H - 14 * (r - 1)) / r / 1.5); if (w > best[1]) best = [c, w]; } return best; };
async function reveal(all) {
  const got = SV.piles(all), size = fit(got.length)[1], me = ++turn, fast = still(), top = ORDER.find(r => got.some(p => p.rar === r)), one = all.length === 1; SV.persist(); A.want(got.map(p => p.id));
  const here = () => me === turn && U.isOpen(), note = p => p.fresh ? `<small class="nw">New${p.plus ? `, rank +${p.plus}` : one ? ' hero' : ''}</small>` : p.silver ? `<small>+${p.silver} silver</small>` : `<small>Rank +${p.plus}</small>`;
  let skip = false, next = null; const box = document.querySelector('#sheet-in');
  U.open(`<div class="hallbg" style="background-image:url(${A.src('hall')})"></div><div class="beam ${top}" style="--k:${RAR[top].col}"><i></i><i></i><i></i></div>
    <div class="pulls ${one ? 'one' : ''} ${size < 92 ? 'tiny' : ''}" ${one ? '' : `style="--w:${Math.floor(size)}px"`}>${got.map((p, i) => `<div class="flip ${p.rar} ${p.n > 1 ? 's2' : ''} ${p.n > 2 ? 's3' : ''}" data-i="${i}" style="--k:${RAR[p.rar].col}"><div class="bk">${A.img('ui', 'scroll', one ? 120 : 54)}</div>${card(p.id, { sub: note(p) })}${p.n > 1 ? `<span class="cnt" aria-label="${p.n} copies">x${p.n}</span>` : ''}</div>`).join('')}</div>
    <div class="splash" hidden></div><div class="pullend"><button class="btn sm" data-a="skip">Skip</button></div>`, {
    skip: () => { skip = true; next?.(); }, more: () => { au.play('tap'); U.summon(); }, again: () => { const p = SV.ten(); p && reveal(p); }, team: () => U.heroes(0, U.summon),
  }, { cls: 'gen hall pull', close: false });
  const big = p => new Promise(ok => { const G = GENS[p.id], e = box.querySelector('.splash'); next = () => { next = null; e.hidden = true; e.className = 'splash'; e.innerHTML = ''; ok(); }; e.style.setProperty('--k', RAR[G.rar].col); e.hidden = false; e.onclick = () => next?.(); const ur = p.rar === 'UR', have = MM.byRar('UR').filter(g => S().gen[g]).length; if (ur) e.className = 'splash ur';
    e.innerHTML = `${ur ? '<div class="boltbg"></div>' : ''}<div class="rays"></div><div class="gart" style="${art(p.id)}"></div>${ur ? `<div class="sparks">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--r:${(i * 13) % 9 / 4}"></i>`).join('')}</div>` : ''}<div class="zhs">${G.zh}</div><div class="sname">${rar(G.rar)}<h3>${G.name}</h3>${ur ? `<p class="rare">A 1 in ${Math.round(1 / RAR.UR.p)} chance. You lead ${have} of ${MM.byRar('UR').length} UR heroes.</p>` : ''}<p>${U.role(G)}</p><p class="say1">${G.why}</p><small>${p.fresh ? p.joined ? 'New. Steps into your team' : 'New hero' : 'Rank +' + p.plus}${p.n > 1 ? `, ${p.n} copies` : ''}. Tap to go on.</small></div>`; au.play(ur ? 'legend' : 'fuse'); setTimeout(() => au.play(ur ? 'perfect' : 'great'), ur ? 900 : 220); });
  au.play('cast', 2); await wait(fast ? 60 : top === 'UR' ? 1500 : 950); if (!here()) return; box.querySelector('.beam')?.remove(); if (['SSR', 'UR'].includes(top)) au.play('perfect');
  for (let i = 0; i < got.length; i++) {
    const p = got[i], lux = ['SSR', 'UR'].includes(p.rar), e = box.querySelector(`.flip[data-i="${i}"]`); if (!here() || !e) return;
    if (lux && !skip) { const ur = p.rar === 'UR'; e.classList.add('hot'); if (ur) box.querySelector('.pulls').classList.add('hush'); au.play(ur ? 'bolt' : 'hot'); await wait(fast ? 30 : ur ? 1150 : 520); box.querySelector('.pulls')?.classList.remove('hush'); if (!here()) return; if (p.fresh || p.rar === 'UR') await big(p); if (!here()) return; }
    e.classList.remove('hot'); e.classList.add('done'); if (!skip) { au.play(lux ? 'up' : 'stop', 1); await wait(fast ? 20 : one ? 380 : got.length > 10 ? 110 : 170); }
  }
  if (!here()) return; app().collect(); SV.persist(); const s = S(), joined = got.filter(p => p.joined).map(p => GENS[p.id].name);
  box.querySelector('.pullend').innerHTML = `${joined.length ? `<p>${joined.length > 2 ? joined.length + ' new heroes' : joined.join(' and ')} joined your team.</p>` : ''}<div class="two2"><button class="btn" data-a="team">Your heroes</button>${s.scr >= 10 ? '<button class="btn go" data-a="again">Summon 10 more</button>' : '<button class="btn go" data-a="more">Done</button>'}</div>`; U.shutWith(U.summon); box.querySelector('.pullend .go').focus({ preventScroll: true });
}
})();
