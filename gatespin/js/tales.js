// The world on screen: story scenes, the city map, partners, doors and events.
(() => {
const MM = globalThis.MM, { PALS, PAL_AT, FOLK, NAMES, CHAPTERS, SCENES, TALKS, LORE, PLACES, DOORS, EVENTS, STAGES, MONS } = MM, C = MM.core, A = MM.art, SV = MM.save, au = MM.audio, U = MM.ui;
const S = () => SV.S, app = () => MM.app, head = U.head;
const face = (w, size, cls) => w === 'you' ? A.img('hero', 'you' + (app()?.run?.rank ?? SV.rank()), size, cls) : A.img(MONS[w] ? 'mon' : 'pal', w, size, cls);
const title = w => MONS[w] ? MONS[w].name : NAMES[w] || '';
U.face = face;

// ---- story scenes ----
// Two people share the stage. A new speaker takes the place of whoever has been quiet longest.
U.scene = (sc, done) => {
  let n = 0, slot = [null, null], last = 1; const lines = sc.l;
  const place = w => { if (!w || slot.includes(w)) { if (w) last = slot.indexOf(w); return; } const k = w === 'you' ? 0 : slot[1] === null ? 1 : slot[0] === null ? 0 : slot[0] === 'you' && last === 0 ? 1 : 1 - last; slot[k] = w; last = k; };
  const end = v => { U.quiet(); done(v); };
  document.querySelector('#toasts').replaceChildren();
  if (!lines[0][0]) place(lines.some(l => l[0] === 'you') ? 'you' : lines.find(l => l[0])?.[0]);
  const show = first => {
    const [w, t] = lines[n]; place(w); const fin = n === lines.length - 1, ask = fin && sc.ask;
    const pic = k => { const x = slot[k]; return `<div class="who ${k ? 'right' : 'left'} ${w && x === w ? 'on' : ''}">${x ? face(x, 200) : ''}</div>`; };
    const body = `<canvas class="set" aria-hidden="true"></canvas><div class="stop"><span class="chip"><b>${sc.t}</b></span>${ask ? '' : '<button class="btn sm" data-a="skip">Skip</button>'}</div>${pic(0)}${pic(1)}
      <div class="say ${w ? '' : 'tell'}"><h2 ${w ? '' : 'class="sr"'}>${w ? title(w) : sc.t}</h2><p aria-live="polite">${t}</p>${ask ? `<div class="foot"><button class="btn go" data-a="pick" data-v="end_close">Close the gate for good</button><button class="btn go" data-a="pick" data-v="end_name">Buy back one name</button></div>` : `<button class="btn go sm" data-a="next">${fin ? 'Continue' : 'Next'}</button>`}</div>`;
    U.open(body, { next, skip: () => { au.play('tap'); if (sc.ask) { n = lines.length - 1; slot = ['clunk', 'king']; show(); } else end(); }, pick: v => { au.play('rank'); end(v); } }, { close: false, cls: 'scene', keep: !first, after: b => {
      const e = b.querySelector('.set'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, g = e.getContext('2d'), wide = W > H, s = Math.max(W / (wide ? 760 : 420), H / (wide ? 470 : 700)); e.width = W * k; e.height = H * k; const L = 200 - W / s / 2, top = -(H / s - 330) * .62; g.setTransform(k * s, 0, 0, k * s, -L * k * s, -top * k * s); A.scene(g, STAGES[sc.at], L, top, 200 + W / s / 2, top + H / s); g.fillStyle = 'rgba(6,8,30,.42)'; g.fillRect(L, top, W / s, H / s);
      b.querySelector('.go').focus({ preventScroll: true });
    } });
  };
  const next = () => { au.play('tap'); if (++n >= lines.length) return end(); show(); };
  show(true); U.tapNext = sc.ask ? () => { if (n < lines.length - 1) next(); } : next;
};
// Plays a story scene once and remembers it. The last one asks a question, and the answer has its own scene.
U.story = (id, done, again) => {
  if (S().scenes[id] && !again) return done();
  U.scene(SCENES[id], v => { S().scenes[id] = 1; SV.persist(); if (v) U.scene(SCENES[v], () => { const first = !S().scenes[v]; S().scenes[v] = 1; app().grant(v === 'end_name' ? 'endname' : 'endclose'); SV.persist(); if (first && v === 'end_name') U.toast('<b>Aurel can join you now</b>Choose a partner before a run', 'gold', 3600); done(); }); else done(); });
};

// ---- doors ----
U.doors = () => {
  const run = app().run;
  U.open(`<div class="banner door"><h2>Three doors</h2><p>Each one changes wave ${run.wave}. You have ${run.hp} health and ${run.coins} coins.</p></div>
    <div class="opts">${run.doors.map((k, i) => `<button class="opt r${DOORS[k].r}" data-a="go" data-v="${i}"><span class="pic">${A.img('door', k, 66)}</span><span><h3>${DOORS[k].name}</h3><p>${DOORS[k].desc}</p></span></button>`).join('')}</div>`, { go: i => app().door(+i) }, { close: false });
};
U.event = () => {
  const run = app().run, E = EVENTS[run.tale];
  U.open(`<div class="tale">${face(E.who, 132)}<div><h2>${E.t}</h2><p>${E.p}</p></div></div>
    <div class="opts">${E.o.map((o, i) => `<button class="opt plain" data-a="go" data-v="${i}" ${C.canAnswer(run, o) ? '' : 'disabled'}><span><h3>${o.t}</h3><p>${o.d}${C.canAnswer(run, o) ? '' : o.cost ? ` You have ${run.coins} coins.` : ' You need 2 heroes.'}</p></span></button>`).join('')}</div>`, { go: i => { const r = C.answer(run, +i); if (!r) return; au.play(r.ok ? 'gift' : 'no'); app().save(); told(E, r); } }, { close: false });
};
const told = (E, r) => U.open(`<div class="tale">${face(E.who, 132)}<div><h2>${E.t}</h2><p>${r.text}</p></div></div>
  ${r.got.length ? `<div class="list">${r.got.map(t => `<div class="li"><span style="color:var(--go)">${A.icon('tick', 20)}</span><span>${t}</span><i></i></div>`).join('')}</div>` : ''}<div class="foot"><button class="btn go" data-a="ok">On to wave ${app().run.wave}</button></div>`, { ok: () => { au.play('tap'); U.close(); } }, { close: () => app().opened() });

// ---- the city map ----
const SPOT = [[25, 80], [70, 74], [33, 53], [72, 43], [29, 25], [66, 14]];
U.map = sel => `<div class="map"><canvas data-map="${sel}" aria-hidden="true"></canvas>${STAGES.map((s, i) => { const ok = SV.open.stage(i), demo = MM.DEMO && i > 1, done = [0, 1, 2].filter(d => S().clears[i + '-' + d]).length; return `<button class="spot" style="left:${SPOT[i][0]}%;top:${SPOT[i][1]}%;--k:${s.pal[4]}" data-a="stage" data-v="${i}" aria-pressed="${sel === i}" ${ok ? '' : 'disabled'} aria-label="${s.name}, rank ${s.rank}${ok ? `, cleared at ${done} of 3 lengths` : demo ? ', in the full game' : ', locked'}"><span class="orb">${ok ? s.rank : A.icon('lock', 18)}</span><span class="nm">${demo ? 'Full game' : s.name}</span>${done ? `<span class="pips2">${[0, 1, 2].map(d => `<i class="${d < done ? 'f' : ''}"></i>`).join('')}</span>` : ''}</button>`; }).join('')}</div>`;
U.drawMap = b => b.querySelectorAll('[data-map]').forEach(e => {
  const r = e.getBoundingClientRect(), k = 2; e.width = r.width * k; e.height = r.height * k; const g = e.getContext('2d'); g.scale(e.width / 100, e.height / 100); const ry = r.width / r.height;
  const bg = g.createLinearGradient(0, 0, 0, 100); bg.addColorStop(0, '#0d0a22'); bg.addColorStop(.45, '#1a1f4d'); bg.addColorStop(1, '#1d2a5e'); g.fillStyle = bg; g.fillRect(0, 0, 100, 100);
  let h = 7; const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647;
  // Blocks of the city, brighter near a gate that has been closed.
  for (let y = 4; y < 100; y += 5.2 * ry * .8) for (let x = -2; x < 102; x += 5) { const w = 2.2 + rnd() * 2, hh = (1.4 + rnd() * 2.4) * ry; let near = 0; SPOT.forEach(([a, c], i) => { const d = Math.hypot(x - a, (y - c) / ry); if (d < 19) near = Math.max(near, SV.open.stage(i) ? 1 - d / 19 : 0); }); if (rnd() < .16) continue; g.fillStyle = `rgba(${90 + near * 60},${105 + near * 70},${200 + near * 40},${.13 + near * .22})`; g.fillRect(x, y, w, hh); if (near > .2 && rnd() < .5) { g.fillStyle = 'rgba(255,214,130,.75)'; g.fillRect(x + rnd() * w * .7, y + rnd() * hh * .6, .6, .6 * ry); } }
  // The river, and the sea by the harbour.
  g.lineCap = 'round'; for (const [w, c] of [[11, '#0b1636'], [8, '#1f5a86'], [2, 'rgba(150,230,255,.25)']]) { g.beginPath(); g.moveTo(-6, 38); g.bezierCurveTo(30, 34, 44, 66, 62, 68); g.bezierCurveTo(80, 70, 88, 88, 108, 92); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  // The road from gate to gate.
  for (let i = 0; i < 5; i++) { const [a, c] = SPOT[i], [x, y] = SPOT[i + 1], on = SV.open.stage(i + 1); g.beginPath(); g.moveTo(a, c); g.quadraticCurveTo((a + x) / 2 + (i % 2 ? 9 : -9), (c + y) / 2 + 4, x, y); g.setLineDash(on ? [] : [1.4, 2.4]); g.lineWidth = on ? 1.3 : .8; g.strokeStyle = on ? '#ffce4a' : 'rgba(180,190,240,.6)'; g.stroke(); g.setLineDash([]); }
  SPOT.forEach(([x, y], i) => { g.save(); g.translate(x, y); g.scale(1, ry); const c = STAGES[i].pal[4], q = g.createRadialGradient(0, 0, 0, 0, 0, 15); q.addColorStop(0, c + (SV.open.stage(i) ? 'aa' : '33')); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(-15, -15, 30, 30); g.restore(); });
});
U.place = i => `<div class="placeinfo"><div class="view" style="background-image:url(${A.src('place-' + STAGES[i].id)})"></div><h3>${U.badge(i, ';width:27px;height:27px;font-size:16px;border-radius:7px')}${STAGES[i].name}</h3><p>${PLACES[i]}</p><p class="rule">${STAGES[i].rule}</p></div>`;

// ---- partners ----
const needs = k => MM.DEMO && PALS[k].from > 1 ? 'Play the full game' : k === 'aurel' ? 'Find another ending' : `Clear ${STAGES[PALS[k].from].name}`;
U.pals = sel => `<div class="scroller tight">${Object.keys(PALS).map(k => { const ok = SV.open.pal(k); return `<button class="palpick" data-a="pal" data-v="${k}" aria-pressed="${sel === k}" ${ok ? '' : 'disabled'}>${ok ? face(k, 62) : `<span class="shut">${A.icon('lock', 24)}</span>`}<b>${ok ? PALS[k].short : 'Locked'}</b></button>`; }).join('')}</div><p class="lead paltext"><b>${PALS[sel].short}</b>: ${PALS[sel].pas}. Power: <b>${PALS[sel].pow}</b>. ${PALS[sel].desc}</p>`;
U.pal = () => {
  const run = app().run, k = run.pal, P = PALS[k];
  U.open(`${head(P.name)}<div class="tale">${face(k, 120)}<div><p>${P.bio}</p></div></div><div class="list"><div class="li"><span style="color:var(--cyan)">${A.icon('up', 24)}</span><span><b>Always on</b>${P.pas}</span><i></i></div><div class="li"><span style="color:var(--go)">${A.icon('bolt', 24)}</span><span><b>${P.pow}</b>${P.desc}</span><span class="n">${Math.round(run.pw)}%</span></div></div>
    <p class="lead" style="margin-top:14px">Winning lines charge the power. ${k === 'aurel' ? 'Lines with a wild rune' : `${NAMES[k]}'s own class, ${MM.FAM[P.fam].name},`} charge it almost twice as fast. When the portrait glows during a fight, tap it.</p>`);
};
const bar = (v, m) => `<div class="bar" role="img" aria-label="${v} of ${m}"><i style="width:${Math.min(100, v / m * 100)}%"></i></div>`;
U.crew = (tab = 'crew', keep) => {
  const s = S(), T = { crew: 'Crew', story: 'Story', city: 'City' }, cleared = STAGES.filter((_, i) => [0, 1, 2].some(d => s.clears[i + '-' + d])).length;
  const rows = {
    crew: () => Object.keys(PALS).map(k => { const P = PALS[k], ok = SV.open.pal(k), t = s.talks[k] || 0, n = s.pals[k] || 0, due = SV.talksDue(k), goal = PAL_AT[t];
      return ok ? `<div class="mate" style="--k:${P.col}">${face(k, 92)}<div><h3>${P.name}</h3><small>${P.job}</small><p>${P.bio}</p>${goal ? `<div class="row" style="margin-top:7px"><span style="flex:1">${bar(n, goal)}</span><small>${Math.min(n, goal)}/${goal}</small></div>` : '<small class="full">Friends for good</small>'}${due ? `<button class="btn go sm" data-a="talk" data-v="${k}">${TALKS[k][t][0]}</button>` : ''}${t ? `<div class="row wrap past">${TALKS[k].slice(0, t).map((x, i) => `<button class="btn sm" data-a="old" data-v="${k}-${i}">${x[0]}</button>`).join('')}</div>` : ''}</div></div>`
        : `<div class="mate off"><span class="shut">${A.icon('lock', 30)}</span><div><h3>Not met yet</h3><p>${needs(k)} to meet them.</p></div></div>`; }).join('')
      + `<div class="lab">Around the Guild</div>` + Object.entries(FOLK).filter(([k]) => k !== 'sable' || s.scenes.g1_in || cleared > 1).map(([k, f]) => `<div class="mate" style="--k:${f.col}">${face(k, 92)}<div><h3>${f.name}</h3><small>${f.job}</small><p>${f.bio}</p></div></div>`).join(''),
    story: () => CHAPTERS.map((c, i) => { const ids = [...(i ? [] : ['intro']), `g${i}_in`, `g${i}_boss`, `g${i}_win`, ...(i === 5 ? ['end_close', 'end_name'] : [])].filter(id => s.scenes[id] || (!id.startsWith('end') && id !== 'intro' && [0, 1, 2].some(d => s.clears[i + '-' + d]))); return `<div class="chap ${ids.length ? '' : 'off'}"><h3>${i + 1}. ${ids.length ? c : 'Not told yet'}</h3>${ids.length ? `<div class="row wrap">${ids.map(id => `<button class="btn sm" data-a="scene" data-v="${id}">${SCENES[id].t}</button>`).join('')}</div>` : `<p>${SV.open.stage(i) ? `Enter ${STAGES[i].name}.` : `Clear ${STAGES[i - 1].name} first.`}</p>`}</div>`; }).join(''),
    city: () => STAGES.map((st, i) => SV.open.stage(i) ? U.place(i) : '').join('') + `<div class="lab">What people say <small>${LORE.filter(l => l.n <= cleared).length} of ${LORE.length}</small></div>` + LORE.map(l => l.n <= cleared ? `<div class="placeinfo"><h3>${l.t}</h3><p>${l.p}</p></div>` : '').join('') + (cleared < 6 ? '<p class="lead">Close more gates to learn the rest.</p>' : ''),
  };
  const lead = { crew: 'Runs together build friendship. Each talk pays crystals and makes that partner\'s power charge 10% faster.', story: 'Watch any scene you have reached again.', city: 'Vesper City and the six gates.' }[tab];
  U.open(`${head('Crew')}<p class="lead">${lead}</p><div class="seg" style="margin-bottom:12px">${Object.keys(T).map(k => `<button data-a="tab" data-v="${k}" aria-pressed="${k === tab}">${T[k]}</button>`).join('')}</div><div class="opts">${rows[tab]()}</div>`, {
    tab: v => { au.play('tap'); U.crew(v); }, scene: id => U.story(id, () => U.crew('story'), true),
    old: v => { const [k, i] = v.split('-'); U.scene({ at: Math.max(0, PALS[k].from), t: TALKS[k][i][0], l: TALKS[k][i][1] }, () => U.crew()); },
    talk: k => { const t = s.talks[k] || 0, x = TALKS[k][t], pay = [5, 10, 20][t]; U.scene({ at: Math.max(0, PALS[k].from), t: x[0], l: x[1] }, () => { s.talks[k] = t + 1; s.gems += pay; if (t === 2) app().grant('talk3'); if (Object.keys(PALS).every(p => s.talks[p] >= 3)) app().grant('talkall'); SV.persist(); au.play('ach'); U.crew(); U.toast(`<b>+${pay} crystals</b>${PALS[k].short}'s power charges 10% faster`, 'gold', 3000); }); },
  }, { keep });
};
})();
