"use client";

/**
 * 지도 캔버스와 렌더 루프.
 *
 * 이 컴포넌트는 마운트 이후 사실상 리렌더되지 않는다. 게임 상태는 전부
 * useGame.getState() 로 "구독 없이" 읽는다 — 구독하면 프레임마다 React 가
 * 깨어나고, 그 비용이 곧 키 입력 지연이 된다.
 */

import { useEffect, useRef } from "react";
import { Scene } from "@/lib/render/scene";
import { useGame } from "@/lib/store";
import { readTuning } from "@/lib/tuning";
import { PALETTES, type PaletteId } from "@/lib/render/palette";
import type { Line } from "@/lib/types";

interface Props {
  line: Line;
  paletteId: PaletteId;
}

export default function MapView({ line, paletteId }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paletteRef = useRef(paletteId);

  // 팔레트를 ref 로 넘기는 이유: 이게 바뀐다고 렌더 루프를 재시작할 필요가 없다.
  useEffect(() => {
    paletteRef.current = paletteId;
  }, [paletteId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new Scene(canvas);
    scene.setLine(line);
    scene.setLineColor(line.color);

    const parent = canvas.parentElement!;
    const resize = () => scene.resize(parent.clientWidth, parent.clientHeight);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(parent);

    // 도착 플래시는 스토어 구독으로 받되, 값은 지역 변수에만 넣어 리렌더를 막는다
    let flash = 0;
    const unsubscribe = useGame.subscribe((state, prev) => {
      if (state.flash && state.flash !== prev.flash) flash = 1;
    });

    let raf = 0;
    let last = performance.now();

    const frame = (dt: number) => {
      const { motion, index, phase, mode } = useGame.getState();
      if (phase === "playing" || phase === "finished") motion.update(dt, index);

      flash = Math.max(0, flash - dt * 2.2);

      try {
        scene.render({
          motion,
          currentIndex: index,
          tuning: readTuning(),
          palette: PALETTES[paletteRef.current],
          flash,
          hideNames: mode === "blind",
        });
      } catch (err) {
        (window as unknown as { __err?: unknown }).__err = String(err);
        const c = canvas.getContext("2d");
        if (c) {
          c.fillStyle = "#f00";
          c.font = "13px monospace";
          c.fillText(String(err).slice(0, 120), 12, 24);
        }
      }
    };

    const loop = (now: number) => {
      // 탭이 백그라운드로 갔다 오면 dt 가 튄다. 자르지 않으면 열차가 순간이동한다.
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frame(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // 개발용: rAF 가 멈추는 환경(백그라운드 탭, 헤드리스 검증)에서 수동으로 프레임을 민다
    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __ttStep?: (n: number, dt?: number) => void }).__ttStep = (
        n,
        dt = 1 / 60,
      ) => {
        for (let i = 0; i < n; i++) frame(dt);
      };
    }

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      unsubscribe();
    };
  }, [line]);

  return (
    <div className="absolute inset-0">
      <canvas ref={canvasRef} className="block h-full w-full" />
      {/* Esri·OpenStreetMap 타일 저작자 표시 */}
      <div className="pointer-events-none absolute bottom-1 right-2 text-[9px] text-[var(--ink)]/55 mix-blend-multiply">
        Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors
      </div>
    </div>
  );
}
