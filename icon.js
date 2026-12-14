// 트레이 아이콘: 웃는 노란 얼굴(볼터치 포함). 파일 없이 코드로 그림. 4x4 슈퍼샘플링으로 가장자리 부드럽게.
const INK = [90, 58, 26], YEL = [255, 210, 63], PINK = [255, 143, 163]; // RGB

function colorAt(x, y) {
  const d = (cx, cy) => Math.hypot(x - cx, y - cy);
  if (d(16, 16) > 15.6) return null;
  const smile = d(16, 16.5) >= 7 && d(16, 16.5) <= 8.8 && y > 18.5;
  const eye = (cx) => Math.hypot((x - cx) / 1.8, (y - 12.5) / 2.7) <= 1;
  if (d(16, 16) > 14 || smile || eye(11.5) || eye(20.5)) return INK;
  if (d(7.2, 19.5) <= 2.4 || d(24.8, 19.5) <= 2.4) return PINK;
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
