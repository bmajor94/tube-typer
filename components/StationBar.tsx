"use client";

/**
 * 이전 역 / 지금 칠 역 / 다음 역.
 *
 * 실제 승강장 안내판의 문법을 그대로 빌렸다. 지도만 보고 있으면 "지금 어디"가
 * 순간적으로 안 읽히는데, 이 한 줄이 그걸 해결한다.
 */

import type { Line } from "@/lib/types";
import { useT } from "@/lib/i18n";

export default function StationBar({
  line,
  index,
  blind,
}: {
  line: Line;
  index: number;
  blind: boolean;
}) {
  const t = useT();
  const prev = index > 0 ? line.stations[index - 1] : null;
  const current = line.stations[index];
  const next = index < line.stations.length - 1 ? line.stations[index + 1] : null;

  return (
    <div
      className="flex items-stretch overflow-hidden rounded-full shadow-lg"
      style={{ backgroundColor: line.color }}
    >
      <Side label={t("bar.previous")} name={prev?.name ?? "—"} align="left" />

      {/* 역명이 길어도 줄이지 않는다 — 지금 쳐야 할 이름이 잘리면 게임이 안 된다 */}
      <div className="z-10 -mx-3 flex shrink-0 flex-col items-center justify-center rounded-full bg-[var(--paper)] px-7 py-3 shadow-md">
        <div className="text-[10px] uppercase tracking-[0.25em] text-[var(--ink)]/45">
          {blind ? t("bar.whichStop") : t("bar.nowTyping")}
        </div>
        <div className="whitespace-nowrap text-xl font-bold text-[var(--ink)] sm:text-2xl">
          {blind ? "•".repeat(Math.min(14, current.name.length)) : current.name}
        </div>
      </div>

      <Side
        label={t("bar.next")}
        name={next ? (blind ? "•••" : next.name) : t("bar.terminus")}
        align="right"
      />
    </div>
  );
}

function Side({
  label,
  name,
  align,
}: {
  label: string;
  name: string;
  align: "left" | "right";
}) {
  return (
    <div
      className={`hidden min-w-0 flex-1 flex-col justify-center px-6 py-3 text-[var(--paper)] sm:flex ${
        align === "left" ? "items-start pr-8" : "items-end pl-8"
      }`}
    >
      <div className="text-[10px] uppercase tracking-[0.2em] opacity-70">{label}</div>
      <div className="max-w-full truncate text-sm font-semibold">{name}</div>
    </div>
  );
}
