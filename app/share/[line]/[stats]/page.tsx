import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLine } from "@/lib/lines";
import { sliceLine } from "@/lib/segment";
import { formatSeconds, parseShareStats, type ShareStats } from "@/lib/share";
import type { Line } from "@/lib/types";

/**
 * 남이 공유한 기록을 여는 페이지.
 *
 * 이 페이지의 목적은 단 하나 — **읽은 사람이 자기도 해 보게 만드는 것**이다.
 * 그래서 기록보다 "Ride the {노선}" 버튼이 더 커야 하고, 그 버튼은 같은 구간으로
 * 곧장 들어가야 한다.
 */

interface Props {
  params: Promise<{ line: string; stats: string }>;
}

function resolve(lineId: string, raw: string): { line: Line; stats: ShareStats } | null {
  const base = getLine(lineId);
  const stats = parseShareStats(raw);
  if (!base || !stats) return null;
  const line =
    stats.from === undefined || stats.to === undefined
      ? base
      : sliceLine(base, stats.from, stats.to);
  return { line, stats };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { line: lineId, stats: raw } = await params;
  const found = resolve(lineId, raw);
  if (!found) return {};
  const { line, stats } = found;

  const where = line.segment
    ? `${line.displayName} from ${line.segment.from} to ${line.segment.to}`
    : `the whole ${line.displayName}`;
  const title = `${formatSeconds(stats.seconds)} on the ${line.displayName}`;
  const description = `Typed ${where} in ${formatSeconds(stats.seconds)} — ${stats.wpm} WPM, ${stats.accuracy}% accuracy. Beat it.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharePage({ params }: Props) {
  const { line: lineId, stats: raw } = await params;
  const found = resolve(lineId, raw);
  if (!found) notFound();
  const { line, stats } = found;

  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col justify-center px-5 py-12">
      <div className="rounded-2xl border border-[var(--paper)]/15 bg-[var(--paper)]/[0.03] p-7">
        <div className="text-[11px] uppercase tracking-[0.35em] text-[var(--accent)]">
          Tube Typer
        </div>
        <h1 className="mt-1 text-3xl font-bold" style={{ color: line.color }}>
          {line.displayName}
        </h1>
        <p className="mt-1 text-sm text-[var(--paper)]/60">
          {line.segment
            ? `${line.segment.from} → ${line.segment.to}`
            : `${line.stations[0].name} → ${line.stations[line.stations.length - 1].name}`}
          {" · "}
          {line.stations.length} stops
        </p>

        <div className="my-7 grid grid-cols-3 gap-3 text-center">
          <Stat label="Time" value={formatSeconds(stats.seconds)} />
          <Stat label="WPM" value={String(stats.wpm)} />
          <Stat label="Accuracy" value={`${stats.accuracy}%`} />
        </div>

        <Link
          href={`/london/${line.id}`}
          className="block w-full rounded-lg bg-[var(--accent)] px-4 py-3 text-center text-lg font-semibold text-[var(--ink)] transition-opacity hover:opacity-90"
        >
          Ride the {line.displayName}
        </Link>
        <Link
          href="/"
          className="mt-2 block w-full rounded-lg border border-[var(--paper)]/25 px-4 py-2.5 text-center text-sm transition-colors hover:border-[var(--accent)]"
        >
          All lines
        </Link>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-mono text-3xl font-bold tabular-nums">{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-[var(--paper)]/60">{label}</div>
    </div>
  );
}
