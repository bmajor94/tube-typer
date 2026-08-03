/**
 * 키 사운드 · 도착음. 오디오 파일 없이 Web Audio 로 합성한다.
 * 파일을 안 쓰는 이유는 첫 로딩을 0바이트로 유지하기 위해서다 —
 * 캐주얼 웹게임에서 첫 인상은 로딩 시간이 만든다.
 *
 * 타건음의 해부:
 *   실제 기계식 키 소리는 한 발이 아니라 세 겹이 겹친 것이다.
 *     ① 클릭   — 스위치가 걸릴 때 나는 짧고 넓은 대역의 "딱"
 *     ② 바닥   — 키캡이 판에 닿을 때의 낮은 몸통 울림 "톡"
 *     ③ 릴리즈 — 손가락을 뗄 때 스템이 돌아오며 나는 약한 되돌림음
 *   ③ 이 빠지면 아무리 볼륨을 올려도 "게임 효과음"으로 들린다.
 *   그리고 매 타건마다 음정을 흔들어야 한다. 고정하면 연타가 기관총이 된다.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let enabled = true;
let volume = 0.7;

/* ------------------------------------------------------------- 스위치 프로파일 */

interface Burst {
  /** 밴드패스 중심 주파수 */
  freq: number;
  q: number;
  duration: number;
  gain: number;
  /** 시작 지연 (초) */
  delay?: number;
}

interface Body {
  freq: number;
  type: OscillatorType;
  duration: number;
  gain: number;
}

export interface SwitchProfile {
  id: string;
  /** 고유명사라 언어와 무관하게 그대로 쓴다 */
  name: string;
  /** 설명은 lib/i18n.ts 사전에서 가져온다 */
  descriptionKey: string;
  /** 걸림 클릭. null 이면 리니어(클릭 없음) */
  click: Burst | null;
  /** 클릭 재킷의 두 번째 파열음 — 클릭키 스위치 특유의 "따-닥" */
  clickTail?: Burst;
  /** 바닥 침 */
  body: Body;
  /** 금속 링잉 (타자기) */
  ping?: Body;
  /** 키를 뗄 때 */
  release: Burst;
  /** 전체 톤 다듬기 (Hz). 낮을수록 먹먹하고 깊다 */
  lowpass?: number;
}

/**
 * 이름을 상표(체리 MX 등)로 짓지 않은 이유:
 * 그 이름들은 등록 상표라 제품에 박으면 제휴 관계를 암시하게 된다.
 * 소리 자체는 우리가 합성한 것이고, 클릭키/택타일/리니어는 축 자체를 가리키는
 * 일반 명칭이라 이렇게 부르는 게 정확하기도 하다.
 */
export const SWITCHES: SwitchProfile[] = [
  {
    id: "clicky",
    name: "Clicky",
    descriptionKey: "switch.clicky.desc",
    click: { freq: 3600, q: 1.7, duration: 0.016, gain: 0.5 },
    clickTail: { freq: 5400, q: 2.2, duration: 0.012, gain: 0.26, delay: 0.007 },
    body: { freq: 215, type: "triangle", duration: 0.038, gain: 0.2 },
    release: { freq: 2900, q: 1.4, duration: 0.014, gain: 0.2, delay: 0.07 },
  },
  {
    id: "tactile",
    name: "Tactile",
    descriptionKey: "switch.tactile.desc",
    click: { freq: 1900, q: 1.0, duration: 0.022, gain: 0.34 },
    body: { freq: 178, type: "triangle", duration: 0.05, gain: 0.26 },
    release: { freq: 1500, q: 1.0, duration: 0.018, gain: 0.14, delay: 0.075 },
    lowpass: 5200,
  },
  {
    id: "linear",
    name: "Linear",
    descriptionKey: "switch.linear.desc",
    click: null,
    body: { freq: 152, type: "sine", duration: 0.055, gain: 0.34 },
    release: { freq: 1100, q: 0.8, duration: 0.016, gain: 0.1, delay: 0.065 },
    lowpass: 3400,
  },
  {
    id: "thock",
    name: "Thock",
    descriptionKey: "switch.thock.desc",
    click: { freq: 720, q: 0.8, duration: 0.03, gain: 0.26 },
    body: { freq: 116, type: "sine", duration: 0.095, gain: 0.4 },
    release: { freq: 640, q: 0.8, duration: 0.028, gain: 0.12, delay: 0.085 },
    lowpass: 1400,
  },
  {
    id: "typewriter",
    name: "Typewriter",
    descriptionKey: "switch.typewriter.desc",
    click: { freq: 2600, q: 1.3, duration: 0.028, gain: 0.44 },
    body: { freq: 235, type: "triangle", duration: 0.06, gain: 0.22 },
    ping: { freq: 4300, type: "sine", duration: 0.2, gain: 0.055 },
    release: { freq: 2000, q: 1.2, duration: 0.03, gain: 0.18, delay: 0.09 },
  },
];

let profile: SwitchProfile = SWITCHES[1];

export function setSwitch(id: string) {
  profile = SWITCHES.find((s) => s.id === id) ?? profile;
}

export function getSwitch(): SwitchProfile {
  return profile;
}

/* ------------------------------------------------------------------ 오디오 그래프 */

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();

    // 마스터를 하나 둬야 전체 볼륨을 한 손잡이로 잡을 수 있다
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);

    // 클릭용 화이트 노이즈. 한 번 만들어 계속 재사용한다.
    noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  // 브라우저 정책상 사용자 제스처 이후에만 재생된다
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

export function isSoundEnabled() {
  return enabled;
}

/** 0~1. 마스터 볼륨. */
export function setVolume(value: number) {
  volume = Math.max(0, Math.min(1, value));
  if (master && ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.01);
}

export function getVolume() {
  return volume;
}

/* ------------------------------------------------------------------ 원시 재료 */

interface ToneOptions {
  freq: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
  /** 끝 주파수 — 주면 글라이드 */
  freqTo?: number;
  delay?: number;
  lowpass?: number;
}

function tone({
  freq,
  duration,
  type = "triangle",
  gain = 0.2,
  freqTo,
  delay = 0,
  lowpass,
}: ToneOptions) {
  const ac = audio();
  if (!ac || !master || !enabled) return;

  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const now = ac.currentTime + delay;

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqTo) osc.frequency.exponentialRampToValueAtTime(freqTo, now + duration);

  // 0 에서 시작하면 exponentialRamp 가 죽는다. 아주 작은 값에서 올린다.
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  let tail: AudioNode = amp;
  if (lowpass) {
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = lowpass;
    amp.connect(lp);
    tail = lp;
  }

  osc.connect(amp);
  tail.connect(master);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** 짧은 노이즈 파열음. 타건음의 "딱" 을 담당한다. */
function burst(b: Burst, pitch = 1, lowpass?: number) {
  const ac = audio();
  if (!ac || !master || !noiseBuffer || !enabled) return;

  const src = ac.createBufferSource();
  src.buffer = noiseBuffer;
  // 매번 다른 구간을 재생 — 같은 파형이 반복되면 귀가 금방 알아챈다
  const offset = Math.random() * 0.2;

  const band = ac.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = b.freq * pitch;
  band.Q.value = b.q;

  const amp = ac.createGain();
  const now = ac.currentTime + (b.delay ?? 0);
  amp.gain.setValueAtTime(b.gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + b.duration);

  let tail: AudioNode = amp;
  if (lowpass) {
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = lowpass;
    amp.connect(lp);
    tail = lp;
  }

  src.connect(band).connect(amp);
  tail.connect(master);
  src.start(now, offset, b.duration + 0.03);
  src.stop(now + b.duration + 0.03);
}

/* -------------------------------------------------------------------- 효과음 */

/** 정상 타건. 현재 선택된 스위치 프로파일대로 낸다. */
export function playKey() {
  const p = profile;
  // 개체차. 실제 키보드도 키마다 미묘하게 다르게 울린다.
  const pitch = 0.9 + Math.random() * 0.2;

  if (p.click) burst(p.click, pitch, p.lowpass);
  if (p.clickTail) burst(p.clickTail, pitch, p.lowpass);
  tone({
    freq: p.body.freq * pitch,
    duration: p.body.duration,
    type: p.body.type,
    gain: p.body.gain,
    lowpass: p.lowpass,
  });
  if (p.ping) {
    tone({
      freq: p.ping.freq * pitch,
      duration: p.ping.duration,
      type: p.ping.type,
      gain: p.ping.gain,
    });
  }
  burst(p.release, pitch, p.lowpass);
}

/** 오타 — 확실히 무겁게. 타건음과 즉시 구별돼야 한다. */
export function playError() {
  burst({ freq: 420, q: 0.9, duration: 0.05, gain: 0.3 });
  tone({ freq: 118, duration: 0.13, type: "sawtooth", gain: 0.26, freqTo: 88 });
}

/** 역 도착 — 두 음 상행. 이게 "한 역 끝냈다"는 보상 신호다. */
export function playArrive() {
  burst({ freq: 3200, q: 1.5, duration: 0.02, gain: 0.2 });
  tone({ freq: 587.33, duration: 0.13, type: "triangle", gain: 0.3 });
  tone({ freq: 880, duration: 0.26, type: "triangle", gain: 0.28, delay: 0.075 });
  // 아래에 옥타브를 하나 깔면 얇지 않고 두껍게 들린다
  tone({ freq: 220, duration: 0.22, type: "sine", gain: 0.18, delay: 0.075 });
}

/** 종점 */
export function playFinish() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    tone({ freq: f, duration: 0.34, type: "triangle", gain: 0.3, delay: i * 0.12 });
    tone({ freq: f / 2, duration: 0.34, type: "sine", gain: 0.16, delay: i * 0.12 });
  });
}
