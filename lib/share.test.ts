import { describe, expect, it } from "vitest";
import { encodeShareStats, formatSeconds, parseShareStats, shareHref } from "./share";

describe("공유 URL", () => {
  it("전 구간 기록을 왕복 변환한다", () => {
    const stats = { seconds: 167, wpm: 68, accuracy: 96 };
    expect(encodeShareStats(stats)).toBe("167-68-96");
    expect(parseShareStats("167-68-96")).toEqual(stats);
  });

  it("구간 인덱스를 왕복 변환한다", () => {
    const stats = { seconds: 90, wpm: 71, accuracy: 100, from: 9, to: 15 };
    expect(encodeShareStats(stats)).toBe("90-71-100-9-15");
    expect(parseShareStats("90-71-100-9-15")).toEqual(stats);
  });

  it("역순 구간도 그대로 보존한다", () => {
    expect(parseShareStats(encodeShareStats({ seconds: 40, wpm: 50, accuracy: 90, from: 15, to: 9 })))
      .toEqual({ seconds: 40, wpm: 50, accuracy: 90, from: 15, to: 9 });
  });

  it("반올림해서 정수만 싣는다", () => {
    expect(encodeShareStats({ seconds: 166.7, wpm: 67.4, accuracy: 95.6 })).toBe("167-67-96");
  });

  it("망가진 링크는 null 이다", () => {
    for (const bad of [
      "",
      "167-68",
      "167-68-96-9",
      "167-68-96-9-15-3",
      "abc-68-96",
      "167--96",
      "-167-68-96",
      "167-68-101", // 정확도 100 초과
      "999999-68-96", // 24시간 초과
      "167-9999-96", // 사람이 낼 수 없는 타수
      "167-68-96-4-4", // 출발 = 도착
    ]) {
      expect(parseShareStats(bad), bad).toBeNull();
    }
  });

  it("음수는 0 으로 눌러 담는다", () => {
    expect(encodeShareStats({ seconds: -5, wpm: -1, accuracy: -20 })).toBe("0-0-0");
  });

  it("href 를 만든다", () => {
    expect(shareHref("victoria", { seconds: 167, wpm: 68, accuracy: 96 })).toBe(
      "/share/victoria/167-68-96",
    );
  });

  it("시간 표기는 mm:ss", () => {
    expect(formatSeconds(0)).toBe("0:00");
    expect(formatSeconds(9)).toBe("0:09");
    expect(formatSeconds(167)).toBe("2:47");
    expect(formatSeconds(600)).toBe("10:00");
  });
});
