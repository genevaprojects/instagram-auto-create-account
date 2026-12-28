// Draws the store pictures and the trailer from the game itself. Needs Playwright, and ffmpeg for the trailer.
//   node tools/store.js art      covers and capsules, in store/art
//   node tools/store.js shots    screenshots, in store/screenshots
//   node tools/store.js clip N   one trailer clip (0 to 7), in dist/trailer; tools/trailer.sh joins them
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = (...p) => { const f = path.join(root, ...p); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp' }[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });

// Runs in the page: a save with everything open, and battles that look the way a good run looks.
const setup = () => {
  const S = MM.save.S, all = o => Object.fromEntries(Object.keys(o).map(k => [k, 1]));
  Object.assign(S, { silver: 5200, rk: 4, lv: Object.fromEntries(MM.FAMS.map((f, i) => [f, 14 + i])), myth: { machao: 3, weiyan: 1, guojia: 2, sunce: 1, zhangliao: 1, daqiao: 2, jiangwei: 1 }, march: { n: 26, at: Date.now() - 5.4 * 36e5, day: null, quick: 0 }, gen: Object.fromEntries(MM.HEROES.map((g, i) => [g, 1 + i % 4])), team: ['sunshangxiang', 'zhaoyun', 'guanyu', 'zhouyu', 'diaochan', 'zhugeliang'], lead: 'guanyu', first: 'guanyu', scr: 24, due: { SSR: 4, UR: 38 }, news: {}, mons: all(MM.MONS), relics: all(MM.RELICS), scenes: all(MM.SCENES), pals: { wren: 24, bram: 8, tessa: 11, iggy: 4 }, talks: { wren: 1, bram: 1 }, ups: Object.fromEntries(MM.UPS.map(u => [u.id, 1])) });
  S.stats.runs = 9; S.ach = Object.fromEntries(MM.ACH.map(a => [a.id, 1])); for (let i = 0; i < 5; i++) for (let d = 0; d < 3 - (i > 1); d++) S.clears[i + '-' + d] = 1;
  for (const k of ['gift', 'spin', 'hold', 'nudge', 'feed', 'fight', 'ult', 'fuse', 'move', 'pal', 'rush', 'twist', 'marks', 'glow', 'jar', 'road', 'allin', 'auto']) S.tips[k] = 1; S.last.stage = 5;
  globalThis.fieldRun = (stage, wave, pal, team, shades, bench = []) => {
    MM.app.begin({ stage, diff: 1, pal, plv: 2, ups: {}, seed: 'store', omens: false, lead: null }); MM.ui.quiet(); const r = MM.app.run, C = MM.core; r.act = Math.min(2, Math.floor(wave / 6)); r.map = C.drawMap(r); r.node = { r: r.map.length - (wave > 14 ? 1 : 4), c: 0, k: wave > 14 ? 'boss' : 'fight' }; r.path = r.map.slice(0, r.node.r + 1).map(q => Math.max(0, q.findIndex(Boolean))); r.wave = wave; r.coins = 148; r.offer = null; r.phase = 'prep'; r.dry = 2; r.table = Math.max(0, team.filter(Boolean).length - 4); r.hunter.lv = 7; r.stats.spins = 30; r.spins = 1; r.nudges = 3;
    team.forEach((f, i) => { if (f) { const u = C.newUnit(r, f); u.en = 60 + i * 5; u.lv = 3; u.pw = MM.FORMS[f].star > 2 ? [['storm', 'titan'], ['blaze'], ['leader', 'frozen'], ['double']][i % 4] : []; r.board[i] = u; } }); bench.forEach((f, i) => { r.bench[i] = C.newUnit(r, f); }); r.shades = shades.map(k => ({ k, lv: 2 })); r.marks = { gild: 5, echo: 4, star: 3, spark: 3 }; r.twist = null; C.fillReels ? C.fillReels(r) : 0; r._m = null; delete r.rs0; MM.app.refresh();
  };
};
const TEAM = ['zhaoyun2', 'guanyu3', 'zhaoyun3', null, 'sunshangxiang3', 'zhugeliang2', 'zhouyu3', 'guojia'];
const start = p => p.evaluate(() => document.querySelector('[data-b=fight]').click());

const ART = [ // name, width, height, layout
  ['itch-cover-630x500', 630, 500, 'tall'], ['steam-header-920x430', 920, 430, 'wide'], ['steam-small-462x174', 462, 174, 'logo'], ['steam-main-1232x706', 1232, 706, 'wide'], ['steam-vertical-748x896', 748, 896, 'tall'],
  ['steam-library-600x900', 600, 900, 'tall'], ['steam-library-hero-3840x1240', 3840, 1240, 'hero'], ['steam-logo-1280x720', 1280, 720, 'mark'], ['social-1200x630', 1200, 630, 'wide'],
];
const compose = ([w, h, how]) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), A = MM.art; c.width = w; c.height = h; document.body.innerHTML = ''; document.body.append(c); c.style.cssText = `display:block;width:${w}px;height:${h}px`; document.body.style.background = document.documentElement.style.background = 'transparent';
  const pic = (kind, id, x, y, z, a = 1) => { g.globalAlpha = a; if (kind !== 'shade') { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + z * .4, z * .33, z * .07, 0, 0, 7); g.fill(); } g.drawImage(A.sprite(kind, id, 1200), x - z / 2, y - z / 2, z, z); g.globalAlpha = 1; };
  const word = MM.art.word, title = (x, y, z) => { if (word) { const W = z * 4.7, H = W * word.height / word.width; y = Math.max(y, H / 2 + h * .03); g.save(); g.shadowColor = 'rgba(30,8,4,.85)'; g.shadowBlur = z * .3; g.drawImage(word, x - W / 2, y - H / 2, W, H); g.restore(); return; } g.font = `700 ${z}px "Chakra Petch"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = '#ffb52e'; g.shadowBlur = z * .34; g.lineWidth = z * .16; g.strokeStyle = '#240c08'; g.strokeText('Gatespin', x, y); g.shadowBlur = z * .2; g.fillStyle = '#fff'; g.fillText('Gatespin', x, y); g.shadowBlur = 0; };
  if (how === 'mark') return title(w / 2, h / 2, w * .2);
  const s = Math.max(w / 900, h / (w > h ? 520 : 640)), W = w / s, H = h / s, L = 200 - W / 2, top = -(H * (w > h ? .56 : .5)) ; g.setTransform(s, 0, 0, s, -L * s, -top * s); A.scene(g, MM.STAGES[how === 'hero' ? 5 : 0], L, top, 200 + W / 2, top + H); g.setTransform(1, 0, 0, 1, 0, 0);
  const dim = g.createRadialGradient(w / 2, h * .5, h * .2, w / 2, h * .5, Math.max(w, h) * .75); dim.addColorStop(0, 'rgba(30,10,6,.08)'); dim.addColorStop(1, 'rgba(30,10,6,.66)'); g.fillStyle = dim; g.fillRect(0, 0, w, h);
  if (how === 'logo') { pic('hero', 'guanyu', w * .11, h * .56, h * .95); pic('hero', 'zhugeliang', w * .89, h * .56, h * .95); return title(w * .5, h * .5, w * .15); }
  if (how === 'hero') { const x = f => w * f, z = h * .5; pic('mon', 'king', x(.5), h * .4, h * .86, .95); [['hero', 'sunshangxiang', .1, .74, 1], ['hero', 'zhouyu', .205, .66, .95], ['hero', 'zhaoyun', .32, .72, 1.1], ['hero', 'guanyu', .5, .7, 1.4], ['hero', 'lubu', .675, .71, 1.15], ['hero', 'zhugeliang', .79, .67, .95], ['hero', 'machao', .895, .74, 1.05]].forEach(([k, id, a, b, q]) => pic(k, id, x(a), h * b, z * q)); return; }
  if (how === 'wide') { const z = h * .42; pic('mon', 'king', w * .5, h * .5, h * .74, .92); pic('mon', 'dragon', w * .885, h * .36, z * 1.02); pic('mon', 'knight', w * .115, h * .4, z * .82, .95); [['hero', 'sunshangxiang', .1, .76, .95], ['hero', 'zhugeliang', .9, .76, .95], ['hero', 'zhaoyun', .28, .74, 1.12], ['hero', 'lubu', .72, .74, 1.12], ['hero', 'guanyu', .5, .7, 1.42]].forEach(([k, id, a, b, q]) => pic(k, id, w * a, h * b, z * q)); title(w / 2, h * .19, Math.min(w * .125, h * .3)); return; }
  const z = w * .4; pic('mon', 'king', w * .5, h * .47, Math.min(w * .82, h * .6), .92); const y = h - z * .52; if (h > w) { pic('hero', 'sunshangxiang', w * .16, y - z * .8, z * .85); pic('hero', 'zhugeliang', w * .85, y - z * .8, z * .85); } pic('hero', 'zhaoyun', w * .18, y, z); pic('hero', 'lubu', w * .82, y, z); pic('hero', 'guanyu', w * .5, y - z * .1, z * 1.35); title(w / 2, h * .14, w * .19);
};

const SHOTS = [
  ['1-battle', async p => { await p.evaluate(t => fieldRun(4, 12, 'wren', t, ['knight', 'hound', 'drummer']), TEAM); await start(p); await p.evaluate(() => { MM.app.B.hpK *= 2.2; }); await p.waitForTimeout(5600); }],
  ['2-spin', async p => { await p.evaluate(t => { fieldRun(0, 5, 'bram', t, ['goblin'], ['zhouyu', 'diaochan2']); globalThis.forceSpin('archer'); }, ['zhaoyun2', null, 'guanyu2', null, 'sunshangxiang2', 'zhugeliang2', null, null]); await p.click('#spin'); await p.waitForTimeout(1500); }],
  ['3-merge', async p => {
    await p.evaluate(() => { fieldRun(1, 6, 'iggy', ['zhaoyun3', null, 'guanyu2', null, 'sunshangxiang2', 'zhouyu3', null, 'zhugeliang2'], ['goblin'], ['sunshangxiang', 'sunshangxiang']); const r = MM.app.run; r.board[4].xp = 3; r.twist = 'swarm'; MM.app.refresh(); });
    const q = await p.evaluate(() => [['bench', 0], ['board', 4]].map(([z, i]) => MM.draw.toPage(...MM.draw.slotXY({ z, i })))); await p.mouse.move(...q[0]); await p.mouse.down(); await p.mouse.move(...q[1], { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(1250); }],
  ['4-ultimate', async p => { await p.evaluate(t => fieldRun(3, 13, 'odile', t, ['knight', 'hound']), TEAM); await start(p); await p.evaluate(() => { MM.app.B.hpK *= 3; }); await p.waitForTimeout(5500); await p.evaluate(() => { const B = MM.app.B, u = B.units.find(x => x.f === 'guanyu3'); u.en = 100; u.dead = false; const [x, y] = MM.draw.toPage(u.x, u.y - 24); globalThis.__at = [x, y]; }); await p.mouse.click(...await p.evaluate(() => __at)); await p.waitForTimeout(880); }],
  ['5-road', async p => { await p.evaluate(t => { fieldRun(1, 7, 'tessa', t, ['knight']); const r = MM.app.run; r.phase = 'road'; r.node.r = 2; r.path.length = 3; r.path[2] = r.map[2].findIndex(Boolean); r.path[1] = r.map[1].findIndex(n => n && n.to?.includes(r.path[2])); r.path[0] = r.map[0].findIndex(n => n && n.to?.includes(r.path[1])); r.node.c = r.path[2]; MM.app.refresh(); MM.ui.road(); }, TEAM); await p.waitForTimeout(880); }],
  ['6-boss', async p => { await p.evaluate(t => { fieldRun(5, 15, 'linnea', t, ['knight', 'dragon', 'shaman']); MM.app.run.hunter.lv = 12; }, TEAM); await start(p); await p.waitForTimeout(7000); await p.evaluate(() => { MM.app.run.ult = 100; }); await p.waitForTimeout(300); }],
  ['7-campaigns', async p => { await p.click('[data-m=play]'); await p.waitForTimeout(500); }],
  ['8-story', async p => { await p.evaluate(() => MM.ui.scene(MM.SCENES.g1_boss, () => {})); await p.waitForTimeout(200); await p.click('[data-a=next]'); await p.waitForTimeout(350); }],
  ['9-fusion', async p => { await p.evaluate(() => { fieldRun(0, 5, 'wren', ['zhaoyun3', null, 'guanyu3', null, 'sunshangxiang3', null, 'zhouyu2', null], []); MM.ui.fuse({ z: 'board', i: 0 }, { z: 'board', i: 4 }); }); await p.waitForTimeout(880); }],
  ['10-heroes', async p => { await p.click('[data-m=heroes]'); await p.waitForTimeout(900); }],
  ['11-summon', async p => { await p.evaluate(() => { const S = MM.save.S; S.wish = 'lubu'; S.sure = true; S.due.UR = 59; S.scr = 47; delete S.gen.lubu; }); await p.click('[data-m=summon]'); await p.waitForTimeout(500); await p.click('[data-a=one]'); await p.waitForTimeout(5400); }],
  ['12-hero', async p => { await p.evaluate(() => MM.ui.hero('zhugeliang')); await p.waitForTimeout(900); }],
  ['13-march', async p => { await p.waitForTimeout(5200); }],
  ['14-mythic', async p => { await p.evaluate(() => MM.ui.hero('machao')); await p.waitForTimeout(900); }],
];
// Loads the reels with one face, so a picture of a winning spin does not need luck.
const force = () => { globalThis.forceSpin = k => { const r = MM.app.run; for (const x in r.deck) r.deck[x] = 1; r.deck[k] = 14; r.gratis = true; MM.app.refresh(); }; };

(async () => {
  const [what, n] = process.argv.slice(2); await new Promise(r => server.listen(0, r)); const url = `http://localhost:${server.address().port}/`, b = await chromium.launch();
  try {
    if (what === 'art') for (const [name, w, h, how] of ART.filter(a => !n || a[0].startsWith(n))) { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(url); await p.evaluate(() => MM.art.rest); await p.evaluate(() => document.fonts.ready); await p.evaluate(compose, [w, h, how]); await p.screenshot({ path: out('store/art', name + '.png'), omitBackground: true }); await p.close(); console.log(name); }
    if (what === 'shots') await Promise.all(SHOTS.filter(s => !n || s[0].startsWith(n)).map(async ([name, f]) => { const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }); p.on('pageerror', e => console.log(name, e.message)); await p.goto(url); await p.evaluate(() => MM.art.rest); await p.evaluate(setup); await p.evaluate(force); await p.evaluate(() => { MM.save.persist(); MM.app.home?.(); }); await f(p); await p.screenshot({ path: out('store/screenshots', name + '.png') }); await p.close(); console.log(name); }));
    if (what === 'clip') await require('./trailer.js')(b, url, +n, { setup, force, TEAM, out, compose, ART });
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
