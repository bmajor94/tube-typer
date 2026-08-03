/**
 * 공유 이미지(OG)의 공통 뼈대.
 *
 * Metro Memory 가 터진 결정적 이유가 공유 가능한 스코어였다(SPEC 6.2). 그러니 이
 * 이미지는 "부가 기능"이 아니라 유통 경로 그 자체다.
 *
 * 렌더러는 Satori(next/og)다. **브라우저가 아니다** — 지원하는 게 flexbox 와
 * 인라인 스타일뿐이라 Tailwind 클래스도, canvas 로 그리는 랜드마크 벡터도 여기선 못 쓴다.
 * 그래서 노선을 "역 = 점, 구간 = 막대" 로만 그린다. 런던 노선도 자체가 그 문법이라
 * 제약이 오히려 맞아떨어진다.
 */

import type { ReactElement } from "react";
import type { Line } from "./types";

export const OG_SIZE = { width: 1200, height: 630 };

const INK = "#1a2430";
const PAPER = "#f5efe3";
const ACCENT = "#d9a441";

/** 점이 너무 많으면 뭉개진다. 종점 둘은 반드시 남기고 가운데를 솎아 낸다. */
function sampleStations(line: Line, max = 15): number[] {
  const n = line.stations.length;
  if (n <= max) return line.stations.map((_, i) => i);
  const step = (n - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => Math.round(i * step));
}

/** 역 점을 이은 노선 스트립. 랜드마크가 있는 역은 강조색 링을 두른다. */
function LineStrip({ line }: { line: Line }) {
  const picks = sampleStations(line);
  return (
    <div style={{ display: "flex", alignItems: "center", width: "100%", height: 46 }}>
      {picks.map((stationIndex, i) => (
        <div key={stationIndex} style={{ display: "flex", alignItems: "center", flex: 1 }}>
          <div
            style={{
              display: "flex",
              width: line.stations[stationIndex].landmark ? 26 : 18,
              height: line.stations[stationIndex].landmark ? 26 : 18,
              borderRadius: 999,
              background: PAPER,
              border: `6px solid ${
                line.stations[stationIndex].landmark ? ACCENT : line.color
              }`,
            }}
          />
          {i < picks.length - 1 && (
            <div style={{ display: "flex", flex: 1, height: 10, background: line.color }} />
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * 모든 공유 이미지가 쓰는 레이아웃.
 * 위: 노선 이름. 가운데: 자유 영역(스탯). 아래: 노선 스트립 + 종점 이름.
 */
export function OgCard({
  line,
  eyebrow,
  headline,
  /** 기록 카드의 시간처럼 헤드라인이 짧을 때는 크게 — 카드에서 가장 먼저 읽혀야 한다 */
  headlineSize = 62,
  children,
}: {
  line: Line;
  eyebrow: string;
  headline: string;
  headlineSize?: number;
  children?: ReactElement;
}): ReactElement {
  const first = line.stations[0].name;
  const last = line.stations[line.stations.length - 1].name;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: INK,
        color: PAPER,
        padding: 64,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", width: 18, height: 44, borderRadius: 9, background: line.color }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 20, letterSpacing: 8, color: ACCENT, textTransform: "uppercase" }}>
            {eyebrow}
          </div>
          <div style={{ fontSize: 44, fontWeight: 700, color: line.color }}>{line.displayName}</div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "center",
        }}
      >
        <div style={{ display: "flex", fontSize: headlineSize, fontWeight: 700, lineHeight: 1.15 }}>
          {headline}
        </div>
        {children}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <LineStrip line={line} />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, opacity: 0.75 }}>
          <div style={{ display: "flex" }}>{first}</div>
          <div style={{ display: "flex" }}>{last}</div>
        </div>
      </div>
    </div>
  );
}

/** 결과 이미지의 큰 숫자 하나. */
export function OgStat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
      <div style={{ display: "flex", fontSize: 60, fontWeight: 700 }}>{value}</div>
      <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, opacity: 0.6, textTransform: "uppercase" }}>
        {label}
      </div>
    </div>
  );
}
