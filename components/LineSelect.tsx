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
import { useEffect } from "react";
import type { LineSummary } from "@/lib/lines";
import { hydrateLocale, useT } from "@/lib/i18n";
import LanguageToggle from "./LanguageToggle";

export default function LineSelect({ lines }: { lines: LineSummary[] }) {
  const t = useT();

  useEffect(() => hydrateLocale(), []);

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
      </header>

      <ul className="mt-9 grid gap-2.5 sm:grid-cols-2">
        {lines.map((line) => (
          <li key={line.id}>
            <LineCard line={line} t={t} />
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
}: {
  line: LineSummary;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  return (
    <Link
      href={`/london/${line.id}`}
      className="group flex h-full items-stretch gap-3.5 rounded-xl border border-[var(--paper)]/12 bg-[var(--paper)]/[0.03] p-3.5 transition-colors hover:border-[var(--paper)]/35 hover:bg-[var(--paper)]/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      {/* 노선 컬러 띠 — 런던 노선도에서 색이 곧 노선의 이름이다 */}
      <span
        aria-hidden
        className="w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: line.color }}
      />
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
        </span>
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
