/**
 * 구간 잘라내기.
 *
 * 43개역짜리 District 를 전부 치라고 하면 대부분 중간에 닫는다. 반대로 "내가 매일
 * 타는 다섯 역"은 3분이면 끝나고 한 번 더 하게 된다. 그래서 구간 선택은 편의 기능이
 * 아니라 리텐션 기능이다.
 *
 * 잘라낸 결과도 그냥 Line 이다. 이 게임의 나머지 전부(MapView·StationBar·Hud·
 * ResultScreen)가 Line 하나만 받으므로, 구간을 "짧은 노선"으로 만들어 넘기면
 * 아무것도 고칠 게 없다.
 */

import type { Line } from "./types";

/**
 * from → to 구간만 남긴 노선. 역순(to 가 앞)이면 뒤집어서 실제 진행 방향으로 만든다.
 * 두 인덱스가 같으면 역이 하나뿐이라 게임이 성립하지 않으므로 전 구간을 돌려준다.
 */
export function sliceLine(line: Line, fromIndex: number, toIndex: number): Line {
  const last = line.stations.length - 1;
  const from = clamp(fromIndex, 0, last);
  const to = clamp(toIndex, 0, last);

  if (from === to) return line;
  if (from === 0 && to === last) return line;

  const reversed = from > to;
  const [lo, hi] = reversed ? [to, from] : [from, to];
  const stations = line.stations.slice(lo, hi + 1);
  if (reversed) stations.reverse();

  return {
    ...line,
    stations,
    stationCount: stations.length,
    // 전 구간이 아니면 순환이라는 말도 성립하지 않는다
    isCircular: false,
    segment: {
      from: stations[0].name,
      to: stations[stations.length - 1].name,
    },
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
