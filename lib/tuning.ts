/**
 * 손맛 파라미터.
 *
 * 이 게임에서 제일 오래 걸리는 작업은 코드가 아니라 "숫자 맞추기"다.
 * 그래서 값을 전부 여기 모아 두고 개발용 패널(` 키)에서 실시간으로 민다.
 * 확정되면 DEFAULT_TUNING 에 그대로 박으면 된다.
 */

import { create } from "zustand";

export interface Tuning {
  /** 지도 줌. 소수도 된다 — 클수록 확대 */
  zoom: number;
  /** 역 사이 거리 (추상 단위. 지도상 실제 거리와는 무관하다) */
  segment: number;
  /** 역 앞 정차 대기 지점 — 이만큼 남기고 선다 */
  approach: number;
  /** 타이핑 중 서서히 밀리는 속도 (단위/초) */
  driftSpeed: number;
  /** 정답 완성 후 다음 역까지 걸리는 시간 (초). 이게 "슉"의 길이다 */
  departDuration: number;
  /** 출발 가속 구간 비율 (0~0.5). 작을수록 튕겨나가는 느낌 */
  launchRatio: number;
  /** 전체 모션 강도. 0 = 멀미 방지 모드 */
  motionScale: number;
  /** 종이 질감 그레인 */
  grain: number;
}

export const DEFAULT_TUNING: Tuning = {
  zoom: 13.9,
  segment: 260,
  approach: 62,
  driftSpeed: 2.4,
  departDuration: 0.78,
  launchRatio: 0.22,
  motionScale: 1,
  grain: 0.05,
};

interface TuningStore extends Tuning {
  panelOpen: boolean;
  set<K extends keyof Tuning>(key: K, value: Tuning[K]): void;
  reset(): void;
  togglePanel(): void;
}

const STORAGE_KEY = "tube-typer:tuning";

function loadSaved(): Partial<Tuning> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function save(tuning: Tuning) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tuning));
  } catch {
    /* 사파리 프라이빗 모드 등 — 튜닝 저장 실패는 게임에 영향 없다 */
  }
}

/** 스토어에서 튜닝 값만 뽑아낸다 (액션·UI 상태 제외) */
export function tuningOnly(state: Tuning): Tuning {
  const out = {} as Tuning;
  for (const key of Object.keys(DEFAULT_TUNING) as (keyof Tuning)[]) {
    (out[key] as Tuning[keyof Tuning]) = state[key];
  }
  return out;
}

export const useTuning = create<TuningStore>((setState, getState) => ({
  ...DEFAULT_TUNING,
  panelOpen: false,

  set(key, value) {
    setState({ [key]: value } as Partial<TuningStore>);
    save(tuningOnly(getState()));
  },

  reset() {
    setState({ ...DEFAULT_TUNING });
    save(DEFAULT_TUNING);
  },

  togglePanel() {
    setState({ panelOpen: !getState().panelOpen });
  },
}));

/** 클라이언트에서 한 번만 호출 — 저장된 값을 덮어씌운다 */
export function hydrateTuning() {
  const saved = loadSaved();
  if (Object.keys(saved).length > 0) useTuning.setState(saved);
}

/** 현재 튜닝 값을 리렌더 없이 읽는다 (렌더 루프용) */
export function readTuning(): Tuning {
  return useTuning.getState();
}
