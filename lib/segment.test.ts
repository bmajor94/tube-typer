import { describe, expect, it } from "vitest";
import { getLine } from "./lines";
import { sliceLine } from "./segment";

const victoria = getLine("victoria")!;
const names = (line: { stations: { name: string }[] }) => line.stations.map((s) => s.name);

describe("sliceLine", () => {
  it("전 구간을 지정하면 원본을 그대로 돌려준다", () => {
    const full = sliceLine(victoria, 0, victoria.stations.length - 1);
    expect(full).toBe(victoria);
    expect(full.segment).toBeUndefined();
  });

  it("가운데 구간만 남긴다", () => {
    const seg = sliceLine(victoria, 2, 5);
    expect(seg.stations).toHaveLength(4);
    expect(names(seg)).toEqual(names(victoria).slice(2, 6));
    expect(seg.stationCount).toBe(4);
    expect(seg.segment).toEqual({
      from: victoria.stations[2].name,
      to: victoria.stations[5].name,
    });
  });

  it("역순으로 고르면 진행 방향을 뒤집는다", () => {
    const seg = sliceLine(victoria, 5, 2);
    expect(names(seg)).toEqual(names(victoria).slice(2, 6).reverse());
    expect(seg.segment?.from).toBe(victoria.stations[5].name);
  });

  it("같은 역을 두 번 고르면 게임이 성립하지 않으므로 전 구간을 준다", () => {
    expect(sliceLine(victoria, 4, 4)).toBe(victoria);
  });

  it("범위를 벗어난 인덱스는 종점으로 잘린다", () => {
    const seg = sliceLine(victoria, -3, 2);
    expect(names(seg)).toEqual(names(victoria).slice(0, 3));
  });

  it("구간은 순환이 아니다", () => {
    const circle = getLine("circle")!;
    expect(circle.isCircular).toBe(true);
    expect(sliceLine(circle, 3, 9).isCircular).toBe(false);
  });

  it("노선 색·이름은 그대로 물려받는다", () => {
    const seg = sliceLine(victoria, 1, 4);
    expect(seg.id).toBe(victoria.id);
    expect(seg.color).toBe(victoria.color);
    expect(seg.displayName).toBe(victoria.displayName);
  });
});
