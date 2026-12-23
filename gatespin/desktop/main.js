// A plain window around the game. It never goes online.
const { app, BrowserWindow, Menu, session } = require('electron');
const path = require('path');
// Stops the browser engine from fetching dictionaries or updates by itself.
for (const k of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability']) app.commandLine.appendSwitch(k);
if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(() => {
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  session.defaultSession.webRequest.onBeforeRequest((d, ok) => ok({ cancel: !/^(file|data|blob|devtools):/.test(d.url) }));
  session.defaultSession.setSpellCheckerEnabled(false);
  const w = new BrowserWindow({ width: 1280, height: 800, minWidth: 380, minHeight: 560, backgroundColor: '#0b0d22', title: 'Gatespin', icon: path.join(__dirname, 'icon.png'), show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required', spellcheck: false } });
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault());
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F11' || (i.alt && i.key === 'Enter'))) { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
  w.once('ready-to-show', () => w.show()); w.loadFile(path.join(__dirname, 'index.html'));
  app.on('second-instance', () => { if (w.isMinimized()) w.restore(); w.focus(); });
});
app.on('window-all-closed', () => app.quit());
