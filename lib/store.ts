/**
 * 게임 상태. 여기 있는 값은 "역이 바뀔 때"만 변한다 —
 * 키 입력마다 바뀌는 값(입력 문자열, 카메라 위치)은 절대 여기 넣지 말 것.
 * 넣는 순간 키 입력마다 전체 리렌더가 돌고 타이핑 게임으로서 끝난다.
 */

import { create } from "zustand";
import type { Line, Station } from "./types";
import { Motion } from "./motion";

export type GameMode = "journey" | "blind";
export type GamePhase = "ready" | "playing" | "finished";

export interface StationRecord {
  stationId: string;
  /** 이 역을 치는 데 걸린 시간 (ms) */
  ms: number;
  /** 이 역에서 낸 오타 수 */
  errors: number;
}

interface GameState {
  line: Line | null;
  mode: GameMode;
  phase: GamePhase;
  /** 지금 입력해야 할 역의 인덱스 */
  index: number;

  startedAt: number;
  finishedAt: number;
  stationStartedAt: number;

  keystrokes: number;
  errors: number;
  /** 현재 역에서 낸 오타 — 틀린 키를 연타해도 한 번만 센다 */
  stationErrors: number;
  records: StationRecord[];

  /** 오타 없이 연속으로 통과한 역 수 — 한 역이라도 틀리면 0 으로 돌아간다 */
  streak: number;
  bestStreak: number;

  /** 역 도착 순간 화면에 띄울 역 (0.9초 후 사라짐) */
  flash: Station | null;

  /**
   * 종점 입력은 끝났고 열차만 아직 들어오는 중.
   * 이 사이(0.5초 남짓)에 같은 역을 또 치면 기록이 두 번 쌓이는데, 종점에서는
   * index 가 더 이상 늘지 않아 입력창의 역도 그대로라 실제로 일어난다.
   */
  finishing: boolean;

  motion: Motion;

  start(line: Line, mode: GameMode): void;
  /** 정답 완성 → 열차 출발 */
  advance(): void;
  /** 키 입력 집계. count 는 한 번에 들어온 글자 수 (붙여넣기·IME 조합) */
  registerKey(correct: boolean, count?: number): void;
  clearFlash(): void;
  reset(): void;
}

export const useGame = create<GameState>((set, get) => ({
  line: null,
  mode: "journey",
  phase: "ready",
  index: 0,
  startedAt: 0,
  finishedAt: 0,
  stationStartedAt: 0,
  keystrokes: 0,
  errors: 0,
  stationErrors: 0,
  records: [],
  streak: 0,
  bestStreak: 0,
  flash: null,
  finishing: false,
  motion: new Motion(0),

  start(line, mode) {
    const motion = new Motion(line.stations.length);
    motion.reset(0);
    const now = performance.now();
    set({
      line,
      mode,
      motion,
      phase: "playing",
      index: 0,
      startedAt: now,
      finishedAt: 0,
      stationStartedAt: now,
      keystrokes: 0,
      errors: 0,
      stationErrors: 0,
      records: [],
      streak: 0,
      bestStreak: 0,
      flash: null,
      finishing: false,
    });
  },

  advance() {
    const s = get();
    if (s.phase !== "playing" || s.finishing || !s.line) return;

    const now = performance.now();
    const station = s.line.stations[s.index];
    const record: StationRecord = {
      stationId: station.id,
      ms: now - s.stationStartedAt,
      errors: s.stationErrors,
    };

    const isLast = s.index >= s.line.stations.length - 1;

    s.motion.depart(s.index, () => {
      // 열차가 실제로 도착한 뒤에 역명을 띄운다 — 먼저 띄우면 리듬이 어긋난다
      set({ flash: station });
      if (isLast) set({ phase: "finished", finishedAt: performance.now() });
    });

    const clean = s.stationErrors === 0;
    const streak = clean ? s.streak + 1 : 0;

    set({
      records: [...s.records, record],
      index: isLast ? s.index : s.index + 1,
      stationStartedAt: now,
      stationErrors: 0,
      finishing: isLast,
      streak,
      bestStreak: Math.max(s.bestStreak, streak),
    });
  },

  registerKey(correct, count = 1) {
    const s = get();
    // 종점 입력이 끝난 뒤의 키는 아무것도 진행시키지 못한다. 그런 키를 타수에
    // 넣으면 열차가 들어오는 동안 아무 키나 눌러 WPM 을 올릴 수 있다.
    if (s.phase !== "playing" || s.finishing) return;
    if (correct) {
      set({ keystrokes: s.keystrokes + count });
    } else {
      // 글자는 들어온 만큼 세되, 실수는 한 번으로 본다 —
      // 틀린 상태에서 연타했다고 정확도를 두 번 깎으면 억울하다.
      set({
        keystrokes: s.keystrokes + count,
        errors: s.errors + 1,
        stationErrors: s.stationErrors + 1,
      });
    }
  },

  clearFlash() {
    set({ flash: null });
  },

  reset() {
    set({ phase: "ready", index: 0, records: [], flash: null, finishing: false });
  },
}));

/* --------------------------------------------------------------- 통계 계산 */

/** 표준 WPM = (타수 / 5) / 분. 캐주얼 타이핑 게임의 관행을 따른다. */
export function wpm(keystrokes: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.round(keystrokes / 5 / (elapsedMs / 60000));
}

export function accuracy(keystrokes: number, errors: number): number {
  if (keystrokes === 0) return 100;
  return Math.max(0, Math.round(((keystrokes - errors) / keystrokes) * 100));
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
