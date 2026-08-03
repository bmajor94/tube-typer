/**
 * 지도 위 열차 위치 계산.
 *
 * Motion 은 "몇 번째 역을 지났는가"를 추상 단위(traveled)로만 안다.
 * 여기서 그걸 실제 위경도로 옮긴다. 두 관심사를 분리해 두면 나중에 파리·뉴욕을
 * 붙일 때 Motion 은 손대지 않아도 된다.
 */

import type { Line, Station } from "./types";
import type { Tuning } from "./tuning";

export type LngLat = [number, number];

export function toLngLat(station: Station): LngLat {
  return [station.lon, station.lat];
}

export function routeCoordinates(line: Line): LngLat[] {
  return line.stations.map(toLngLat);
}

/**
 * traveled → 역 인덱스(소수). 정수면 그 역에 정확히 서 있다는 뜻.
 *
 * Motion 의 대기 지점(waitZ)이 곧 그 역 위라서 approach 만큼 더해 보정한다.
 * 이렇게 해야 "이름을 치는 동안 열차는 그 역에 서 있고, 맞히면 다음 역으로
 * 미끄러진다"가 성립한다.
 */
export function progressAt(traveled: number, t: Tuning, stationCount: number): number {
  const p = (traveled + t.approach) / t.segment - 1;
  return Math.max(0, Math.min(stationCount - 1, p));
}

function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

/** 소수 인덱스 위치의 위경도. 역과 역 사이는 직선 보간. */
export function positionAt(coords: LngLat[], progress: number): LngLat {
  const i = Math.floor(progress);
  const next = Math.min(coords.length - 1, i + 1);
  const k = progress - i;
  const a = coords[Math.min(i, coords.length - 1)];
  const b = coords[next];
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
}

/** 진행 방향 (도, 북쪽 0). 열차 아이콘을 돌리는 데 쓴다. */
export function bearingAt(coords: LngLat[], progress: number): number {
  const i = Math.min(coords.length - 2, Math.max(0, Math.floor(progress)));
  const [lon1, lat1] = coords[i];
  const [lon2, lat2] = coords[i + 1];
  const rad = Math.PI / 180;
  const dLon = (lon2 - lon1) * rad;
  const y = Math.sin(dLon) * Math.cos(lat2 * rad);
  const x =
    Math.cos(lat1 * rad) * Math.sin(lat2 * rad) -
    Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos(dLon);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

/** 노선 전체를 담는 경계 상자 — 시작 화면에서 노선을 한눈에 보여줄 때 쓴다. */
export function routeBounds(coords: LngLat[]): [LngLat, LngLat] {
  let minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
  for (const [lon, lat] of coords) {
    minLon = Math.min(minLon, lon);
    maxLon = Math.max(maxLon, lon);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  }
  return [
    [minLon, minLat],
    [maxLon, maxLat],
  ];
}
