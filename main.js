const { app, BrowserWindow, Tray, Menu, screen, nativeImage, globalShortcut, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

// 수정키를 HOLD_MS 이상 누르고 있으면 휠이 열리고(오버레이가 마우스를 가로챔), 누르는 동안 유지됨.
// 휠이 떠 있는 동안 좌클릭 드래그로 선택, 버튼을 떼면 발사. 잠깐 누르는 Ctrl+C 같은 단축키와 겹치지 않게 짧은 지연만 둠.
const HOLD_MS = 70;
const VK = { Ctrl: 0x11, Alt: 0x12, Shift: 0x10 };
const COMBOS = ['Ctrl', 'Alt', 'Shift', 'Ctrl+Alt', 'Ctrl+Shift', 'Alt+Shift'];

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();

// ---------- 로그: 에러는 항상 파일에, 디버그는 PING_DEBUG일 때 콘솔에 ----------
const logFile = () => path.join(app.getPath('userData'), 'ping.log');
const log = (...a) => {
  if (process.env.PING_DEBUG) console.log(...a);
  if (a[0] === 'ERR') try { fs.appendFileSync(logFile(), `${new Date().toISOString()} ${a.slice(1).map(String).join(' ')}\n`); } catch {}
};
// 트레이 상주 앱이라 예외 하나로 에러 대화상자가 뜨거나 상태가 꼬이지 않게 함
process.on('uncaughtException', (e) => log('ERR', 'uncaught', e && e.stack));

// ---------- 설정 저장 ----------
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
let cfg = { enabled: true, sound: true, hotkey: 'Ctrl' };
try { Object.assign(cfg, JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); } catch {}
if (!COMBOS.includes(cfg.hotkey)) cfg.hotkey = 'Ctrl'; // 깨진/옛 설정값 방어
const setCfg = (k, v) => { cfg[k] = v; try { fs.writeFileSync(cfgFile(), JSON.stringify(cfg)); } catch (e) { log('ERR', 'cfg', e.message); } pushCfg(); sync(); };

// ---------- 전체화면 앱 감지 + 수정키 상태 ----------
// SHQueryUserNotificationState: 2=전체화면 앱(BUSY), 3=D3D 전체화면 게임, 4=프레젠테이션 모드.
// shortcut: 브라우저 F11 / 전체화면 영상도 "전체화면"으로 잡힘(= 비활성), 필요하면 예외 목록 추가.
let query, keyState;
try {
  const koffi = require('koffi');
  query = koffi.load('shell32.dll').func('int __stdcall SHQueryUserNotificationState(_Out_ int *state)');
  keyState = koffi.load('user32.dll').func('short __stdcall GetAsyncKeyState(int vk)');
} catch (e) { log('ERR', 'koffi 로드 실패:', e.message); }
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
const alive = (w) => w && !w.isDestroyed();

const displaySig = () => JSON.stringify(screen.getAllDisplays().map((d) => [d.id, d.bounds, d.scaleFactor]));
let sig = '';
function build() {
  wins.forEach((w) => { clearTimeout(w.hideT); if (alive(w)) w.destroy(); });
  wins.clear();
  wheelWin = null;
  sig = displaySig();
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
    // 로드가 끝나기 전에 보낸 메시지는 유실되므로, 로드 후 설정과 (열려 있다면) 휠 상태를 다시 보냄
    w.webContents.on('did-finish-load', () => {
      send(w, { t: 'cfg', cfg });
      if (wheelWin === w && w.anchor) send(w, { t: 'open', ...w.anchor });
    });
    w.webContents.on('render-process-gone', () => { log('ERR', 'renderer gone, reload'); if (alive(w)) w.reload(); });
    wins.set(d.id, w);
  }
}
// 모니터 구성(위치/크기/배율)이 실제로 바뀐 경우에만, 디바운스해서 재생성. 작업영역 변경 같은 잡음 이벤트로는 재생성하지 않음.
let rebuildT;
const onDisplay = () => {
  clearTimeout(rebuildT);
  rebuildT = setTimeout(function again() {
    if (displaySig() === sig) return;
    if (wheelWin) { rebuildT = setTimeout(again, 300); return; } // 휠 사용 중엔 끝난 뒤에
    log('display change -> rebuild');
    build();
  }, 300);
};

function send(w, m) {
  if (!alive(w)) return; // 로드 전에 보낸 메시지는 유실되지만, did-finish-load에서 상태를 다시 보냄
  log('->', m.t);
  w.webContents.send('msg', m);
}
const pushCfg = () => wins.forEach((w) => send(w, { t: 'cfg', cfg }));
const anyVisible = () => wheelWin || [...wins.values()].some((w) => alive(w) && w.isVisible());

let escOn = false;
function openWheel() {
  const p = screen.getCursorScreenPoint();
  const d = screen.getDisplayNearestPoint(p);
  const w = wins.get(d.id);
  if (!alive(w)) return;
  wheelWin = w;
  w.anchor = { x: p.x - d.bounds.x, y: p.y - d.bounds.y };
  clearTimeout(w.hideT);
  w.setIgnoreMouseEvents(false); // 휠이 떠 있는 동안 마우스를 이 창이 우선으로 받음 (아래 화면엔 전달 안 됨)
  w.showInactive();
  if (!escOn) escOn = globalShortcut.register('Escape', cancel);
  send(w, { t: 'open', ...w.anchor });
}
function closeWheel() {
  if (escOn) { globalShortcut.unregister('Escape'); escOn = false; } // 어떤 경로로 닫혀도 Esc를 반드시 돌려줌
  if (!wheelWin) return;
  const w = wheelWin;
  wheelWin = null;
  if (!alive(w)) return;
  w.setIgnoreMouseEvents(true); // 핑이 보이는 동안은 클릭 통과
  send(w, { t: 'close' });
  clearTimeout(w.hideT);
  w.hideT = setTimeout(() => { if (alive(w) && wheelWin !== w) w.hide(); }, 3000); // 핑 표시(약 2.8초) 후 숨김
}
// 취소 후엔 수정키를 완전히 뗄 때까지 다시 열지 않음 (우클릭/Esc 취소 직후 재오픈 방지)
let armed = true, active = true, heldSince = 0;
const cancel = () => { armed = false; closeWheel(); };
// 설정 변경(단축키/활성화) 시 입력 상태를 완전히 초기화: 이전 상태가 남아 새 조합이 안 먹는 문제 방지
const resetInput = () => { heldSince = 0; armed = true; closeWheel(); };

// 12ms마다 수정키 상태 확인 (전역 키 훅 없이 GetAsyncKeyState로 충분)
function poll() {
  try {
    // 자가 복구: 창이 사라졌거나 숨겨졌는데 휠 상태만 남아 있으면 정리
    if (wheelWin && (!alive(wheelWin) || !wheelWin.isVisible())) { log('ERR', 'stale wheelWin, reset'); wheelWin = null; }
    if (!(active && comboHeld())) { heldSince = 0; armed = true; closeWheel(); return; }
    if (wheelWin || !armed) return;
    heldSince ||= Date.now();
    if (Date.now() - heldSince >= HOLD_MS) openWheel();
  } catch (e) {
    log('ERR', 'poll', e && e.stack);
    wheelWin = null; heldSince = 0; armed = true;
  }
}

// active = 사용자가 켬 && 전체화면 앱 아님. (전체화면 게임에선 수정키를 건드리지 않음)
// 우리 오버레이가 보이는 동안엔 스스로를 전체화면으로 오인할 수 있어 판정을 건너뜀.
function sync() {
  try {
    if (anyVisible()) return;
    active = cfg.enabled && !fullscreenBusy();
    if (tray) tray.setToolTip(`ping_on_screen — ${!cfg.enabled ? 'OFF' : active ? `ON (${cfg.hotkey} 길게 누르기)` : '전체화면 앱 감지: 일시 비활성'}`);
  } catch (e) { log('ERR', 'sync', e && e.stack); }
}

// ---------- 트레이 (윈도우 숨겨진 아이콘 영역) ----------
const icon = () => nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png')).resize({ width: 32, height: 32, quality: 'best' });
function menu() {
  const login = app.getLoginItemSettings().openAtLogin;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '핑 활성화', type: 'checkbox', checked: cfg.enabled, click: (i) => { resetInput(); setCfg('enabled', i.checked); } },
    { label: '단축키 (길게 누르기)', submenu: COMBOS.map((c) => ({
      label: c, type: 'radio', checked: cfg.hotkey === c, click: () => { resetInput(); setCfg('hotkey', c); },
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
  ['display-added', 'display-removed', 'display-metrics-changed'].forEach((e) => screen.on(e, onDisplay));
  ipcMain.on('done', cancel);

  tray = new Tray(icon());
  menu();
  tray.on('click', () => { resetInput(); setCfg('enabled', !cfg.enabled); menu(); });
  tray.on('right-click', menu);

  sync();
  setInterval(sync, 1500);
  setInterval(poll, 12);

  if (process.argv.includes('--selftest')) setTimeout(() => {
    console.log(JSON.stringify({ keyStateOk: !!keyState, ctrlDownNow: keyDown(VK.Ctrl), fullscreenBusy: fullscreenBusy(), overlays: wins.size, iconOk: !icon().isEmpty() }));
    openWheel();
    const opened = !!wheelWin && wheelWin.isVisible();
    cancel();
    console.log(JSON.stringify({ wheelOpened: opened }));
    app.quit();
  }, 1500);
});
app.on('window-all-closed', () => {}); // 트레이 상주
app.on('will-quit', () => globalShortcut.unregisterAll());
