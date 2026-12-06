"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import MapView from "./MapView";
import Hud from "./Hud";
import ResultScreen from "./ResultScreen";
import StartScreen from "./StartScreen";
import { sliceLine } from "@/lib/segment";
import { todayUTC } from "@/lib/daily";
import StationBar from "./StationBar";
import TuningPanel from "./TuningPanel";
import TypingInput from "./TypingInput";
import { useGame } from "@/lib/store";
import { useTuning } from "@/lib/tuning";
import SoundSettings from "./SoundSettings";
import LanguageToggle from "./LanguageToggle";
import type { PaletteId } from "@/lib/render/palette";
import type { Line } from "@/lib/types";

export default function Game({ line }: { line: Line }) {
  const phase = useGame((s) => s.phase);
  const index = useGame((s) => s.index);
  const mode = useGame((s) => s.mode);
  const flash = useGame((s) => s.flash);
  const start = useGame((s) => s.start);
  const router = useRouter();
  const searchParams = useSearchParams();

  const [palette, setPalette] = useState<PaletteId>("day");
  /**
   * 실제로 달리는 노선. 구간을 고르면 잘라낸 "짧은 노선"이 되고, 그 뒤로는
   * 게임의 어느 부분도 이게 조각이라는 걸 알 필요가 없다 (lib/segment.ts).
   */
  const [route, setRoute] = useState<Line>(line);
  /** 공유 URL 이 같은 구간을 그대로 되살릴 수 있도록 고른 인덱스를 들고 있는다 */
  const [pick, setPick] = useState<{ from: number; to: number }>({
    from: 0,
    to: line.stations.length - 1,
  });
  /** Daily Ride 로 들어왔으면 그 날짜. 결과 화면·HUD·saveRun 이 이 값으로 배지를 단다 */
  const [dailyDate, setDailyDate] = useState<string | undefined>(undefined);

  // Daily Ride 링크(?daily=&from=&to=)로 들어왔으면 시작 화면을 건너뛰고 바로 탄다.
  // 날짜가 오늘이 아니거나 인덱스가 이 노선 범위를 벗어나면 조용히 평소 시작 화면으로.
  useEffect(() => {
    const applyDailyLink = () => {
      const daily = searchParams.get("daily");
      const fromRaw = searchParams.get("from");
      const toRaw = searchParams.get("to");
      if (!daily || fromRaw === null || toRaw === null) return;
      if (daily !== todayUTC()) return;

      const from = Number(fromRaw);
      const to = Number(toRaw);
      const last = line.stations.length - 1;
      if (!Number.isInteger(from) || !Number.isInteger(to)) return;
      if (from < 0 || from > last || to < 0 || to > last) return;

      const segment = sliceLine(line, from, to);
      setRoute(segment);
      setPick({ from, to });
      setDailyDate(daily);
      start(segment, "journey");
    };
    applyDailyLink();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 마운트 시 한 번만: 링크로 들어온 순간만 자동 시작한다
  }, []);

  // 도착 플래시는 잠깐만 띄운다 — 오래 두면 다음 역 입력을 가린다
  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => useGame.getState().clearFlash(), 2200);
    return () => window.clearTimeout(id);
  }, [flash]);

  // OS 의 "동작 줄이기" 설정을 존중한다. 이걸 무시하면 멀미로 이탈한다.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) useTuning.getState().set("motionScale", 0.15);
  }, []);

  // Esc 로 바로 재시작. playing/finished 에서만 동작하고, phase 는 리스너를 다시
  // 묶지 않도록 getState() 로 읽는다 — route/mode 가 안 바뀌면 리스너도 그대로 유지된다.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      const phase = useGame.getState().phase;
      if (phase !== "playing" && phase !== "finished") return;
      e.preventDefault();
      start(route, mode);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [route, mode, start]);

  const station = route.stations[index];
  const isLast = index >= route.stations.length - 1;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[var(--ink)]">
      <MapView line={route} paletteId={palette} />

      {phase === "ready" && (
        <StartScreen
          line={line}
          onStart={({ mode: m, fromIndex, toIndex }) => {
            const segment = sliceLine(line, fromIndex, toIndex);
            setRoute(segment);
            setPick({ from: fromIndex, to: toIndex });
            setDailyDate(undefined);
            start(segment, m);
          }}
        />
      )}

      {phase !== "ready" && (
        <>
          <Hud line={route} daily={dailyDate !== undefined} />

          {/* 도착한 역의 랜드마크 소개 — 이 게임에서 유일한 "읽을거리"다 */}
          {flash?.landmark && (
            <div className="pointer-events-none absolute inset-x-0 top-24 z-10 flex justify-center px-4">
              <div className="max-w-md rounded-xl bg-[var(--ink)]/90 px-4 py-3 text-center shadow-xl backdrop-blur">
                <div className="text-sm font-bold text-[var(--accent)]">
                  {flash.landmark.title}
                </div>
                <div className="text-xs text-[var(--paper)]/80">{flash.landmark.blurb}</div>
              </div>
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-6 sm:pb-8">
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-3">
              <StationBar line={route} index={index} blind={mode === "blind"} />
              {phase === "playing" && (
                <TypingInput
                  key={station.id}
                  station={station}
                  blind={mode === "blind"}
                  isLast={isLast}
                />
              )}
            </div>
          </div>

        </>
      )}

      {/* 시작 화면에서도 열려 있어야 한다 — 스위치와 언어는 치기 전에 정하는 것들이다.
          다만 좁은 화면에서 달리는 중에는 감춘다: 입력창 바로 위에 겹쳐서
          정작 중요한 것을 가리고, 주행 중에 언어를 바꾸는 사람은 없다. */}
      <div
        className={`absolute bottom-3 left-3 z-30 items-end gap-2 ${
          phase === "playing" ? "hidden sm:flex" : "flex"
        }`}
      >
        <SoundSettings />
        <LanguageToggle />
        <IconToggle
          active={palette === "dusk"}
          onClick={() => setPalette((p) => (p === "day" ? "dusk" : "day"))}
        >
          {palette}
        </IconToggle>
      </div>

      {phase === "finished" && (
        <ResultScreen
          line={route}
          pick={pick}
          daily={dailyDate}
          onRestart={() => start(route, mode)}
          // 완주 뒤에는 같은 노선의 시작 화면이 아니라 노선 목록으로 보낸다 —
          // "한 번 더"는 옆 버튼에 있고, 여기서 원하는 건 다음 노선이다.
          onExit={() => router.push("/")}
        />
      )}

      <TuningPanel />
    </div>
  );
}

function IconToggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded border bg-[var(--ink)]/70 px-2 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
        active
          ? "border-[var(--accent)] text-[var(--accent)]"
          : "border-[var(--paper)]/25 text-[var(--paper)]/60"
      }`}
    >
      {children}
    </button>
  );
}
