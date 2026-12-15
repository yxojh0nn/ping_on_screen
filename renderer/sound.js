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
  // ? : 물음표 — 맑은 종소리 "띠링?" (음이 올라가서 되묻는 억양)
  const bell = (c, d, t, f) => { tone(c, d, t, f, .5, { v: .12 }); tone(c, d, t, f * 1.5, .38, { v: .06 }); tone(c, d, t, f * 2.76, .22, { v: .035 }); };
  // ! : 쨍하고 날카로운 경보 — 높은 음(1.7~2.3kHz)의 사각파+톱니파에 금속성 배음을 얹은 짧은 펄스
  const shrill = (c, d, t, f, len = .075) => {
    tone(c, d, t, f, len, { type: 'square', v: .06 });
    tone(c, d, t, f * 2.01, len, { type: 'sawtooth', v: .04 });
    tone(c, d, t, f * 3.02, len * .8, { v: .03 });
  };
  // ★ : 반짝반짝 — 높은 5음계 음이 위로 흩뿌려지며 반짝이고(살짝 어긋난 쌍으로 시머), 끝에 별가루 같은 여운
  const sparkle = (c, d, t) => {
    tone(c, d, t, 600, .12, { type: 'triangle', v: .06, f2: 2000 });
    [1568, 1976, 2349, 2637, 3136, 3951].forEach((f, i) => {
      tone(c, d, t + .02 + i * .05, f, .22, { v: .07 });
      tone(c, d, t + .032 + i * .05, f * 1.006, .18, { type: 'triangle', v: .04 });
    });
    tone(c, d, t + .32, 3951, .5, { v: .05 });
    tone(c, d, t + .32, 5274, .4, { v: .03 });
  };
  // 👍 : 귀여운 "뽀용" — 통통 튀어 오르는 스프링 보잉 두 번 (작은 거품 배음 포함)
  const boing = (c, d, t, f, s = 1) => {
    tone(c, d, t, f * .45, .13, { v: .17 * s, f2: f });
    tone(c, d, t + .1, f, .16, { v: .15 * s, f2: f * .72 });
    tone(c, d, t, f * .9, .12, { v: .05 * s, f2: f * 2 });
  };
  const SND = {
    q1: (c, d, t) => { pop(c, d, t); bell(c, d, t, 784); bell(c, d, t + .12, 1047); },
    q2: (c, d, t) => { pop(c, d, t); bell(c, d, t, 740); bell(c, d, t + .1, 988); bell(c, d, t + .34, 740); bell(c, d, t + .44, 988); },
    e1: (c, d, t) => { tone(c, d, t, 110, .1, { v: .2, f2: 70 }); [1760, 2349, 1760, 2349].forEach((f, i) => shrill(c, d, t + i * .085, f)); tone(c, d, t + .34, 3520, .35, { v: .05 }); },
    e2: (c, d, t) => { tone(c, d, t, 110, .1, { v: .2, f2: 70 }); for (let i = 0; i < 8; i++) shrill(c, d, t + i * .075, i % 2 ? 2349 : 1760); shrill(c, d, t + .6, 2637, .2); tone(c, d, t + .6, 5274, .4, { v: .04 }); },
    up: (c, d, t) => { boing(c, d, t, 700); boing(c, d, t + .2, 950, .8); },
    st: (c, d, t) => sparkle(c, d, t),
    qe: (c, d, t) => { pop(c, d, t); bell(c, d, t, 784); bell(c, d, t + .1, 1047); [1760, 2349, 1760].forEach((f, i) => shrill(c, d, t + .36 + i * .085, f)); },
  };
  const tick = (c, d, t) => tone(c, d, t, 1800, .03, { v: .05, f2: 1200 }); // 조각이 바뀔 때 "틱"
  // 소리마다 제각각이던 음량을 최대 진폭 ~0.5로 맞춤 (OfflineAudioContext로 측정한 값의 역수)
  const GAIN = { q1: 2.2, q2: 2.0, e1: 2.8, e2: 2.4, up: 2.5, st: 4.0, qe: 2.1 };
  const play = (k, c, d, t) => { const g = c.createGain(); g.gain.value = GAIN[k]; g.connect(d); SND[k](c, g, t); };
  g.Sound = { SND, play, tick };
})(globalThis);
