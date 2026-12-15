# ping_on_screen

바탕화면 위에 핑(?, ??, !, !!, 👍, ★, ?!)을 찍는 백그라운드 앱 (Electron, Windows). 자기만족/스트레스 해소용.

## 실행
```
npm install
node node_modules/electron/install.js   # npm 12가 postinstall을 막는 경우 Electron 바이너리 수동 설치
npm start
```
`npm test` = 휠 방향 계산 테스트. `npm start -- --selftest` = 휠 열기 점검.

## 사용법
1. **Ctrl을 약 0.1초 이상 길게 누르고 있으면** 마우스 위치에 선택 휠이 뜨고, Ctrl을 누르는 동안 계속 유지됩니다. (휠은 열린 자리에 고정, 커서를 따라가지 않음)
2. **좌클릭을 누른 채 원하는 방향으로 드래그**(휠 중심 기준) → 해당 조각이 튀어나옵니다(popup).
3. **마우스 버튼을 떼면 바로 핑 발사.** 누른 자리에 약 2.5초 표시 + 사운드.
- 취소: 우클릭 / Esc / Ctrl 떼기. 가운데에서 버튼을 떼면 발사 없이 다시 선택 가능.
- 발사·취소 후엔 Ctrl을 한 번 완전히 뗄 때까지 다시 열리지 않습니다.
- **전체화면 앱(게임 등)이 앞에 있으면 자동 비활성화** (수정키를 건드리지 않음).
- 작업표시줄 **숨겨진 아이콘(트레이, 일그러진 생각 얼굴)** : 활성화 on/off(좌클릭으로도 토글), **단축키 변경**(Ctrl / Alt / Shift / Ctrl+Alt / Ctrl+Shift / Alt+Shift), 사운드, Windows 시작 시 자동 실행.

## 목업
`mockup/index.html` — 브라우저용 초기 목업(우클릭/Q 홀드 방식).

## 패키징 (Windows exe)
```
npm run pack
```
`dist/ping_on_screen-win32-x64/ping_on_screen.exe` 생성 (폴더째로 배포/실행). `dist/`는 git에 포함하지 않습니다.
