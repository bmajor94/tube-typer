/**
 * 완주 판정. "마지막 역을 쳤는데 결과 화면이 안 뜬다"는 게임을 통째로 무의미하게
 * 만드는 종류의 버그라, 렌더 루프 없이 스토어와 Motion 만으로 재현해 둔다.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { getLine } from "./lines";
import { sliceLine } from "./segment";
import { useGame } from "./store";

const victoria = getLine("victoria")!;

/** 렌더 루프가 하는 일을 그대로: 매 프레임 motion.update */
function runFrames(count = 600, dt = 1 / 60) {
  for (let i = 0; i < count; i++) {
    const { motion, index, phase } = useGame.getState();
    if (phase === "playing" || phase === "finished") motion.update(dt, index);
  }
}

describe("완주까지의 흐름", () => {
  beforeEach(() => {
    useGame.getState().reset();
  });

  it("두 역짜리 구간을 끝내면 finished 가 된다", () => {
    const route = sliceLine(victoria, 14, 15);
    expect(route.stations).toHaveLength(2);

    useGame.getState().start(route, "journey");
    expect(useGame.getState().phase).toBe("playing");

    // 첫 역
    useGame.getState().advance();
    runFrames();
    expect(useGame.getState().index).toBe(1);
    expect(useGame.getState().phase).toBe("playing");

    // 종점
    useGame.getState().advance();
    runFrames();
    expect(useGame.getState().phase).toBe("finished");
    expect(useGame.getState().records).toHaveLength(2);
  });

  it("전 노선도 끝까지 가면 finished 가 된다", () => {
    useGame.getState().start(victoria, "journey");
    for (let i = 0; i < victoria.stations.length; i++) {
      useGame.getState().advance();
      runFrames(60);
    }
    runFrames();
    expect(useGame.getState().phase).toBe("finished");
    expect(useGame.getState().records).toHaveLength(victoria.stations.length);
  });

  it("종점을 두 번 쳐도 기록은 한 번만 쌓인다", () => {
    // 열차가 들어오는 0.5초 사이에 같은 역을 또 치는 상황. 빠른 타자에게는
    // 실제로 일어나고, 막지 않으면 기록과 타수가 부풀려진다.
    const route = sliceLine(victoria, 14, 15);
    useGame.getState().start(route, "journey");
    useGame.getState().advance();
    runFrames();

    useGame.getState().advance(); // 종점 입력
    useGame.getState().advance(); // 도착 전에 한 번 더
    useGame.getState().advance();
    runFrames();

    expect(useGame.getState().records).toHaveLength(2);
    expect(useGame.getState().phase).toBe("finished");
  });

  it("종점 입력 뒤의 키는 타수에 들어가지 않는다", () => {
    const route = sliceLine(victoria, 14, 15);
    useGame.getState().start(route, "journey");
    useGame.getState().registerKey(true, 9); // stockwell
    useGame.getState().advance();
    runFrames();
    useGame.getState().registerKey(true, 7); // brixton
    useGame.getState().advance();

    const keystrokes = useGame.getState().keystrokes;
    useGame.getState().registerKey(true, 7); // 도착 대기 중 연타
    expect(useGame.getState().keystrokes).toBe(keystrokes);
  });

  it("finished 이후의 advance 는 기록을 더 쌓지 않는다", () => {
    const route = sliceLine(victoria, 14, 15);
    useGame.getState().start(route, "journey");
    useGame.getState().advance();
    runFrames();
    useGame.getState().advance();
    runFrames();

    const before = useGame.getState().records.length;
    useGame.getState().advance();
    expect(useGame.getState().records).toHaveLength(before);
  });
});

describe("무오타 연속 스트릭", () => {
  beforeEach(() => {
    useGame.getState().reset();
  });

  it("오타 없이 통과하면 streak 가 늘어난다", () => {
    useGame.getState().start(victoria, "journey");
    useGame.getState().advance();
    runFrames();
    useGame.getState().advance();
    runFrames();
    expect(useGame.getState().streak).toBe(2);
    expect(useGame.getState().bestStreak).toBe(2);
  });

  it("오타가 있던 역은 streak 를 0 으로 되돌린다", () => {
    useGame.getState().start(victoria, "journey");
    useGame.getState().advance();
    runFrames();
    useGame.getState().registerKey(false, 1);
    useGame.getState().advance();
    runFrames();
    expect(useGame.getState().streak).toBe(0);
    expect(useGame.getState().bestStreak).toBe(1);
  });

  it("bestStreak 는 streak 가 끊겨도 유지된다", () => {
    useGame.getState().start(victoria, "journey");
    useGame.getState().advance();
    runFrames();
    useGame.getState().advance();
    runFrames();
    useGame.getState().registerKey(false, 1);
    useGame.getState().advance();
    runFrames();
    expect(useGame.getState().streak).toBe(0);
    expect(useGame.getState().bestStreak).toBe(2);
  });

  it("start() 가 streak·bestStreak 를 초기화한다", () => {
    useGame.getState().start(victoria, "journey");
    useGame.getState().advance();
    runFrames();
    expect(useGame.getState().streak).toBe(1);

    useGame.getState().start(victoria, "journey");
    expect(useGame.getState().streak).toBe(0);
    expect(useGame.getState().bestStreak).toBe(0);
  });
});
