import { describe, expect, it } from "vitest";
import { pickDaily, todayUTC } from "./daily";

const LINES = [
  { id: "jubilee", stationCount: 27 },
  { id: "victoria", stationCount: 16 },
  { id: "central", stationCount: 49 },
  { id: "piccadilly", stationCount: 53 },
  { id: "northern", stationCount: 50 },
  { id: "bakerloo", stationCount: 25 },
  { id: "circle", stationCount: 36 },
  { id: "district", stationCount: 60 },
  { id: "hammersmith-city", stationCount: 29 },
  { id: "metropolitan", stationCount: 34 },
  { id: "elizabeth", stationCount: 41 },
];

describe("todayUTC", () => {
  it("UTC 기준으로 날짜를 고정한다", () => {
    // 로컬 타임존이 어디든 UTC 날짜는 이것 — 23:30 UTC 근처라 로컬이 다음날일 수도 있다
    const d = new Date("2026-03-04T23:30:00Z");
    expect(todayUTC(d)).toBe("2026-03-04");
  });
});

describe("pickDaily", () => {
  it("같은 날짜는 항상 같은 결과", () => {
    const a = pickDaily("2026-03-04", LINES);
    const b = pickDaily("2026-03-04", LINES);
    expect(a).toEqual(b);
  });

  it("30일 연속 모두 유효한 범위 안", () => {
    for (let i = 0; i < 30; i++) {
      const date = `2026-03-${String(i + 1).padStart(2, "0")}`;
      const d = pickDaily(date, LINES);
      const line = LINES.find((l) => l.id === d.lineId)!;
      expect(line).toBeDefined();
      expect(d.stops).toBeGreaterThanOrEqual(8);
      expect(d.stops).toBeLessThanOrEqual(10);
      expect(d.from).not.toBe(d.to);
      expect(d.from).toBeLessThan(line.stationCount);
      expect(d.to).toBeLessThan(line.stationCount);
      expect(d.from).toBeGreaterThanOrEqual(0);
      expect(d.to).toBeGreaterThanOrEqual(0);
    }
  });

  it("365일에 걸쳐 11개 노선을 모두 건드린다", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 365; i++) {
      const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      seen.add(pickDaily(date, LINES).lineId);
    }
    for (const line of LINES) expect(seen).toContain(line.id);
  });

  it("역이 8개보다 적은 노선은 전 구간으로 내려간다", () => {
    const short = [{ id: "mini", stationCount: 5 }];
    const d = pickDaily("2026-03-04", short);
    expect(d).toEqual({ date: "2026-03-04", lineId: "mini", from: 0, to: 4, stops: 5 });
  });
});
