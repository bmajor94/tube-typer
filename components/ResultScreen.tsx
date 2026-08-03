"use client";

/**
 * 결과 화면. Metro Memory 가 터진 결정적 이유가 "공유 가능한 스코어"였으므로
 * 이 화면은 처음부터 스크린샷을 찍고 싶게 생겨야 한다.
 * (자동 OG 이미지 생성은 Phase 2)
 */

import { useState } from "react";
import { accuracy, formatDuration, useGame, wpm } from "@/lib/store";
import type { Line } from "@/lib/types";
import { useT } from "@/lib/i18n";
import { shareHref } from "@/lib/share";

export default function ResultScreen({
  line,
  pick,
  onRestart,
  onExit,
}: {
  line: Line;
  /** 노선 원본 기준 구간 인덱스 — 공유 링크가 같은 구간을 되살리는 데 쓴다 */
  pick: { from: number; to: number };
  onRestart: () => void;
  onExit: () => void;
}) {
  const { startedAt, finishedAt, keystrokes, errors, records } = useGame();
  const t = useT();
  const [copied, setCopied] = useState(false);
  const elapsed = finishedAt - startedAt;

  const slowest = [...records].sort((a, b) => b.ms - a.ms).slice(0, 3);
  // 구간만 달렸으면 "완주"라고 쓰지 않는다 — 공유 문구가 부풀려지는 순간 신뢰가 깨진다
  const shareText = t(line.segment ? "result.share.segment" : "result.share", {
    line: line.displayName,
    from: line.segment?.from ?? "",
    to: line.segment?.to ?? "",
    time: formatDuration(elapsed),
    wpm: wpm(keystrokes, elapsed),
    accuracy: accuracy(keystrokes, errors),
  });

  /**
   * 공유는 문구만 복사해선 퍼지지 않는다. 링크가 같이 가야 카드가 뜨고,
   * 카드가 떠야 본 사람이 들어온다 (SPEC 6.2).
   */
  const href = shareHref(line.id, {
    seconds: elapsed / 1000,
    wpm: wpm(keystrokes, elapsed),
    accuracy: accuracy(keystrokes, errors),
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
        <h2 className="text-2xl font-semibold" style={{ color: line.color }}>
          {line.displayName}
        </h2>
        {line.segment && (
          <div className="mt-0.5 text-sm opacity-60">
            {line.segment.from} → {line.segment.to}
          </div>
        )}

        <div className="my-6 grid grid-cols-3 gap-3 text-center">
          <Big label={t("result.time")} value={formatDuration(elapsed)} />
          <Big label={t("result.wpm")} value={String(wpm(keystrokes, elapsed))} />
          <Big label={t("result.accuracy")} value={`${accuracy(keystrokes, errors)}%`} />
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

function Big({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-mono text-3xl font-bold tabular-nums">{value}</div>
      <div className="text-[10px] uppercase tracking-widest opacity-60">{label}</div>
    </div>
  );
}
