// 핑 목록 + 직접 그린 SVG 기호 + 선택 방향 계산. 렌더러(<script>)와 test.js(require) 양쪽에서 사용.
(function (g) {
  // 플랫 + 부드러운 세로 그라데이션(c → c2), 외곽선·글로우 없음. 둥근 기하학 모양.
  const PINGS = [
    { k: 'q1', c: '#5b9bff', c2: '#2f6bff' },
    { k: 'q2', c: '#34d6c3', c2: '#10a899' },
    { k: 'e1', c: '#ffc15a', c2: '#ff9500' },
    { k: 'e2', c: '#ff7b7b', c2: '#f0325a' },
    { k: 'up', c: '#ffd36b', c2: '#f5a524' }, // 엄지: 손(앰버) + 소매(블루)
    { k: 'st', c: '#ffe27a', c2: '#ffb300' },
    { k: 'qe', c: '#b69cff', c2: '#7c3aed' },
  ];
  const N = PINGS.length, R0 = 34, R1 = 105, STEP = (2 * Math.PI) / N;

  // 100x100 상자 안의 기호. F = 그라데이션 채움(url) 이름
  const Q = (F) =>
    `<path d="M32 35C32 22 40 14 50 14C61 14 68 22 68 32C68 46 50 46 50 62" fill="none" stroke="${F}" stroke-width="13" stroke-linecap="round"/>` +
    `<circle cx="50" cy="86" r="8" fill="${F}"/>`;
  const E = (F) => `<rect x="43" y="10" width="14" height="56" rx="7" fill="${F}"/><circle cx="50" cy="86" r="8" fill="${F}"/>`;
  const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  const star = (F) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 43;
      pts.push((50 + r * Math.cos(a)).toFixed(1) + ' ' + (55 + r * Math.sin(a)).toFixed(1));
    }
    // 같은 색 stroke로 꼭짓점을 둥글게
    return `<polygon points="${pts.join(' ')}" fill="${F}" stroke="${F}" stroke-width="9" stroke-linejoin="round"/>`;
  };
  const thumb = (F) =>
    `<rect x="35" y="10" width="17" height="46" rx="8.5" transform="rotate(-8 44 50)" fill="${F}"/>` +
    `<rect x="34" y="42" width="40" height="52" rx="10" fill="${F}"/>` +
    [[44, 34], [58, 33], [72, 30], [86, 26]].map(([y, w]) => `<rect x="${y > 70 ? 54 : 56}" y="${y}" width="${w}" height="12" rx="6" fill="${F}"/>`).join('') +
    `<rect x="6" y="46" width="21" height="48" rx="7" fill="url(#cuff)"/>`;
  const GLYPH = {
    q1: (F) => Q(F),
    q2: (F) => at(-9, 19, .62, Q(F)) + at(47, 19, .62, Q(F)),
    e1: (F) => E(F),
    e2: (F) => at(-9, 19, .62, E(F)) + at(47, 19, .62, E(F)),
    up: thumb,
    st: star,
    qe: (F) => at(-9, 19, .62, Q(F)) + at(47, 19, .62, E(F)),
  };
  const grad = (id, c, c2) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  // 같은 id가 화면에 여러 번 나와도 정의가 같아서 안전
  const glyph = (p) => `<defs>${grad('g-' + p.k, p.c, p.c2)}${grad('cuff', '#6aa8ff', '#2f6bff')}</defs>` + GLYPH[p.k](`url(#g-${p.k})`);

  // 첫 조각이 12시 방향. 중심 반경 R0 안쪽이면 -1(취소).
  const sectorAt = (dx, dy) =>
    Math.hypot(dx, dy) <= R0 ? -1 : Math.round((Math.atan2(dy, dx) + Math.PI / 2) / STEP + N) % N;
  const api = { PINGS, N, R0, R1, STEP, sectorAt, glyph };
  if (typeof module !== 'undefined') module.exports = api; else g.Wheel = api;
})(globalThis);
