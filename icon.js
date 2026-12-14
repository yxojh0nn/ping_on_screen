// 트레이 아이콘: 디스코드(트웨모지) 이모지 스타일 — 단색 플랫 + 각진 면, 그라데이션 없음.
// "일그러진 생각하는 얼굴"을 응용: 찌그러진 각진 얼굴, 짝눈, 한쪽 눈썹 치켜올림, 지그재그 입, 턱에 손가락.
// 이모지 그림을 베끼지 않고 직접 그린 오리지널. 4x4 슈퍼샘플링으로 가장자리만 부드럽게.
const YEL = [255, 204, 77], EDGE = [166, 107, 0], DARK = [102, 69, 0], PINK = [255, 143, 163], HAND = [255, 224, 140];

const seg = (x, y, x1, y1, x2, y2) => {
  const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
  return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1)));
};
const inPoly = (x, y, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};
const edgeDist = (x, y, P) => Math.min(...P.map((p, i) => seg(x, y, p[0], p[1], P[(i + 1) % P.length][0], P[(i + 1) % P.length][1])));
const line = (x, y, pts, w) => pts.slice(1).some((p, i) => seg(x, y, pts[i][0], pts[i][1], p[0], p[1]) < w);

const FACE = [[10, 2], [23, 3], [30, 10], [29, 23], [22, 30], [9, 29], [2, 21], [3, 9]]; // 살짝 찌그러진 팔각형
const FINGER = [[20, 28], [20, 19.5], [24.5, 19.5], [24.5, 28]];
const PALM = [[16.5, 31.5], [16.5, 27.5], [19.5, 26], [27, 26], [30, 28], [30, 31.5]];
const EYE_L = [[7.5, 12], [13.5, 11.5], [13, 17], [8, 17.5]];
const EYE_R = [[19.5, 13.5], [24, 13], [24, 17], [19.5, 17.5]];
const GLINT = [[[11, 12.5], [13, 12.3], [12.8, 14], [10.8, 14.2]], [[22, 13.7], [23.7, 13.5], [23.7, 15], [22, 15.2]]]; // 위를 보는 눈
const CHEEK = [[6.5, 18.8], [8.3, 20.5], [6.5, 22.2], [4.7, 20.5]];

function colorAt(x, y) {
  if (inPoly(x, y, PALM) || inPoly(x, y, FINGER))
    return edgeDist(x, y, PALM) < 0.9 && !inPoly(x, y, FINGER) || edgeDist(x, y, FINGER) < 0.9 ? EDGE : HAND;
  if (!inPoly(x, y, FACE)) return null;
  if (edgeDist(x, y, FACE) < 1.3) return EDGE;
  if (line(x, y, [[6, 8], [13.5, 8.8]], 0.9) || line(x, y, [[18.5, 6.2], [25, 4.8]], 0.9)) return DARK; // 살짝 처진 눈썹 / 높이 치켜올린 눈썹
  if (GLINT.some((g) => inPoly(x, y, g))) return [255, 255, 255];
  if (inPoly(x, y, EYE_L) || inPoly(x, y, EYE_R)) return DARK;
  if (line(x, y, [[9, 23.5], [12, 21], [15, 24], [18, 21.5]], 0.75)) return DARK; // 지그재그 입
  if (inPoly(x, y, CHEEK)) return PINK; // 볼터치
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
