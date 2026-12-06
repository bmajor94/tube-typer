"use client";

/**
 * 사운드 설정 팝오버.
 *
 * 스위치를 고르는 순간 그 소리를 바로 들려준다. 안 그러면 이름만 보고 고르게 되는데,
 * 소리는 이름으로 고를 수 있는 게 아니다.
 *
 * 각 스위치 옆의 막대는 그 프로파일의 대역 분포다. 소리를 듣기 전에도
 * "이건 높고 저건 낮다"가 눈으로 먼저 읽힌다.
 */

import { useEffect, useRef, useState } from "react";
import { hydrateSoundSettings, useSoundSettings } from "@/lib/soundSettings";
import { playKey, SWITCHES, type SwitchProfile } from "@/lib/sound";
import { useT } from "@/lib/i18n";

export default function SoundSettings() {
  const [open, setOpen] = useState(false);
  const s = useSoundSettings();
  const t = useT();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    hydrateSoundSettings();
  }, []);

  // 바깥을 누르면 닫는다. 타이핑 중에 열려 있으면 화면을 가린다.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // 캡처 단계에서 가로채서, Game 의 버블 단계 Esc(재시작) 리스너까지 가지 못하게 한다.
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const current = SWITCHES.find((sw) => sw.id === s.switchId);

  return (
    <div ref={panelRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-lg border bg-[var(--ink)]/85 px-3 py-2 text-sm font-semibold shadow-lg backdrop-blur transition-colors ${
          s.enabled
            ? "border-[var(--accent)]/70 text-[var(--paper)] hover:border-[var(--accent)]"
            : "border-[var(--paper)]/25 text-[var(--paper)]/50"
        }`}
        aria-expanded={open}
      >
        <KeyGlyph muted={!s.enabled} />
        <span>{s.enabled ? (current?.name ?? "") : t("sound.off")}</span>
        <span className="text-[10px] opacity-50">▲</span>
      </button>

      {open && (
        <div className="absolute bottom-full left-0 mb-2 w-[19rem] rounded-xl border border-[var(--paper)]/20 bg-[var(--ink)]/95 p-4 text-[var(--paper)] shadow-2xl backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">
              {t("sound.title")}
            </span>
            <button
              onClick={() => s.setEnabled(!s.enabled)}
              className={`rounded border px-2.5 py-0.5 text-[10px] uppercase tracking-widest transition-colors ${
                s.enabled
                  ? "border-[var(--accent)] text-[var(--accent)]"
                  : "border-[var(--paper)]/30 opacity-60"
              }`}
            >
              {s.enabled ? t("sound.on") : t("sound.off")}
            </button>
          </div>

          <label className="mb-4 block">
            <div className="flex items-baseline justify-between text-[11px]">
              <span className="opacity-75">{t("sound.volume")}</span>
              <span className="font-mono tabular-nums opacity-90">
                {Math.round(s.volume * 100)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.volume}
              onChange={(e) => s.setVolume(Number(e.target.value))}
              // 놓는 순간 새 볼륨으로 한 번 들려준다
              onMouseUp={() => playKey()}
              onTouchEnd={() => playKey()}
              className="mt-1 w-full accent-[var(--accent)]"
            />
          </label>

          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.15em] opacity-70">
              {t("sound.switches")}
            </span>
            <span className="text-[10px] italic opacity-45">{t("sound.tapToHear")}</span>
          </div>

          <div className="space-y-1.5">
            {SWITCHES.map((sw) => {
              const active = sw.id === s.switchId;
              return (
                <button
                  key={sw.id}
                  onClick={() => {
                    s.setSwitchId(sw.id);
                    playKey(); // 고르는 즉시 들려준다
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 ring-1 ring-[var(--accent)]/40"
                      : "border-[var(--paper)]/15 hover:border-[var(--paper)]/45 hover:bg-[var(--paper)]/5"
                  }`}
                >
                  <Spectrum profile={sw} active={active} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`text-sm font-bold ${active ? "text-[var(--accent)]" : ""}`}
                      >
                        {sw.name}
                      </span>
                      {active && <span className="text-[10px] text-[var(--accent)]">●</span>}
                    </span>
                    <span className="block text-[10px] leading-snug opacity-60">
                      {t(sw.descriptionKey)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ 시각 요소 */

/** 5개 대역의 에너지 분포. 프로파일 숫자에서 바로 뽑아 항상 소리와 일치한다. */
const BANDS = [110, 320, 950, 2600, 6000];

function spectrum(p: SwitchProfile): number[] {
  const sources: Array<{ freq: number; gain: number }> = [
    { freq: p.body.freq, gain: p.body.gain },
    { freq: p.release.freq, gain: p.release.gain * 0.5 },
  ];
  if (p.click) sources.push({ freq: p.click.freq, gain: p.click.gain });
  if (p.clickTail) sources.push({ freq: p.clickTail.freq, gain: p.clickTail.gain });
  if (p.ping) sources.push({ freq: p.ping.freq, gain: p.ping.gain * 2 });

  const raw = BANDS.map((band) => {
    let sum = 0;
    for (const src of sources) {
      // 옥타브 거리로 감쇠 — 로그 스케일이라야 귀가 듣는 것과 맞는다
      const octaves = Math.abs(Math.log2(src.freq / band));
      sum += src.gain * Math.exp(-(octaves * octaves) / 1.4);
    }
    // 로우패스가 걸린 프로파일은 고역을 실제로 깎는다
    if (p.lowpass && band > p.lowpass) sum *= p.lowpass / band;
    return sum;
  });

  const max = Math.max(...raw, 0.001);
  return raw.map((v) => Math.max(0.12, v / max));
}

function Spectrum({ profile, active }: { profile: SwitchProfile; active: boolean }) {
  const bars = spectrum(profile);
  return (
    <span className="flex h-7 w-8 shrink-0 items-end gap-[2px]" aria-hidden>
      {bars.map((v, i) => (
        <span
          key={i}
          className={`w-full rounded-sm ${active ? "bg-[var(--accent)]" : "bg-[var(--paper)]/35"}`}
          style={{ height: `${Math.round(v * 100)}%` }}
        />
      ))}
    </span>
  );
}

function KeyGlyph({ muted }: { muted: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <rect
        x="1.5"
        y="3.5"
        width="13"
        height="9"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        opacity={muted ? 0.5 : 1}
      />
      <rect x="4" y="6" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="7" y="6" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="10" y="6" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="4.5" y="9.5" width="7" height="1.6" rx="0.6" fill="currentColor" />
    </svg>
  );
}
