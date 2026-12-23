// Every picture in the game is drawn here with canvas paths, then cached.
// Sprites are drawn in a box of about 100 x 100 units centred on 0,0. Light comes from the upper left.
(() => {
const MM = globalThis.MM, { FORMS, FAM } = MM;
const INK = '#2a1620', T = Math.PI * 2;
let c; // current context

const path = (f, fill, line = 3, col = INK) => { c.beginPath(); f(c); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
const ell = (x, y, a, b, fill, line, col) => path(p => p.ellipse(x, y, a, b, 0, 0, T), fill, line, col);
const rr = (x, y, w, h, r, fill, line, col) => path(p => p.roundRect(x, y, w, h, r), fill, line, col);
const poly = (pts, fill, line, col) => path(p => { pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); }, fill, line, col);
const seg = (pts, w, col) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const curve = (a, w, col) => { c.beginPath(); c.moveTo(a[0], a[1]); a.length > 6 ? c.bezierCurveTo(...a.slice(2)) : c.quadraticCurveTo(...a.slice(2)); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); };
const inside = (f, draw) => { c.save(); c.beginPath(); f(c); c.clip(); draw(); c.restore(); };
const at = (x, y, r, s, f) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); f(); c.restore(); };

function face(x, y, s = 1, mood = 'ok') {
  at(x, y, 0, s, () => {
    if (mood === 'fierce') { seg([[-13, -9], [-4, -5]], 3, INK); seg([[13, -9], [4, -5]], 3, INK); }
    if (mood === 'calm') { curve([-12, -1, -8, 4, -4, -1], 3, INK); curve([4, -1, 8, 4, 12, -1], 3, INK); }
    else for (const k of [-8, 8]) { ell(k, 0, 3.8, 5, INK, 0); ell(k - 1.2, -2, 1.5, 1.9, '#fff', 0); }
    c.globalAlpha = .55; ell(-14, 6, 3.6, 2.4, '#e8566a', 0); ell(14, 6, 3.6, 2.4, '#e8566a', 0); c.globalAlpha = 1;
    if (mood === 'fierce') curve([-4, 8, 0, 5, 4, 8], 2.6, INK); else curve([-4, 6, 0, 11, 4, 6], 2.6, INK);
  });
}
const feet = (y = 38, w = 12, col = INK) => { ell(-w, y, 7, 4.5, col, 0); ell(w, y, 7, 4.5, col, 0); };
const arm = (x, y, x2, y2) => { seg([[x, y], [x2, y2]], 5, INK); ell(x2, y2, 4, 4, '#fff3dc', 2.4); };
const star5 = (x, y, r, fill, line = 2) => poly(Array.from({ length: 10 }, (_, i) => { const a = -T / 4 + i * T / 10, q = i % 2 ? r * .45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), fill, line);
const flame = (x, y, s) => at(x, y, 0, s, () => { path(p => { p.moveTo(0, -22); p.bezierCurveTo(12, -8, 14, 0, 8, 8); p.bezierCurveTo(4, 13, -4, 13, -8, 8); p.bezierCurveTo(-15, 0, -5, -6, 0, -22); }, '#f0592a', 2.6); path(p => { p.moveTo(1, -8); p.bezierCurveTo(7, 0, 6, 8, 0, 8); p.bezierCurveTo(-6, 8, -5, 0, 1, -8); }, '#ffd34d', 0); });
const flake = (x, y, r, col = '#fff') => { for (let i = 0; i < 3; i++) { const a = i * T / 6; seg([[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 5, INK); } for (let i = 0; i < 3; i++) { const a = i * T / 6; seg([[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 2.4, col); } };
const crown = (x, y, s) => at(x, y, 0, s, () => { poly([[-15, 6], [-17, -10], [-7, -2], [0, -14], [7, -2], [17, -10], [15, 6]], '#ffce3a', 2.8); ell(0, 1, 2.6, 2.6, '#e23d28', 0); });
const cape = col => path(p => { p.moveTo(-20, -8); p.quadraticCurveTo(-42, 20, -34, 40); p.quadraticCurveTo(0, 30, 34, 40); p.quadraticCurveTo(42, 20, 20, -8); p.closePath(); }, col, 3);
const stick = (x, y, r, l = 40) => at(x, y, r, 1, () => { seg([[0, l], [0, -l]], 6.5, INK); seg([[0, l], [0, -l]], 3, '#e9c98b'); });

// ---- bodies ----
const BODY = {
  satay(o) {
    seg([[0, 44], [0, -46]], 7.5, INK); seg([[0, 44], [0, -46]], 3.8, '#ecd09a');
    poly([[-4, -42], [4, -42], [0, -50]], '#ecd09a', 2);
    const m = o.dark ? ['#8a3f1c', '#a34d20', '#8a3f1c'] : ['#b9621f', '#d07a2c', '#b9621f'];
    rr(-17, 13, 34, 21, 9, m[2]); rr(-16, -36, 32, 20, 9, m[0]); rr(-25, -20, 50, 36, 14, m[1]);
    inside(p => p.roundRect(-25, -20, 50, 36, 14), () => { ell(8, 18, 32, 12, '#8d4517', 0); c.globalAlpha = .55; ell(-12, -14, 13, 5, '#ffd08a', 0); c.globalAlpha = 1; });
    seg([[-10, -30], [-4, -24]], 2.5, '#6b2f12'); seg([[4, -31], [10, -25]], 2.5, '#6b2f12'); seg([[-8, 20], [-2, 27]], 2.5, '#6b2f12'); seg([[4, 20], [10, 27]], 2.5, '#6b2f12');
    face(0, -3, 1, o.mood);
  },
  roti(o) {
    feet(37, 14); ell(0, 0, 40, 37, '#e9b965');
    inside(p => p.ellipse(0, 0, 40, 37, 0, 0, T), () => { ell(8, 12, 42, 34, '#d79a3f', 0); ell(-3, -4, 38, 34, '#efc87a', 0); for (const [x, y, a, b] of [[-24, -14, 7, 4], [20, -20, 8, 5], [26, 10, 5, 7], [-22, 18, 7, 5], [2, 26, 8, 4]]) ell(x, y, a, b, '#a8652a', 0); });
    curve([-26, -12, -10, -34, 18, -22], 2.4, '#b97a33'); curve([26, 14, 10, 33, -16, 25], 2.4, '#b97a33');
    face(0, -1, 1.15, o.mood);
  },
  durian(o) {
    feet(37, 12); const n = 17, R = o.long ? 47 : 41;
    poly(Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * T - T / 4, r = i % 2 ? 31 : R; return [Math.cos(a) * r, Math.sin(a) * r * .95]; }), '#8fa336');
    inside(p => p.ellipse(0, 0, 33, 31, 0, 0, T), () => { ell(0, 0, 33, 31, '#9db43f', 0); ell(12, 14, 32, 28, '#7c8f2c', 0); ell(-3, -4, 29, 26, '#a9bf4b', 0); });
    for (const [x, y] of [[-20, -16], [-6, -24], [10, -23], [22, -12], [-24, 6], [24, 8], [-12, 22], [4, 25], [17, 19]]) poly([[x - 4, y + 3], [x, y - 5], [x + 4, y + 3]], '#d0dc78', 1.6, '#5d6d1f');
    ell(0, 1, 20, 14, '#f7e08b', 2.2, '#5d6d1f'); face(0, 0, .95, o.mood || 'fierce');
    seg([[0, -38], [3, -47]], 7, INK); seg([[0, -38], [3, -47]], 3.6, '#8b5a2e');
  },
  laksa(o) {
    feet(38, 12); const br = o.broth || '#ef7a32';
    for (const x of [-14, 2, 16]) curve([x, -34, x - 7, -40, x + 1, -48], 3, 'rgba(255,255,255,.75)');
    ell(0, -14, 40, 14, br);
    inside(p => p.ellipse(0, -14, 38, 12.5, 0, 0, T), () => { for (let i = 0; i < 5; i++) { curve([-34 + i * 9, -8, -22 + i * 11, -30, -8 + i * 10, -8], 4.6, '#b5752e'); curve([-34 + i * 9, -8, -22 + i * 11, -30, -8 + i * 10, -8], 3, '#ffe9a8'); } });
    ell(-19, -19, 9, 7.5, '#fff', 2.2); ell(-19, -19, 4.4, 3.8, '#ffb52e', 0);
    curve([8, -17, 16, -32, 26, -19], 7.5, INK); curve([8, -17, 16, -32, 26, -19], 4.4, '#ff8a6b');
    const bowl = p => { p.moveTo(-40, -13); p.bezierCurveTo(-38, 20, -22, 36, 0, 36); p.bezierCurveTo(22, 36, 38, 20, 40, -13); p.bezierCurveTo(22, 3, -22, 3, -40, -13); };
    path(bowl, '#fff6e6');
    inside(bowl, () => { path(p => { p.moveTo(40, -16); p.bezierCurveTo(38, 20, 22, 40, -10, 40); p.lineTo(44, 40); p.closePath(); }, '#e2cfb4', 0); curve([-40, -5, 0, 14, 40, -5], 5, o.rim || '#2f8f86'); for (const x of [-24, 24]) ell(x, 20, 4, 4, o.rim || '#2f8f86', 0); });
    path(bowl, null); face(0, 14, .95, o.mood);
  },
  teh(o) {
    feet(39, 11); const tea = o.tea || '#cf8f58', lo = o.teaLo || '#b06c38';
    path(p => { p.moveTo(24, -14); p.bezierCurveTo(48, -16, 46, 22, 22, 18); }, null, 12); path(p => { p.moveTo(24, -14); p.bezierCurveTo(48, -16, 46, 22, 22, 18); }, null, 6, '#dff0ec');
    const cup = p => { p.moveTo(-27, -28); p.lineTo(-22, 32); p.quadraticCurveTo(0, 41, 22, 32); p.lineTo(27, -28); p.closePath(); };
    path(cup, tea); inside(cup, () => { rr(6, -30, 30, 80, 0, lo, 0); c.globalAlpha = .4; rr(-20, -22, 6, 46, 3, '#fff', 0); c.globalAlpha = 1; }); path(cup, null);
    path(p => { p.moveTo(-29, -24); p.quadraticCurveTo(-34, -40, -16, -39); p.quadraticCurveTo(-8, -50, 4, -42); p.quadraticCurveTo(18, -49, 23, -37); p.quadraticCurveTo(34, -34, 29, -23); p.quadraticCurveTo(18, -15, 9, -22); p.quadraticCurveTo(-3, -14, -12, -21); p.quadraticCurveTo(-22, -15, -29, -24); }, o.foam || '#fff1d6');
    ell(-13, -33, 3, 2.4, '#e6c79c', 0); ell(9, -33, 4, 3, '#e6c79c', 0); face(-1, 4, 1, o.mood);
  },
  ais(o) {
    feet(38, 12);
    const ice = p => { p.moveTo(-35, 4); p.quadraticCurveTo(-34, -14, -20, -18); p.quadraticCurveTo(-18, -36, -4, -38); p.quadraticCurveTo(10, -46, 17, -26); p.quadraticCurveTo(35, -20, 35, 4); p.closePath(); };
    path(ice, '#f2fbff');
    inside(ice, () => { path(p => { p.moveTo(-34, -40); p.lineTo(4, -44); p.quadraticCurveTo(-4, -20, -10, 8); p.lineTo(-40, 8); }, o.syr || '#f0628f', 0); path(p => { p.moveTo(8, -46); p.lineTo(40, -40); p.lineTo(40, 8); p.lineTo(14, 8); p.quadraticCurveTo(16, -18, 8, -46); }, o.syr2 || '#7cc06a', 0); for (const [x, y] of [[-20, -10], [-6, -26], [6, -12], [22, -10], [-2, 0]]) { c.globalAlpha = .7; ell(x, y, 3.4, 2, '#fff', 0); c.globalAlpha = 1; } });
    path(ice, null); ell(2, -42, 6, 6, '#d92b3e', 2.4); curve([3, -47, 6, -55, 13, -53], 2.4, INK);
    for (const [x, y] of [[-24, 0], [-12, 2], [12, 2], [25, 0]]) ell(x, y, 4.4, 3.8, x < 0 ? '#ffcf45' : '#7b2b35', 2);
    const bowl = p => { p.moveTo(-38, 4); p.quadraticCurveTo(-32, 36, 0, 37); p.quadraticCurveTo(32, 36, 38, 4); p.closePath(); };
    path(bowl, '#7fd0d8'); inside(bowl, () => { path(p => { p.moveTo(38, 2); p.quadraticCurveTo(30, 38, -8, 40); p.lineTo(40, 40); }, '#55aebc', 0); c.globalAlpha = .6; curve([-31, 11, -28, 24, -16, 30], 4, '#fff'); c.globalAlpha = 1; });
    path(bowl, null); face(0, 18, .95, o.mood);
  },
};
// ---- what marks a branch ----
const BACK = {
  satayA: s => { const n = s === 3 ? 5 : 3; for (let i = 0; i < n; i++) stick((i - (n - 1) / 2) * 13, -8, (i - (n - 1) / 2) * .22, 42); },
  satayB: s => at(24, -4, .16, 1, () => { seg([[0, 44], [0, -50]], 8, INK); seg([[0, 44], [0, -50]], 4, s === 3 ? '#ffce3a' : '#c9d4d8'); poly([[-7, -44], [0, -60], [7, -44]], s === 3 ? '#ffce3a' : '#dfe8ea', 2.6); }),
  rotiB: s => { for (let i = 0; i < (s === 3 ? 3 : 2); i++) { c.beginPath(); c.arc(0, 0, 47, i * 2.1, i * 2.1 + 1.3); c.lineWidth = 6; c.strokeStyle = '#fff3c9'; c.lineCap = 'round'; c.stroke(); } },
  durianB: s => { for (let i = 0; i < 12; i++) { const a = i / 12 * T; poly([[Math.cos(a - .12) * 34, Math.sin(a - .12) * 34], [Math.cos(a) * (s === 3 ? 56 : 51), Math.sin(a) * (s === 3 ? 54 : 49)], [Math.cos(a + .12) * 34, Math.sin(a + .12) * 34]], s === 3 ? '#f0c33c' : '#5f7a25', 2.4); } },
};
const FRONT = {
  satayB: () => { path(p => { p.moveTo(-30, -20); p.quadraticCurveTo(0, -30, 30, -20); p.quadraticCurveTo(8, -28, 0, -48); p.quadraticCurveTo(-8, -28, -30, -20); }, '#e6c069', 3); },
  rotiA: s => { arm(26, 12, 32, 16); at(27, 16, 0, s === 3 ? .92 : .78, () => { path(p => { p.moveTo(-20, -22); p.quadraticCurveTo(0, -30, 20, -22); p.quadraticCurveTo(22, 12, 0, 26); p.quadraticCurveTo(-22, 12, -20, -22); }, s === 3 ? '#ffce3a' : '#f6f1e4'); ell(0, -3, 9, 8, s === 3 ? '#e23d28' : '#ffb52e', 2); }); },
  rotiB: () => { path(p => { p.moveTo(-34, -18); p.quadraticCurveTo(0, -38, 34, -18); p.lineTo(32, -10); p.quadraticCurveTo(0, -28, -32, -10); p.closePath(); }, '#d6402c', 2.6); poly([[33, -16], [48, -22], [44, -8]], '#d6402c', 2.6); },
  durianA: s => crown(-1, -36, s === 3 ? 1.25 : .85),
  laksaA: s => { for (const [x, r] of s === 3 ? [[-6, -.7], [6, .1], [18, .8]] : [[4, -.3], [16, .6]]) at(x, -24, r, 1, () => path(p => { p.moveTo(0, 4); p.quadraticCurveTo(-11, -10, 0, -26); p.quadraticCurveTo(11, -10, 0, 4); }, '#5fae4a', 2.6)); },
  laksaB: s => { flame(-14, -26, .85); flame(14, -26, .85); if (s === 3) flame(0, -32, 1.25); },
  tehA: s => { at(20, -34, .5, s === 3 ? 1.1 : .85, () => { rr(-6, -14, 12, 24, 6, '#e3b873', 2.6); rr(2, -8, 14, 9, 4.5, '#e3b873', 2.6); seg([[-3, -8], [3, -8]], 1.6, '#9b6b33'); }); ell(-22, 24, 9, 9, '#fff', 2.4); seg([[-22, 19], [-22, 29]], 3.6, '#e23d28'); seg([[-27, 24], [-17, 24]], 3.6, '#e23d28'); },
  tehB: s => { const b = (x, y, k) => at(x, y, 0, k, () => poly([[3, -16], [-9, 3], [-1, 3], [-4, 16], [9, -4], [1, -4]], '#ffd43a', 2.6)); b(-32, -14, .9); if (s === 3) b(36, -34, 1); },
  aisA: s => { flake(-34, -22, 9); flake(32, -32, 8); if (s === 3) { flake(-22, -44, 7); flake(40, 0, 8); } },
  aisB: s => { for (const [x, y, r, h] of s === 3 ? [[-27, -10, -.6, 26], [27, -10, .6, 26], [-13, -30, -.25, 24], [15, -28, .3, 24]] : [[-22, -16, -.5, 22], [22, -16, .5, 22]]) at(x, y, r, 1, () => { poly([[-7, 8], [-7, -h * .5], [0, -h], [7, -h * .5], [7, 8]], '#a5e6f5', 2.6); poly([[-3, 6], [-3, -h * .4], [0, -h * .7]], '#fff', 0); }); },
};
const LOOK = { satayB: { dark: 1, mood: 'calm' }, rotiB: { mood: 'fierce' }, durianB: { long: 0 }, laksaA: { broth: '#c7a63a', rim: '#5a8f3a' }, laksaB: { broth: '#d63b1f', rim: '#c2361f', mood: 'fierce' }, tehB: { tea: '#5a3220', teaLo: '#3f2115', foam: '#d9b48a', mood: 'fierce' }, tehA: { mood: 'calm' }, aisA: { syr: '#8fd6f2', syr2: '#c9f0ff' }, aisB: { syr: '#6fc5ec', syr2: '#a5e6f5', mood: 'fierce' } };
// What the second parent of a fusion brings along: something behind, something on top.
const TOP = {
  satay: [() => { stick(-20, -10, -.5, 44); stick(20, -10, .5, 44); }, () => {}],
  roti: [() => cape('#e0a94e'), () => { path(p => { p.moveTo(-27, -24); p.quadraticCurveTo(-24, -50, 0, -50); p.quadraticCurveTo(24, -50, 27, -24); p.quadraticCurveTo(0, -34, -27, -24); }, '#e9b965'); for (const [x, y] of [[-10, -41], [2, -44], [12, -37]]) ell(x, y, 2.4, 1.5, '#fff3c9', 0); }],
  durian: [() => { for (let i = 0; i < 14; i++) { const a = i / 14 * T; poly([[Math.cos(a - .14) * 32, Math.sin(a - .14) * 32], [Math.cos(a) * 52, Math.sin(a) * 50], [Math.cos(a + .14) * 32, Math.sin(a + .14) * 32]], '#8fa336', 2.4); } }, () => {}],
  laksa: [() => {}, () => { flame(-13, -32, .9); flame(13, -32, .9); flame(0, -38, 1.15); }],
  teh: [() => cape('#a8673a'), () => { path(p => { p.moveTo(-26, -24); p.quadraticCurveTo(-33, -40, -15, -40); p.quadraticCurveTo(-6, -52, 5, -43); p.quadraticCurveTo(20, -50, 24, -37); p.quadraticCurveTo(33, -30, 25, -23); p.quadraticCurveTo(0, -32, -26, -24); }, '#fff1d6'); }],
  ais: [() => {}, () => { path(p => { p.moveTo(-27, -22); p.quadraticCurveTo(-20, -48, 0, -52); p.quadraticCurveTo(20, -48, 27, -22); p.quadraticCurveTo(18, -14, 12, -23); p.quadraticCurveTo(4, -12, -4, -23); p.quadraticCurveTo(-14, -12, -27, -22); }, '#d8f4ff'); inside(p => p.ellipse(0, -36, 26, 18, 0, 0, T), () => ell(-14, -40, 13, 14, '#f0628f', 0)); ell(1, -52, 5.5, 5.5, '#d92b3e', 2.4); flake(-38, -20, 8); flake(38, -20, 8); }],
};

function person(o) {
  feet(42, 11); path(p => { p.moveTo(-22, 0); p.quadraticCurveTo(-30, 38, -22, 41); p.lineTo(22, 41); p.quadraticCurveTo(30, 38, 22, 0); p.closePath(); }, o.shirt);
  path(p => { p.moveTo(-14, 4); p.lineTo(-17, 39); p.lineTo(17, 39); p.lineTo(14, 4); p.closePath(); }, o.apron, 2.6);
  o.back && o.back(); ell(0, -16, 23, 21, '#e2a673'); inside(p => p.ellipse(0, -16, 23, 21, 0, 0, T), () => { ell(14, -4, 18, 20, '#cb8a57', 0); ell(-2, -18, 20, 19, '#eab485', 0); }); ell(0, -16, 23, 21, null); face(0, -13, .95, o.mood); o.front();
}
const CHEF = {
  chefWok: () => person({ shirt: '#f4f1e8', apron: '#d6402c', front() { path(p => { p.moveTo(-23, -25); p.quadraticCurveTo(0, -48, 23, -25); p.quadraticCurveTo(0, -34, -23, -25); }, '#fff'); curve([-7, -5, 0, -9, 7, -5], 5, '#3a2a26'); arm(22, 14, 34, 6); path(p => { p.moveTo(16, 0); p.quadraticCurveTo(36, 24, 56, 0); p.closePath(); }, '#4b4650'); flame(36, -8, 1); } }),
  chefNyonya: () => person({ shirt: '#e4578a', apron: '#f7e6b8', mood: 'calm', back() { ell(0, -38, 13, 11, '#32232b'); }, front() { path(p => { p.moveTo(-24, -14); p.quadraticCurveTo(-26, -40, 0, -40); p.quadraticCurveTo(26, -40, 24, -14); p.quadraticCurveTo(14, -32, 0, -31); p.quadraticCurveTo(-14, -32, -24, -14); }, '#32232b'); for (let i = 0; i < 5; i++) ell(17 + Math.cos(i * T / 5) * 5, -35 + Math.sin(i * T / 5) * 5, 4, 4, '#ffd34d', 1.6); ell(17, -35, 3, 3, '#e23d28', 0); arm(-22, 14, -34, 4); ell(-38, 1, 17, 5, '#5fae4a'); rr(-50, -12, 11, 11, 2, '#f0628f', 2.4); rr(-37, -12, 11, 11, 2, '#7cc06a', 2.4); } }),
  chefBoss: () => person({ shirt: '#2f8f86', apron: '#fff6e6', mood: 'fierce', front() { rr(-22, -36, 44, 10, 4, '#d6402c', 2.8); arm(22, 14, 36, 2); at(38, -8, .35, 1, () => { rr(-4, -4, 8, 22, 3, '#8b5a2e', 2.6); rr(-8, -36, 26, 33, 3, '#e4ecee'); rr(-5, -33, 7, 26, 2, '#fff', 0); ell(12, -30, 2.4, 2.4, INK, 0); }); } }),
};

function dish(id, o = {}) {
  const F = FORMS[id];
  if (F.chef) return CHEF[id]();
  if (F.star === 4) { TOP[F.fam2][0](); BODY[F.fam]({ mood: 'fierce' }); TOP[F.fam2][1](); return; }
  const key = F.star > 1 ? id.slice(0, -1) : '', L = { ...(LOOK[key] || {}), ...o };
  if (F.star === 3) cape(FAM[F.fam].col === '#e4572e' ? '#8d2340' : '#c4342a');
  if (BACK[key]) BACK[key](F.star);
  BODY[F.fam](L);
  if (FRONT[key]) FRONT[key](F.star);
  if (F.star === 3) star5(-30, -34, 11, '#ffce3a', 2.6);
}

const SYMBOL = {
  chilli() { path(p => { p.moveTo(-6, -22); p.bezierCurveTo(26, -26, 34, 6, 6, 30); p.bezierCurveTo(-6, 40, -24, 42, -32, 36); p.bezierCurveTo(-14, 30, -14, 8, -20, -8); p.bezierCurveTo(-22, -18, -14, -22, -6, -22); }, '#e0301e'); inside(p => p.rect(-60, -60, 120, 120), () => curve([4, -14, 20, -8, 14, 8], 5, '#ff8a6b')); path(p => { p.moveTo(-20, -14); p.quadraticCurveTo(-14, -30, 2, -28); p.quadraticCurveTo(12, -26, 10, -18); p.quadraticCurveTo(-2, -24, -20, -14); }, '#4f9c3c'); curve([-4, -28, -6, -40, 8, -46], 9, INK); curve([-4, -28, -6, -40, 8, -46], 4.6, '#4f9c3c'); face(0, 2, .95, 'fierce'); },
  coin() { ell(3, 4, 36, 36, '#b47a12'); ell(0, 0, 36, 36, '#ffce3a'); ell(0, 0, 27, 27, '#f5b61f', 2.4, '#b47a12'); star5(0, 1, 17, '#fff0b0', 2.4); curve([-28, -12, -22, -25, -9, -30], 4, '#fff6cf'); },
  smoke() { for (const [x, y, r] of [[-18, 10, 18], [16, 12, 19], [-6, -12, 20], [16, -10, 15]]) ell(x, y, r, r, '#8b8390'); for (const [x, y, r] of [[-18, 10, 15], [16, 12, 16], [-6, -12, 17], [16, -10, 12]]) ell(x, y, r, r, '#a59dab', 0); seg([[-12, -4], [-4, 2]], 3.4, INK); seg([[-4, -4], [-12, 2]], 3.4, INK); seg([[6, -4], [14, 2]], 3.4, INK); seg([[14, -4], [6, 2]], 3.4, INK); curve([-4, 14, 1, 9, 6, 14], 3, INK); },
};

// ---- ghosts ----
function blob(col, lo, w = 30, h = 34) {
  const f = p => { p.moveTo(-w, 26); p.lineTo(-w, -4); p.bezierCurveTo(-w, -h - 8, w, -h - 8, w, -4); p.lineTo(w, 26); const n = 4; for (let i = 0; i < n; i++) { const x = w - (i + .5) * (2 * w / n), x2 = w - (i + 1) * (2 * w / n); p.quadraticCurveTo(x + w / n * .5, 40, x, 30); p.quadraticCurveTo(x - w / n * .4, 22, x2, 27); } p.closePath(); };
  path(f, col); inside(f, () => { path(p => { p.moveTo(w * .35, -60); p.quadraticCurveTo(w * .5, 0, w * .1, 50); p.lineTo(80, 50); p.lineTo(80, -60); }, lo, 0); c.globalAlpha = .7; ell(-w * .45, -h * .5, 6, 9, '#fff', 0); c.globalAlpha = 1; }); path(f, null);
}
function eyes(x, y, s = 1, col = '#fff3b0', mad = 1) { at(x, y, 0, s, () => { for (const k of [-1, 1]) { ell(k * 9, 0, 6, 7, INK, 0); ell(k * 9, 0, 3.4, 4.2, col, 0); if (mad) seg([[k * 16, -11], [k * 4, -6]], 3.4, INK); } }); }
const maw = (x, y, w, h) => { ell(x, y, w, h, '#4a1026', 2.6); const n = Math.max(2, Math.round(w / 5)); for (let i = 0; i < n; i++) { const a = x - w * .7 + i * (w * 1.4 / Math.max(1, n - 1)); poly([[a - 3, y - h * .7], [a + 3, y - h * .7], [a, y - h * .1]], '#fff', 0); } };
const GH = {
  wisp() { path(p => { p.moveTo(2, -40); p.bezierCurveTo(30, -14, 32, 6, 22, 20); p.bezierCurveTo(12, 34, -14, 34, -23, 20); p.bezierCurveTo(-34, 0, -14, -8, 2, -40); }, '#7fd8d2'); path(p => { p.moveTo(2, -18); p.bezierCurveTo(18, 0, 18, 22, 0, 23); p.bezierCurveTo(-18, 22, -14, 2, 2, -18); }, '#d8fbf2', 0); eyes(0, 8, .85, '#fff', 0); },
  sheet() { blob('#f1eee6', '#cfcbd6'); seg([[-32, -26], [32, -30]], 3.4, INK); for (const x of [-18, 18]) rr(x - 3.4, -38, 7, 16, 2.4, '#e8804a', 2.4); eyes(0, -4, 1, '#c0392b', 0); ell(0, 12, 5, 6.5, INK, 0); },
  runner() { at(0, 0, .16, 1, () => { blob('#f2a65a', '#d6803a', 24, 28); }); eyes(4, -6, .9); path(p => p.ellipse(-8, 36, 17, 7, -.1, 0, T), '#3f7fc4'); path(p => p.ellipse(18, 32, 16, 7, .2, 0, T), '#3f7fc4'); seg([[-14, 34], [-6, 28], [0, 34]], 3, '#fff'); seg([[12, 30], [19, 24], [25, 31]], 3, '#fff'); for (const y of [-14, 0, 14]) seg([[-44, y], [-32, y]], 3.4, 'rgba(255,255,255,.7)'); },
  jar() { path(p => { p.moveTo(-18, -26); p.bezierCurveTo(-46, -12, -40, 34, -16, 36); p.lineTo(16, 36); p.bezierCurveTo(40, 34, 46, -12, 18, -26); p.closePath(); }, '#8f5a3c'); inside(p => p.ellipse(0, 6, 36, 32, 0, 0, T), () => { ell(18, 14, 28, 34, '#6e4029', 0); curve([-34, 2, 0, 14, 36, 2], 5, '#d9b26a'); }); rr(-21, -36, 42, 12, 5, '#a86d49'); rr(-13, -40, 26, 9, 3, '#d6402c', 2.6); eyes(0, 14, 1); seg([[-24, 22], [-16, 28], [-20, 34]], 2.4, INK); },
  spitter() { ell(0, 4, 31, 34, '#a7663a'); inside(p => p.ellipse(0, 4, 31, 34, 0, 0, T), () => { ell(14, 12, 28, 34, '#844b27', 0); c.globalAlpha = .6; ell(-12, -14, 7, 10, '#e0a878', 0); c.globalAlpha = 1; }); ell(0, 4, 31, 34, null); eyes(0, -6, 1); ell(0, 17, 9, 8, '#4a1026'); path(p => { p.moveTo(-2, -28); p.quadraticCurveTo(6, -46, 20, -42); p.quadraticCurveTo(16, -30, -2, -28); }, '#8fbf4a', 2.6); },
  brolly() { blob('#6a78c8', '#4c58a4', 24, 20); eyes(0, 4, .95); seg([[0, -20], [0, -50]], 4, INK); path(p => { p.moveTo(-44, -14); p.quadraticCurveTo(-38, -48, 0, -48); p.quadraticCurveTo(38, -48, 44, -14); p.quadraticCurveTo(33, -22, 22, -14); p.quadraticCurveTo(11, -22, 0, -14); p.quadraticCurveTo(-11, -22, -22, -14); p.quadraticCurveTo(-33, -22, -44, -14); }, '#d6402c'); curve([0, -47, -14, -34, -22, -15], 2.4, INK); curve([0, -47, 14, -34, 22, -15], 2.4, INK); },
  thief() { blob('#4e4658', '#38313f', 27, 30); rr(-29, -14, 58, 16, 7, '#f1eee6', 2.6); eyes(0, -6, .9, '#ffce3a', 0); path(p => { p.moveTo(14, 12); p.quadraticCurveTo(8, 38, 28, 38); p.quadraticCurveTo(48, 38, 41, 14); p.quadraticCurveTo(28, 6, 14, 12); }, '#c79a55'); star5(28, 25, 8, '#ffce3a', 1.8); curve([-5, 12, 0, 17, 7, 10], 3, '#fff'); },
  moth() { for (const k of [-1, 1]) { path(p => { p.moveTo(0, -6); p.bezierCurveTo(k * 24, -46, k * 56, -30, k * 44, -2); p.bezierCurveTo(k * 40, 12, k * 14, 12, 0, 4); }, '#e9c37a'); ell(k * 30, -16, 8, 8, '#a14f2a', 2.4); ell(k * 30, -16, 3, 3, '#fff3b0', 0); path(p => { p.moveTo(0, 4); p.bezierCurveTo(k * 30, 8, k * 34, 34, k * 14, 32); p.quadraticCurveTo(k * 4, 26, 0, 14); }, '#cf9a4c'); curve([k * 3, -20, k * 8, -38, k * 18, -38], 3, INK); } ell(0, 4, 11, 26, '#7d4a2b'); eyes(0, -8, .8, '#ff7a5c', 0); },
  candle() { rr(-19, -14, 38, 50, 8, '#f3e3c2'); inside(p => p.roundRect(-19, -14, 38, 50, 8), () => rr(4, -14, 20, 60, 0, '#d9bf90', 0)); path(p => { p.moveTo(-21, -10); p.quadraticCurveTo(-22, 8, -14, 4); p.quadraticCurveTo(-10, -4, -5, 2); p.quadraticCurveTo(0, 14, 6, 2); p.quadraticCurveTo(14, -4, 21, -10); p.quadraticCurveTo(0, -24, -21, -10); }, '#fff6df', 2.6); flame(0, -28, 1.1); eyes(0, 14, .85, '#e8566a', 0); curve([-4, 25, 0, 29, 4, 25], 2.6, INK); },
  belly() { ell(0, 6, 46, 40, '#7fa66b'); inside(p => p.ellipse(0, 6, 46, 40, 0, 0, T), () => { ell(24, 16, 40, 42, '#5f8750', 0); ell(0, 24, 28, 20, '#cfe0a8', 0); }); ell(0, 6, 46, 40, null); eyes(0, -14, 1.15); maw(0, 10, 25, 14); arm(-42, 14, -50, 28); arm(42, 14, 50, 28); },
  drummer() { blob('#c65f8d', '#a0446f', 25, 28); eyes(0, -10, .95); path(p => { p.moveTo(-24, 10); p.lineTo(-20, 34); p.quadraticCurveTo(0, 42, 20, 34); p.lineTo(24, 10); }, '#d6402c'); ell(0, 10, 25, 8, '#fff0cf'); at(-26, -2, .7, 1, () => { seg([[0, 0], [0, 22]], 6, INK); seg([[0, 0], [0, 22]], 3, '#ecd09a'); }); at(26, -2, -.7, 1, () => { seg([[0, 0], [0, 22]], 6, INK); seg([[0, 0], [0, 22]], 3, '#ecd09a'); }); },
  mask() { blob('#3f3350', '#2c2339', 31, 32); path(p => { p.moveTo(-22, -26); p.quadraticCurveTo(0, -36, 22, -26); p.quadraticCurveTo(26, 8, 0, 22); p.quadraticCurveTo(-26, 8, -22, -26); }, '#fff6e6'); for (const k of [-1, 1]) { path(p => p.ellipse(k * 9, -9, 6, 3.6, k * .4, 0, T), INK, 0); curve([k * 3, -19, k * 10, -26, k * 17, -18], 4, '#d6402c'); ell(k * 13, 1, 4, 4, '#e8566a', 0); } maw(0, 9, 9, 5); },
  lantern() { for (const x of [-10, 0, 10]) seg([[x, 36], [x, 50]], 4, '#ffce3a'); ell(0, 0, 46, 38, '#d6402c'); inside(p => p.ellipse(0, 0, 46, 38, 0, 0, T), () => { ell(26, 8, 34, 42, '#a82a24', 0); for (const a of [16, 32]) ell(0, 0, a, 40, null, 3, '#8d1f20'); c.globalAlpha = .45; ell(-24, -14, 9, 14, '#ffd08a', 0); c.globalAlpha = 1; }); ell(0, 0, 46, 38, null); rr(-20, -46, 40, 12, 4, '#ffce3a'); rr(-20, 32, 40, 10, 4, '#ffce3a'); eyes(0, -8, 1.4, '#ffe98a'); maw(0, 15, 20, 10); curve([-22, 10, -34, 26, -26, 36], 4, '#fff'); curve([22, 10, 34, 26, 26, 36], 4, '#fff'); },
  drum() { rr(-40, -30, 80, 62, 14, '#2c6f86'); inside(p => p.roundRect(-40, -30, 80, 62, 14), () => { rr(8, -34, 40, 70, 0, '#1f536a', 0); for (let i = -40; i < 44; i += 20) { seg([[i, -30], [i + 10, 32]], 3, '#d9b26a'); seg([[i + 20, -30], [i + 10, 32]], 3, '#d9b26a'); } }); ell(0, -30, 42, 13, '#f3e3c2'); ell(0, -30, 28, 7, '#dcc497', 0); eyes(0, -4, 1.4, '#9ff0e4'); maw(0, 18, 22, 9); curve([-44, -20, -58, 4, -46, 26], 6, '#5fae7a'); curve([44, -20, 58, 4, 46, 26], 6, '#5fae7a'); },
  conductor() { blob('#5f6f86', '#46546a', 36, 36); eyes(0, -8, 1.3, '#ff9a5c'); maw(0, 14, 17, 9); path(p => { p.moveTo(-34, -26); p.lineTo(-30, -48); p.quadraticCurveTo(0, -58, 30, -48); p.lineTo(34, -26); p.quadraticCurveTo(0, -36, -34, -26); }, '#26324a'); path(p => { p.moveTo(-32, -26); p.quadraticCurveTo(0, -38, 32, -26); p.quadraticCurveTo(0, -18, -32, -26); }, INK, 2); star5(0, -42, 8, '#ffce3a', 2); arm(34, 8, 47, -8); ell(50, -18, 9, 9, '#ffe27a'); seg([[50, -9], [47, -4]], 5, INK); },
  queen() { path(p => { p.moveTo(-16, -8); p.quadraticCurveTo(-46, 34, -36, 42); p.quadraticCurveTo(0, 34, 36, 42); p.quadraticCurveTo(46, 34, 16, -8); }, '#7b3b7a'); inside(p => { p.moveTo(-16, -8); p.quadraticCurveTo(-46, 34, -36, 42); p.lineTo(36, 42); p.quadraticCurveTo(46, 34, 16, -8); }, () => rr(8, -10, 50, 60, 0, '#5c2a60', 0)); ell(0, -6, 20, 19, '#f1eee6'); eyes(0, -6, 1, '#d6402c'); curve([-5, 5, 0, 9, 5, 5], 3, '#d6402c'); path(p => { p.moveTo(-54, -18); p.quadraticCurveTo(-44, -60, 0, -60); p.quadraticCurveTo(44, -60, 54, -18); p.quadraticCurveTo(41, -30, 27, -19); p.quadraticCurveTo(13, -30, 0, -19); p.quadraticCurveTo(-13, -30, -27, -19); p.quadraticCurveTo(-41, -30, -54, -18); }, '#e4b13a'); curve([0, -59, -18, -40, -27, -20], 3, INK); curve([0, -59, 18, -40, 27, -20], 3, INK); crown(0, -58, .7); },
  moon() { ell(0, 0, 48, 46, '#2d2350'); inside(p => p.ellipse(0, 0, 48, 46, 0, 0, T), () => { ell(-20, -20, 46, 44, '#4b3a7d', 0); ell(24, 24, 40, 40, '#1f1839', 0); }); ell(0, 0, 48, 46, null); eyes(0, -16, 1.5, '#f3e6b3'); maw(0, 14, 30, 18); ell(0, 21, 12, 8, '#f3e6b3', 2.4); for (const [x, y] of [[-34, -30], [36, -26], [-38, 14], [38, 10]]) star5(x, y, 5, '#f3e6b3', 1.6); for (const k of [-1, 1]) poly([[k * 18, -42], [k * 34, -58], [k * 34, -32]], '#2d2350'); },
};

// ---- icons (single colour) ----
const ICON = {
  heart: 'M12 21C5 15 2 11.5 2 7.8 2 4.9 4.2 3 6.8 3 9 3 11 4.3 12 6.2 13 4.3 15 3 17.2 3 19.8 3 22 4.9 22 7.8 22 11.5 19 15 12 21z',
  coin: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 4l1.8 3.9 4.2.5-3.1 2.9.8 4.2L12 15.4 8.3 17.5l.8-4.2L6 10.4l4.2-.5z',
  stamp: 'M8 3h8v5.5c0 1.5 1.5 2.5 1.5 4.5H21v5H3v-5h3.5c0-2 1.5-3 1.5-4.5zM3 20h18v2H3z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z', play: 'M6 3l15 9-15 9z', close: 'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',
  down: 'M10 3h4v10h5l-7 8-7-8h5z', book: 'M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2zm8 4.5C9.5 7 7.5 6.4 5 6.5v10c2.3 0 4.4.5 6 1.5z',
  up: 'M12 3l8 9h-5v9H9v-9H4z', cup: 'M6 3h12v2h3c0 5-2 7.5-4.5 8C15.5 15 14 16 13.5 16v2.5H17V21H7v-2.5h3.5V16C10 16 8.5 15 7.5 13 5 12.5 3 10 3 5h3z',
  gear: 'M10 2h4l.6 3 1.9 1 2.9-1.1 2 3.5-2.3 2v2.2l2.3 2-2 3.5-2.9-1.1-1.9 1-.6 3h-4l-.6-3-1.9-1-2.9 1.1-2-3.5 2.3-2v-2.2l-2.3-2 2-3.5L7.5 6l1.9-1zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  cal: 'M7 2h2v2h6V2h2v2h4v18H3V4h4zM5 9v11h14V9zm3 3h3v3H8z', lock: 'M7 10V7a5 5 0 0110 0v3h2v11H5V10zm2.5 0h5V7a2.5 2.5 0 00-5 0z',
  help: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1.3 15h2.6v2.3h-2.6zM12 5.5c2.3 0 4 1.4 4 3.5 0 2.6-2.7 3-2.7 5.5h-2.6c0-3.4 2.6-3.6 2.6-5.4 0-.7-.5-1.2-1.3-1.2-.9 0-1.4.6-1.4 1.5H8c0-2.4 1.7-3.9 4-3.9z',
  crate: 'M3 5h18v4H3zm1 5h16v10H4zm5 2v2h6v-2z', bag: 'M7 8V7a5 5 0 0110 0v1h3l-1 14H5L4 8zm2.5 0h5V7a2.5 2.5 0 00-5 0z', tick: 'M9 18.5L2.5 12l2.3-2.3L9 14l10.2-10.2 2.3 2.3z',
  redo: 'M12 4a8 8 0 107.7 10h-2.9A5.3 5.3 0 1112 6.7c1.5 0 2.8.6 3.7 1.6L13 11h8V3l-2.9 2.9A8 8 0 0012 4z', merge: 'M4 3h4c0 5 1 6.5 4 8.5C15 9.5 16 8 16 3h4c0 6-1.5 9-6 11.5V21h-4v-6.5C5.5 12 4 9 4 3z',
};
const icon = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

// ---- cache ----
const bank = new Map();
function sprite(kind, id, px) {
  const key = kind + id + '@' + px; let s = bank.get(key);
  if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = px;
  c = s.getContext('2d'); c.translate(px / 2, px / 2); const k = px / 124; c.scale(k, k);
  if (kind === 'dish') { c.translate(0, 4); dish(id); } else if (kind === 'ghost') { c.translate(0, 3); GH[id](); }
  else if (kind === 'sym') { c.scale(1.12, 1.12); if (SYMBOL[id]) SYMBOL[id](); else { c.translate(0, 4); dish(id); } }
  else if (kind === 'white') { const b = sprite(id[0] === '!' ? 'ghost' : 'dish', id.slice(1), px); c = s.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, px, px); }
  else if (kind === 'dark') { const b = sprite(id[0] === '!' ? 'ghost' : 'dish', id.slice(1), px); c = s.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgba(20,60,66,.55)'; c.fillRect(0, 0, px, px); }
  bank.set(key, s); return s;
}
// A picture inside markup: a placeholder canvas that paint() fills once it is on the page.
const img = (kind, id, size, cls = '') => `<canvas class="spr ${cls}" data-k="${kind}" data-i="${id}" width="${size * 2}" height="${size * 2}" style="width:${size}px;height:${size}px" aria-hidden="true"></canvas>`;
const paint = root => root.querySelectorAll('canvas.spr:not([data-ok])').forEach(e => { e.dataset.ok = 1; e.getContext('2d').drawImage(sprite(e.dataset.k, e.dataset.i, e.width), 0, 0); });

// ---- places ----
const mix = (a, b, t) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = h(a), B = h(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t))})`; };
// Draws the street behind the fight. Units match the battle field; `top` is how much sky sits above it.
function scene(ctx, st, L, top, R, W = 400) {
  c = ctx; const [dark, mid, lamp, red] = st.pal, r = (a, b) => a + (b - a) * (Math.sin(seed += 12.9898) * 43758.5453 % 1 + 1) / 2 % 1; let seed = st.name.length;
  const g = c.createLinearGradient(0, top, 0, 120); g.addColorStop(0, dark); g.addColorStop(1, mix(mid, lamp, .28)); c.fillStyle = g; c.fillRect(L, top, R - L, 520 - top);
  const H = 28; // the horizon
  c.fillStyle = mix(lamp, '#ffffff', .5); for (let i = 0; i < 40; i++) { const x = L + (R - L) * ((i * 37 % 100) / 100), y = top + (H - 60 - top) * ((i * 53 % 100) / 100); if (y < H - 50) { c.globalAlpha = .25 + (i % 4) * .14; c.fillRect(x, y, 1.8, 1.8); } } c.globalAlpha = 1;
  if (st.id === 'gate') { ell(200, Math.max(top + 46, H - 90), 36, 36, '#f7ecc4', 0); ell(212, Math.max(top + 40, H - 96), 7, 7, '#e6d6a0', 0); }
  else ell(L + 60, Math.max(top + 34, H - 120), 15, 15, mix(lamp, '#ffffff', .7), 0);
  // Rooftops, two layers, the far one paler.
  for (const [k, t, base] of [[0, .22, -34], [1, .55, -14]]) { for (let x = L - 20, i = 0; x < R + 20; i++) { const w = 34 + (i * 29 + k * 13) % 38, h = 22 + (i * 47 + k * 31) % 46, y = H + base - h * .7; c.fillStyle = k ? mix(dark, '#000000', .3) : mix(mid, dark, .75); c.fillRect(x, y, w, 200); if (i % 3 === k) { c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + w / 2, y - 12); c.lineTo(x + w + 4, y); c.fill(); } c.fillStyle = lamp; if (k) for (let q = 0; q < 3; q++) if ((i + q + k) % 2) { c.globalAlpha = .55; c.fillRect(x + 7 + q * 10, y + 9 + (q % 2) * 9, 4.5, 6); c.globalAlpha = 1; } x += w + 3; } }
  // Street.
  const road = c.createLinearGradient(0, H, 0, 310); road.addColorStop(0, mix(mid, dark, .35)); road.addColorStop(1, mix(dark, '#000000', .12)); c.fillStyle = road; c.fillRect(L, H, R - L, 500);
  c.strokeStyle = 'rgba(255,255,255,.055)'; c.lineWidth = 1.4; for (let y = H + 12, i = 0; y < 306; y += 13 + i * 1.7, i++) { c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke(); }
  for (let i = 1; i < 4; i++) { c.beginPath(); c.setLineDash([5, 9]); c.moveTo(i * 100, H + 6); c.lineTo(i * 100, 304); c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2; c.stroke(); c.setLineDash([]); }
  if (st.id === 'rail') { for (let i = 0; i < 4; i++) { const x = 50 + i * 100; c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 5; for (let y = H + 14; y < 300; y += 18) { c.beginPath(); c.moveTo(x - 24, y); c.lineTo(x + 24, y); c.stroke(); } c.strokeStyle = 'rgba(255,220,180,.28)'; c.lineWidth = 3; for (const k of [-15, 15]) { c.beginPath(); c.moveTo(x + k, H + 6); c.lineTo(x + k, 304); c.stroke(); } } }
  if (st.id === 'jetty') { c.fillStyle = 'rgba(150,225,215,.13)'; for (let y = H + 16; y < 300; y += 26) for (let x = L + (y % 52); x < R; x += 84) { c.beginPath(); c.ellipse(x, y, 22, 2.4, 0, 0, T); c.fill(); } }
  if (st.id === 'roof') { c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = H + 14; y < 300; y += 34) for (let x = L; x < R; x += 50) c.fillRect(x + (y % 68 > 33 ? 25 : 0), y, 46, 30); }
  // Stalls on both sides, only where there is room for them.
  const stall = (x, y, s, col) => at(x, y, 0, s, () => { rr(-34, -10, 68, 40, 3, mix(dark, '#000000', .25), 2.4); c.globalAlpha = .9; rr(-28, -4, 56, 17, 2, mix(lamp, '#ffffff', .25), 0); c.globalAlpha = 1; rr(-38, 14, 76, 18, 3, mix(red, dark, .25), 2.4); for (let i = 0; i < 7; i++) path(p => { const a = -42 + i * 12; p.moveTo(a, -28); p.lineTo(a + 12, -28); p.lineTo(a + 13, -12); p.quadraticCurveTo(a + 6.5, -5, a, -12); p.closePath(); }, i % 2 ? '#fff3dc' : col, 1.8); });
  for (const [x, y, s, q] of [[-26, 74, .95, red], [426, 74, .95, lamp], [-46, 168, 1.35, lamp], [446, 168, 1.35, red], [-140, 110, 1.15, red], [540, 110, 1.15, red], [-170, 230, 1.6, red], [570, 230, 1.6, lamp]]) if (x - 20 * s > L - 40 && x + 20 * s < R + 40) stall(x, y, s, q);
  // Lamp strings.
  for (const [y0, sag, n] of [[H - 34, 24, 9], [H - 66, 30, 7]]) if (y0 > top + 4) { c.beginPath(); for (let x = L; x <= R; x += 8) { const t = ((x - L) / 200) % 1, y = y0 + sag * 4 * t * (1 - t) * .5; x === L ? c.moveTo(x, y) : c.lineTo(x, y); } c.strokeStyle = mix(dark, '#000000', .4); c.lineWidth = 2; c.stroke(); for (let x = L + 14, i = 0; x < R; x += 200 / n, i++) { const t = ((x - L) / 200) % 1, y = y0 + sag * 4 * t * (1 - t) * .5; const gl = c.createRadialGradient(x, y + 7, 1, x, y + 7, 20); gl.addColorStop(0, mix(lamp, '#ffffff', .3).replace('rgb', 'rgba').replace(')', ',.5)')); gl.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = gl; c.fillRect(x - 20, y - 13, 40, 40); if (i % 3 === 0) { ell(x, y + 9, 8, 6.6, red, 1.6); seg([[x, y + 16], [x, y + 20]], 2, lamp); } else ell(x, y + 5, 3.2, 4, mix(lamp, '#ffffff', .45), 0); } }
}

MM.art = { sprite, img, paint, icon, scene, INK, mix };
})();
