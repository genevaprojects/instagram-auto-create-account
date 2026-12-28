// The front page march, the map of a journey, camp, merchant, fusing, and the chest that fills while you are away.
(() => {
const MM = globalThis.MM, { FAMS, FAM, FORMS, GENS, RAR, MONS, STAGES, NODES, MYTH, POWERS } = MM, C = MM.core, A = MM.art, SV = MM.save, U = MM.ui, au = MM.audio, M = MM.march, D = MM.draw;
const app = () => MM.app, S = () => SV.S, run = () => app().run, num = n => n.toLocaleString('en');

// ---------- the front page ----------
// Nothing here changes the game: it is a small play about what the team is doing on the road.
const cv = document.querySelector('#poster'), c = cv.getContext('2d'), H = { team: [], region: 0, n: 1, top: 120, bottom: 480, x: 0, mode: 'walk', t: 0, foes: [], bits: [], nums: [], hits: {}, seed: 7 };
const rnd = () => (H.seed = H.seed * 16807 % 2147483647) / 2147483647;
const melee = g => (GENS[g].b ? GENS[g].b[3] : FAM[GENS[g].fam].rng) < 115;
function set(o) { const same = o.region === H.region && String(o.team) === String(H.team); Object.assign(H, o); if (!same) { H.foes = []; H.mode = 'walk'; H.t = 0; H.x = 0; } }
// Where everybody stands: the leader first, fighters in front, the rest behind them in a second row.
function places(W, G, k) {
  const wide = W > 640, t = H.team.slice(0, 5), order = [...t].sort((a, b) => (t.indexOf(a) === 0 ? -9 : melee(a) ? 0 : 5) - (t.indexOf(b) === 0 ? -9 : melee(b) ? 0 : 5)), mid = H.side ? W * .27 : wide ? W * .47 : W * .56, dx = wide ? k * .62 : Math.min(k * .5, W * .165);
  return order.map((g, i) => ({ g, x: mid - i * dx, y: G - (i % 2 ? k * .16 : 0), s: k * (i === 0 ? 1.08 : i % 2 ? .86 : .94) }));
}
function meet(W, G, k) {
  const R = STAGES[H.region], b = M.kind(H.n), n = W > 640 && !H.side ? 4 : 3, big = rnd() < .28 && (b === 'boss' || b === 'general') && H.seen;
  H.seen = 1; H.foes = big ? [{ k: b === 'boss' ? R.boss : 'x_' + R.mid[Math.floor(H.n / 10) % 2], x: W + k * .5, tx: W * (H.side ? .42 : W > 640 ? .72 : .86), y: G, s: k * 1.15, hp: 9, max: 9 }] : Array.from({ length: n }, (_, i) => ({ k: R.like[Math.floor(rnd() * 3)], x: W + k * (.4 + i * .45), tx: W * (H.side ? .38 : W > 640 ? .66 : .82) + i * k * .38, y: G - (i % 2 ? k * .15 : 0), s: k * .82, hp: 3, max: 3 })); H.mode = 'fight'; H.t = 0;
}
function step(dt, W, G, k) {
  H.t += dt; const P = places(W, G, k);
  if (H.mode === 'walk') { H.x += dt * 46; if (H.t > (H.seen ? 5 : 2.5)) meet(W, G, k); }
  else {
    for (const f of H.foes) { f.x += (f.tx - f.x) * Math.min(1, dt * 3); f.hit = Math.max(0, (f.hit || 0) - dt); if (f.hp <= 0) f.gone = (f.gone || 0) + dt; }
    P.forEach((p, i) => { const h = H.hits[p.g] ??= { cd: .5 + i * .22, a: 0 }; h.a = Math.max(0, h.a - dt); h.cd -= dt; const live = H.foes.filter(f => f.hp > 0 && f.x < f.tx + k * .3); if (h.cd > 0 || !live.length) return;
      h.cd = .95 + rnd() * .5; h.a = .26; const f = live[Math.floor(rnd() * live.length)]; if (melee(p.g)) strike(f, p.g, k); else H.bits.push({ x: p.x + p.s * .2, y: p.y - p.s * .5, f, g: p.g, col: FAM[GENS[p.g].fam].col, t: 0 }); });
    H.foes = H.foes.filter(f => !(f.gone > .45)); if (!H.foes.length && !H.bits.length) { H.mode = 'walk'; H.t = 0; }
  }
  for (const b of H.bits) { b.t += dt * 3.4; if (b.t >= 1) { b.off = 1; strike(b.f, b.g, k); } } H.bits = H.bits.filter(b => !b.off);
  for (const n of H.nums) n.t += dt; H.nums = H.nums.filter(n => n.t < .9);
}
function strike(f, g, k) { if (f.hp <= 0) return; f.hp--; f.hit = .14; H.nums.push({ x: f.x + (rnd() - .5) * k * .3, y: f.y - f.s * .75, t: 0, n: Math.round((40 + 9 * H.n) * RAR[GENS[g].rar].k * (.8 + rnd() * .5)), col: RAR[GENS[g].rar].col }); if (f.hp <= 0) for (let i = 0; i < 3; i++) H.nums.push({ x: f.x + (i - 1) * 16, y: f.y - f.s * .3, t: -.05 * i, coin: 1 }); }
function frame(dt, still) {
  const W = cv.clientWidth, Hh = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!W || !Hh) return; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(Hh * r)) { cv.width = Math.round(W * r); cv.height = Math.round(Hh * r); }
  const G = H.bottom - 8, room = Math.max(110, G - H.top), k = Math.min(room * .8, W > 640 ? 250 : W * .46); if (dt && !still) step(dt, W, G, k); H.clock = (H.clock || 0) + dt;
  c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, Hh); c.imageSmoothingQuality = 'high';
  const pic = A.pic('road' + H.region), pal = STAGES[H.region].pal, h = G / .895;
  if (pic) { const w = h * pic.width / pic.height; let i = Math.floor(H.x / w); for (let x = i * w - H.x; x < W; x += w, i++) { c.save(); if (i % 2) { c.translate(x + w, 0); c.scale(-1, 1); } else c.translate(x, 0); c.drawImage(pic, 0, 0, w + .6, h); c.restore(); } }
  else { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); c.fillStyle = g; c.fillRect(0, 0, W, Hh); }
  const g = c.createLinearGradient(0, G - 20, 0, h + 30); g.addColorStop(0, 'rgba(26,9,7,0)'); g.addColorStop(1, '#1a0907'); c.fillStyle = g; c.fillRect(0, G - 20, W, Hh); const q = c.createLinearGradient(0, 0, 0, H.top); q.addColorStop(0, 'rgba(26,9,7,.72)'); q.addColorStop(1, 'rgba(26,9,7,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H.top);
  // The same side view poses as in a fight. Enemy generals share the picture of the hero, turned round.
  const pose = (id, n, h, mon, tint) => { const G = mon && MONS[id]?.gen, q = A.act(G || id, tint); if (!q) return false; const [w, H, fx, fy, b] = q.m, e = h / b; c.save(); if (G) c.scale(-1, 1); c.drawImage(q.pic, n * w * q.k, 0, w * q.k, H * q.k, -fx * e, -fy * e, w * e, H * e); c.restore(); return true; };
  const one = (kind, id, x, y, s, o = {}) => { const px = s > 170 ? 512 : 384, sp = A.sprite(kind, id, px); c.fillStyle = 'rgba(16,6,4,.42)'; c.beginPath(); c.ellipse(x, y, s * .3, s * .07, 0, 0, 7); c.fill(); if (o.ring) { c.strokeStyle = o.ring; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, s * .31, s * .075, 0, 0, 7); c.stroke(); } c.save(); c.translate(x, y - (o.up || 0)); c.rotate(o.rot || 0); c.globalAlpha = o.a ?? 1; if (pose(id, o.n || 0, s * .92, kind === 'mon')) { if (o.hit) { c.globalAlpha = .5; pose(id, o.n || 0, s * .92, kind === 'mon', '#fff'); } return c.restore(); } c.drawImage(sp, -s * .62, -s * 1.12, s * 1.24, s * 1.24); if (o.hit) { c.globalAlpha = .6; c.drawImage(A.sprite('white', (kind === 'mon' ? '!' : '.') + id, px), -s * .62, -s * 1.12, s * 1.24, s * 1.24); } c.restore(); };
  const all = [...places(W, G, k).map((p, i) => ({ ...p, hero: 1, i })), ...H.foes].sort((a, b) => a.y - b.y || (a.i ? -1 : 1));
  for (const p of all) if (p.hero) { const w = H.clock * 7 + p.i * 1.7, go = H.mode === 'walk' && !still, a = H.hits[p.g]?.a || 0; one('hero', p.g, p.x + Math.sin(a / .26 * Math.PI) * k * (melee(p.g) ? .22 : -.05), p.y, p.s, { up: go ? Math.abs(Math.sin(w)) * k * .035 : 0, rot: go ? .04 + Math.sin(w) * .02 : 0, n: a > .02 ? 2 : 0, ring: RAR[GENS[p.g].rar].col }); }
    else { one('mon', p.k, p.x, p.y, p.s, { hit: p.hit > 0, n: (p.gone || p.hit > 0) && !MONS[p.k].gen ? 2 : 0, up: p.gone ? Math.sin(Math.min(1, p.gone / .45) * Math.PI) * p.s * .35 : 0, a: p.gone ? Math.max(0, 1 - p.gone / .45) : 1, rot: p.gone ? p.gone * 2.4 : Math.sin(H.clock * 5 + p.tx) * .02 }); if (p.hp > 0 && p.hp < p.max) { c.fillStyle = '#1a0907'; c.fillRect(p.x - 22, p.y - p.s * 1.05, 44, 7); c.fillStyle = '#e8503f'; c.fillRect(p.x - 20.5, p.y - p.s * 1.05 + 1.5, 41 * p.hp / p.max, 4); } }
  for (const b of H.bits) { const x = b.x + (b.f.x - b.x) * b.t, y = b.y + (b.f.y - b.f.s * .45 - b.y) * b.t - Math.sin(b.t * Math.PI) * 14; c.fillStyle = b.col; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); }
  for (const n of H.nums) { if (n.t < 0) continue; c.globalAlpha = Math.min(1, (0.9 - n.t) * 3); if (n.coin) c.drawImage(A.sprite('ui', 'coin', 64), n.x - 10, n.y - 10 - Math.sin(n.t / .9 * Math.PI) * 40, 20, 20); else { c.font = '700 17px "Chakra Petch", sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#1a0907'; c.strokeText(D.fmt(n.n), n.x, n.y - n.t * 34); c.fillStyle = n.col; c.fillText(D.fmt(n.n), n.x, n.y - n.t * 34); } c.globalAlpha = 1; }
}
MM.road = { set, frame, H };

// ---------- the map ----------
const TONE = { fight: '#d9b27a', elite: '#ff6b5a', event: '#c9a0ff', camp: '#ff9d4a', shop: '#ffd27a', chest: '#4fe3b0', boss: '#ff4d5e' };
const stat = r => `<span class="stats2"><span aria-label="Wall health ${r.hp} of ${C.lim.wall(r)}">${A.img('ui', 'heart', 24)}${r.hp}/${C.lim.wall(r)}</span><span aria-label="${r.coins} coins">${A.img('ui', 'coin', 24)}${r.coins}</span></span>`;
U.stat2 = stat;
U.road = look => {
  const r = run(), rows = r.map, n = rows.length, go = r.phase === 'road' ? C.nextCols(r) : [], at = r.node ? r.node.r : -1, RH = 92, TOP = 178, Ht = TOP + (n - 1) * RH + 20, boss = C.bossOf(r), wob = (y, x) => ((x * 37 + y * 53) % 17 - 8) * .9;
  const px = (y, x) => y === n - 1 ? [50, 86] : [12.5 + 25 * x + wob(y, x) * .45, TOP + (n - 2 - y) * RH + 36 + wob(x, y)];
  let ln = ''; rows.forEach((row, y) => row.forEach((N, x) => N && N.to.forEach(t => { const [a, b] = px(y, x), [d, e] = px(y + 1, t), done = y < at && r.path[y] === x && r.path[y + 1] === t, on = y === at && r.path[y] === x && go.includes(t); ln += `<line x1="${a}%" y1="${b}" x2="${d}%" y2="${e}" class="${done ? 'done' : on ? 'on' : y < at ? 'past' : ''}"/>`; })));
  const nodes = rows.map((row, y) => row.map((N, x) => { if (!N) return ''; const [a, b] = px(y, x), can = y === at + 1 && go.includes(x), was = r.path[y] === x && y <= at, K = NODES[N.k], dz = y > at && (N.k === 'fight' || N.k === 'elite' || N.k === 'boss') ? C.danger(r, N.k, r.act * n + y + 1) : 0, dg = dz ? `<em class="dng" title="Danger">${dz}</em>` : '';
    if (N.k === 'boss') return `<button class="node boss ${can ? 'can' : ''}" style="left:50%;top:${b}px;--k:${TONE.boss}" data-a="${can ? 'go' : 'say'}" data-v="${can ? x : 'boss'}"><span class="face">${MONS[boss].gen ? A.img('face', MONS[boss].gen, 96) : A.img('mon', boss, 116)}</span>${dg}<b>${MONS[boss].name}</b></button>`;
    return `<button class="node ${can ? 'can' : was ? 'was' : y <= at ? 'past' : ''} ${was && y === at ? 'here' : ''}" style="left:${a}%;top:${b}px;--k:${TONE[N.k]}" data-a="${can ? 'go' : 'say'}" data-v="${can ? x : N.k}" aria-label="${K.name}${dz ? ', Danger ' + dz : ''}${can ? ', go here' : was ? ', done' : ''}"><i>${N.k === 'shop' ? A.icon('bag2', 25) : was && y < at ? A.icon('tick', 22) : A.icon(K.icon, 25)}${dg}</i><span>${K.name}</span></button>`; }).join('')).join('');
  const tot = C.acts(r), P = STAGES[r.stage];
  U.open(`<div class="rtop"><div><h2>Act ${r.act + 1}${tot < 99 ? ` of ${tot}` : ''}</h2><small>${r.daily ? 'Daily battle' : P.name}</small></div>${stat(r)}<button class="ic" data-a="deck" aria-label="Tiles and relics">${A.img('ui', 'deck', 34)}</button></div>
    <div class="rmap" style="background-image:linear-gradient(rgba(28,9,6,.55),rgba(28,9,6,.74)),url(${A.src('place-' + P.id)})"><div class="rin" style="height:${Ht}px"><svg aria-hidden="true">${ln}</svg>${nodes}</div></div>
    <div class="rbot"><p id="rsay">${look ? 'This is the road so far.' : (go.length > 1 ? 'Pick your next stop. ' : 'One road leads on. ') + 'Red numbers are Danger: +1 each step, +5 each act.'}</p><button class="btn sm" data-a="${look ? 'close' : 'team'}">${look ? 'Back' : A.icon('people', 18) + 'My heroes'}</button></div>`, {
    go: v => app().walk(+v), say: v => { au.play('tap'); document.querySelector('#rsay').innerHTML = v === 'boss' ? `<b>${MONS[boss].name}</b> ${MONS[boss].desc}` : `<b>${NODES[v].name}</b> ${NODES[v].desc}`; }, deck: () => U.deck(() => U.road(look)), team: () => { au.play('tap'); U.close(); },
  }, { cls: 'road', close: () => {}, after: b => { const m = b.querySelector('.rmap'), y = px(Math.min(n - 1, at + 1), go[0] ?? 1)[1]; m.scrollTop = y - m.clientHeight * .62; } });
};

// ---------- camp ----------
const slots = r => [...r.board.map((u, i) => u && { z: 'board', i, u }), ...r.bench.map((u, i) => u && { z: 'bench', i, u })].filter(Boolean).sort((a, b) => FORMS[b.u.f].star - FORMS[a.u.f].star || b.u.lv - a.u.lv);
const pows = u => u.pw.length ? u.pw.map(k => `<span style="color:${POWERS[k].col}">${POWERS[k].name}</span>`).join(', ') : 'No powers yet';
U.camp = what => {
  const r = run(), wall = C.lim.wall(r), fix = Math.min(wall - r.hp, Math.ceil(wall * .4)), us = slots(r), pts = r.camp.pts;
  if (what) return U.open(`${U.head(what === 'train' ? 'Train a hero' : 'Teach a power', '')}<p class="lead">${what === 'train' ? `As good as ${pts} merges at once.` : 'One random power, for the rest of this journey.'}</p><div class="opts">${us.map((s, i) => { const F = FORMS[s.u.f], G = GENS[F.gen], full = what === 'teach' && s.u.pw.length >= C.cap(s.u); return `<button class="opt gen" style="--k:${RAR[G.rar].col}" data-a="go" data-v="${i}" ${full ? 'disabled' : ''}><span class="pic">${A.img('face', G.id, 88)}</span><span><h3>${G.name}</h3><span class="row starrow">${U.stars(F.star, G.rar)}${s.u.lv ? `<b>Lv ${s.u.lv}</b>` : ''}</span><p>${full ? 'Knows as many powers as fit' : what === 'teach' ? pows(s.u) : `${+(C.need(s.u) - s.u.xp).toFixed(1)} merges to ${F.star < 3 ? 'the next star' : 'level ' + (s.u.lv + 1)}`}</p></span></button>`; }).join('')}</div><div class="foot stick"><button class="btn" data-a="back">Back</button></div>`, { go: i => app().rest(what, { z: us[i].z, i: us[i].i }), back: () => U.camp() }, { close: () => U.camp() });
  const o = (a, pic, h, p, off) => `<button class="opt" data-a="${a}" ${off ? 'disabled' : ''}><span class="pic">${pic}</span><span><h3>${h}</h3><p>${p}</p></span></button>`;
  U.open(`<div class="banner camp" style="background-image:linear-gradient(rgba(40,14,8,.1),rgba(40,12,6,.88)),url(${A.src('place-' + STAGES[r.stage].id)})"><h2>Camp</h2><p>A quiet night. There is time for one thing.</p></div><div class="opts">${o('fix', A.img('ui', 'heart', 58), 'Repair the wall', fix > 0 ? `+${fix} health. You have ${r.hp} of ${wall}.` : 'The wall is as good as new.', fix <= 0)}${o('train', A.icon('up', 36), 'Train a hero', `One hero grows as if you merged it ${pts} times.`, !us.length)}${o('teach', A.icon('bolt', 36), 'Teach a power', 'One hero learns a random power.', !us.some(s => s.u.pw.length < C.cap(s.u)))}</div>`, { fix: () => app().rest('fix'), train: () => { au.play('tap'); U.camp('train'); }, teach: () => { au.play('tap'); U.camp('teach'); } }, { close: false });
};

// ---------- merchant ----------
U.shop = keep => {
  const r = run();
  U.open(`<div class="shead"><h2>Merchant</h2>${stat(r)}</div><p class="lead">"Everything here fell off a cart. I was driving the cart."</p>
    <div class="opts">${r.shop.items.map((o, i) => { const v = U.optView(o, r), no = o.sold || r.coins < o.c || o.t === 'fix' && r.hp >= C.lim.wall(r); return `<button class="opt shop r${Math.min(3, v.r)} ${v.col ? 'gen' : ''} ${o.sold ? 'sold' : ''}" ${v.col ? `style="--k:${v.col}"` : ''} data-a="buy" data-v="${i}" ${no ? 'disabled' : ''}><span class="pic">${v.pic}</span><span><h3>${v.h}</h3>${v.sub || ''}<p>${v.p}</p>${v.duo && !o.sold ? `<span class="duo ${v.full ? 'full' : ''}">${A.icon('merge', 15)}<span>${v.duo}</span></span>` : ''}</span><em>${o.sold ? 'Sold' : `${A.img('ui', 'coin', 22)}${o.c}`}</em></button>`; }).join('')}</div>
    <div class="foot stick"><button class="btn go" data-a="out">Back to the road</button></div>`, { buy: i => app().buy(+i), out: () => { au.play('tap'); app().leave(); } }, { close: false, keep });
};

// ---------- fusing ----------
const where = (r, u) => { for (const z of ['board', 'bench']) { const i = r[z].indexOf(u); if (i >= 0) return { z, i }; } };
// What a fusion would give, tried out on a copy of the run.
function peek(r, a, b) { const t = JSON.parse(JSON.stringify(r)); t.coins += 1e6; t.ev = []; t._m = null; const q = C.fuse(t, a, b); if (!q) return null; const s = C.stats(t, q.u, q.at?.z === 'board' ? q.at.i : 4); return { id: q.id, u: q.u, s }; }
U.fuse = (a, b, swap) => {
  const r = run(); let pairs = C.fusePairs(r); if (a && !b) { const u = C.at(r, a); pairs = pairs.filter(q => q.includes(u)); }
  if (!pairs.length) return U.open(`${U.head('Fusing')}<p class="lead">You need two heroes with 3 stars from different classes. Then they can become one new hero.</p>${U.fuseList()}`);
  const cost = C.fuseCost(r), price = cost ? `<span class="row" style="gap:4px">${A.img('ui', 'coin', 22)}${cost}</span>` : 'for free';
  if (!b) return U.open(`${U.head('Fuse two heroes')}<p class="lead">Both heroes are used up and a mythic hero takes their place, with all their levels and powers. The rarer the two, the stronger it is. ${cost ? `This one costs ${cost} coins.` : 'The first one is free.'}</p><div class="opts">${pairs.map(([x, y], i) => { const id = C.fuseInto(x, y), G = GENS[id]; return `<button class="opt gen" style="--k:${RAR.M.col}" data-a="go" data-v="${i}"><span class="pic">${A.img('face', id, 88)}</span><span><h3>${U.rar('M')} ${G.name}</h3>${U.role(G)}<p>${GENS[FORMS[x.f].gen].name} and ${GENS[FORMS[y.f].gen].name}</p>${S().myth[id] ? '' : '<span class="rar">New to you</span>'}</span></button>`; }).join('')}</div>`, { go: i => { au.play('tap'); U.fuse(where(r, pairs[i][0]), where(r, pairs[i][1])); } });
  const x = C.at(r, a), y = C.at(r, b), p = peek(r, a, b), G = GENS[p.id], sx = C.stats(r, x, a.z === 'board' ? a.i : 4), sy = C.stats(r, y, b.z === 'board' ? b.i : 4), top = k => Math.max(sx[k], sy[k]), up = k => p.s[k] >= top(k) ? `<i class="upk">+${Math.round((p.s[k] / top(k) - 1) * 100)}%</i>` : '', poor = r.coins < cost;
  const mini = u => { const g = GENS[FORMS[u.f].gen]; return `<span style="--k:${RAR[g.rar].col}">${A.img('face', g.id, 62)}<small>${g.name}</small></span>`; };
  U.open(`${U.head('Fuse?')}<div class="fusebox" style="--k:${RAR.M.col}"><div class="fpair">${mini(x)}<b>+</b>${mini(y)}</div><div class="fcard" style="background-image:url(${A.src('card-' + p.id)})"><span class="zhs">${G.zh}</span></div></div>
    <h3 class="fname">${U.rar('M')} ${G.name} ${U.role(G)}</h3><p>${G.d[0]} <b>${G.why}</b></p><p class="ultl">${A.icon('bolt', 17)}<span><b>${G.ult.name}</b>${G.ult.desc}</span></p>
    <div class="nums"><div><b>${D.fmt(p.s.atk)}</b>Damage ${up('atk')}</div><div><b>${D.fmt(p.s.maxHp)}</b>Health ${up('maxHp')}</div><div><b>${p.u.pw.length}/${C.cap(p.u)}</b>Powers</div></div><p class="lead">It leaves one more free place on the field, and it grows with doubles of both classes.</p>
    <div class="foot stick"><button class="btn go" data-a="yes" ${poor ? 'disabled' : ''}>${poor ? `Needs ${cost} coins` : `Fuse ${price}`}</button>${swap ? '<button class="btn" data-a="swap">Swap places</button>' : '<button class="btn" data-a="close">Not now</button>'}</div>`, { yes: () => app().fuse(a, b), swap: () => { U.close(); swap(); } });
};
// All fifteen, as silhouettes until they are found.
U.fuseList = () => `<div class="cards myths">${MYTH.map(id => { const G = GENS[id], n = S().myth[id] || 0, m = SV.mastery(n), next = SV.MASTER[m]; return `<div class="mcell"><button class="gcard M ${n ? '' : 'un'}" style="--k:${RAR.M.col}" data-a="myth" data-v="${id}" aria-label="${n ? G.name : 'Not found yet'}: ${FAM[G.of[0]].name} and ${FAM[G.of[1]].name}"><span class="ga ${n ? '' : 'off'}" style="background-image:url(${A.src('card-' + id)})"></span><span class="gn"><b>${n ? G.name : 'Not found yet'}</b><small>${FAM[G.of[0]].name} + ${FAM[G.of[1]].name}</small>${n ? `<small class="mst">Mastery ${m}${next ? ` (${n}/${next})` : ''}</small>` : ''}</span></button></div>`; }).join('')}</div>`;

// ---------- the march ----------
const span = h => { const m = Math.round(h * 60); return (m >= 60 ? Math.floor(m / 60) + ' h ' : '') + (m % 60 || m < 60 ? m % 60 + ' min' : ''); };
const gains = o => `<div class="nums"><div><b class="row">${A.img('ui', 'silver', 32)}+${num(o.silver)}</b>Silver<small>trains heroes</small></div><div><b class="row">${A.img('ui', 'scroll', 30)}+${o.scr}</b>Scrolls<small>summon heroes</small></div></div>`;
let got = null;
U.march = (open, keep) => {
  if (open) { const g = M.collect(); if (g) { got = { ...g, t: `Your team walked for ${span(g.h)}` }; au.play('coin'); SV.persist(); } else got = null; }
  const s = S(), n = M.next(), r = M.region(n), P = STAGES[r], rate = M.rate(), ok = M.open(n), kind = M.kind(n), first = Math.floor((n - 1) / M.PER) * M.PER + 1, q = M.quickLeft(), who = kind === 'boss' ? P.boss : kind === 'general' ? 'x_' + P.mid[Math.floor(n / M.PER) % 2] : null;
  U.open(`${U.head(got ? got.t : 'The march')}${got ? gains(got) : `<p class="lead">Your heroes keep walking while you are away, for up to ${M.HOURS} hours. ${M.hours() < .02 ? 'The chest is still empty.' : ''}</p>`}
    <div class="placeinfo mroad"><div class="view" style="background-image:url(${A.src('road' + r)})"></div><h3>${P.name}</h3><div class="mpips">${Array.from({ length: M.PER }, (_, i) => { const m = first + i, k = M.kind(m); return `<i class="${m < n ? 'f' : m === n ? 'now' : ''} ${k}">${k === 'boss' || k === 'general' ? A.icon('crown', 13) : ''}</i>`; }).join('')}</div>
      <div class="row sp" style="gap:12px"><span><b>March ${n}${who ? `: ${MONS[who].name}` : ''}</b>${ok ? `Win it for ${M.prize(n).silver} silver${M.prize(n).scr ? `, ${M.prize(n).scr} scroll${M.prize(n).scr > 1 ? 's' : ''}` : ''} and a better chest.` : `The road is closed. Clear ${STAGES[Math.max(0, n > M.LAST ? STAGES.length - 1 : r - 1)].name} in a campaign to walk on.`}</span><button class="btn ${ok ? 'go' : ''}" data-a="go">${ok ? 'Fight' : 'Campaign'}</button></div></div>
    <div class="li"><span>${A.img('ui', 'march', 44)}</span><span><b>Quick march</b>Two hours of loot right now. ${q ? `${q} left today.` : 'More tomorrow.'}</span><button class="btn sm" data-a="quick" ${q ? '' : 'disabled'}>Go</button></div>
    <p class="lead" style="margin-top:10px">Every hour brings ${rate.silver} silver to train your heroes. A scroll to summon one turns up every 6 hours.</p>${U.training()}`, {
    go: () => { U.quiet(); ok ? app().march() : app().next && U.setup(); }, quick: () => { const g = M.quick(); if (!g) return; got = { ...g, t: 'Quick march' }; au.play('coin'); SV.persist(); U.march(false, true); }, ...trainActs(() => U.march(false, true)),
  }, { keep });
};
// Six classes, one level each. Used on the march page and on the heroes page.
U.training = () => { const s = S(), cap = M.cap(), all = FAMS.some(M.canTrain); return `<div class="lab">Training <small class="purse sm">${A.img('ui', 'silver', 24)}${num(s.silver)}</small></div><div class="train">${FAMS.map((f, i) => { const lv = s.lv[f], G = GENS[s.team[i]], ok = M.canTrain(f); return `<button class="tcell" style="--k:${RAR[G.rar].col}" data-a="train" data-v="${f}" ${ok ? '' : 'disabled'} aria-label="Train ${FAM[f].name}, level ${lv}, ${lv >= cap ? 'highest for now' : M.cost(lv) + ' silver'}">${A.img('face', G.id, 58)}<b>Lv ${lv}</b><small>${FAM[f].name}</small><em>${lv >= cap ? 'Max' : A.img('ui', 'silver', 18) + D.fmt(M.cost(lv))}</em></button>`; }).join('')}</div><p class="lead" style="margin:9px 0">Each level adds 2% damage and health to every hero of that class, on the march and in campaigns. The limit is level ${cap} and rises by 5 with every campaign you clear.</p><button class="btn ${all ? 'go' : ''} wide" data-a="trainall" ${all ? '' : 'disabled'}>Train everyone</button>`; };
const trainActs = U.trainActs = again => ({ train: f => { if (M.train(f)) { au.play('up'); SV.persist(); again(); } }, trainall: () => { const n = M.trainAll(); if (n) { au.play('level'); SV.persist(); U.toast(`<b>${n} level${n > 1 ? 's' : ''} gained</b>`, 'gold'); again(); } } });
U.marchEnd = (r, win, o) => {
  const n = r.march, home = () => { U.quiet(); app().home(); }, up = M.rate(), on = M.open(M.next());
  U.open(win ? `<div class="banner gold"><h2>March ${n} won</h2><p>The chest now fills with ${up.silver} silver an hour.</p></div>${gains(o)}${n % M.PER === 0 ? `<p class="lead mid">${STAGES[M.region(n)].name} is behind you. ${on ? 'A new road opens.' : 'Clear the next campaign to walk on.'}</p>` : ''}
    <div class="foot">${on ? `<button class="btn go" data-a="next">March ${M.next()}</button>` : '<button class="btn go" data-a="camp">Campaign</button>'}<button class="btn" data-a="train">Train</button><button class="btn" data-a="home">Home</button></div>`
    : `<div class="banner bad"><h2>Pushed back</h2><p>Nothing is lost. Get a little stronger and try again.</p></div><div class="list"><button class="li" data-a="train"><span>${A.img('ui', 'silver', 40)}</span><span><b>Train with silver</b>Every level adds 2% damage and health.</span>${A.icon('play', 18)}</button><button class="li" data-a="camp"><span>${A.img('ui', 'fight', 40)}</span><span><b>Play a campaign</b>It pays the most silver and scrolls.</span>${A.icon('play', 18)}</button><button class="li" data-a="pull"><span>${A.img('ui', 'scroll', 40)}</span><span><b>Summon</b>${S().scr ? `You have ${S().scr} scroll${S().scr > 1 ? 's' : ''}.` : 'Stronger heroes change everything.'}</span>${A.icon('play', 18)}</button></div>
    <div class="foot"><button class="btn go" data-a="next">Try again</button><button class="btn" data-a="home">Home</button></div>`, {
    next: () => { U.quiet(); app().march(); }, train: () => { home(); U.march(); }, camp: () => { home(); U.setup(); }, pull: () => { home(); U.summon(); }, home,
  }, { close: () => app().home() });
};
})();
