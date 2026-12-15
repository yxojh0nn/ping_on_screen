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
  // ★ : 롤 "적 실종(MIA)" 핑 느낌 — 아래로 꺾이는 부드러운 소나 "뿌-웅" 두 번 + 메아리 (원음을 직접 들어보고 만든 게 아니라 인상 기반 근사)
  const sonar = (c, d, t, f) => [0, .17].forEach((o, i) => tone(c, d, t + o, f, .22, { v: i ? .07 : .16, f2: f * .72 }));
  // ? : 물음표 — 맑은 종소리 "띠링?" (음이 올라가서 되묻는 억양)
  const bell = (c, d, t, f) => { tone(c, d, t, f, .5, { v: .12 }); tone(c, d, t, f * 1.5, .38, { v: .06 }); tone(c, d, t, f * 2.76, .22, { v: .035 }); };
  // ! : 경고 사이렌 — 톱니파+사각파를 겹친 거친 2음 교대 경보
  const buzz = (c, d, t, f, len = .09) => { tone(c, d, t, f, len, { type: 'sawtooth', v: .07 }); tone(c, d, t, f * 1.01, len, { type: 'square', v: .05 }); };
  // 👍 : 귀여운 "뽀용" — 통통 튀어 오르는 스프링 보잉 두 번 (작은 거품 배음 포함)
  const boing = (c, d, t, f, s = 1) => {
    tone(c, d, t, f * .45, .13, { v: .17 * s, f2: f });
    tone(c, d, t + .1, f, .16, { v: .15 * s, f2: f * .72 });
    tone(c, d, t, f * .9, .12, { v: .05 * s, f2: f * 2 });
  };
  const SND = {
    q1: (c, d, t) => { pop(c, d, t); bell(c, d, t, 784); bell(c, d, t + .12, 1047); },
    q2: (c, d, t) => { pop(c, d, t); bell(c, d, t, 740); bell(c, d, t + .1, 988); bell(c, d, t + .34, 740); bell(c, d, t + .44, 988); },
    e1: (c, d, t) => { tone(c, d, t, 110, .12, { v: .22, f2: 70 }); [988, 740, 988].forEach((f, i) => buzz(c, d, t + i * .1, f)); buzz(c, d, t + .3, 740, .16); },
    e2: (c, d, t) => { tone(c, d, t, 110, .12, { v: .22, f2: 70 }); for (let i = 0; i < 6; i++) buzz(c, d, t + i * .1, i % 2 ? 740 : 988); buzz(c, d, t + .6, 1175, .22); },
    up: (c, d, t) => { boing(c, d, t, 700); boing(c, d, t + .2, 950, .8); },
    st: (c, d, t) => { pop(c, d, t); sonar(c, d, t, 640); sonar(c, d, t + .26, 560); tone(c, d, t + .05, 2400, .18, { v: .05 }); tone(c, d, t + .16, 3200, .18, { v: .04 }); },
    qe: (c, d, t) => { pop(c, d, t); bell(c, d, t, 784); bell(c, d, t + .1, 1047); [988, 740, 988].forEach((f, i) => buzz(c, d, t + .36 + i * .1, f)); },
  };
  const tick = (c, d, t) => tone(c, d, t, 1800, .03, { v: .05, f2: 1200 }); // 조각이 바뀔 때 "틱"
  // 소리마다 제각각이던 음량을 최대 진폭 ~0.5로 맞춤 (OfflineAudioContext로 측정한 값의 역수)
  const GAIN = { q1: 2.2, q2: 2.0, e1: 3.2, e2: 3.2, up: 2.5, st: 2.7, qe: 2.1 };
  const play = (k, c, d, t) => { const g = c.createGain(); g.gain.value = GAIN[k]; g.connect(d); SND[k](c, g, t); };
  g.Sound = { SND, play, tick };
})(globalThis);
