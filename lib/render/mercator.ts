/**
 * 웹 메르카토르 투영.
 *
 * 지도 라이브러리를 쓰지 않는 이유:
 *   - 우리가 지도에서 필요한 건 "배경 그림 + 좌표 → 화면 좌표" 뿐이다.
 *     그 대가로 800KB 짜리 WebGL 엔진과 워커를 끌고 다닐 이유가 없다.
 *   - 타일을 우리 캔버스에 직접 그리면 팔레트로 물들일 수 있다.
 *     지도가 우리 색이 되는 것과 남의 색인 것은 인상이 완전히 다르다.
 *
 * 단위는 "월드 픽셀": 줌 z 에서 지구 전체가 256 * 2^z 픽셀이다.
 */

export const TILE_SIZE = 256;

export function worldSize(zoom: number): number {
  return TILE_SIZE * Math.pow(2, zoom);
}

export function lonToWorldX(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * worldSize(zoom);
}

export function latToWorldY(lat: number, zoom: number): number {
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const s = Math.sin((clamped * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * worldSize(zoom);
}

export interface WorldPoint {
  x: number;
  y: number;
}

export function project(lon: number, lat: number, zoom: number): WorldPoint {
  return { x: lonToWorldX(lon, zoom), y: latToWorldY(lat, zoom) };
}

/** 위도에 따른 미터/픽셀 — 축척 표시에 쓴다 */
export function metersPerPixel(lat: number, zoom: number): number {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
}
