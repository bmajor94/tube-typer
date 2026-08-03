/**
 * 사용자 사운드 설정.
 *
 * 개발용 튜닝 패널(lib/tuning.ts)과 일부러 분리했다. 그건 우리가 숫자를 맞추는
 * 도구고, 이건 유저가 매번 만지는 기능이다. 한 스토어에 섞으면 나중에 튜닝 패널을
 * 프로덕션에서 걷어낼 때 유저 설정까지 딸려 나간다.
 */

import { create } from "zustand";
import { setSoundEnabled, setSwitch, setVolume, SWITCHES } from "./sound";

export interface SoundSettings {
  enabled: boolean;
  /** 0~1 */
  volume: number;
  /** SWITCHES 의 id */
  switchId: string;
}

export const DEFAULT_SOUND: SoundSettings = {
  enabled: true,
  volume: 0.7,
  switchId: "tactile",
};

interface SoundStore extends SoundSettings {
  setEnabled(value: boolean): void;
  setVolume(value: number): void;
  setSwitchId(id: string): void;
}

const STORAGE_KEY = "tube-typer:sound";

function save(s: SoundSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* 사파리 프라이빗 모드 등 — 저장 실패는 게임에 영향 없다 */
  }
}

function snapshot(s: SoundStore): SoundSettings {
  return { enabled: s.enabled, volume: s.volume, switchId: s.switchId };
}

export const useSoundSettings = create<SoundStore>((set, get) => ({
  ...DEFAULT_SOUND,

  setEnabled(value) {
    setSoundEnabled(value);
    set({ enabled: value });
    save(snapshot(get()));
  },

  setVolume(value) {
    const v = Math.max(0, Math.min(1, value));
    setVolume(v);
    set({ volume: v });
    save(snapshot(get()));
  },

  setSwitchId(id) {
    if (!SWITCHES.some((s) => s.id === id)) return;
    setSwitch(id);
    set({ switchId: id });
    save(snapshot(get()));
  },
}));

/** 클라이언트에서 한 번만 호출 — 저장값을 오디오 엔진까지 반영한다 */
export function hydrateSoundSettings() {
  if (typeof window === "undefined") return;
  let saved: Partial<SoundSettings> = {};
  try {
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    saved = {};
  }
  const merged = { ...DEFAULT_SOUND, ...saved };

  setSoundEnabled(merged.enabled);
  setVolume(merged.volume);
  setSwitch(merged.switchId);
  useSoundSettings.setState(merged);
}
