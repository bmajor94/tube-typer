"use client";

/**
 * 개발용 손맛 패널 (` 키로 토글).
 *
 * 이게 있는 이유: 주행감은 말로 합의가 안 된다. "조금 더 빠르게"를 코드 수정 →
 * 확인 → 다시 수정으로 왕복하면 하루가 간다. 슬라이더로 직접 밀어서 값을 찾고,
 * 확정된 숫자만 lib/tuning.ts 의 DEFAULT_TUNING 에 박으면 된다.
 */

import { useEffect } from "react";
import {
  DEFAULT_TUNING,
  hydrateTuning,
  tuningOnly,
  useTuning,
  type Tuning,
} from "@/lib/tuning";

interface SliderSpec {
  key: keyof Tuning;
  label: string;
  min: number;
  max: number;
  step: number;
  hint?: string;
}

const SLIDERS: SliderSpec[] = [
  { key: "zoom", label: "지도 줌", min: 11, max: 17, step: 0.1 },
  { key: "segment", label: "역 간 거리", min: 120, max: 500, step: 10 },
  { key: "approach", label: "정차 여유", min: 20, max: 140, step: 2, hint: "역 앞 여백" },
  { key: "driftSpeed", label: "대기 드리프트", min: 0, max: 12, step: 0.2 },
  { key: "departDuration", label: "슉 지속(초)", min: 0.25, max: 2, step: 0.02 },
  { key: "launchRatio", label: "출발 킥", min: 0.05, max: 0.45, step: 0.01 },
  { key: "motionScale", label: "모션 강도", min: 0, max: 1, step: 0.05, hint: "0 = 멀미 방지" },
  { key: "grain", label: "종이 질감", min: 0, max: 0.2, step: 0.005 },
];

export default function TuningPanel() {
  const tuning = useTuning();

  useEffect(() => {
    hydrateTuning();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "`") {
        e.preventDefault();
        useTuning.getState().togglePanel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!tuning.panelOpen) {
    return (
      <div className="pointer-events-none absolute bottom-2 right-3 z-30 font-mono text-[10px] uppercase tracking-widest text-[var(--paper)]/30">
        ` tuning
      </div>
    );
  }

  return (
    <div className="absolute right-3 top-3 z-30 max-h-[85vh] w-72 overflow-y-auto rounded-xl border border-[var(--paper)]/20 bg-[var(--ink)]/95 p-4 text-[var(--paper)] shadow-2xl backdrop-blur">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-widest">Tuning</span>
        <div className="flex gap-2">
          <button
            onClick={() => tuning.reset()}
            className="rounded border border-[var(--paper)]/25 px-2 py-0.5 text-[10px] hover:border-[var(--accent)]"
          >
            reset
          </button>
          <button
            onClick={() => tuning.togglePanel()}
            className="rounded border border-[var(--paper)]/25 px-2 py-0.5 text-[10px] hover:border-[var(--accent)]"
          >
            close
          </button>
        </div>
      </div>

      {SLIDERS.map((s) => {
        const value = tuning[s.key] as number;
        const changed = value !== DEFAULT_TUNING[s.key];
        return (
          <label key={s.key} className="mb-3 block">
            <div className="flex items-baseline justify-between text-[11px]">
              <span className={changed ? "text-[var(--accent)]" : "opacity-75"}>
                {s.label}
              </span>
              <span className="font-mono tabular-nums opacity-90">{value}</span>
            </div>
            <input
              type="range"
              min={s.min}
              max={s.max}
              step={s.step}
              value={value}
              onChange={(e) => tuning.set(s.key, Number(e.target.value) as never)}
              className="mt-1 w-full accent-[var(--accent)]"
            />
            {s.hint && <div className="text-[10px] opacity-45">{s.hint}</div>}
          </label>
        );
      })}

      <button
        onClick={() =>
          void navigator.clipboard?.writeText(
            JSON.stringify(tuningOnly(useTuning.getState()), null, 2),
          )
        }
        className="w-full rounded border border-[var(--paper)]/25 py-1.5 text-[11px] hover:border-[var(--accent)]"
      >
        현재 값 복사 (DEFAULT_TUNING 에 붙여넣기)
      </button>
    </div>
  );
}
