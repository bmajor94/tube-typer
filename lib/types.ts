/** 노선 데이터 스키마. data/lines/*.json 과 1:1 대응 — scripts/validate.mjs 가 검증한다. */

export interface Landmark {
  id: string;
  title: string;
  /** 결과 화면·역 도착 시 노출하는 한 줄 설명 (영문) */
  blurb: string;
  /** public/ 기준 절대 경로. 파일이 아직 없으면 절차적 건물로 대체된다. */
  art: string;
  /** 1 = Phase 1 필수, 2~3 = 나중에 채움 */
  priority: 1 | 2 | 3;
}

export interface Station {
  id: string;
  /** 표기용 원문. 판정에는 정규화 후 사용한다. */
  name: string;
  /** 수동 별칭. 정규화만으로 못 잡는 표기 변형을 여기 넣는다. */
  aliases: string[];
  /** 실제 위경도 (Wikidata P625). 지도 위 노선과 열차 위치의 근거. */
  lat: number;
  lon: number;
  zone: string;
  landmark: Landmark | null;
}

export interface Line {
  id: string;
  city: string;
  name: string;
  displayName: string;
  /** 실제 튜브 노선 컬러 (hex) */
  color: string;
  textColor: string;
  opened?: number;
  stationCount?: number;
  isCircular: boolean;
  /**
   * 인접역 거리 상한 (km). scripts/validate.mjs 전용 — 순서가 뒤집혔는지 판별하는 기준이다.
   * 급행 구간이 있는 노선(Metropolitan, Elizabeth)만 기본값(6)을 올린다.
   */
  maxGapKm?: number;
  notes?: string;
  /**
   * 전 구간이 아니라 일부만 잘라낸 노선일 때만 존재한다 (lib/segment.ts).
   * 결과 화면이 "완주"라고 말해도 되는지를 이 값으로 판단한다.
   */
  segment?: { from: string; to: string };
  stations: Station[];
}
