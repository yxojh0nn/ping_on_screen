const { app, BrowserWindow, Tray, Menu, screen, nativeImage, globalShortcut, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const HOTKEY = 'Alt+Q'; // 토글: 한 번 누르면 휠 열림, 마우스로 방향 선택 후 클릭. 다시 누르거나 Esc/우클릭 = 취소

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();

// ---------- 설정 저장 ----------
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
let cfg = { enabled: true, sound: true, framed: false };
try { Object.assign(cfg, JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); } catch {}
const setCfg = (k, v) => { cfg[k] = v; fs.writeFileSync(cfgFile(), JSON.stringify(cfg)); pushCfg(); sync(); };

// ---------- 전체화면 앱 감지 ----------
// SHQueryUserNotificationState: 2=전체화면 앱(BUSY), 3=D3D 전체화면 게임, 4=프레젠테이션 모드.
// shortcut: 브라우저 F11 / 전체화면 영상도 "전체화면"으로 잡힘(= 비활성), 필요하면 예외 목록 추가.
let query;
try {
  query = require('koffi').load('shell32.dll').func('int __stdcall SHQueryUserNotificationState(_Out_ int *state)');
} catch {}
const fullscreenBusy = () => {
  if (!query) return false;
  const out = [0];
  query(out);
  return out[0] >= 2 && out[0] <= 4;
};

// ---------- 오버레이 창 (모니터마다 1개, 평소엔 숨김 + 클릭 통과) ----------
const wins = new Map();
let wheelWin = null;
let tray;

function build() {
  wins.forEach((w) => w.destroy());
  wins.clear();
  wheelWin = null;
  for (const d of screen.getAllDisplays()) {
    const w = new BrowserWindow({
      ...d.bounds, transparent: true, frame: false, focusable: false, skipTaskbar: true,
      hasShadow: false, resizable: false, show: false,
      webPreferences: { preload: path.join(__dirname, 'preload.js') },
    });
    w.setBounds(d.bounds); // 모니터별 DPI가 달라도 위치가 맞도록 한 번 더
    w.setAlwaysOnTop(true, 'screen-saver');
    w.setIgnoreMouseEvents(true);
    w.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    w.webContents.on('did-finish-load', () => send(w, { t: 'cfg', cfg }));
    wins.set(d.id, w);
  }
}
const send = (w, m) => {
  if (process.env.PING_DEBUG) console.log('->', m.t);
  w.webContents.send('msg', m);
};
const pushCfg = () => wins.forEach((w) => send(w, { t: 'cfg', cfg }));
const anyVisible = () => wheelWin || [...wins.values()].some((w) => w.isVisible());

function openWheel() {
  const p = screen.getCursorScreenPoint();
  const d = screen.getDisplayNearestPoint(p);
  const w = wins.get(d.id);
  if (!w) return;
  wheelWin = w;
  clearTimeout(w.hideT);
  w.showInactive();
  w.setIgnoreMouseEvents(false); // 휠이 떠 있는 동안만 마우스를 받음
  globalShortcut.register('Escape', closeWheel);
  send(w, { t: 'open', x: p.x - d.bounds.x, y: p.y - d.bounds.y });
}
function closeWheel() {
  if (!wheelWin) return;
  const w = wheelWin;
  wheelWin = null;
  w.setIgnoreMouseEvents(true); // 핑이 보이는 동안은 클릭 통과
  globalShortcut.unregister('Escape');
  send(w, { t: 'close' });
  clearTimeout(w.hideT);
  w.hideT = setTimeout(() => { if (wheelWin !== w) w.hide(); }, 3000); // 핑 표시(약 2.8초) 후 숨김
}
const toggle = () => (wheelWin ? closeWheel() : openWheel());

// 핫키 등록 상태 = 사용자가 켬 && 전체화면 앱 아님. (전체화면일 땐 게임이 Alt+Q를 그대로 쓰도록 해제)
// 우리 오버레이가 보이는 동안엔 스스로를 전체화면으로 오인할 수 있어 판정을 건너뜀.
function sync() {
  if (anyVisible()) return;
  const want = cfg.enabled && !fullscreenBusy();
  if (want !== globalShortcut.isRegistered(HOTKEY)) {
    if (want) globalShortcut.register(HOTKEY, toggle); else globalShortcut.unregister(HOTKEY);
  }
  if (tray) tray.setToolTip(`ping_on_screen — ${!cfg.enabled ? 'OFF' : want ? `ON (${HOTKEY})` : '전체화면 앱 감지: 일시 비활성'}`);
}

// ---------- 트레이 (윈도우 숨겨진 아이콘 영역) ----------
function icon() {
  const n = 32, b = Buffer.alloc(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const bar = x >= 14 && x <= 17 && ((y >= 7 && y <= 19) || (y >= 22 && y <= 25));
    const px = Math.hypot(x - 15.5, y - 15.5) > 15 ? [0, 0, 0, 0] : bar ? [255, 255, 255, 255] : [64, 176, 255, 255]; // BGRA
    b.set(px, (y * n + x) * 4);
  }
  return nativeImage.createFromBitmap(b, { width: n, height: n });
}
function menu() {
  const login = app.getLoginItemSettings().openAtLogin;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: `핑 활성화 (${HOTKEY})`, type: 'checkbox', checked: cfg.enabled, click: (i) => { closeWheel(); setCfg('enabled', i.checked); } },
    { label: '사운드', type: 'checkbox', checked: cfg.sound, click: (i) => setCfg('sound', i.checked) },
    { label: '핑에 원형 틀 표시', type: 'checkbox', checked: cfg.framed, click: (i) => setCfg('framed', i.checked) },
    { label: 'Windows 시작 시 자동 실행', type: 'checkbox', checked: login, click: (i) => {
      // 개발 중(비패키지)엔 electron.exe에 앱 경로를 인자로 넘겨야 함
      app.setLoginItemSettings({ openAtLogin: i.checked, ...(app.isPackaged ? {} : { path: process.execPath, args: [app.getAppPath()] }) });
    } },
    { type: 'separator' },
    { label: '종료', click: () => app.quit() },
  ]));
}

app.whenReady().then(() => {
  build();
  ['display-added', 'display-removed', 'display-metrics-changed'].forEach((e) => screen.on(e, build));
  ipcMain.on('done', closeWheel);

  tray = new Tray(icon());
  menu();
  tray.on('click', () => { closeWheel(); setCfg('enabled', !cfg.enabled); menu(); });
  tray.on('right-click', menu);

  sync();
  setInterval(sync, 1500);

  if (process.argv.includes('--selftest')) setTimeout(() => {
    console.log(JSON.stringify({ hotkeyRegistered: globalShortcut.isRegistered(HOTKEY), fullscreenBusy: fullscreenBusy(), overlays: wins.size }));
    openWheel();
    const opened = !!wheelWin && wheelWin.isVisible();
    closeWheel();
    console.log(JSON.stringify({ wheelOpened: opened }));
    app.quit();
  }, 1500);
});
app.on('window-all-closed', () => {}); // 트레이 상주
app.on('will-quit', () => globalShortcut.unregisterAll());
