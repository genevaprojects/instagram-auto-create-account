// Pictures: painted files from art/, the small line icons, and the places behind a fight.
// Sprites are drawn in a box of 124 x 124 units centred on 0,0 and kept in a cache.
(() => {
const MM = globalThis.MM, { FORMS, FAM, GENS, RAR, MONS } = MM;
const INK = '#1a0d0a', T = Math.PI * 2;
let c; // current context
const light = (x, y, r, col, a = .7) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
const ell = (x, y, a, b, col) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, T); c.fillStyle = col; c.fill(); };
const mix = (a, b, t) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// Background of a tile, by class.
const TILE = { wild: ['#c23a2c', '#5a1016'], coin: ['#6d4a2a', '#33200f'], curse: ['#3a1f4f', '#1c0f2c'], archer: ['#2f7a4a', '#164a34'], guard: ['#3a62b8', '#1c3673'], breaker: ['#c05f22', '#6f2f14'], pyro: ['#b82f3c', '#5f1428'], cleric: ['#c98f2a', '#7a4a14'], frost: ['#2f93c4', '#15507f'] };

const ICON = {
  door: 'M5 2h14v20H5zm2.500 2.500v15h9v-15zM13 11h2.200v3H13z', eye: 'M12 5c5 0 9 4 10.500 7C21 15 17 19 12 19S3 15 1.500 12C3 9 7 5 12 5zm0 2.800a4.200 4.200 0 100 8.400 4.200 4.200 0 000-8.400zm0 2.200a2 2 0 110 4 2 2 0 010-4z', shield: 'M12 1.500l9 3v7c0 5.500-3.800 9.200-9 11-5.200-1.800-9-5.500-9-11v-7z', people: 'M8 4a3.500 3.500 0 110 7 3.500 3.500 0 010-7zm8.500 1a3 3 0 110 6 3 3 0 010-6zM1 20c0-4 3-7 7-7s7 3 7 7zm15.500 0c0-2.600-.9-4.900-2.400-6.500.7-.3 1.500-.5 2.400-.5 3.500 0 6 2.600 6 7z',
  heart: 'M12 21C5 15 2 11.5 2 7.8 2 4.9 4.2 3 6.8 3 9 3 11 4.3 12 6.2 13 4.3 15 3 17.2 3 19.8 3 22 4.9 22 7.8 22 11.5 19 15 12 21z',
  coin: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 4l1.8 3.9 4.2.5-3.1 2.9.8 4.2L12 15.4 8.3 17.5l.8-4.2L6 10.4l4.2-.5z',
  gem: 'M6 3h12l4 6-10 12L2 9zm1.6 2.5L5.4 8.6h3.6l1-3.1zm5.9 0l1 3.1h4.1l-2.2-3.1zM8.6 11l3.4 6 3.4-6z',
  bolt: 'M14 2L4 14h6l-2 8 11-13h-6z', skull: 'M12 2C6.5 2 3 5.8 3 10.5c0 3 1.5 5 3.5 6V21h11v-4.5c2-1 3.5-3 3.5-6C21 5.8 17.500 2 12 2zM8.5 9a2.2 2.2 0 110 4.4 2.2 2.2 0 010-4.4zm7 0a2.2 2.2 0 110 4.4 2.2 2.2 0 010-4.4z',
  sword: 'M20 2l2 2-10.5 11.5 2 2-2 2-3-3L4 21l-2-2 4.5-4.5-3-3 2-2 2 2z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z', play: 'M6 3l15 9-15 9z', close: 'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',
  down: 'M10 3h4v10h5l-7 8-7-8h5z', book: 'M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2zm8 4.5C9.5 7 7.5 6.4 5 6.5v10c2.3 0 4.4.5 6 1.5z',
  star: 'M12 1.500l3.200 6.900 7.300.9-5.400 5.100 1.500 7.300L12 18l-6.600 3.700 1.500-7.300L1.500 9.300l7.300-.9z',
  up: 'M12 3l8 9h-5v9H9v-9H4z', cup: 'M6 3h12v2h3c0 5-2 7.5-4.5 8C15.5 15 14 16 13.5 16v2.5H17V21H7v-2.5h3.5V16C10 16 8.5 15 7.5 13 5 12.5 3 10 3 5h3z',
  gear: 'M10 2h4l.6 3 1.9 1 2.9-1.1 2 3.5-2.3 2v2.2l2.3 2-2 3.5-2.9-1.1-1.9 1-.6 3h-4l-.6-3-1.9-1-2.9 1.1-2-3.5 2.3-2v-2.2l-2.3-2 2-3.5L7.5 6l1.9-1zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  cal: 'M7 2h2v2h6V2h2v2h4v18H3V4h4zM5 9v11h14V9zm3 3h3v3H8z', lock: 'M7 10V7a5 5 0 0110 0v3h2v11H5V10zm2.5 0h5V7a2.5 2.5 0 00-5 0z',
  help: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1.3 15h2.6v2.3h-2.6zM12 5.5c2.3 0 4 1.4 4 3.5 0 2.6-2.7 3-2.7 5.5h-2.6c0-3.4 2.6-3.6 2.6-5.4 0-.7-.5-1.2-1.3-1.2-.9 0-1.4.6-1.4 1.5H8c0-2.4 1.7-3.9 4-3.9z',
  crate: 'M3 5h18v4H3zm1 5h16v10H4zm5 2v2h6v-2z', bag: 'M7 8V7a5 5 0 0110 0v1h3l-1 14H5L4 8zm2.5 0h5V7a2.5 2.5 0 00-5 0z', tick: 'M9 18.5L2.5 12l2.3-2.3L9 14l10.2-10.2 2.3 2.3z',
  flame: 'M12 1c1 4 6 6.5 6 12.5A6.2 6.2 0 0112 22a6.2 6.2 0 01-6-8.5C6.2 10.5 8.5 9.5 9 6.5c1.5 1 2 2.2 2 3.5 1.5-2 2-5 1-9z', map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zm6 .5v11l6 2v-11z',
  camp: 'M12 3l10 17h-6.500L12 13l-3.500 7H2zM10.800 1h2.400v4h-2.400z', chest: 'M4 4h16l2 6H2zm-2 8h7v3h6v-3h7v8H2zm9 0h2v2.200h-2z', crown: 'M3 19h18v2.500H3zM2 6l5.500 4L12 3l4.500 7L22 6l-2 11H4z', fight: 'M3 2l4 1 13 14.500 1.500-1L22 18l-4 4-1.500-.5 1-1.500L3 6zM21 2l-4 1-3.800 4.300 2 2.200L21 6zM8.700 12.300l2 2.200-4.200 5L7.500 21 6 22l-4-4 .5-1.500 1.500 1z', bag2: 'M8 3h8l-2 4c4 2 6.500 5.500 6.500 9.500 0 3.500-2.500 5-8.500 5s-8.500-1.500-8.500-5C3.500 12.500 6 9 10 7z',
  redo: 'M12 4a8 8 0 107.7 10h-2.9A5.3 5.3 0 1112 6.7c1.5 0 2.8.6 3.7 1.6L13 11h8V3l-2.9 2.9A8 8 0 0012 4z', merge: 'M4 3h4c0 5 1 6.5 4 8.5C15 9.5 16 8 16 3h4c0 6-1.5 9-6 11.5V21h-4v-6.5C5.5 12 4 9 4 3z',
};
const icon = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

// ---- painted pictures ----
// Each file is square, with the feet at 90% of the height. Until a picture has loaded, a plain dark figure stands in for it.
const CAST = ['you', ...Object.keys(MM.PALS), ...Object.keys(MM.FOLK), 'wild', 'coin', 'curse'], ready = {};
const UI = ['crew', 'ups', 'book', 'awards', 'daily', 'heart', 'deck', 'heroes', 'scroll', 'silver', 'chest', 'chestopen', 'march', 'fight'].map(k => 'ui-' + k), ROADS = MM.STAGES.map((_, i) => 'road' + i);
// The place you are about to enter loads with the main cast, everything else after it.
const FIRST = [...CAST, ...UI], SETS = ['hall', 'map', ...ROADS, ...MM.STAGES.map(s => 'place-' + s.id), ...Object.keys(MM.POSES).map(k => 'act-' + k)], PROPS = ['jar', 'broken', 'buns', 'loot'].map(k => 'prop-' + k);
const PAINTED = [...new Set([...CAST, ...Object.keys(MONS).filter(k => !MONS[k].gen), ...Object.keys(GENS), ...Object.keys(GENS).map(g => 'card-' + g)])];
// Where the face is on each splash card: middle x and y as a share of the card, for tiles and portraits.
const FACE = { caocao: [.585, .262], dianwei: [.503, .2], diaochan: [.5, .225], guanyu: [.533, .25], huangzhong: [.443, .255], huatuo: [.587, .25], huaxiong: [.5, .24], liubei: [.527, .3], lubu: [.56, .275], luxun: [.53, .235], pangtong: [.45, .26], simayi: [.537, .24], sunshangxiang: [.443, .27], taishici: [.433, .25], xiahouyuan: [.467, .215], xiaoqiao: [.49, .25], zhangfei: [.497, .215], zhangjiao: [.493, .31], zhaoyun: [.583, .31], zhenji: [.557, .215], zhoutai: [.55, .235], zhouyu: [.48, .31], zhugeliang: [.533, .195], zhurong: [.493, .255],
  machao: [.51, .245], ganning: [.54, .285], huanggai: [.425, .25], caiwenji: [.505, .22], huangyueying: [.405, .275], zhangliao: [.52, .33], sunce: [.48, .345], sunquan: [.505, .275], pangde: [.545, .245], weiyan: [.545, .27], xiahoudun: [.51, .265], jiangwei: [.55, .23], daqiao: [.53, .28], zuoci: [.56, .275], guojia: [.47, .22] };
// Where each enemy's eyes are, from the middle of its picture, so its ghost can keep them burning. tools/pictures.py prints this.
const GHOST_EYES = { bat: [[-17.1, -5.2], [-13.4, -5.7]], beetle: [[-11, -8], [3.1, -9]], bigslime: [[-20.4, -33.2], [22.4, -33.2]], conductor: [[1.6, -41.2], [5.9, -41.4]], dragon: [[-9.2, -9.4], [2.2, -49.9], [6.2, -50.1]], drummer: [[-.5, -37.2], [5.1, -37.6]], goblin: [[-14.8, -23], [-7.8, -23.8]], hound: [[-.4, -33.6], [5.3, -34.8]], king: [[-.8, -46], [2.8, -45.8]], knight: [[.6, -36.1], [4.2, -36.3]], ogre: [[7.8, -38.6], [13.9, -39.3]], queen: [[-5.1, -45.1], [-.7, -45.4]], shaman: [[-1.9, -21.3], [5, -22]], slime: [[-11.6, -26.7], [-7.1, -27.3]], slimeking: [[-1.7, -45.1], [4.9, -45.6]], spider: [[-10.1, -21.4], [-4.1, -22]], thief: [[-14.3, -32.1], [-9.6, -33]], titan: [[-6.2, -47.3], [.1, -47.5]] };
const GLOW = { king: '#5fe0a8' };
const painted = (kind, id) => kind === 'hero' ? ready[id.startsWith('you') ? 'you' : FORMS[id]?.gen || id] : kind === 'face' ? ready['card-' + id] : kind === 'pal' || kind === 'sym' ? ready[id] : kind === 'ui' ? ready[id === 'coin' ? id : 'ui-' + id] : kind === 'mon' && (MONS[id]?.gen ? ready[MONS[id].gen] : ready['m:' + id]);
const src = n => MM.PICS?.[n] || `art/${n}.webp`;
const fetchArt = names => Promise.all(names.map(n => new Promise(ok => { const i = new Image(); i.onload = () => { ready[MONS[n] ? 'm:' + n : n] = i; ok(); }; i.onerror = ok; i.src = src(n); }))).then(() => {
  bank.clear(); MM.art.shown?.(); document.querySelectorAll('canvas.spr[data-ok]').forEach(e => { e.getContext('2d').clearRect(0, 0, e.width, e.height); delete e.dataset.ok; }); paint(document);
});
// The main cast and the team come first, so the front page looks right early on a slow connection.
const load = (st, team = []) => { const now = [...FIRST, ...team, ...team.map(g => 'card-' + g), 'road' + MM.STAGES.indexOf(st), 'slime', 'goblin', 'hound', ...PROPS, 'place-' + st.id, ...['you', ...team, 'slime', 'goblin', 'hound'].map(k => 'act-' + k)], first = fetchArt(now); MM.art.rest = first.then(() => fetchArt([...PAINTED, ...SETS].filter(n => !now.includes(n)))); return first; };
// Pictures that are needed now, if they have not arrived yet.
const want = ids => { const l = ids.flatMap(g => [g, 'card-' + g, 'act-' + g]).filter(n => !ready[n]); return l.length ? fetchArt(l) : Promise.resolve(); };

// ---- cache ----
const bank = new Map();
const figure = col => { ell(0, -20, 14, 16, col); c.beginPath(); c.moveTo(-24, 50); c.quadraticCurveTo(-26, 0, 0, -4); c.quadraticCurveTo(26, 0, 24, 50); c.fillStyle = col; c.fill(); };
// A face cut from the splash card. On the reels the frame has the colour of the rarity and the foot the colour of the class.
function face(id, tile) {
  const G = GENS[id], pic = ready['card-' + id], g = c.createLinearGradient(0, -62, 0, 62), T2 = TILE[G.fam]; g.addColorStop(0, T2[0]); g.addColorStop(1, T2[1]); c.fillStyle = g; c.fillRect(-62, -62, 124, 124);
  if (pic) { const [x, y] = FACE[id], w = pic.width, k = (tile ? .33 : .36) * w; c.imageSmoothingQuality = 'high'; c.drawImage(pic, Math.max(0, Math.min(w - k, x * w - k / 2)), Math.max(0, y * pic.height - k * .52), k, k, -62, -62, 124, 124); }
  else { c.save(); c.beginPath(); c.rect(-62, -62, 124, 124); c.clip(); c.scale(1.5, 1.5); figure('rgba(20,8,6,.5)'); c.restore(); }
  if (tile) { const col = FAM[G.fam].col, q = c.createLinearGradient(0, 16, 0, 62); q.addColorStop(0, col + '00'); q.addColorStop(1, col + 'd8'); c.fillStyle = q; c.fillRect(-62, 10, 124, 52); for (const [w, s] of [[13, INK], [8.5, RAR[G.rar].col]]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.roundRect(-60, -60, 120, 120, 15); c.stroke(); } }
}
function sprite(kind, id, px) {
  const key = kind + id + '@' + px; let s = bank.get(key);
  if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = px;
  c = s.getContext('2d'); c.translate(px / 2, px / 2); const k = px / 124; c.scale(k, k); c.imageSmoothingQuality = 'high';
  const copy = tint => { const b = sprite(id[0] === '!' ? 'mon' : 'hero', id.slice(1), px); c = s.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = tint; c.fillRect(0, 0, px, px); };
  const pic = painted(kind, id);
  if (GENS[id] && (kind === 'sym' || kind === 'face')) face(id, kind === 'sym');
  else if (kind === 'sym') { const g = c.createLinearGradient(0, -62, 0, 62); g.addColorStop(0, TILE[id][0]); g.addColorStop(1, TILE[id][1]); c.fillStyle = g; c.beginPath(); c.roundRect(-62, -62, 124, 124, 16); c.fill(); if (pic) c.drawImage(pic, -62, -62, 124, 124); }
  else if (kind === 'white') copy('#fff'); else if (kind === 'dark') copy('rgba(190,160,130,.36)');
  // A ghost soldier is the enemy as a dark shape with burning eyes.
  else if (kind === 'shade') { const p2 = painted('mon', id); if (p2) c.drawImage(p2, -62, -62, 124, 124); else figure('#fff'); const g = c.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, 'rgba(36,62,120,.74)'); g.addColorStop(1, 'rgba(60,120,190,.6)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(-70, -70, 140, 140); c.globalCompositeOperation = 'source-over'; if (p2) for (const [x, y] of GHOST_EYES[id] || []) { light(x, y, 9, '#7bf0ff', .95); ell(x, y, 3, 1.8, '#d8fbff'); } }
  else if (pic) { const F = kind === 'hero' && FORMS[id], you = kind === 'hero' && !F ? +id.slice(3) : 0, col = F ? F.star > 2 && RAR[GENS[F.gen].rar].col : you > 1 ? '#ffb52e' : GLOW[id]; if (col) light(0, 0, 60, col, you ? .25 + you * .08 : .5); const m = kind === 'ui' && id === 'coin' ? .13 : 0; c.drawImage(pic, pic.width * m, pic.width * m, pic.width * (1 - 2 * m), pic.width * (1 - 2 * m), -62, -62, 124, 124); }
  else if (kind !== 'ui') figure('rgba(30,14,10,.55)');
  bank.set(key, s); return s;
}
// A picture inside markup: a placeholder canvas that paint() fills once it is on the page.
const img = (kind, id, size, cls = '') => `<canvas class="spr ${cls}" data-k="${kind}" data-i="${id}" width="${size * 2}" height="${size * 2}" style="width:${size}px;height:${size}px" aria-hidden="true"></canvas>`;
const paint = root => root.querySelectorAll('canvas.spr:not([data-ok])').forEach(e => { e.dataset.ok = 1; e.getContext('2d').drawImage(sprite(e.dataset.k, e.dataset.i, e.width), 0, 0); });

// ---- side view ----
// An arcade sheet: three poses in a row, all standing on one line. m holds the cell and where the feet are.
// A tint gives a flat copy for flashes and the fallen, or the blue of a ghost soldier.
const act = (id, tint) => {
  const pic = ready['act-' + id], m = MM.POSES[id]; if (!pic || !m) return null; if (!tint) return { pic, m, k: 1 };
  const key = 'act' + id + tint; let s = bank.get(key); if (!s) { const k = .5; s = document.createElement('canvas'); s.width = pic.width * k; s.height = pic.height * k; const x = s.getContext('2d'); x.drawImage(pic, 0, 0, s.width, s.height); const fill = (op, k, a = 1) => { x.globalCompositeOperation = op; x.globalAlpha = a; x.fillStyle = k; x.fillRect(0, 0, s.width, s.height); x.globalAlpha = 1; };
    if (tint === 'shade') { fill('color', '#5f9be6'); fill('screen', '#1d4a9a'); x.globalCompositeOperation = 'destination-in'; x.drawImage(pic, 0, 0, s.width, s.height); } /* a ghost keeps its painted light and dark, in blue */
    else fill('source-in', tint); bank.set(key, s); }
  return { pic: s, m, k: .5 };
};

// ---- places ----
const FLOOR = { city: .5, harbour: .515, metro: .51, spire: .555, keep: .53, throne: .525 }; // where the floor begins in each painted place, as a share of its height
// Draws the place behind the fight. Units match the battle field; `top` is how much sky sits above it and `B` how far the floor must reach.
function scene(ctx, st, L, top, R, B = 312) {
  c = ctx; const [dark, mid, , hot, glow] = st.pal, H = 34, pic = ready['place-' + st.id];
  if (pic) { const k = FLOOR[st.id], w = Math.max(R - L, 600, (H - top) / k * pic.width / pic.height), x = (L + R - w) / 2, h = w * pic.height / pic.width, cut = pic.height * k; c.imageSmoothingQuality = 'high'; c.drawImage(pic, 0, cut, pic.width, pic.height - cut, x, H, w, Math.max(h * (1 - k), B - H)); c.drawImage(pic, 0, 0, pic.width, cut, x, H - h * k, w, h * k + .6); }
  else { const g = c.createLinearGradient(0, top, 0, H); g.addColorStop(0, dark); g.addColorStop(1, mix(mid, hot, .4)); c.fillStyle = g; c.fillRect(L, top, R - L, H - top); const f = c.createLinearGradient(0, H, 0, B); f.addColorStop(0, mix(mid, glow, .2)); f.addColorStop(1, dark); c.fillStyle = f; c.fillRect(L, H, R - L, B - H + 200); }
  // The fighters stand out against a slightly quieter floor.
  const g = c.createLinearGradient(0, H, 0, B); g.addColorStop(0, 'rgba(24,10,6,.05)'); g.addColorStop(.45, 'rgba(24,10,6,.26)'); g.addColorStop(1, 'rgba(24,10,6,.4)'); c.fillStyle = g; c.fillRect(L, H, R - L, B - H);
  c.save(); c.beginPath(); c.rect(L, H, R - L, 400); c.clip(); c.scale(1, .5); light(200, H * 2, 190, glow, .3); c.restore();
  for (let i = 1; i < 4; i++) { c.beginPath(); c.setLineDash([5, 9]); c.moveTo(200 + (i * 100 - 200) * .8, H + 14); c.lineTo(i * 100, B - 8); c.strokeStyle = 'rgba(255,240,210,.2)'; c.lineWidth = 2; c.stroke(); c.setLineDash([]); }
}

MM.art = { act, sprite, img, paint, load, want, icon, scene, src, has: n => !!ready[n], pic: n => ready[n], FACE, INK, mix };
})();
