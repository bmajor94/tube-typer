"use client";

/**
 * 노선 선택 화면 = 이 사이트의 첫 화면.
 *
 * 서버 컴포넌트에서 `lineSummaries()` 만 받는다. 역 배열(72KB)을 여기로 넘기면
 * 고르기만 하는 화면에 11개 노선 전부가 딸려 들어온다.
 *
 * 카드에 종점 두 곳과 역 수를 반드시 같이 적는다. "Metropolitan" 이라는 이름만
 * 봐서는 23개역인지 43개역인지 알 수 없고, 모르면 아무거나 누른 뒤 후회한다.
 */

import Link from "next/link";
import { useEffect, useState } from "react";
import type { LineSummary } from "@/lib/lines";
import { hydrateLocale, useT } from "@/lib/i18n";
import { formatDuration } from "@/lib/store";
import { EMPTY, loadRecords, masteryCount, type Records } from "@/lib/records";
import { pickDaily, todayUTC, type DailyChallenge } from "@/lib/daily";
import LanguageToggle from "./LanguageToggle";

export default function LineSelect({ lines }: { lines: LineSummary[] }) {
  const t = useT();
  // 서버 HTML 은 "기록 없음" 상태를 그린다 — 클라이언트에서만 로컬 기록을 읽어
  // 하이드레이션 불일치를 피한다. Daily Ride 의 날짜도 같은 이유로 이 안에서만 구한다.
  const [records, setRecords] = useState<Records>(EMPTY);
  const [daily, setDaily] = useState<DailyChallenge | null>(null);

  const [dailyNames, setDailyNames] = useState<{ from: string; to: string } | null>(null);

  useEffect(() => {
    const hydrate = () => {
      hydrateLocale();
      setRecords(loadRecords());
      setDaily(
        pickDaily(
          todayUTC(),
          lines.map((l) => ({ id: l.id, stationCount: l.stationCount })),
        ),
      );
    };
    hydrate();
  }, [lines]);

  // 역 이름은 고른 노선 데이터 하나만 필요할 때 가져온다 — 전 노선 배열(72KB)을
  // 이 화면 번들에 끌고 오지 않으려고 dynamic import 로 그 하나만 받는다.
  useEffect(() => {
    if (!daily) return;
    let cancelled = false;
    import(`@/data/lines/${daily.lineId}.json`).then((mod) => {
      if (cancelled) return;
      const stations = (mod.default as { stations: { name: string }[] }).stations;
      setDailyNames({ from: stations[daily.from]?.name ?? "", to: stations[daily.to]?.name ?? "" });
    });
    return () => {
      cancelled = true;
    };
  }, [daily]);

  const done = masteryCount(records);

  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col px-5 py-10 sm:py-14">
      <header>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.4em] text-[var(--accent)]">
              Tube Typer
            </div>
            <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
              {t("select.title")}
            </h1>
          </div>
          <LanguageToggle />
        </div>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--paper)]/70">
          {t("select.subtitle")}
        </p>

        <div className="mt-4 flex items-center gap-3">
          <span className="text-[11px] uppercase tracking-widest text-[var(--paper)]/55">
            {t("select.mastery", { done, total: lines.length })}
          </span>
          <div className="flex h-1.5 flex-1 max-w-[180px] gap-0.5">
            {lines.map((line) => (
              <span
                key={line.id}
                className="h-full flex-1 rounded-full"
                style={{
                  backgroundColor:
                    records.lines[line.id]?.completedFull ? "var(--accent)" : "rgba(255,255,255,0.12)",
                }}
              />
            ))}
          </div>
        </div>
      </header>

      {daily && (
        <DailyBanner daily={daily} names={dailyNames} lines={lines} records={records} t={t} />
      )}

      <ul className="mt-9 grid gap-2.5 sm:grid-cols-2">
        {lines.map((line) => (
          <li key={line.id}>
            <LineCard line={line} t={t} pb={records.lines[line.id]} />
          </li>
        ))}
      </ul>

      <footer className="mt-auto pt-10 text-[11px] leading-relaxed text-[var(--paper)]/40">
        {t("select.footer")}
      </footer>
    </main>
  );
}

function LineCard({
  line,
  t,
  pb,
}: {
  line: LineSummary;
  t: (key: string, params?: Record<string, string | number>) => string;
  pb?: Records["lines"][string];
}) {
  return (
    <Link
      href={`/london/${line.id}`}
      className="group flex h-full items-stretch gap-3.5 rounded-xl border border-[var(--paper)]/12 bg-[var(--paper)]/[0.03] p-3.5 transition-colors hover:border-[var(--paper)]/35 hover:bg-[var(--paper)]/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      {/* 노선 컬러 띠 — 런던 노선도에서 색이 곧 노선의 이름이다. 완주했으면 끝에 점을 찍는다 */}
      <span aria-hidden className="relative w-1.5 shrink-0 rounded-full" style={{ backgroundColor: line.color }}>
        {pb?.completedFull && (
          <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--ink)] bg-[var(--accent)]" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-semibold leading-tight">
          {line.displayName}
        </span>
        <span className="mt-0.5 block truncate text-xs text-[var(--paper)]/55">
          {line.from} → {line.to}
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <Tag>{t("select.stations", { count: line.stationCount })}</Tag>
          {line.landmarkCount > 0 && (
            <Tag accent>
              {t(
                line.landmarkCount === 1 ? "select.landmarks.one" : "select.landmarks",
                { count: line.landmarkCount },
              )}
            </Tag>
          )}
          {line.isCircular && <Tag>{t("select.circular")}</Tag>}
          {pb?.completedFull && pb.bestTimeMs != null && (
            <Tag accent>
              {t("select.pb", { wpm: pb.bestWpm, time: formatDuration(pb.bestTimeMs) })}
            </Tag>
          )}
        </span>
      </span>
    </Link>
  );
}

function DailyBanner({
  daily,
  names,
  lines,
  records,
  t,
}: {
  daily: DailyChallenge;
  names: { from: string; to: string } | null;
  lines: LineSummary[];
  records: Records;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  const line = lines.find((l) => l.id === daily.lineId);
  if (!line) return null;
  const done = records.daily[daily.date] !== undefined;

  return (
    <Link
      href={`/london/${daily.lineId}?daily=${daily.date}&from=${daily.from}&to=${daily.to}`}
      className="mt-6 flex items-center gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-3.5 transition-colors hover:border-[var(--accent)]"
    >
      <span
        aria-hidden
        className="w-1.5 shrink-0 self-stretch rounded-full"
        style={{ backgroundColor: line.color }}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent)]">
            {t("daily.title")}
          </span>
          {done && (
            <span className="rounded bg-[var(--accent)]/20 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--accent)]">
              {t("daily.done")}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-sm font-semibold">{line.displayName}</span>
        {names && (
          <span className="block text-xs text-[var(--paper)]/60">
            {t("daily.sub", { from: names.from, to: names.to, stops: daily.stops })}
          </span>
        )}
      </span>
    </Link>
  );
}

function Tag({ children, accent = false }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${
        accent
          ? "bg-[var(--accent)]/15 text-[var(--accent)]"
          : "bg-[var(--paper)]/10 text-[var(--paper)]/60"
      }`}
    >
      {children}
    </span>
  );
}
