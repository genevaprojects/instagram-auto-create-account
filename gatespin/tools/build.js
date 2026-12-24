// Makes everything a store needs, in dist/. Run: node tools/build.js          (browser version, demo and offline copy)
//                                             node tools/build.js desktop  (also Windows, Mac and Linux apps)
const fs = require('fs'), path = require('path'), { execFileSync: run } = require('child_process');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), at = (...p) => path.join(root, ...p), VERSION = require('../desktop/package.json').version;

const PICS = Object.fromEntries(fs.readdirSync(at('art')).map(f => [f.replace('.webp', ''), 'data:image/webp;base64,' + fs.readFileSync(at('art', f), 'base64')]));
// The whole game in one file, so it opens with a double click and never touches the internet.
function page(flags) {
  let h = fs.readFileSync(at('index.html'), 'utf8');
  h = h.replace(/<link rel="stylesheet" href="(css\/[^"]+)">/g, (_, f) => `<style>${fs.readFileSync(at(f), 'utf8')}</style>`)
    .replace(/<meta name="claude:search"[^>]*>\n|<link rel="artifact-thumbnail"[^>]*>\n/g, '')
    .replace('<script src="js/data.js">', `<script>globalThis.MM = ${JSON.stringify({ ...flags, PICS })};</script>\n<script src="js/data.js">`)
    .replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, f) => `<script>${fs.readFileSync(at(f), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`);
  if (/(src|href)="(?!data:)/.test(h.replace(/<(style|script)[\s\S]*?<\/\1>/g, ''))) throw Error('The page still loads something from outside');
  return h;
}
function folder(name, files) { const d = path.join(dist, name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); for (const f in files) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), files[f]); } return d; }
const zip = (d, out, inside) => { fs.rmSync(path.join(dist, out), { force: true }); run('zip', ['-qry9', path.join(dist, out), inside ? '.' : path.basename(d)], { cwd: inside ? d : path.dirname(d) }); console.log(out, (fs.statSync(path.join(dist, out)).size / 1e6).toFixed(1) + ' MB'); };
const legal = () => ({ 'licences/chakra-petch-OFL.txt': fs.readFileSync(at('licences/chakra-petch-OFL.txt')), 'licences/exo-2-OFL.txt': fs.readFileSync(at('licences/exo-2-OFL.txt')) });
const read = 'Gatespin\r\n\r\nTo play: open "Gatespin.html" in Chrome, Edge, Firefox or Safari. No internet needed.\r\nYour progress is kept in that browser. Copy your save code from Settings to move it to another device.\r\n';

fs.mkdirSync(dist, { recursive: true });
zip(folder('demo-web', { 'index.html': page({ DEMO: true }), ...legal() }), `gatespin-demo-web-${VERSION}.zip`, true);
zip(folder('full-web', { 'index.html': page({}), ...legal() }), `gatespin-full-web-${VERSION}.zip`, true);
zip(folder('Gatespin', { 'Gatespin.html': page({}), 'Read me.txt': read, ...legal() }), `gatespin-offline-${VERSION}.zip`);

if (process.argv[2] === 'desktop') (async () => {
  const app = folder('app', { 'index.html': page({ DESKTOP: true }), 'main.js': fs.readFileSync(at('desktop/main.js')), 'package.json': fs.readFileSync(at('desktop/package.json')), 'icon.png': fs.readFileSync(at('store/icon.png')), ...legal() });
  const { packager } = await import(require('url').pathToFileURL(at('desktop/node_modules/@electron/packager/dist/index.js')).href).catch(e => { throw Error('Run "npm install" in the desktop folder first. ' + e.message); });
  const only = process.argv[3]; // e.g. win32-x64
  for (const [platform, arch] of [['win32', 'x64'], ['darwin', 'arm64'], ['darwin', 'x64'], ['linux', 'x64']]) {
    if (only && only !== platform + '-' + arch) continue;
    const [out] = await packager({ dir: app, out: path.join(dist, 'desktop'), name: 'Gatespin', platform, arch, overwrite: true, asar: true, electronVersion: require('../desktop/package.json').devDependencies.electron, icon: at('desktop/icon'), appBundleId: 'game.gatespin.app', appCategoryType: 'public.app-category.games', prune: false, quiet: true, extraResource: [path.join(app, 'licences')], electronZipDir: process.env.ELECTRON_ZIPS || undefined });
    zip(out, `gatespin-${{ win32: 'windows', darwin: 'mac', linux: 'linux' }[platform]}-${arch}-${VERSION}.zip`);
  }
})().catch(e => { console.error(e.message); process.exit(1); });
