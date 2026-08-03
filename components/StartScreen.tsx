"use client";

import { useState } from "react";
import type { GameMode } from "@/lib/store";
import type { Line } from "@/lib/types";
import { useT } from "@/lib/i18n";

export interface StartOptions {
  mode: GameMode;
  fromIndex: number;
  toIndex: number;
}

export default function StartScreen({
  line,
  onStart,
}: {
  line: Line;
  // 팔레트는 화면 좌하단 토글이 담당한다 — 두 곳에서 고르게 하면 서로 어긋난다
  onStart: (options: StartOptions) => void;
}) {
  const [mode, setMode] = useState<GameMode>("journey");
  const [fromIndex, setFromIndex] = useState(0);
  const [toIndex, setToIndex] = useState(line.stations.length - 1);
  const t = useT();

  const landmarks = line.stations.filter((s) => s.landmark).length;
  const stops = Math.abs(toIndex - fromIndex) + 1;
  const isFullLine = fromIndex === 0 && toIndex === line.stations.length - 1;
  // 출발역과 도착역이 같으면 칠 게 없다 — 시작을 막고 이유를 보여준다
  const canStart = fromIndex !== toIndex;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--paper)]/15 bg-[var(--ink)]/95 p-7 text-[var(--paper)] shadow-2xl">
        <div className="text-xs uppercase tracking-[0.35em] opacity-60">
          {t("start.eyebrow")}
        </div>
        <h1 className="mt-1 text-3xl font-bold" style={{ color: line.color }}>
          {line.displayName}
        </h1>
        <p className="mt-1 text-sm opacity-70">
          {t(landmarks === 1 ? "start.summary.one" : "start.summary", {
            stations: line.stations.length,
            landmarks,
          })}
        </p>

        <div className="mt-6 space-y-2">
          <ModeCard
            active={mode === "journey"}
            onClick={() => setMode("journey")}
            title={t("mode.journey")}
            desc={t("mode.journey.desc")}
          />
          <ModeCard
            active={mode === "blind"}
            onClick={() => setMode("blind")}
            title={t("mode.blind")}
            desc={t("mode.blind.desc")}
          />
        </div>

        {/* 구간 선택. 접어 두지 않는 이유: 43개역 노선에서 이걸 못 찾으면 그냥 닫는다. */}
        <div className="mt-5">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-[10px] uppercase tracking-[0.25em] opacity-55">
              {t("start.route")}
            </span>
            {!isFullLine && (
              <button
                onClick={() => {
                  setFromIndex(0);
                  setToIndex(line.stations.length - 1);
                }}
                className="text-[11px] text-[var(--accent)] underline-offset-2 hover:underline"
              >
                {t("start.fullLine")}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <StationPicker
              label={t("start.from")}
              line={line}
              value={fromIndex}
              onChange={setFromIndex}
            />
            <span aria-hidden className="mt-4 shrink-0 opacity-40">
              →
            </span>
            <StationPicker
              label={t("start.to")}
              line={line}
              value={toIndex}
              onChange={setToIndex}
            />
          </div>

          <p className="mt-2 text-[11px] opacity-50">
            {canStart ? t("start.segmentLength", { count: stops }) : " "}
          </p>
        </div>

        <button
          onClick={() => onStart({ mode, fromIndex, toIndex })}
          disabled={!canStart}
          className="mt-4 w-full rounded-lg bg-[var(--accent)] px-4 py-3 text-lg font-semibold text-[var(--ink)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("start.board")}
        </button>

        <p className="mt-3 text-center text-[11px] opacity-45">{t("start.hint")}</p>
      </div>
    </div>
  );
}

/**
 * 역 선택은 네이티브 <select> 로 둔다. 43개 항목짜리 커스텀 드롭다운을 직접 만들면
 * 모바일에서 스크롤·키보드 탐색을 전부 다시 구현해야 하고, 그래 봐야 OS 것보다 낫지 않다.
 */
function StationPicker({
  label,
  line,
  value,
  onChange,
}: {
  label: string;
  line: Line;
  value: number;
  onChange: (index: number) => void;
}) {
  return (
    <label className="min-w-0 flex-1">
      <span className="mb-1 block text-[10px] uppercase tracking-widest opacity-50">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full truncate rounded-lg border border-[var(--paper)]/20 bg-[var(--ink)] px-2.5 py-2 text-sm text-[var(--paper)] transition-colors hover:border-[var(--paper)]/40 focus:border-[var(--accent)] focus:outline-none"
      >
        {line.stations.map((station, i) => (
          <option key={station.id} value={i}>
            {station.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function ModeCard({
  active,
  onClick,
  title,
  desc,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  desc: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full rounded-lg border p-3 text-left transition-colors ${
        active
          ? "border-[var(--accent)] bg-[var(--accent)]/10"
          : "border-[var(--paper)]/20 hover:border-[var(--paper)]/40"
      }`}
    >
      <div className="font-semibold">{title}</div>
      <div className="text-xs opacity-65">{desc}</div>
    </button>
  );
}
