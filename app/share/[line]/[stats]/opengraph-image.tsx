import { ImageResponse } from "next/og";
import { getLine } from "@/lib/lines";
import { OG_SIZE, OgCard, OgStat } from "@/lib/og";
import { sliceLine } from "@/lib/segment";
import { formatSeconds, parseShareStats } from "@/lib/share";

/**
 * 결과 공유 카드 (SPEC 6.2). 요청 시점에 굽는다 — 기록 조합이 무한하므로
 * 미리 만들 수 있는 게 아니다.
 */
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Tube Typer result";

export default async function ShareImage({
  params,
}: {
  params: Promise<{ line: string; stats: string }>;
}) {
  const { line: lineId, stats: raw } = await params;
  const base = getLine(lineId);
  const stats = parseShareStats(raw);
  if (!base || !stats) return new Response("Not found", { status: 404 });

  const line =
    stats.from === undefined || stats.to === undefined
      ? base
      : sliceLine(base, stats.from, stats.to);

  return new ImageResponse(
    (
      <OgCard
        line={line}
        eyebrow={line.segment ? "Segment cleared" : "Line completed"}
        headline={formatSeconds(stats.seconds)}
        headlineSize={128}
      >
        <div style={{ display: "flex", gap: 72, marginTop: 24 }}>
          <OgStat label="WPM" value={String(stats.wpm)} />
          <OgStat label="Accuracy" value={`${stats.accuracy}%`} />
          <OgStat label="Stops" value={String(line.stations.length)} />
        </div>
      </OgCard>
    ),
    size,
  );
}
