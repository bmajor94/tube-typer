"use client";

/**
 * 랜드마크 컨택트 시트 (개발 전용).
 *
 * 랜드마크를 안 보고 그리면 반드시 이상하게 나온다. 게임 안에서 확인하려면
 * 그 역까지 타이핑해서 가야 하는데, 스무 개를 그리는 동안 그걸 반복할 수는 없다.
 * 여기서는 **실제 렌더러(drawLandmark)** 를 그대로 써서 전부를 한 화면에 늘어놓는다.
 * 별도 렌더 하네스를 만들면 그 하네스만 예쁘고 게임 안은 다르게 보이는 사고가 난다.
 *
 * 실제 크기 비교가 목적이므로 spec.height 비율을 유지한 채 그린다 —
 * 전부 같은 크기로 그리면 샤드와 애비로드가 같은 건물처럼 보인다.
 */

import { useEffect, useRef, useState } from "react";
import { LANDMARKS, drawLandmark } from "@/lib/render/landmarks";
import { PALETTES, type PaletteId } from "@/lib/render/palette";

const CELL = 300;
const COLS = 4;

export default function LandmarkSheet() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paletteId, setPaletteId] = useState<PaletteId>("day");
  const [trueScale, setTrueScale] = useState(true);

  // 한 화면에 다 넣으면 스무 개를 넘는 순간 하나하나가 너무 작아져서
  // "어색한 곳"을 못 찾는다. 8개씩 끊어 본다.
  const [page, setPage] = useState(0);
  const allIds = Object.keys(LANDMARKS);
  const pages = Math.ceil(allIds.length / 8);
  const ids = allIds.slice(page * 8, page * 8 + 8);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rows = Math.ceil(ids.length / COLS);
    const dpr = window.devicePixelRatio || 1;
    const w = COLS * CELL;
    const h = rows * CELL;

    // 시트는 **한 화면에 다 들어와야** 쓸모가 있다. 스크롤해서 봐야 하면
    // 두 랜드마크를 나란히 비교할 수가 없고, 그 비교가 이 페이지의 존재 이유다.
    // 그래서 백킹 스토어는 고해상도로 두고 표시 크기만 줄인다.
    const fit = Math.min(1, (window.innerWidth - 48) / w, (window.innerHeight - 96) / h);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w * fit}px`;
    canvas.style.height = `${h * fit}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = PALETTES[paletteId];
    ctx.fillStyle = palette.ground;
    ctx.fillRect(0, 0, w, h);

    const tallest = Math.max(...ids.map((id) => LANDMARKS[id].height));

    ids.forEach((id, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const cx = col * CELL + CELL / 2;
      const baseY = row * CELL + CELL - 34;

      // 셀 경계 — 랜드마크가 칸을 넘는지 바로 보이게
      ctx.strokeStyle = palette.ink;
      ctx.globalAlpha = 0.12;
      ctx.strokeRect(col * CELL, row * CELL, CELL, CELL);
      ctx.globalAlpha = 1;

      // 지면선
      ctx.beginPath();
      ctx.moveTo(col * CELL + 8, baseY);
      ctx.lineTo(col * CELL + CELL - 8, baseY);
      ctx.strokeStyle = palette.ink;
      ctx.globalAlpha = 0.25;
      ctx.stroke();
      ctx.globalAlpha = 1;

      const spec = LANDMARKS[id];
      const drawH = trueScale ? (spec.height / tallest) * (CELL - 60) : CELL - 70;
      drawLandmark(ctx, id, cx, baseY, drawH, palette, 1);

      ctx.fillStyle = palette.ink;
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(id, cx, row * CELL + CELL - 16);
      ctx.globalAlpha = 0.5;
      ctx.fillText(`h${spec.height} · a${spec.aspect}`, cx, row * CELL + CELL - 4);
      ctx.globalAlpha = 1;
    });
  }, [ids, paletteId, trueScale]);

  return (
    <main className="min-h-[100dvh] p-6">
      <div className="mb-4 flex items-center gap-3">
        <h1 className="text-xl font-bold">Landmarks · {allIds.length}</h1>
        <button
          onClick={() => setPage((v) => (v + 1) % pages)}
          className="rounded border border-[var(--paper)]/30 px-2 py-1 font-mono text-xs uppercase"
        >
          page {page + 1}/{pages}
        </button>
        <button
          onClick={() => setPaletteId((v) => (v === "day" ? "dusk" : "day"))}
          className="rounded border border-[var(--paper)]/30 px-2 py-1 font-mono text-xs uppercase"
        >
          {paletteId}
        </button>
        <button
          onClick={() => setTrueScale((v) => !v)}
          className="rounded border border-[var(--paper)]/30 px-2 py-1 font-mono text-xs uppercase"
        >
          {trueScale ? "true scale" : "fit cell"}
        </button>
      </div>
      <canvas ref={canvasRef} className="block" />
    </main>
  );
}
