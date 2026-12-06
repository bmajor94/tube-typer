/**
 * 로컬 개인 기록.
 *
 * 저장은 한 키, 한 JSON 블롭으로 ("tube-typer:records:v1"). 노선 11개를 각자
 * 다른 키로 쪼개 봐야 얻는 게 없고, 블롭 하나면 파싱 실패를 한 곳에서만 막으면 된다.
 *
 * 순수 코어(mergeRun/parseRecords)와 얇은 IO(loadRecords/saveRun)를 분리한 이유는
 * vitest 가 environment: "node" 라 localStorage 가 없기 때문이다 — 코어는 그 환경에서도
 * 그냥 테스트할 수 있어야 한다.
 */

export interface LinePB {
  bestWpm: number;
  bestTimeMs: number | null;
  bestAccuracy: number;
  completedFull: boolean;
  runs: number;
}

export interface DailyDone {
  date: string;
  lineId: string;
  wpm: number;
  timeMs: number;
  accuracy: number;
}

export interface Records {
  v: 1;
  lines: Record<string, LinePB>;
  daily: Record<string, DailyDone>;
}

export interface RunResult {
  lineId: string;
  mode: "journey" | "blind";
  /** line.segment == null — 전 구간을 달렸는가 */
  isFullLine: boolean;
  wpm: number;
  timeMs: number;
  accuracy: number;
  dailyDate?: string;
}

export interface PBFlags {
  wpm: boolean;
  time: boolean;
  accuracy: boolean;
  any: boolean;
}

export const EMPTY: Records = { v: 1, lines: {}, daily: {} };

const STORAGE_KEY = "tube-typer:records:v1";
/** daily 블롭이 몇 년씩 쌓이지 않도록 최근 60일만 남긴다 */
const DAILY_KEEP = 60;

/**
 * bestTimeMs 는 전 구간 journey 완주에서만 쓴다 — 구간/blind 기록은 비교 대상이
 * 아니라서, 4역짜리 구간 시간이 PB 로 뜨면 그 뱃지는 의미를 잃는다.
 * bestWpm/bestAccuracy 는 어떤 런이든 받는다.
 */
function isTimeEligible(run: RunResult): boolean {
  return run.isFullLine && run.mode === "journey";
}

export function mergeRun(prev: Records, run: RunResult): { next: Records; isPB: PBFlags } {
  const existing = prev.lines[run.lineId];
  const first = existing === undefined;

  const wpmPB = first || run.wpm > existing.bestWpm;
  const accuracyPB = first || run.accuracy > existing.bestAccuracy;
  const timeEligible = isTimeEligible(run);
  const timePB =
    timeEligible && (existing?.bestTimeMs == null || run.timeMs < existing.bestTimeMs);

  const nextLine: LinePB = {
    bestWpm: Math.max(existing?.bestWpm ?? 0, run.wpm),
    bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, run.accuracy),
    bestTimeMs: timeEligible
      ? Math.min(existing?.bestTimeMs ?? Infinity, run.timeMs)
      : existing?.bestTimeMs ?? null,
    completedFull: (existing?.completedFull ?? false) || timeEligible,
    runs: (existing?.runs ?? 0) + 1,
  };

  let daily = prev.daily;
  if (run.dailyDate) {
    const existingDaily = daily[run.dailyDate];
    const dailyBetter =
      !existingDaily ||
      run.timeMs < existingDaily.timeMs ||
      (run.timeMs === existingDaily.timeMs && run.wpm > existingDaily.wpm);
    if (dailyBetter) {
      daily = pruneDaily({
        ...daily,
        [run.dailyDate]: {
          date: run.dailyDate,
          lineId: run.lineId,
          wpm: run.wpm,
          timeMs: run.timeMs,
          accuracy: run.accuracy,
        },
      });
    }
  }

  const next: Records = {
    v: 1,
    lines: { ...prev.lines, [run.lineId]: nextLine },
    daily,
  };

  const isPB: PBFlags = {
    wpm: wpmPB,
    time: timePB,
    accuracy: accuracyPB,
    any: wpmPB || accuracyPB || timePB,
  };

  return { next, isPB };
}

function pruneDaily(daily: Records["daily"]): Records["daily"] {
  const dates = Object.keys(daily).sort();
  if (dates.length <= DAILY_KEEP) return daily;
  const drop = dates.slice(0, dates.length - DAILY_KEEP);
  const next = { ...daily };
  for (const d of drop) delete next[d];
  return next;
}

/** 저장된 원문을 믹스. null/깨진 JSON/다른 스키마 버전 → 조용히 EMPTY */
export function parseRecords(raw: string | null): Records {
  if (!raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw);
    if (
      parsed?.v !== 1 ||
      typeof parsed.lines !== "object" ||
      parsed.lines === null ||
      Array.isArray(parsed.lines) ||
      typeof parsed.daily !== "object" ||
      parsed.daily === null ||
      Array.isArray(parsed.daily)
    ) {
      return EMPTY;
    }
    return parsed as Records;
  } catch {
    return EMPTY;
  }
}

export function loadRecords(): Records {
  if (typeof window === "undefined") return EMPTY;
  try {
    return parseRecords(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return EMPTY;
  }
}

/** load → merge → write. 쿼터 초과·사파리 프라이빗 모드로 실패해도 결과 화면은 멈추지 않는다 */
export function saveRun(run: RunResult): PBFlags {
  const prev = loadRecords();
  const { next, isPB } = mergeRun(prev, run);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* 저장 실패는 게임에 영향 없다 */
    }
  }
  return isPB;
}

export function masteryCount(r: Records): number {
  return Object.values(r.lines).filter((l) => l.completedFull).length;
}
