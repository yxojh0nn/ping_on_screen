# ping_on_screen

A tray app that lets you drop pings (?, ??, !, !!, 👍, ★, ?!) anywhere on your Windows desktop, with sound effects. Just for fun.

## Usage

1. **Hold Ctrl** (default hotkey) — a selection wheel appears and stays open while you hold the key.
2. **Left-click and drag** toward a ping — the selected slice pops out.
3. **Release the mouse button** — the ping fires at that spot for about 2.5 seconds, with a sound.

- Keep holding Ctrl to fire pings repeatedly. Press far from the wheel to move it there.
- Cancel with right-click or Esc.
- While the wheel is open, the overlay captures mouse input, so it doesn't reach the windows underneath. Ctrl+click and Ctrl+scroll are blocked during that time, so switch the hotkey from the tray if it conflicts.
- The app disables itself automatically while a fullscreen app or game is in the foreground.
- Tray menu (hidden icons area): enable/disable (also left-click the icon), change hotkey (Ctrl / Alt / Shift / Ctrl+Alt / Ctrl+Shift / Alt+Shift), sound, start with Windows.
- Errors are logged to `%APPDATA%\ping_on_screen\ping.log`.

## Run

```
npm install
node node_modules/electron/install.js   # only needed if npm blocks Electron's postinstall script
npm start
```

Other scripts: `npm test` (wheel direction math), `npm run pack` (Windows build in `dist/`). Prebuilt zips are on the Releases page.

## Stack

- Electron (transparent, click-through overlay window per monitor)
- Plain HTML/CSS/JS and SVG for the wheel and ping animations
- Web Audio API for synthesized sound effects (no audio files)
- koffi (FFI) calling `GetAsyncKeyState` for the held hotkey and `SHQueryUserNotificationState` for fullscreen detection
- @electron/packager for Windows builds
