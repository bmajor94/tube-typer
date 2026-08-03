import { ImageResponse } from "next/og";
import { getLine, getLineIds } from "@/lib/lines";
import { OG_SIZE, OgCard } from "@/lib/og";

/**
 * 노선 페이지의 공유 이미지. 빌드 타임에 11장이 정적으로 구워진다.
 * 링크를 붙여 넣었을 때 뜨는 카드가 곧 이 게임의 첫인상이다.
 */
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Tube Typer — London Underground typing game";

export function generateStaticParams() {
  return getLineIds().map((line) => ({ line }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ line: string }>;
}) {
  const { line: id } = await params;
  const line = getLine(id);
  if (!line) return new Response("Not found", { status: 404 });

  return new ImageResponse(
    (
      <OgCard
        line={line}
        eyebrow="Tube Typer"
        headline={`Type all ${line.stations.length} stations, in order.`}
      />
    ),
    size,
  );
}
