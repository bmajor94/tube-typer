import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Game from "@/components/Game";
import LineFacts from "@/components/LineFacts";
import { getLine, getLineIds } from "@/lib/lines";

/**
 * 노선별 플레이 페이지이자 SEO 랜딩 페이지.
 *
 * 유통 전략의 절반이 여기 있다(SPEC 6.1). K지하철은 앱이라 웹 검색 유입이
 * 통째로 비어 있고, "central line stations quiz" 류 롱테일은 정적 페이지가 잡는다.
 * 그래서 게임 캔버스와 별개로 역 목록·랜드마크를 **DOM 에 실제로** 렌더한다.
 */

interface Props {
  params: Promise<{ line: string }>;
}

/** 11개 노선 전부 빌드 타임에 생성 — 런타임에 만들 이유가 없는 정적 데이터다. */
export function generateStaticParams() {
  return getLineIds().map((line) => ({ line }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { line: id } = await params;
  const line = getLine(id);
  if (!line) return {};

  const first = line.stations[0].name;
  const last = line.stations[line.stations.length - 1].name;
  // 제목은 짧게 — 레이아웃의 template 이 " · Tube Typer" 를 뒤에 붙인다.
  // 검색 결과에서 잘리면 노선 이름이 안 보이고, 그러면 클릭될 이유가 없다.
  const title = `${line.displayName} Typing Game`;
  const description =
    `Type all ${line.stations.length} stations on the London Underground ${line.displayName} ` +
    `in order, from ${first} to ${last}. How fast can you ride the whole line?`;

  return {
    title,
    description,
    alternates: { canonical: `/london/${line.id}` },
    openGraph: {
      title: `${title} — ${first} to ${last}`,
      description,
      type: "website",
      url: `/london/${line.id}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — ${first} to ${last}`,
      description,
    },
  };
}

export default async function LinePage({ params }: Props) {
  const { line: id } = await params;
  const line = getLine(id);
  if (!line) notFound();

  return (
    <>
      {/* Game 이 useSearchParams() 로 Daily Ride 링크(?daily=&from=&to=)를 읽는다 —
          이 페이지는 generateStaticParams 로 정적 생성되므로 Suspense 경계가 필요하다 */}
      <Suspense>
        <Game line={line} />
      </Suspense>
      <LineFacts line={line} />
    </>
  );
}
