import { describe, expect, it, vi } from "vitest";
import {
  EMPTY,
  loadRecords,
  masteryCount,
  mergeRun,
  parseRecords,
  saveRun,
  type Records,
  type RunResult,
} from "./records";

function run(overrides: Partial<RunResult> = {}): RunResult {
  return {
    lineId: "jubilee",
    mode: "journey",
    isFullLine: true,
    wpm: 60,
    timeMs: 60_000,
    accuracy: 95,
    ...overrides,
  };
}

describe("parseRecords", () => {
  it("null 은 EMPTY", () => {
    expect(parseRecords(null)).toEqual(EMPTY);
  });

  it("깨진 JSON 은 EMPTY", () => {
    expect(parseRecords("{not json")).toEqual(EMPTY);
  });

  it("버전이 다르면 EMPTY", () => {
    expect(parseRecords(JSON.stringify({ v: 2, lines: {}, daily: {} }))).toEqual(EMPTY);
  });

  it("lines/daily 가 null 이면 EMPTY", () => {
    expect(parseRecords('{"v":1,"lines":null,"daily":null}')).toEqual(EMPTY);
  });

  it("lines/daily 가 배열이면 EMPTY", () => {
    expect(parseRecords(JSON.stringify({ v: 1, lines: [], daily: {} }))).toEqual(EMPTY);
    expect(parseRecords(JSON.stringify({ v: 1, lines: {}, daily: [] }))).toEqual(EMPTY);
  });
});

describe("mergeRun", () => {
  it("첫 런은 쓰는 모든 값에서 PB", () => {
    const { next, isPB } = mergeRun(EMPTY, run());
    expect(isPB).toEqual({ wpm: true, time: true, accuracy: true, any: true });
    expect(next.lines.jubilee).toEqual({
      bestWpm: 60,
      bestTimeMs: 60_000,
      bestAccuracy: 95,
      completedFull: true,
      runs: 1,
    });
  });

  it("최고 wpm·accuracy, 최저 time 을 유지한다", () => {
    const after1 = mergeRun(EMPTY, run()).next;
    const { next, isPB } = mergeRun(after1, run({ wpm: 50, timeMs: 70_000, accuracy: 99 }));
    expect(next.lines.jubilee.bestWpm).toBe(60);
    expect(next.lines.jubilee.bestTimeMs).toBe(60_000);
    expect(next.lines.jubilee.bestAccuracy).toBe(99);
    expect(isPB.wpm).toBe(false);
    expect(isPB.time).toBe(false);
    expect(isPB.accuracy).toBe(true);
    expect(next.lines.jubilee.runs).toBe(2);
  });

  it("구간 런은 bestTimeMs/completedFull 을 건드리지 않는다", () => {
    const after1 = mergeRun(EMPTY, run()).next;
    const { next, isPB } = mergeRun(
      after1,
      run({ isFullLine: false, timeMs: 1000, wpm: 200 }),
    );
    expect(next.lines.jubilee.bestTimeMs).toBe(60_000);
    expect(next.lines.jubilee.completedFull).toBe(true);
    expect(isPB.time).toBe(false);
    expect(isPB.wpm).toBe(true);
  });

  it("blind 런은 bestTimeMs/completedFull 을 건드리지 않는다", () => {
    const { next, isPB } = mergeRun(EMPTY, run({ mode: "blind" }));
    expect(next.lines.jubilee.bestTimeMs).toBeNull();
    expect(next.lines.jubilee.completedFull).toBe(false);
    expect(isPB.time).toBe(false);
  });

  it("daily 를 기록한다", () => {
    const { next } = mergeRun(EMPTY, run({ dailyDate: "2026-01-01" }));
    expect(next.daily["2026-01-01"]).toEqual({
      date: "2026-01-01",
      lineId: "jubilee",
      wpm: 60,
      timeMs: 60_000,
      accuracy: 95,
    });
  });

  it("daily 재도전이 더 나쁘면 기존 기록을 유지한다", () => {
    const after1 = mergeRun(EMPTY, run({ dailyDate: "2026-01-01", timeMs: 50_000, wpm: 70 })).next;
    const { next } = mergeRun(
      after1,
      run({ dailyDate: "2026-01-01", timeMs: 60_000, wpm: 50 }),
    );
    expect(next.daily["2026-01-01"]).toEqual({
      date: "2026-01-01",
      lineId: "jubilee",
      wpm: 70,
      timeMs: 50_000,
      accuracy: 95,
    });
  });

  it("daily 재도전이 더 나으면 기록을 갱신한다", () => {
    const after1 = mergeRun(EMPTY, run({ dailyDate: "2026-01-01", timeMs: 60_000, wpm: 50 })).next;
    const { next } = mergeRun(
      after1,
      run({ dailyDate: "2026-01-01", timeMs: 50_000, wpm: 70 }),
    );
    expect(next.daily["2026-01-01"]).toEqual({
      date: "2026-01-01",
      lineId: "jubilee",
      wpm: 70,
      timeMs: 50_000,
      accuracy: 95,
    });
  });

  it("daily 는 최근 60개만 남긴다", () => {
    let records: Records = EMPTY;
    for (let i = 0; i < 65; i++) {
      records = mergeRun(records, run({ dailyDate: `d${String(i).padStart(3, "0")}` })).next;
    }
    const dates = Object.keys(records.daily);
    expect(dates).toHaveLength(60);
    expect(dates).not.toContain("d000");
    expect(dates).toContain("d064");
  });
});

describe("masteryCount", () => {
  it("completedFull 인 노선만 센다", () => {
    const r: Records = {
      v: 1,
      daily: {},
      lines: {
        a: { bestWpm: 1, bestTimeMs: 1, bestAccuracy: 1, completedFull: true, runs: 1 },
        b: { bestWpm: 1, bestTimeMs: null, bestAccuracy: 1, completedFull: false, runs: 1 },
        c: { bestWpm: 1, bestTimeMs: 1, bestAccuracy: 1, completedFull: true, runs: 1 },
      },
    };
    expect(masteryCount(r)).toBe(2);
  });
});

describe("loadRecords (IO)", () => {
  it("window 가 없으면 EMPTY (SSR)", () => {
    expect(loadRecords()).toEqual(EMPTY);
  });

  it("스텁 localStorage 를 읽는다", () => {
    const store = new Map<string, string>();
    store.set(
      "tube-typer:records:v1",
      JSON.stringify({ v: 1, lines: { jubilee: { bestWpm: 42 } }, daily: {} }),
    );
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    });

    expect(loadRecords().lines.jubilee.bestWpm).toBe(42);

    const flags = saveRun(run({ lineId: "victoria" }));
    expect(flags.any).toBe(true);
    expect(loadRecords().lines.victoria.bestWpm).toBe(60);

    vi.unstubAllGlobals();
  });
});
