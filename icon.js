// 트레이 아이콘: "일그러진 생각하는 얼굴"을 응용한 오리지널 디자인.
// (참고: 🤔 thinking face + 비대칭으로 찌그러진 밈 스타일. 이모지 그림 자체를 베끼지 않고 직접 그림.)
// 짝눈 + 한쪽 눈썹 치켜올림 + 물결 입 + 턱에 손 + 볼터치로 "음...?" 하지만 귀엽게. 4x4 슈퍼샘플링.
const INK = [90, 58, 26], YEL = [255, 210, 63], PINK = [255, 143, 163], WHITE = [255, 255, 255], SKIN = [255, 228, 150];
const dist = (x, y, cx, cy) => Math.hypot(x - cx, y - cy);
// 선분까지의 거리 (눈썹/입 같은 굵은 선)
const seg = (x, y, x1, y1, x2, y2) => {
  const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
  return dist(x, y, x1 + t * (x2 - x1), y1 + t * (y2 - y1));
};

function colorAt(x, y) {
  // 손 (맨 앞)
  const dh = dist(x, y, 22.5, 25);
  if (dh <= 4.2) return dh >= 3.2 ? INK : SKIN;
  // 일그러진 얼굴 윤곽
  const th = Math.atan2(y - 16, x - 15.5), rr = 13.6 + 1.2 * Math.sin(2 * th + 0.6) + 0.7 * Math.sin(3 * th);
  const dd = dist(x, y, 15.5, 16);
  if (dd > rr) return null;
  if (dd > rr - 1.5) return INK;
  // 눈썹: 왼쪽은 처지고, 오른쪽은 치켜올림
  if (seg(x, y, 7.5, 8.2, 13.3, 9.2) < 0.8 || seg(x, y, 18, 7, 24.2, 5.6) < 0.8) return INK;
  // 눈: 왼쪽은 크고 오른쪽은 작음, 둘 다 위(생각하는 쪽)를 봄
  for (const [cx, cy, r, px, py] of [[11, 12.5, 3.5, 12, 11.2], [21, 12.5, 2.5, 21.8, 11.6]]) {
    const d = dist(x, y, cx, cy);
    if (d <= r) return d >= r - 0.9 || dist(x, y, px, py) <= r * 0.42 ? INK : WHITE;
  }
  // 물결 입
  if (x > 8.5 && x < 19 && Math.abs(y - (21.5 + 1.1 * Math.sin((x - 8.5) * 1.0))) < 0.75) return INK;
  // 볼터치
  if (dist(x, y, 6, 18.5) <= 2.1 || dist(x, y, 25.5, 17.5) <= 1.9) return PINK;
  return YEL;
}

// BGRA 버퍼 (Electron createFromBitmap 형식)
function pixels(n = 32) {
  const b = Buffer.alloc(n * n * 4), S = 4;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let r = 0, g = 0, bl = 0, a = 0;
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
      const c = colorAt(x + (sx + .5) / S, y + (sy + .5) / S);
      if (c) { r += c[0]; g += c[1]; bl += c[2]; a++; }
    }
    const i = (y * n + x) * 4;
    if (a) b.set([bl / a, g / a, r / a, (a / (S * S)) * 255].map(Math.round), i);
  }
  return b;
}
module.exports = { pixels };
