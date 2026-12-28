// Opens the real game, visits every kind of stop and checks that its buttons lead back to the road.
// Usage: node tools/stops.js [390x844]   (needs Playwright with Chromium)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const TYPE = { js: 'text/javascript', css: 'text/css', webp: 'image/webp', html: 'text/html' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const [width, height] = (process.argv[2] || '390x844').split('x').map(Number), b = await chromium.launch(), p = await b.newPage({ viewport: { width, height } }), errs = []; let bad = 0;
  p.setDefaultTimeout(4000); p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(500);
  const where = () => p.evaluate(() => ({ open: document.querySelector('#sheet').open, h: document.querySelector('#sheet h2')?.textContent || '', phase: MM.app.run?.phase }));
  // A stop may lead to one more choice, such as a skill for a new level. Taking it has to lead back as well.
  const road = async from => { for (let i = 0; i < 40; i++) { const q = await where(); if (!q.open && q.phase === 'road') return true; if (q.open && q.h && q.h !== from) { console.log('      then', q.h); await p.evaluate(() => (document.querySelector('#sheet .opt:not([disabled])') || document.querySelector('#sheet .btn'))?.click()); await p.waitForTimeout(400); } await p.waitForTimeout(120); } return false; };
  const tap = (s, n = 0) => p.locator('#sheet ' + s).nth(n).click();
  for (const [k, act] of [['shop', 'leave'], ['shop', 'buy'], ['shop', 'reload'], ['camp', 'fix'], ['camp', 'train'], ['camp', 'teach'], ['chest', 'take'], ['event', 'answer']]) {
    // A fresh journey whose first step is this kind of stop.
    await p.evaluate(k => { const S = MM.save.S; for (const t of ['road', 'spin', 'hold', 'feed', 'fight', 'gift', 'fuse', 'move']) S.tips[t] = 1; S.first = 'guanyu'; S.gen.guanyu = 1; S.stats.runs = 9; for (const id in MM.SCENES) S.scenes[id] = 1; MM.app.begin({ stage: 1, diff: 0, pal: 'wren', plv: 0, ups: {}, seed: 'stop' + k }); const r = MM.app.run; r.map[0].forEach(N => N && (N.k = k)); }, k);
    for (let i = 0; i < 9 && (await where()).open; i++) { await p.evaluate(() => (document.querySelector('#sheet .opt:not([disabled])') || document.querySelector('#sheet .btn'))?.click()); await p.waitForTimeout(400); }
    await p.evaluate(() => { MM.app.run.coins = 500; MM.app.run.hp = 1; });
    await p.click('.start'); await p.waitForTimeout(250); await tap('.node.can'); await p.waitForTimeout(450); const at = (await where()).h;
    if (act === 'buy') { await tap('[data-a=buy]:not([disabled])', 3); await p.waitForTimeout(150); }
    if (act === 'reload') { await p.reload(); await p.waitForTimeout(800); await p.click('[data-m=resume]'); await p.waitForTimeout(400); }
    if (k === 'shop') await tap('[data-a=out]');
    if (k === 'camp') { await tap(`[data-a=${act}]`); await p.waitForTimeout(150); if (act !== 'fix') await tap('.opt:not([disabled])'); }
    if (k === 'chest') await tap('.opt:not([disabled])');
    if (k === 'event') { await p.locator('#sheet .opt:not([disabled])').last().click(); await p.waitForTimeout(250); await tap('[data-a=ok]'); }
    const ok = await road(at); if (!ok) bad++; console.log(ok ? 'ok   ' : 'STUCK', k, act, `(${at})`);
  }
  console.log('errors:', errs.length ? errs : 'none'); await b.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
})();
