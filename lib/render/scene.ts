/**
 * 지도 렌더러.
 *
 * 실제 런던 지도 위에 노선과 열차를 그린다. 메트로타이핑 계열의 포맷이되,
 * 우리만의 것이 하나 얹힌다: **역마다 그 역의 랜드마크가 지도 위에 서 있다.**
 * 웨스트민스터를 치면 빅벤이 옆으로 흘러 나간다. 이 한 장면이 전부다.
 *
 * 이 파일은 React 를 모른다. 상태를 받아서 그리기만 한다.
 */

import type { Line } from "../types";
import type { Tuning } from "../tuning";
import type { Motion } from "../motion";
import type { Palette } from "./palette";
import { drawLandmark, landmarkSpec } from "./landmarks";
import { TileCache, type TileTheme } from "./tiles";
import { project, TILE_SIZE, type WorldPoint } from "./mercator";
import { bearingAt, positionAt, progressAt, routeCoordinates, type LngLat } from "../geo";

/** 가장 큰 랜드마크(더 샤드, 78)가 차지할 픽셀 높이의 상한 */
const LANDMARK_REFERENCE_HEIGHT = 78;

export interface Frame {
  motion: Motion;
  currentIndex: number;
  tuning: Tuning;
  palette: Palette;
  /** 0~1, 도착 플래시 강도 */
  flash: number;
  /** Blind 모드 — 아직 안 지나온 역의 이름을 가린다 */
  hideNames: boolean;
}

export class Scene {
  private ctx: CanvasRenderingContext2D;
  private tiles: TileCache;
  private line: Line | null = null;
  private coords: LngLat[] = [];
  private grain: HTMLCanvasElement | null = null;

  width = 0;
  height = 0;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("2D 컨텍스트를 못 얻었습니다");
    this.ctx = ctx;
    this.canvas = canvas;
    // 타일이 도착하면 다음 프레임에 자연히 반영된다. 여기선 아무것도 안 해도 된다.
    this.tiles = new TileCache(() => {});
  }

  private canvas: HTMLCanvasElement;

  setLine(line: Line) {
    this.line = line;
    this.coords = routeCoordinates(line);
  }

  resize(cssWidth: number, cssHeight: number) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = cssWidth;
    this.height = cssHeight;
  }

  render(frame: Frame) {
    const { tuning: t, palette: p, motion } = frame;
    if (!this.line) return;

    const progress = progressAt(motion.traveled, t, this.coords.length);
    const trainPos = positionAt(this.coords, progress);
    const zoom = t.zoom;

    // 정수 줌의 타일을 받아 소수 줌만큼 확대한다 — 줌 슬라이더가 부드럽게 먹는다
    const tileZ = Math.max(0, Math.min(16, Math.round(zoom)));
    const tileScale = Math.pow(2, zoom - tileZ);

    const cam = project(trainPos[0], trainPos[1], zoom);
    const toScreen = (lngLat: LngLat): WorldPoint => {
      const w = project(lngLat[0], lngLat[1], zoom);
      return { x: w.x - cam.x + this.width / 2, y: w.y - cam.y + this.height / 2 };
    };

    const theme: TileTheme = p.name.includes("Dusk") ? "dark" : "light";

    this.drawTiles(theme, tileZ, tileScale, cam, zoom, p);
    this.drawRoute(toScreen, progress);
    this.drawLandmarks(toScreen, p, frame.currentIndex);
    this.drawStations(toScreen, p, frame);
    this.drawTrain(toScreen(trainPos), p, bearingAt(this.coords, progress), motion, t);

    if (frame.flash > 0) this.drawFlash(frame.flash, p);
    if (t.grain > 0) this.drawGrain(t.grain);
  }

  /* ------------------------------------------------------------------ 타일 */

  private drawTiles(
    theme: TileTheme,
    tileZ: number,
    tileScale: number,
    cam: WorldPoint,
    zoom: number,
    p: Palette,
  ) {
    const { ctx } = this;
    ctx.fillStyle = p.skyBottom;
    ctx.fillRect(0, 0, this.width, this.height);

    // 화면을 덮는 타일 범위
    const size = TILE_SIZE * tileScale;
    const scaleFromZ = Math.pow(2, zoom - tileZ);
    const camAtZ = { x: cam.x / scaleFromZ, y: cam.y / scaleFromZ };
    const left = camAtZ.x - this.width / 2 / tileScale;
    const top = camAtZ.y - this.height / 2 / tileScale;

    const x0 = Math.floor(left / TILE_SIZE);
    const y0 = Math.floor(top / TILE_SIZE);
    const x1 = Math.floor((left + this.width / tileScale) / TILE_SIZE);
    const y1 = Math.floor((top + this.height / tileScale) / TILE_SIZE);

    // 회색조로 눌러서 노선 컬러와 랜드마크가 앞으로 나오게 한다.
    // 지도가 화려하면 우리가 그린 것들이 전부 묻힌다.
    ctx.filter = theme === "dark" ? "grayscale(0.5)" : "grayscale(0.55) brightness(1.03)";
    for (let tx = x0; tx <= x1; tx++) {
      for (let ty = y0; ty <= y1; ty++) {
        const img = this.tiles.get(theme, tileZ, tx, ty);
        if (!img) continue;
        const sx = (tx * TILE_SIZE - camAtZ.x) * tileScale + this.width / 2;
        const sy = (ty * TILE_SIZE - camAtZ.y) * tileScale + this.height / 2;
        // 인접 타일 사이의 1px 틈을 막으려고 살짝 크게 그린다
        ctx.drawImage(img, sx, sy, size + 1, size + 1);
      }
    }
    ctx.filter = "none";

    // 종이색 물들이기 — 이것 하나로 남의 지도가 우리 지도가 된다
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = theme === "dark" ? 0.55 : 0.42;
    ctx.fillStyle = theme === "dark" ? p.skyTop : p.paper;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ 노선 */

  private drawRoute(toScreen: (c: LngLat) => WorldPoint, progress: number) {
    const { ctx } = this;
    const pts = this.coords.map(toScreen);
    const width = Math.max(6, this.height * 0.014);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 흰 케이싱을 먼저 깐다. 노선도의 오래된 기법이고, 이게 없으면
    // Jubilee 처럼 회색인 노선은 회색 지도 위에서 그냥 사라진다.
    ctx.lineWidth = width + Math.max(4, width * 0.55);
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    ctx.lineWidth = width;
    ctx.strokeStyle = this.lineColor;

    // 남은 구간 — 옅게
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    // 지나온 구간 — 진하게. 진행률이 지도 위에 그대로 남는다.
    ctx.globalAlpha = 1;
    const done = Math.floor(progress);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i <= done; i++) ctx.lineTo(pts[i].x, pts[i].y);
    const head = toScreen(positionAt(this.coords, progress));
    ctx.lineTo(head.x, head.y);
    ctx.stroke();
  }

  private drawLandmarks(
    toScreen: (c: LngLat) => WorldPoint,
    p: Palette,
    currentIndex: number,
  ) {
    const { ctx } = this;
    if (!this.line) return;
    const maxHeight = Math.min(this.height * 0.26, 210);

    this.line.stations.forEach((station, i) => {
      if (!station.landmark) return;
      // 중심부는 역 간격이 좁아 랜드마크가 서로를 가린다.
      // 지금 구간 근처만 세워야 화면이 읽힌다.
      if (Math.abs(i - currentIndex) > 4) return;
      const spec = landmarkSpec(station.landmark.id);
      if (!spec) return;

      const pt = toScreen([station.lon, station.lat]);
      const h = (spec.height / LANDMARK_REFERENCE_HEIGHT) * maxHeight;
      const halfW = (h * spec.aspect) / 2;
      if (pt.x + halfW < 0 || pt.x - halfW > this.width) return;

      // 아직 도달하지 않은 랜드마크는 옅게 — "앞에 뭔가 있다"는 예고가
      // 다음 역을 치게 만든다. 지나치고 나면 또렷하게 남는다.
      const ahead = i > currentIndex;
      // 역 점보다 확실히 위에 세운다. 겹치면 열차 마커와 역명이 모두 안 읽힌다.
      const baseY = pt.y - Math.max(26, this.height * 0.04);
      drawLandmark(ctx, station.landmark.id, pt.x, baseY, h, p, ahead ? 0.4 : 1);

      // 랜드마크와 역을 잇는 가는 선 — 없으면 공중에 떠 보인다
      ctx.globalAlpha = ahead ? 0.25 : 0.5;
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pt.x, baseY);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }

  private drawStations(
    toScreen: (c: LngLat) => WorldPoint,
    p: Palette,
    frame: Frame,
  ) {
    const { ctx } = this;
    if (!this.line) return;

    const r = Math.max(5, this.height * 0.011);
    const font = Math.max(11, Math.round(this.height * 0.021));

    this.line.stations.forEach((station, i) => {
      const pt = toScreen([station.lon, station.lat]);
      if (pt.x < -140 || pt.x > this.width + 140) return;

      const passed = i < frame.currentIndex;
      const current = i === frame.currentIndex;

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = p.paper;
      ctx.fill();
      ctx.lineWidth = Math.max(2.5, r * 0.55);
      ctx.strokeStyle = this.lineColor;
      ctx.globalAlpha = passed || current ? 1 : 0.45;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // 다음에 쳐야 할 역은 링을 하나 더 둘러 눈에 띄게 한다
      if (current) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 2.1, 0, Math.PI * 2);
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      const hidden = frame.hideNames && !passed && !current;
      const label = hidden ? "•••" : station.name;
      ctx.font = `${current ? 700 : 600} ${font}px var(--font-geist-sans), system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      // 열차 마커가 현재 역 위에 올라앉으므로 라벨은 그보다 아래로 내린다
      const ty = pt.y + Math.max(r * 1.9, this.height * 0.042);

      // 지도 위 글자는 헤일로가 없으면 읽히지 않는다
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = p.paper;
      ctx.globalAlpha = passed || current ? 0.95 : 0.55;
      ctx.strokeText(label, pt.x, ty);
      ctx.fillStyle = p.ink;
      ctx.fillText(label, pt.x, ty);
      ctx.globalAlpha = 1;

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    });
  }

  /** 열차 — 항상 화면 중앙. 지도가 대신 흐른다. */
  private drawTrain(
    pt: WorldPoint,
    p: Palette,
    bearing: number,
    motion: Motion,
    t: Tuning,
  ) {
    const { ctx } = this;
    const r = Math.max(15, this.height * 0.028);
    // 달릴 때만 미세하게 흔들린다. 정차 중 흔들리면 글자가 읽기 싫어진다.
    const bob = Math.sin(performance.now() / 50) * motion.intensity * t.motionScale * 1.5;

    ctx.save();
    ctx.translate(pt.x, pt.y + bob);

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = p.paper;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.lineColor;
    ctx.stroke();

    // 진행 방향으로 도는 열차 몸통
    ctx.rotate((bearing * Math.PI) / 180);
    ctx.beginPath();
    ctx.roundRect(-r * 0.36, -r * 0.6, r * 0.72, r * 1.15, r * 0.24);
    ctx.fillStyle = this.lineColor;
    ctx.fill();
    ctx.fillStyle = p.paper;
    ctx.fillRect(-r * 0.24, -r * 0.42, r * 0.48, r * 0.3);
    ctx.restore();
  }

  private lineColor = "#A0A5A9";
  setLineColor(color: string) {
    this.lineColor = color;
  }

  private drawFlash(strength: number, p: Palette) {
    const { ctx } = this;
    ctx.globalAlpha = strength * 0.16;
    ctx.fillStyle = p.paper;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalAlpha = 1;
  }

  /** 종이 질감. 이것 하나로 "지도 스크린샷"이 "인쇄물"로 넘어간다. */
  private drawGrain(strength: number) {
    if (!this.grain) this.grain = makeGrainTile();
    const { ctx } = this;
    ctx.globalAlpha = strength;
    const pattern = ctx.createPattern(this.grain, "repeat");
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    ctx.globalAlpha = 1;
  }
}

function makeGrainTile(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + Math.random() * 135;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
