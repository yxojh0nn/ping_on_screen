// 핑 목록 + 직접 그린 SVG 기호 + 선택 방향 계산. 렌더러(<script>)와 test.js(require) 양쪽에서 사용.
(function (g) {
  // 디스코드(트웨모지) 이모지 스타일: 단색 플랫(그라데이션 없음) + 각진 모서리 + 아래/오른쪽으로 딱딱하게 깔리는 진한 그림자 한 겹.
  // c = 면 색, d = 그림자/디테일 색
  const PINGS = [
    { k: 'q1', c: '#3b82f6', d: '#1d4ed8' },
    { k: 'q2', c: '#14b8a6', d: '#0b6b61' },
    { k: 'e1', c: '#ff9f1c', d: '#b45f00' },
    { k: 'e2', c: '#ef4444', d: '#991b1b' },
    { k: 'up', c: '#ffcc4d', d: '#c98a12' },
    { k: 'st', c: '#ffc107', d: '#b37a00' },
    { k: 'qe', c: '#8b5cf6', d: '#4c1d95' },
  ];
  const N = PINGS.length, R0 = 34, R1 = 105, STEP = (2 * Math.PI) / N;

  // 100x100 상자. 각 기호는 shape(색) 함수 → 그림자(d, 오프셋 4,5) 뒤에 본색 앞에.
  const Qs = (F) =>
    `<path d="M32 38V26L42 16H60L70 26V40L56 52V62" fill="none" stroke="${F}" stroke-width="14" stroke-linejoin="miter" stroke-miterlimit="4"/>` +
    `<rect x="43" y="76" width="14" height="14" fill="${F}"/>`;
  const Es = (F) => `<path d="M40 10H60L56 64H44Z" fill="${F}"/><rect x="43" y="76" width="14" height="14" fill="${F}"/>`;
  const Ss = (F) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 46;
      pts.push((48 + r * Math.cos(a)).toFixed(1) + ' ' + (52 + r * Math.sin(a)).toFixed(1));
    }
    return `<polygon points="${pts.join(' ')}" fill="${F}"/>`;
  };
  const HAND = '28,50 40,44 48,30 50,14 60,10 68,18 66,34 62,44 86,44 92,50 92,58 88,62 92,68 90,76 86,80 88,86 82,92 28,92';
  const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  const sh = (draw, c, d) => at(4, 5, 1, draw(d)) + draw(c); // 그림자 한 겹 + 본체
  const GLYPH = {
    q1: (c, d) => sh(Qs, c, d),
    q2: (c, d) => at(-9, 19, .62, sh(Qs, c, d)) + at(47, 19, .62, sh(Qs, c, d)),
    e1: (c, d) => sh(Es, c, d),
    e2: (c, d) => at(-9, 19, .62, sh(Es, c, d)) + at(47, 19, .62, sh(Es, c, d)),
    st: (c, d) => sh(Ss, c, d),
    qe: (c, d) => at(-9, 19, .62, sh(Qs, c, d)) + at(47, 19, .62, sh(Es, c, d)),
    up: (c, d) =>
      `<polygon points="${HAND}" fill="${d}" transform="translate(4 5)"/><polygon points="${HAND}" fill="${c}"/>` +
      `<path d="M66 54H90M64 66H88M66 76H86" stroke="${d}" stroke-width="3"/>` +
      `<rect x="10" y="51" width="22" height="46" fill="#1d4ed8"/><rect x="6" y="46" width="22" height="46" fill="#3b82f6"/>`,
  };
  const glyph = (p) => GLYPH[p.k](p.c, p.d);

  // 첫 조각이 12시 방향. 중심 반경 R0 안쪽이면 -1(취소).
  const sectorAt = (dx, dy) =>
    Math.hypot(dx, dy) <= R0 ? -1 : Math.round((Math.atan2(dy, dx) + Math.PI / 2) / STEP + N) % N;
  const api = { PINGS, N, R0, R1, STEP, sectorAt, glyph };
  if (typeof module !== 'undefined') module.exports = api; else g.Wheel = api;
})(globalThis);
