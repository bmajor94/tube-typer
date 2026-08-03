/**
 * 랜드마크를 캔버스 벡터로 직접 그린다.
 *
 * PNG 를 안 쓰는 이유:
 *   - 생성 이미지 11장은 아무리 프롬프트를 통일해도 스타일이 미묘하게 어긋난다.
 *     같은 손이 그린 게 아니면 화면에 나란히 놓았을 때 바로 티가 난다.
 *   - 벡터는 어느 거리에서도 선명하고, 페이로드가 0바이트다.
 *   - 팔레트를 바꾸면 11개가 동시에 따라온다 (스킨 시스템의 전제).
 *
 * 좌표계: 각 draw() 안에서 y 는 위가 +, 바닥이 0, 꼭대기가 1 이다.
 * x 는 같은 스케일이며 좌우 폭이 곧 aspect 가 된다.
 */

import type { Palette } from "./palette";

export interface LandmarkSpec {
  /** 가로/세로 비율 */
  aspect: number;
  /** 월드 단위 높이 — 다른 건물(20~30)과 비교되는 스케일 */
  height: number;
  draw(ctx: CanvasRenderingContext2D, p: Palette): void;
}

/** 로컬 좌표계에서 굵기 1px 을 만들기 위한 값 (draw 진입 시 세팅) */
let unit = 0.004;

function outline(ctx: CanvasRenderingContext2D, p: Palette, width = 2) {
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = unit * width;
  ctx.stroke();
}

function box(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
) {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
  outline(ctx, p);
}

/** 규칙적인 창문 격자 — 포스터 스타일의 리듬을 만드는 핵심 요소 */
function windowGrid(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
) {
  const gapX = w / (cols * 2 + 1);
  const gapY = h / (rows * 2 + 1);
  ctx.fillStyle = p.window;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.fillRect(x + gapX * (c * 2 + 1), y + gapY * (r * 2 + 1), gapX, gapY);
    }
  }
}

export const LANDMARKS: Record<string, LandmarkSpec> = {
  /* ------------------------------------------------------------- Big Ben */
  "big-ben": {
    aspect: 0.78,
    height: 62,
    draw(ctx, p) {
      // 의사당 파사드 (오른쪽, 낮고 넓게)
      box(ctx, p, 0.06, 0, 0.32, 0.46, p.facade[0]);
      windowGrid(ctx, p, 0.06, 0, 0.32, 0.46, 5, 3);
      // 지붕 첨탑들
      ctx.fillStyle = p.facadeShadow;
      for (let i = 0; i < 4; i++) {
        const x = 0.09 + i * 0.08;
        ctx.beginPath();
        ctx.moveTo(x, 0.46);
        ctx.lineTo(x + 0.02, 0.54);
        ctx.lineTo(x + 0.04, 0.46);
        ctx.closePath();
        ctx.fill();
      }

      // 시계탑 본체
      box(ctx, p, -0.15, 0, 0.2, 0.74, p.facade[0]);
      // 세로 리브
      ctx.strokeStyle = p.facadeShadow;
      ctx.lineWidth = unit * 1.5;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-0.15 + (0.2 / 4) * i, 0.06);
        ctx.lineTo(-0.15 + (0.2 / 4) * i, 0.66);
        ctx.stroke();
      }
      // 시계판
      ctx.beginPath();
      ctx.arc(-0.05, 0.72, 0.072, 0, Math.PI * 2);
      ctx.fillStyle = p.window;
      ctx.fill();
      outline(ctx, p, 2.5);
      ctx.beginPath();
      ctx.moveTo(-0.05, 0.72);
      ctx.lineTo(-0.05, 0.775);
      ctx.moveTo(-0.05, 0.72);
      ctx.lineTo(-0.012, 0.72);
      outline(ctx, p, 2);

      // 종탑 + 첨탑
      box(ctx, p, -0.16, 0.8, 0.22, 0.08, p.facade[0]);
      ctx.beginPath();
      ctx.moveTo(-0.17, 0.88);
      ctx.lineTo(-0.05, 1.0);
      ctx.lineTo(0.07, 0.88);
      ctx.closePath();
      ctx.fillStyle = p.accentDeep;
      ctx.fill();
      outline(ctx, p);
    },
  },

  /* ----------------------------------------------------------- London Eye */
  "london-eye": {
    aspect: 1.0,
    height: 54,
    draw(ctx, p) {
      const cx = 0;
      const cy = 0.56;
      const r = 0.42;

      // A 프레임 지지대
      ctx.beginPath();
      ctx.moveTo(-0.44, 0);
      ctx.lineTo(cx - 0.02, cy);
      ctx.moveTo(-0.28, 0);
      ctx.lineTo(cx - 0.02, cy);
      ctx.strokeStyle = p.facadeShadow;
      ctx.lineWidth = unit * 4;
      ctx.stroke();

      // 스포크 — 얇게 그려야 뒤가 비쳐서 가볍게 보인다
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = unit * 1;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.stroke();

      // 림
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = unit * 3.5;
      ctx.stroke();

      // 캡슐
      ctx.fillStyle = p.window;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.cos(a) * (r + 0.022),
          cy + Math.sin(a) * (r + 0.022),
          0.026,
          0.018,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        outline(ctx, p, 1);
      }

      // 허브
      ctx.beginPath();
      ctx.arc(cx, cy, 0.05, 0, Math.PI * 2);
      ctx.fillStyle = p.facadeShadow;
      ctx.fill();
    },
  },

  /* ------------------------------------------------------------ The Shard */
  "the-shard": {
    aspect: 0.42,
    height: 78,
    draw(ctx, p) {
      // 여덟 조각이 꼭대기에서 못 만나고 벌어지는 실루엣
      ctx.beginPath();
      ctx.moveTo(-0.2, 0);
      ctx.lineTo(-0.035, 0.94);
      ctx.lineTo(-0.012, 0.82);
      ctx.lineTo(0.012, 1.0);
      ctx.lineTo(0.038, 0.86);
      ctx.lineTo(0.2, 0);
      ctx.closePath();
      ctx.fillStyle = p.facade[2];
      ctx.fill();
      outline(ctx, p);

      // 유리 멀리언
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = p.window;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = unit * 1.2;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 0.05, 0);
        ctx.lineTo(i * 0.012, 1);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.18;
      for (let i = 1; i < 16; i++) {
        ctx.beginPath();
        ctx.moveTo(-0.25, i / 16);
        ctx.lineTo(0.25, i / 16);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  /* ---------------------------------------------------- One Canada Square */
  "one-canada-square": {
    aspect: 0.72,
    height: 66,
    draw(ctx, p) {
      // 양옆 저층 타워
      box(ctx, p, -0.36, 0, 0.16, 0.5, p.facade[4]);
      windowGrid(ctx, p, -0.36, 0, 0.16, 0.5, 3, 8);
      box(ctx, p, 0.2, 0, 0.16, 0.56, p.facade[4]);
      windowGrid(ctx, p, 0.2, 0, 0.16, 0.56, 3, 9);

      // 본탑
      box(ctx, p, -0.15, 0, 0.3, 0.86, p.facade[2]);
      windowGrid(ctx, p, -0.15, 0.02, 0.3, 0.82, 5, 16);

      // 피라미드 지붕
      ctx.beginPath();
      ctx.moveTo(-0.15, 0.86);
      ctx.lineTo(0, 1.0);
      ctx.lineTo(0.15, 0.86);
      ctx.closePath();
      ctx.fillStyle = p.facadeShadow;
      ctx.fill();
      outline(ctx, p);
    },
  },

  /* --------------------------------------------------------------- The O2 */
  "the-o2": {
    aspect: 1.7,
    height: 34,
    draw(ctx, p) {
      // 마스트가 돔보다 먼저 — 뒤에 깔려야 한다
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = unit * 2.2;
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const x = -0.78 + t * 1.56;
        const dome = Math.sqrt(Math.max(0, 1 - (x / 0.8) ** 2)) * 0.52;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x * 0.86, dome + 0.42);
        ctx.stroke();
      }

      // 돔
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.8, 0.52, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = p.paper;
      ctx.fill();
      outline(ctx, p, 2.5);

      // 방사형 심 라인
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.8, 0.52, 0, 0, Math.PI);
      ctx.clip();
      ctx.strokeStyle = p.ink;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = unit;
      for (let i = 1; i < 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 1.2, Math.sin(a) * 1.2);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  /* ------------------------------------------------------ Wembley Stadium */
  "wembley-stadium": {
    aspect: 1.6,
    height: 38,
    draw(ctx, p) {
      // 아치가 주인공 — 경기장보다 먼저 눈에 들어와야 한다
      ctx.beginPath();
      ctx.moveTo(-0.72, 0.08);
      ctx.quadraticCurveTo(0, 1.42, 0.72, 0.08);
      ctx.strokeStyle = p.facadeShadow;
      ctx.lineWidth = unit * 5;
      ctx.stroke();

      // 아치 케이블
      ctx.strokeStyle = p.ink;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = unit;
      for (let i = 1; i < 12; i++) {
        const t = i / 12;
        const ax = -0.72 + t * 1.44;
        const ay = (1 - t) * t * 4 * 0.66 + 0.08;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax * 0.7, 0.42);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 경기장 보울
      ctx.beginPath();
      ctx.ellipse(0, 0.1, 0.62, 0.34, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = p.paper;
      ctx.fill();
      outline(ctx, p, 2);
      box(ctx, p, -0.62, 0, 1.24, 0.12, p.facade[0]);
    },
  },

  /* -------------------------------------------------- Buckingham Palace */
  "buckingham-palace": {
    aspect: 1.9,
    height: 26,
    draw(ctx, p) {
      box(ctx, p, -0.9, 0, 1.8, 0.72, p.facade[0]);
      windowGrid(ctx, p, -0.9, 0.06, 1.8, 0.6, 13, 3);
      // 중앙 페디먼트
      box(ctx, p, -0.26, 0.66, 0.52, 0.14, p.facade[3]);
      ctx.beginPath();
      ctx.moveTo(-0.3, 0.8);
      ctx.lineTo(0, 0.95);
      ctx.lineTo(0.3, 0.8);
      ctx.closePath();
      ctx.fillStyle = p.facadeShadow;
      ctx.fill();
      outline(ctx, p);
      // 난간
      ctx.fillStyle = p.facadeShadow;
      for (let i = 0; i < 22; i++) ctx.fillRect(-0.88 + i * 0.082, 0.72, 0.02, 0.05);
    },
  },

  /* ----------------------------------------------------------- Tate Modern */
  "tate-modern": {
    aspect: 1.25,
    height: 34,
    draw(ctx, p) {
      box(ctx, p, -0.62, 0, 1.24, 0.5, p.facade[1]);
      windowGrid(ctx, p, -0.62, 0.05, 1.24, 0.4, 11, 3);
      // 굴뚝
      box(ctx, p, -0.1, 0.5, 0.2, 0.5, p.facade[1]);
      ctx.fillStyle = p.window;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(-0.1, 0.92, 0.2, 0.06);
      ctx.globalAlpha = 1;
    },
  },

  /* ----------------------------------------------------------- Abbey Road */
  "abbey-road": {
    aspect: 1.5,
    height: 20,
    draw(ctx, p) {
      // 타운하우스
      box(ctx, p, -0.34, 0.16, 0.68, 0.72, p.facade[0]);
      windowGrid(ctx, p, -0.34, 0.3, 0.68, 0.5, 3, 2);
      ctx.beginPath();
      ctx.moveTo(-0.4, 0.88);
      ctx.lineTo(0, 1.0);
      ctx.lineTo(0.4, 0.88);
      ctx.closePath();
      ctx.fillStyle = p.facadeShadow;
      ctx.fill();
      outline(ctx, p);
      // 담장
      box(ctx, p, -0.75, 0.16, 0.4, 0.16, p.facade[4]);
      box(ctx, p, 0.35, 0.16, 0.4, 0.16, p.facade[4]);
      // 횡단보도 — 이 랜드마크의 정체성
      ctx.fillStyle = p.paper;
      for (let i = 0; i < 7; i++) ctx.fillRect(-0.66 + i * 0.19, 0, 0.1, 0.15);
    },
  },

  /* ------------------------------------------------------ 221B Baker Street */
  "baker-street-221b": {
    aspect: 0.62,
    height: 24,
    draw(ctx, p) {
      box(ctx, p, -0.3, 0, 0.6, 0.9, p.facade[1]);
      windowGrid(ctx, p, -0.3, 0.32, 0.6, 0.52, 2, 3);
      // 현관문
      box(ctx, p, -0.1, 0, 0.2, 0.28, p.facadeShadow);
      ctx.beginPath();
      ctx.arc(0, 0.28, 0.1, 0, Math.PI);
      ctx.fillStyle = p.window;
      ctx.fill();
      outline(ctx, p, 1.5);
      // 처마
      box(ctx, p, -0.34, 0.9, 0.68, 0.08, p.facadeShadow);
    },
  },

  /* ------------------------------------------------ ArcelorMittal Orbit */
  "arcelormittal-orbit": {
    aspect: 0.7,
    height: 44,
    draw(ctx, p) {
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = unit * 3;
      // 얽힌 루프들
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        ctx.beginPath();
        ctx.ellipse(
          (t - 0.5) * 0.2,
          0.2 + t * 0.5,
          0.3 - t * 0.12,
          0.16 + t * 0.06,
          t * 1.1,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      // 중심 기둥
      ctx.strokeStyle = p.accentDeep;
      ctx.lineWidth = unit * 4;
      ctx.beginPath();
      ctx.moveTo(-0.04, 0);
      ctx.lineTo(0.02, 0.86);
      ctx.stroke();
      // 전망대
      box(ctx, p, -0.16, 0.84, 0.34, 0.08, p.facade[3]);
    },
  },
};

/**
 * 랜드마크 하나를 화면에 그린다.
 * @param cx    화면상 중심 x
 * @param baseY 바닥이 닿을 화면상 y
 * @param h     화면상 높이 (px)
 */
export function drawLandmark(
  ctx: CanvasRenderingContext2D,
  id: string,
  cx: number,
  baseY: number,
  h: number,
  palette: Palette,
  alpha: number,
): void {
  const spec = LANDMARKS[id];
  if (!spec || h < 2) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, baseY);
  ctx.scale(h, -h); // y 를 위로 뒤집는다 — 건물은 위로 자라는 게 자연스럽다
  ctx.lineJoin = "round";
  unit = 1 / h; // 로컬 단위로 환산한 1px
  spec.draw(ctx, palette);
  ctx.restore();
}

export function landmarkSpec(id: string): LandmarkSpec | undefined {
  return LANDMARKS[id];
}
