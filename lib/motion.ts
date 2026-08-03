/**
 * 열차의 물리 — React 바깥에서만 산다.
 *
 * 왜 스토어에 안 넣는가: 이 값은 프레임마다 바뀐다. zustand 에 넣으면
 * 초당 60번 리렌더가 돌고 타이핑 입력이 밀린다. 렌더 루프만 이걸 읽는다.
 *
 * 리듬 설계 (SPEC 의 "주행감"):
 *   타이핑 중  → 거의 정지. 아주 느린 드리프트. 읽고 치기 편해야 한다.
 *   정답 순간  → 급가속. 랜드마크가 옆으로 스쳐 지나간다. 이게 보상이다.
 *   다음 역    → 감속해서 정차.
 * 계속 달리면 멀미가 나고 글자가 안 읽힌다. 모션은 반드시 짧은 버스트여야 한다.
 */

import { readTuning } from "./tuning";

export type MotionPhase = "waiting" | "departing" | "arrived";

export class Motion {
  /** 카메라가 지나온 총 거리 (월드 단위) */
  traveled = 0;
  /** 현재 속도 (단위/초) — 속도선·모션블러 강도에 쓴다 */
  speed = 0;
  phase: MotionPhase = "waiting";

  /** 방금 지나친 역 인덱스 — 랜드마크 플래시 트리거용 */
  lastPassed = -1;

  private tween: { from: number; to: number; elapsed: number; duration: number } | null =
    null;
  private onArrive: (() => void) | null = null;

  constructor(private stationCount: number) {}

  /** i번 역이 놓인 z 좌표 */
  stationZ(i: number): number {
    return (i + 1) * readTuning().segment;
  }

  /** i번 역을 입력하는 동안 카메라가 머무는 지점 */
  waitZ(i: number): number {
    const t = readTuning();
    return this.stationZ(i) - t.approach;
  }

  /** 게임 시작 — 0번 역 앞에 세운다 */
  reset(index = 0) {
    this.traveled = this.waitZ(index);
    this.speed = 0;
    this.phase = "waiting";
    this.tween = null;
    this.lastPassed = -1;
  }

  /**
   * 정답 완성. 지금 위치에서 다음 역 대기 지점까지 한 번에 밀어낸다.
   * 도중에 방금 맞힌 역을 지나치면서 랜드마크가 화면 밖으로 빠져나간다.
   */
  depart(fromIndex: number, onArrive?: () => void) {
    const t = readTuning();
    const isLast = fromIndex >= this.stationCount - 1;
    const target = isLast
      ? this.stationZ(fromIndex) + t.approach * 0.8
      : this.waitZ(fromIndex + 1);

    this.tween = {
      from: this.traveled,
      to: target,
      elapsed: 0,
      // 모션을 줄이면 이동 시간도 줄여야 한다. 안 그러면 그냥 느려터진 게임이 된다.
      duration: t.departDuration * (0.35 + 0.65 * t.motionScale),
    };
    this.phase = "departing";
    this.onArrive = onArrive ?? null;
  }

  update(dt: number, currentIndex: number) {
    const t = readTuning();
    const before = this.traveled;

    if (this.tween) {
      this.tween.elapsed += dt;
      const p = Math.min(1, this.tween.elapsed / this.tween.duration);
      const eased = launchEase(p, t.launchRatio);
      this.traveled = this.tween.from + (this.tween.to - this.tween.from) * eased;

      if (p >= 1) {
        this.traveled = this.tween.to;
        this.tween = null;
        this.phase = "arrived";
        this.onArrive?.();
        this.onArrive = null;
        this.phase = "waiting";
      }
    } else if (this.phase === "waiting") {
      // 역 코앞까지만 밀린다. 타이핑을 끝내기 전에 역에 도착하면 리듬이 깨진다.
      const limit = this.stationZ(currentIndex) - t.approach * 0.35;
      this.traveled = Math.min(limit, this.traveled + t.driftSpeed * t.motionScale * dt);
    }

    this.speed = dt > 0 ? (this.traveled - before) / dt : 0;

    // 역을 지나친 순간을 잡아 둔다 (역명 플래시 타이밍)
    for (let i = currentIndex; i >= 0 && i > this.lastPassed; i--) {
      if (before < this.stationZ(i) && this.traveled >= this.stationZ(i)) {
        this.lastPassed = i;
        break;
      }
    }
  }

  /** 0 = 정지, 1 = 최고속. 속도선/블러 강도 */
  get intensity(): number {
    const t = readTuning();
    const max = t.segment / Math.max(0.1, t.departDuration);
    return Math.min(1, Math.abs(this.speed) / max);
  }
}

/**
 * 출발 이징. 앞쪽 `launch` 구간에서 확 튀어나가고 나머지는 길게 감속한다.
 * 표준 easeInOut 은 너무 얌전해서 "슉" 이 안 난다.
 */
export function launchEase(p: number, launch: number): number {
  const l = Math.min(0.49, Math.max(0.01, launch));
  if (p < l) {
    // 가속: 짧고 급하게
    const q = p / l;
    return l * q * q;
  }
  // 감속: easeOutQuart 로 길게 끌어서 정차감을 만든다
  const q = (p - l) / (1 - l);
  return l + (1 - l) * (1 - Math.pow(1 - q, 4));
}
