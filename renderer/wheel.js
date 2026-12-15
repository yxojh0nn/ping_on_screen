// 핑 목록 + 선택 방향 계산. 렌더러(<script>)와 test.js(require) 양쪽에서 사용.
(function (g) {
  // 초기 디자인: 원색 원형 배지 + 흰 기호 (주변광/흰 테두리만 제거)
  const PINGS = [
    { k: 'q1', t: '?',  c: '#3b8cff' },
    { k: 'q2', t: '??', c: '#2ec4d6' },
    { k: 'e1', t: '!',  c: '#ffb020' },
    { k: 'e2', t: '!!', c: '#ff4040' },
    { k: 'up', t: '👍', c: '#2fbf5b' },
    { k: 'st', t: '★',  c: '#ffd400' },
    { k: 'qe', t: '?!', c: '#a35bff' },
  ];
  const N = PINGS.length, R0 = 24, R1 = 105, STEP = (2 * Math.PI) / N;

  // 첫 조각이 12시 방향. 중심 DEAD(12px) 안쪽이면 -1(취소). 드래그 인식이 빠르도록 DEAD는 작게.
  const DEAD = 12;
  const sectorAt = (dx, dy) =>
    Math.hypot(dx, dy) <= DEAD ? -1 : Math.round((Math.atan2(dy, dx) + Math.PI / 2) / STEP + N) % N;
  const api = { PINGS, N, R0, R1, STEP, DEAD, sectorAt };
  if (typeof module !== 'undefined') module.exports = api; else g.Wheel = api;
})(globalThis);
