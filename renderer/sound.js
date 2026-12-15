// 핑 사운드 (WebAudio 합성, 파일 없음). ctx/dest를 인자로 받아서
// 실시간(AudioContext)과 오프라인 검증(OfflineAudioContext) 양쪽에서 같은 코드를 씀.
(function (g) {
  // 6ms 어택(클릭음 방지) → 지수 감쇠. f2가 있으면 피치가 f → f2로 글라이드.
  function tone(c, dest, t0, f, d, { type = 'sine', v = .16, f2 } = {}) {
    const o = c.createOscillator(), a = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d * .8);
    a.gain.setValueAtTime(.0001, t0);
    a.gain.linearRampToValueAtTime(v, t0 + .006);
    a.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(a).connect(dest); o.start(t0); o.stop(t0 + d + .02);
  }
  const pop = (c, d, t) => tone(c, d, t, 220, .09, { v: .2, f2: 90 }); // 발사 순간의 "뽁" 펀치
  const bloop = (c, d, t, f1, f2) => { // 물음표 계열: 올라가는 "블룹"
    tone(c, d, t, f1, .14, { type: 'triangle', v: .16, f2 });
    tone(c, d, t, f1 * 2, .1, { v: .04, f2: f2 * 2 });
  };
  const alert = (c, d, t, f) => { // 느낌표 계열: 짧고 또렷한 경고음
    tone(c, d, t, f, .2, { type: 'square', v: .08 });
    tone(c, d, t, f * 1.5, .18, { type: 'triangle', v: .1 });
  };
  const SND = {
    q1: (c, d, t) => { pop(c, d, t); bloop(c, d, t, 500, 660); bloop(c, d, t + .12, 660, 900); },
    q2: (c, d, t) => { pop(c, d, t); bloop(c, d, t, 520, 680); bloop(c, d, t + .09, 680, 900); bloop(c, d, t + .22, 520, 680); bloop(c, d, t + .31, 680, 900); },
    e1: (c, d, t) => { pop(c, d, t); alert(c, d, t, 880); },
    e2: (c, d, t) => { pop(c, d, t); alert(c, d, t, 780); alert(c, d, t + .15, 1040); },
    up: (c, d, t) => { pop(c, d, t); [523, 659, 784, 1047].forEach((f, i) => tone(c, d, t + i * .06, f, .22, { type: 'triangle', v: .14 })); tone(c, d, t + .24, 2093, .3, { v: .06 }); },
    st: (c, d, t) => { pop(c, d, t); tone(c, d, t, 1319, .6, { v: .12 }); tone(c, d, t, 1975, .45, { v: .06 }); tone(c, d, t, 3640, .3, { v: .04 }); },
    qe: (c, d, t) => { pop(c, d, t); bloop(c, d, t, 520, 700); alert(c, d, t + .14, 990); },
  };
  const tick = (c, d, t) => tone(c, d, t, 1800, .03, { v: .05, f2: 1200 }); // 조각이 바뀔 때 "틱"
  // 소리마다 제각각이던 음량을 최대 진폭 ~0.5로 맞춤 (OfflineAudioContext로 측정한 값의 역수)
  const GAIN = { q1: 2.4, q2: 2.1, e1: 4.4, e2: 2.4, up: 2.6, st: 3.9, qe: 2.4 };
  const play = (k, c, d, t) => { const g = c.createGain(); g.gain.value = GAIN[k]; g.connect(d); SND[k](c, g, t); };
  g.Sound = { SND, play, tick };
})(globalThis);
