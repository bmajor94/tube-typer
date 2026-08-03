import type { Line } from "./types";
import bakerloo from "@/data/lines/bakerloo.json";
import central from "@/data/lines/central.json";
import circle from "@/data/lines/circle.json";
import district from "@/data/lines/district.json";
import elizabeth from "@/data/lines/elizabeth.json";
import hammersmithCity from "@/data/lines/hammersmith-city.json";
import jubilee from "@/data/lines/jubilee.json";
import metropolitan from "@/data/lines/metropolitan.json";
import northern from "@/data/lines/northern.json";
import piccadilly from "@/data/lines/piccadilly.json";
import victoria from "@/data/lines/victoria.json";

/**
 * 노선 레지스트리.
 *
 * 11개 노선 전부 정적 import 다 (합쳐서 72KB, gzip 20KB 수준). 라우트별 동적
 * import 로 쪼개는 건 아직 이르다 — 그 대신 **노선 목록 화면은 서버 컴포넌트로
 * 두고 `lineSummaries()` 만 클라이언트로 넘긴다.** 그러면 역 배열은 서버 번들에만
 * 남고, 실제 플레이하는 노선 하나만 클라이언트로 내려간다.
 *
 * 순서는 화면 노출 순서다. 짧고 랜드마크가 많은 노선을 앞에 둔다 —
 * 처음 온 사람이 43개역짜리 District 부터 만나면 그냥 닫는다.
 */
const ORDERED: Line[] = [
  jubilee as Line,
  victoria as Line,
  central as Line,
  piccadilly as Line,
  northern as Line,
  bakerloo as Line,
  circle as Line,
  district as Line,
  hammersmithCity as Line,
  metropolitan as Line,
  elizabeth as Line,
];

const LINES: Record<string, Line> = Object.fromEntries(
  ORDERED.map((line) => [line.id, line]),
);

export function getLine(id: string): Line | undefined {
  return LINES[id];
}

export function getAllLines(): Line[] {
  return ORDERED;
}

export function getLineIds(): string[] {
  return ORDERED.map((line) => line.id);
}

/** 노선 목록 화면에 필요한 만큼만. 역 배열은 빼고 넘긴다. */
export interface LineSummary {
  id: string;
  name: string;
  displayName: string;
  color: string;
  textColor: string;
  stationCount: number;
  opened?: number;
  isCircular: boolean;
  /** 이 노선에서 만나는 랜드마크 수 — 고를 이유를 만드는 숫자다 */
  landmarkCount: number;
  /** 종점 두 곳. "어디서 어디까지"를 모르면 노선 이름은 그냥 색깔이다. */
  from: string;
  to: string;
}

export function toSummary(line: Line): LineSummary {
  return {
    id: line.id,
    name: line.name,
    displayName: line.displayName,
    color: line.color,
    textColor: line.textColor,
    stationCount: line.stations.length,
    opened: line.opened,
    isCircular: line.isCircular,
    landmarkCount: line.stations.filter((s) => s.landmark).length,
    from: line.stations[0].name,
    to: line.stations[line.stations.length - 1].name,
  };
}

export function lineSummaries(): LineSummary[] {
  return ORDERED.map(toSummary);
}

export const DEFAULT_LINE_ID = "jubilee";
