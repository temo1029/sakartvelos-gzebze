// Desktop shell: shows the offline game in one window.
const { app, BrowserWindow, Menu, protocol, net, session } = require('electron');
const path = require('path');
const fs = require('fs');
const source = require('./update-source.json');

// Laptops with two graphics cards: ask for the fast one.
app.commandLine.appendSwitch('force_high_performance_gpu');

// A fixed origin keeps the player's progress between launches and updates.
protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true } }]);

let win;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  const inside = (f) => path.join(__dirname, 'www', f);
  const builtIn = parseInt(fs.readFileSync(inside('version.txt'), 'utf8'), 10);
  const updater = require('./updater')({
    dir: path.join(app.getPath('userData'), 'update'), builtIn, key: source.key,
    feed: (!app.isPackaged && process.env.GZ_FEED) || source.feed, fetch: (u, o) => net.fetch(u, o),
  });
  let fresh = null;
  try { fresh = updater.page(); } catch { /* use the page inside the app */ }
  const page = fresh ? fresh.page : fs.readFileSync(inside('index.html'));
  protocol.handle('game', (req) => {
    const { host, pathname } = new URL(req.url);
    if (host !== 'app' || (pathname !== '/' && pathname !== '/index.html')) return new Response('', { status: 404 });
    return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  });
  session.defaultSession.setPermissionRequestHandler((_wc, permission, done) => done(permission === 'clipboard-sanitized-write'));
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1280, height: 760, minWidth: 480, minHeight: 400, backgroundColor: '#0d0f12', show: false,
    title: 'საქართველოს გზებზე', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.loadURL('game://app/index.html');
  // Once the garage is up, this page is known to work; then look for a newer one.
  win.webContents.once('did-finish-load', () => {
    let done = false;
    const t = setInterval(async () => {
      let up = false;
      if (done) return;
      try { up = await win.webContents.executeJavaScript("document.getElementById('load').hidden"); } catch { return; }
      if (!up || done) return;
      done = true;
      clearInterval(t);
      if (fresh) updater.started();
      updater.check().then((r) => console.log('update: ' + r), (e) => console.log('update: ' + e.message));
    }, 1000);
    win.on('closed', () => clearInterval(t));
  });
  if (!app.isPackaged && process.argv.includes('--smoke-test')) smoke();
});

// npm start -- --smoke-test: waits for the garage, prints what works, quits.
async function smoke() {
  const js = (c) => win.webContents.executeJavaScript(c);
  for (let i = 0; i < 240; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (await js("document.getElementById('load')?.hidden===true").catch(() => false)) break;
  }
  const r = await js(`({ready:document.getElementById('load').hidden,menu:!document.getElementById('menu').hidden,
    font:document.fonts.check('16px "Noto Sans Georgian"','ა'),version:document.querySelector('meta[name=gz-version]').content,
    points:document.getElementById('wal').textContent,kept:localStorage.getItem('gz-w')})`);
  console.log('SMOKE ' + JSON.stringify(r));
  await js(`document.getElementById('wal').textContent=='0'&&localStorage.setItem('gz-w','{"p":777,"o":["car:sport"],"u":{}}')`);
  setTimeout(() => app.quit(), 5000);
}
app.on('window-all-closed', () => app.quit());
