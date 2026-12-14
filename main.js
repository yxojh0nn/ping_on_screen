const { app, BrowserWindow, Tray, Menu, screen, nativeImage, globalShortcut, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const { pixels } = require('./icon');

// 수정키를 HOLD_MS 이상 "길게 누르면" 휠 표시(유지). 휠이 떠 있는 동안 좌클릭 드래그로 선택, 버튼을 떼면 발사.
// 잠깐 누르는 Ctrl+C 같은 단축키와 겹치지 않게 지연을 둠. 정확히 이 조합만 눌렸을 때만 동작.
const HOLD_MS = 110;
const VK = { Ctrl: 0x11, Alt: 0x12, Shift: 0x10 };
const COMBOS = ['Ctrl', 'Alt', 'Shift', 'Ctrl+Alt', 'Ctrl+Shift', 'Alt+Shift'];

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();

// ---------- 설정 저장 ----------
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
let cfg = { enabled: true, sound: true, hotkey: 'Ctrl' };
try { Object.assign(cfg, JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); } catch {}
const setCfg = (k, v) => { cfg[k] = v; fs.writeFileSync(cfgFile(), JSON.stringify(cfg)); pushCfg(); sync(); };

// ---------- 전체화면 앱 감지 ----------
// SHQueryUserNotificationState: 2=전체화면 앱(BUSY), 3=D3D 전체화면 게임, 4=프레젠테이션 모드.
// shortcut: 브라우저 F11 / 전체화면 영상도 "전체화면"으로 잡힘(= 비활성), 필요하면 예외 목록 추가.
let query, keyState;
try {
  const koffi = require('koffi');
  query = koffi.load('shell32.dll').func('int __stdcall SHQueryUserNotificationState(_Out_ int *state)');
  keyState = koffi.load('user32.dll').func('short __stdcall GetAsyncKeyState(int vk)');
} catch (e) { console.error('koffi 로드 실패:', e.message); }
const keyDown = (vk) => !!keyState && (keyState(vk) & 0x8000) !== 0;
// 설정된 조합이 "정확히" 눌려 있는지 (다른 수정키가 섞이면 false)
const comboHeld = () => {
  const want = cfg.hotkey.split('+').map((k) => VK[k]);
  return Object.values(VK).every((vk) => keyDown(vk) === want.includes(vk));
};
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
  globalShortcut.register('Escape', cancel);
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
// 한 번 쓴 뒤(발사/취소)엔 수정키를 완전히 뗄 때까지 다시 열지 않음
let armed = true, active = true, heldSince = 0;
const cancel = () => { armed = false; closeWheel(); };

// 12ms마다 수정키 상태 확인 (전역 키 훅 없이 GetAsyncKeyState로 충분)
function poll() {
  if (!(active && comboHeld())) { heldSince = 0; armed = true; closeWheel(); return; }
  if (wheelWin || !armed) return;
  heldSince ||= Date.now();
  if (Date.now() - heldSince >= HOLD_MS) openWheel();
}

// active = 사용자가 켬 && 전체화면 앱 아님. (전체화면 게임에선 수정키를 건드리지 않음)
// 우리 오버레이가 보이는 동안엔 스스로를 전체화면으로 오인할 수 있어 판정을 건너뜀.
function sync() {
  if (anyVisible()) return;
  active = cfg.enabled && !fullscreenBusy();
  if (tray) tray.setToolTip(`ping_on_screen — ${!cfg.enabled ? 'OFF' : active ? `ON (${cfg.hotkey} 길게 누르기)` : '전체화면 앱 감지: 일시 비활성'}`);
}

// ---------- 트레이 (윈도우 숨겨진 아이콘 영역) ----------
const icon = () => nativeImage.createFromBitmap(pixels(32), { width: 32, height: 32, scaleFactor: 2 }); // 16DIP @2x
function menu() {
  const login = app.getLoginItemSettings().openAtLogin;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '핑 활성화', type: 'checkbox', checked: cfg.enabled, click: (i) => { cancel(); setCfg('enabled', i.checked); } },
    { label: '단축키 (길게 누르기)', submenu: COMBOS.map((c) => ({
      label: c, type: 'radio', checked: cfg.hotkey === c, click: () => { cancel(); setCfg('hotkey', c); },
    })) },
    { label: '사운드', type: 'checkbox', checked: cfg.sound, click: (i) => setCfg('sound', i.checked) },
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
  ipcMain.on('done', cancel);

  tray = new Tray(icon());
  menu();
  tray.on('click', () => { cancel(); setCfg('enabled', !cfg.enabled); menu(); });
  tray.on('right-click', menu);

  sync();
  setInterval(sync, 1500);
  setInterval(poll, 12);

  if (process.argv.includes('--selftest')) setTimeout(() => {
    console.log(JSON.stringify({ keyStateOk: !!keyState, ctrlDownNow: keyDown(VK.Ctrl), fullscreenBusy: fullscreenBusy(), overlays: wins.size }));
    openWheel();
    const opened = !!wheelWin && wheelWin.isVisible();
    cancel();
    console.log(JSON.stringify({ wheelOpened: opened }));
    app.quit();
  }, 1500);
});
app.on('window-all-closed', () => {}); // 트레이 상주
app.on('will-quit', () => globalShortcut.unregisterAll());
