"use client";

/**
 * 상단 HUD. 경과 시간이 계속 흐르므로 스토어를 구독하지 않고
 * 자체 타이머로 200ms 마다 스냅샷을 떠서 자기 자신만 갱신한다.
 * 여기서 스토어를 구독하면 키 입력마다 HUD 까지 같이 리렌더된다.
 */

import { useEffect, useState } from "react";
import { accuracy, formatDuration, useGame, wpm } from "@/lib/store";
import type { Line } from "@/lib/types";
import { useT } from "@/lib/i18n";

interface Snapshot {
  index: number;
  elapsed: number;
  keystrokes: number;
  errors: number;
  streak: number;
}

const EMPTY: Snapshot = { index: 0, elapsed: 0, keystrokes: 0, errors: 0, streak: 0 };

export default function Hud({ line, daily = false }: { line: Line; daily?: boolean }) {
  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const t = useT();

  useEffect(() => {
    const sample = () => {
      const { index, startedAt, finishedAt, keystrokes, errors, streak, phase } =
        useGame.getState();
      const end = phase === "finished" ? finishedAt : performance.now();
      setSnap({
        index,
        elapsed: phase === "ready" ? 0 : end - startedAt,
        keystrokes,
        errors,
        streak,
      });
    };
    sample();
    const id = window.setInterval(sample, 200);
    return () => window.clearInterval(id);
  }, []);

  const progress = (snap.index / Math.max(1, line.stations.length - 1)) * 100;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-4 sm:p-6">
      {/* 지도가 밝아서 스크림 없이는 흰 글자가 통째로 사라진다 */}
      <div className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-[var(--ink)]/85 to-transparent" />

      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 text-[var(--paper)]">
        <div className="flex items-baseline gap-2">
          <span
            className="inline-block h-3 w-3 rounded-full"
            style={{ backgroundColor: line.color }}
          />
          <span className="text-sm font-semibold uppercase tracking-[0.2em]">
            {line.displayName}
          </span>
          {daily && (
            <span className="rounded bg-[var(--accent)]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
              {t("daily.badge")}
            </span>
          )}
          {snap.streak >= 3 && (
            <span className="rounded bg-[var(--accent)]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
              🔥 {t("hud.streak", { count: snap.streak })}
            </span>
          )}
        </div>

        <div className="flex gap-5 font-mono text-sm tabular-nums sm:gap-8">
          <Stat label={t("hud.time")} value={formatDuration(snap.elapsed)} />
          <Stat label={t("hud.wpm")} value={String(wpm(snap.keystrokes, snap.elapsed))} />
          <Stat label={t("hud.accuracy")} value={`${accuracy(snap.keystrokes, snap.errors)}%`} />
          <Stat label={t("hud.stop")} value={`${snap.index + 1}/${line.stations.length}`} />
        </div>
      </div>

      {/* 진행 막대 — 노선 컬러로 채운다 */}
      <div className="mx-auto mt-3 h-1 max-w-4xl overflow-hidden rounded-full bg-black/30">
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{ width: `${progress}%`, backgroundColor: line.color }}
        />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center leading-tight">
      <div className="text-[10px] uppercase tracking-widest opacity-60">{label}</div>
      <div className="text-base font-semibold">{value}</div>
    </div>
  );
}
