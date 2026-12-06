"use client";

/**
 * 결과 화면. Metro Memory 가 터진 결정적 이유가 "공유 가능한 스코어"였으므로
 * 이 화면은 처음부터 스크린샷을 찍고 싶게 생겨야 한다.
 * (자동 OG 이미지 생성은 Phase 2)
 */

import { useEffect, useState } from "react";
import { accuracy, formatDuration, useGame, wpm } from "@/lib/store";
import type { Line } from "@/lib/types";
import { useT } from "@/lib/i18n";
import { shareHref } from "@/lib/share";
import { saveRun, type PBFlags } from "@/lib/records";

const EMPTY_PB: PBFlags = { wpm: false, time: false, accuracy: false, any: false };

export default function ResultScreen({
  line,
  pick,
  daily,
  onRestart,
  onExit,
}: {
  line: Line;
  /** 노선 원본 기준 구간 인덱스 — 공유 링크가 같은 구간을 되살리는 데 쓴다 */
  pick: { from: number; to: number };
  /** Daily Ride 로 들어온 런이면 그 날짜 (YYYY-MM-DD) */
  daily?: string;
  onRestart: () => void;
  onExit: () => void;
}) {
  const { startedAt, finishedAt, keystrokes, errors, records, bestStreak } = useGame();
  const t = useT();
  const [copied, setCopied] = useState(false);
  const [pb, setPb] = useState<PBFlags>(EMPTY_PB);
  const elapsed = finishedAt - startedAt;
  const runWpm = wpm(keystrokes, elapsed);
  const runAccuracy = accuracy(keystrokes, errors);

  // 이 화면은 완주 시점에만 마운트된다 — 렌더마다 바뀌는 값에 의존하지 않도록
  // 빈 deps 로 딱 한 번만 저장한다.
  useEffect(() => {
    const persistRun = () => {
      setPb(
        saveRun({
          lineId: line.id,
          mode: useGame.getState().mode,
          isFullLine: line.segment == null,
          wpm: runWpm,
          timeMs: elapsed,
          accuracy: runAccuracy,
          dailyDate: daily,
        }),
      );
    };
    persistRun();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slowest = [...records].sort((a, b) => b.ms - a.ms).slice(0, 3);
  // 구간만 달렸으면 "완주"라고 쓰지 않는다 — 공유 문구가 부풀려지는 순간 신뢰가 깨진다
  const shareKey = daily ? "result.share.daily" : line.segment ? "result.share.segment" : "result.share";
  const shareText = t(shareKey, {
    line: line.displayName,
    from: line.segment?.from ?? "",
    to: line.segment?.to ?? "",
    date: daily ?? "",
    time: formatDuration(elapsed),
    wpm: runWpm,
    accuracy: runAccuracy,
  });

  /**
   * 공유는 문구만 복사해선 퍼지지 않는다. 링크가 같이 가야 카드가 뜨고,
   * 카드가 떠야 본 사람이 들어온다 (SPEC 6.2).
   */
  const href = shareHref(line.id, {
    seconds: elapsed / 1000,
    wpm: runWpm,
    accuracy: runAccuracy,
    ...(line.segment ? { from: pick.from, to: pick.to } : {}),
  });

  const copy = () => {
    const url = typeof window === "undefined" ? href : new URL(href, window.location.origin).href;
    void navigator.clipboard?.writeText(`${shareText}\n${url}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--paper)]/15 bg-[var(--ink)] p-7 text-[var(--paper)] shadow-2xl">
        <div className="mb-1 text-xs uppercase tracking-[0.3em] opacity-60">
          {t("result.eyebrow")}
        </div>
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-semibold" style={{ color: line.color }}>
            {line.displayName}
          </h2>
          {daily && (
            <span className="rounded bg-[var(--accent)]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
              {t("daily.badge")}
            </span>
          )}
        </div>
        {line.segment && (
          <div className="mt-0.5 text-sm opacity-60">
            {line.segment.from} → {line.segment.to}
          </div>
        )}

        {pb.any && (
          <div className="mt-3 inline-block rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
            {t("result.pb")}
          </div>
        )}

        <div className="my-6 grid grid-cols-3 gap-3 text-center">
          <Big label={t("result.time")} value={formatDuration(elapsed)} pb={pb.time} />
          <Big label={t("result.wpm")} value={String(runWpm)} pb={pb.wpm} />
          <Big label={t("result.accuracy")} value={`${runAccuracy}%`} pb={pb.accuracy} />
        </div>

        <div className="mb-6 text-center text-xs opacity-60">
          {t("result.streak")}: <span className="font-mono font-semibold">{bestStreak}</span>
        </div>

        {slowest.length > 0 && (
          <div className="mb-6">
            <div className="mb-2 text-[10px] uppercase tracking-widest opacity-60">
              {t("result.slowest")}
            </div>
            <ul className="space-y-1 font-mono text-sm">
              {slowest.map((r, i) => {
                const station = line.stations.find((s) => s.id === r.stationId);
                return (
                  // 순환·반복 주행 모드가 생기면 같은 역이 두 번 들어올 수 있다
                  <li key={`${r.stationId}-${i}`} className="flex justify-between opacity-85">
                    <span>{station?.name ?? r.stationId}</span>
                    <span className="tabular-nums">{(r.ms / 1000).toFixed(1)}s</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={onRestart}
            className="flex-1 rounded-lg bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--ink)] transition-opacity hover:opacity-90"
          >
            {t("result.again")}
          </button>
          <button
            onClick={copy}
            className={`rounded-lg border px-4 py-2.5 transition-colors ${
              copied
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-[var(--paper)]/25 hover:border-[var(--accent)]"
            }`}
          >
            {copied ? t("result.copied") : t("result.copy")}
          </button>
          <button
            onClick={onExit}
            className="rounded-lg border border-[var(--paper)]/25 px-4 py-2.5 transition-colors hover:border-[var(--accent)]"
          >
            {t("result.lines")}
          </button>
        </div>
      </div>
    </div>
  );
}

function Big({ label, value, pb = false }: { label: string; value: string; pb?: boolean }) {
  return (
    <div>
      <div className="font-mono text-3xl font-bold tabular-nums">
        {value}
        {pb && <span className="ml-1 text-base text-[var(--accent)]">↑</span>}
      </div>
      <div className="text-[10px] uppercase tracking-widest opacity-60">{label}</div>
    </div>
  );
}
