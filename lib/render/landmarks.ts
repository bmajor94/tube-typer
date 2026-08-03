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

/**
 * 뾰족아치 창 — 고딕 건물(세인트 판크라스)의 성격이 여기서 나온다.
 * 사각 창 격자를 쓰면 아무리 붉게 칠해도 그냥 벽돌 사무실이 된다.
 */
function gothicWindows(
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
      const wx = x + gapX * (c * 2 + 1);
      const wy = y + gapY * (r * 2 + 1);
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx, wy + gapY * 0.6);
      ctx.lineTo(wx + gapX / 2, wy + gapY);
      ctx.lineTo(wx + gapX, wy + gapY * 0.6);
      ctx.lineTo(wx + gapX, wy);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** 고전 건축의 기둥 리듬. 그림자색 세로 막대만으로 충분히 읽힌다. */
function colonnade(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
) {
  ctx.fillStyle = p.facadeShadow;
  const step = w / count;
  for (let i = 0; i < count; i++) {
    ctx.fillRect(x + step * i + step * 0.3, y, step * 0.4, h);
  }
}

/** 삼각 페디먼트/지붕. 이 팔레트에서 지붕은 항상 어두운 삼각형이다. */
function pediment(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  cx: number,
  y: number,
  halfW: number,
  h: number,
) {
  ctx.beginPath();
  ctx.moveTo(cx - halfW, y);
  ctx.lineTo(cx, y + h);
  ctx.lineTo(cx + halfW, y);
  ctx.closePath();
  ctx.fillStyle = p.facadeShadow;
  ctx.fill();
  outline(ctx, p);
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

  /* -------------------------------------------------------- St Pancras */
  // 6개 노선이 지나는 King's Cross St Pancras. 붉은 벽돌 고딕 시계탑이
  // 이 게임에서 가장 여러 번 지나가는 랜드마크가 된다.
  "st-pancras": {
    aspect: 0.95,
    height: 46,
    draw(ctx, p) {
      // 호텔 파사드 (왼쪽으로 길게)
      box(ctx, p, -0.46, 0, 0.6, 0.56, p.facade[1]);
      gothicWindows(ctx, p, -0.46, 0.04, 0.6, 0.48, 6, 3);
      // 급경사 지붕 — 빅토리안 고딕의 인상은 지붕 기울기에서 온다
      ctx.beginPath();
      ctx.moveTo(-0.48, 0.56);
      ctx.lineTo(-0.3, 0.78);
      ctx.lineTo(0.02, 0.78);
      ctx.lineTo(0.16, 0.56);
      ctx.closePath();
      ctx.fillStyle = p.facadeShadow;
      ctx.fill();
      outline(ctx, p);
      // 지붕창
      ctx.fillStyle = p.window;
      for (let i = 0; i < 3; i++) ctx.fillRect(-0.26 + i * 0.1, 0.6, 0.045, 0.06);

      // 시계탑
      box(ctx, p, 0.14, 0, 0.28, 0.78, p.facade[1]);
      gothicWindows(ctx, p, 0.16, 0.1, 0.24, 0.44, 2, 2);
      // 시계판
      ctx.beginPath();
      ctx.arc(0.28, 0.66, 0.078, 0, Math.PI * 2);
      ctx.fillStyle = p.window;
      ctx.fill();
      outline(ctx, p, 2.5);
      ctx.beginPath();
      ctx.moveTo(0.28, 0.66);
      ctx.lineTo(0.28, 0.715);
      ctx.moveTo(0.28, 0.66);
      ctx.lineTo(0.32, 0.66);
      outline(ctx, p, 2);

      // 첨탑 — 액센트는 꼭대기 하나에만
      box(ctx, p, 0.12, 0.78, 0.32, 0.06, p.facadeShadow);
      ctx.beginPath();
      ctx.moveTo(0.12, 0.84);
      ctx.lineTo(0.28, 1.0);
      ctx.lineTo(0.44, 0.84);
      ctx.closePath();
      ctx.fillStyle = p.accentDeep;
      ctx.fill();
      outline(ctx, p);
    },
  },

  /* ---------------------------------------------------------- The Gherkin */
  // 30 St Mary Axe. Liverpool Street 에서 5개 노선이 공유한다.
  "the-gherkin": {
    aspect: 0.44,
    height: 58,
    draw(ctx, p) {
      // 실루엣이 전부인 건물이다. 바닥이 좁고, 아래 3분의 1 에서 배가 부르고,
      // 꼭대기는 한 점으로 모인다. 이 세 가지가 어긋나면 그냥 럭비공이 된다.
      const silhouette = () => {
        ctx.beginPath();
        ctx.moveTo(-0.1, 0);
        ctx.bezierCurveTo(-0.21, 0.16, -0.22, 0.52, -0.12, 0.8);
        ctx.bezierCurveTo(-0.09, 0.92, -0.04, 0.99, 0, 1.0);
        ctx.bezierCurveTo(0.04, 0.99, 0.09, 0.92, 0.12, 0.8);
        ctx.bezierCurveTo(0.22, 0.52, 0.21, 0.16, 0.1, 0);
        ctx.closePath();
      };

      silhouette();
      ctx.fillStyle = p.facade[2];
      ctx.fill();
      outline(ctx, p);

      // 나선 다이아몬드 — 거킨을 거킨이게 하는 유일한 무늬.
      // 촘촘하면 그물처럼 뭉개지므로 굵고 성기게 간다.
      ctx.save();
      silhouette();
      ctx.clip();
      ctx.strokeStyle = p.ink;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = unit * 1.6;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-0.34 + i * 0.13, -0.05);
        ctx.lineTo(0.06 + i * 0.13, 1.05);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0.34 - i * 0.13, -0.05);
        ctx.lineTo(-0.06 - i * 0.13, 1.05);
        ctx.stroke();
      }
      // 어두운 나선 띠 — 한 방향으로만 긋는다. 양방향으로 굵게 그으면
      // 가운데서 만나 커다란 X 가 되고, 그때부터 건물이 아니라 무늬가 된다.
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = p.facadeShadow;
      ctx.lineWidth = unit * 2.5;
      for (const off of [-0.16, 0.1, 0.36]) {
        ctx.beginPath();
        ctx.moveTo(-0.3 + off, -0.05);
        ctx.lineTo(0.1 + off, 1.05);
        ctx.stroke();
      }
      ctx.restore();

      // 꼭대기 렌즈
      ctx.beginPath();
      ctx.ellipse(0, 0.965, 0.03, 0.04, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.accent;
      ctx.fill();
      outline(ctx, p, 1.5);
    },
  },

  /* -------------------------------------------------- St Paul's Cathedral */
  "st-pauls-cathedral": {
    aspect: 1.3,
    height: 44,
    draw(ctx, p) {
      // 본당 — 돔이 주인공이므로 기단은 낮고 좁게 잡는다
      box(ctx, p, -0.65, 0, 1.3, 0.26, p.facade[0]);
      colonnade(ctx, p, -0.62, 0.03, 1.24, 0.2, 12);

      // 서쪽 두 탑 — 가늘고 높아야 돔과 대비가 생긴다
      for (const x of [-0.62, 0.42]) {
        box(ctx, p, x, 0.26, 0.2, 0.3, p.facade[0]);
        colonnade(ctx, p, x + 0.02, 0.3, 0.16, 0.2, 3);
        ctx.beginPath();
        ctx.arc(x + 0.1, 0.56, 0.1, 0, Math.PI);
        ctx.closePath();
        ctx.fillStyle = p.facadeShadow;
        ctx.fill();
        outline(ctx, p);
        ctx.beginPath();
        ctx.moveTo(x + 0.1, 0.66);
        ctx.lineTo(x + 0.1, 0.72);
        outline(ctx, p, 2);
      }

      // 드럼 + 열주 — 돔을 공중에 띄우는 층
      box(ctx, p, -0.3, 0.26, 0.6, 0.26, p.facade[0]);
      colonnade(ctx, p, -0.28, 0.29, 0.56, 0.2, 8);

      // 돔
      ctx.beginPath();
      ctx.arc(0, 0.52, 0.3, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = p.paper;
      ctx.fill();
      outline(ctx, p, 2.5);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0.52, 0.3, 0, Math.PI);
      ctx.clip();
      ctx.strokeStyle = p.ink;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = unit;
      for (let i = 1; i < 7; i++) {
        const a = Math.PI + (i / 7) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(0, 0.52);
        ctx.lineTo(Math.cos(a) * 0.45, 0.52 - Math.sin(a) * 0.45);
        ctx.stroke();
      }
      ctx.restore();

      // 랜턴 — 돔 위에 작은 신전이 하나 더 올라간 형태다
      box(ctx, p, -0.07, 0.82, 0.14, 0.1, p.facade[0]);
      ctx.beginPath();
      ctx.arc(0, 0.92, 0.07, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = p.facadeShadow;
      ctx.fill();
      outline(ctx, p, 1.5);
      // 황금 십자가 — 이 건물에서 액센트를 쓸 곳은 여기 하나뿐이다
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = unit * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0.92);
      ctx.lineTo(0, 1.0);
      ctx.moveTo(-0.025, 0.96);
      ctx.lineTo(0.025, 0.96);
      ctx.stroke();
    },
  },

  /* ---------------------------------------------------------- Tower Bridge */
  "tower-bridge": {
    aspect: 1.75,
    height: 36,
    draw(ctx, p) {
      // 현수 체인 — 탑 꼭대기에서 바깥 끝으로 늘어진다. 탑 뒤에 먼저 깔린다.
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = unit * 2.5;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 0.42, 0.72);
        ctx.quadraticCurveTo(dir * 0.66, 0.3, dir * 0.86, 0.34);
        ctx.stroke();
        // 바깥 교각
        ctx.beginPath();
        ctx.moveTo(dir * 0.86, 0.34);
        ctx.lineTo(dir * 0.86, 0.06);
        ctx.stroke();
      }

      // 차도
      box(ctx, p, -0.88, 0.2, 1.76, 0.07, p.facadeShadow);

      // 탑 두 개 — 다리보다 탑이 커야 타워브리지로 읽힌다
      for (const x of [-0.46, 0.22]) {
        box(ctx, p, x, 0.06, 0.24, 0.7, p.facade[0]);
        // 통행 아치 — 도로가 탑을 관통한다
        ctx.beginPath();
        ctx.moveTo(x + 0.06, 0.06);
        ctx.lineTo(x + 0.06, 0.2);
        ctx.arc(x + 0.12, 0.2, 0.06, Math.PI, 0);
        ctx.lineTo(x + 0.18, 0.06);
        ctx.closePath();
        ctx.fillStyle = p.facadeShadow;
        ctx.fill();
        gothicWindows(ctx, p, x + 0.03, 0.34, 0.18, 0.3, 2, 2);
        // 중앙 첨탑
        ctx.beginPath();
        ctx.moveTo(x - 0.01, 0.76);
        ctx.lineTo(x + 0.12, 1.0);
        ctx.lineTo(x + 0.25, 0.76);
        ctx.closePath();
        ctx.fillStyle = p.accentDeep;
        ctx.fill();
        outline(ctx, p);
      }

      // 상부 보행교 두 겹 — 두 탑을 잇는 흰 띠
      box(ctx, p, -0.34, 0.6, 0.68, 0.07, p.paper);
      box(ctx, p, -0.34, 0.7, 0.68, 0.05, p.facade[0]);
    },
  },

  /* ------------------------------------------------------ Piccadilly Circus */
  // 광고판이 없으면 그냥 분수다. 네온 간판과 에로스 상이 한 쌍으로 읽혀야 한다.
  "piccadilly-circus": {
    aspect: 1.25,
    height: 28,
    draw(ctx, p) {
      // 뒤편 곡면 건물 + 광고판
      box(ctx, p, -0.62, 0, 1.24, 0.52, p.facade[4]);
      windowGrid(ctx, p, -0.62, 0, 1.24, 0.5, 9, 2);
      box(ctx, p, -0.5, 0.52, 1.0, 0.36, p.facadeShadow);
      // 네온 띠 — 이 랜드마크에서 색이 튀는 곳
      const bands = [p.accent, p.window, p.accentDeep];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(-0.46, 0.56 + i * 0.1, 0.92 - i * 0.16, 0.06);
      }
      box(ctx, p, -0.5, 0.88, 1.0, 0.04, p.facade[0]);

      // 분수 계단
      box(ctx, p, -0.3, 0, 0.6, 0.08, p.facade[0]);
      box(ctx, p, -0.2, 0.08, 0.4, 0.07, p.facade[0]);
      // 기둥
      box(ctx, p, -0.05, 0.15, 0.1, 0.24, p.facadeShadow);
      // 에로스 — 날개 달린 실루엣 하나로 충분하다
      ctx.fillStyle = p.accentDeep;
      ctx.beginPath();
      ctx.moveTo(-0.02, 0.39);
      ctx.lineTo(-0.14, 0.56);
      ctx.lineTo(-0.03, 0.52);
      ctx.lineTo(0, 0.62);
      ctx.lineTo(0.03, 0.52);
      ctx.lineTo(0.14, 0.56);
      ctx.lineTo(0.02, 0.39);
      ctx.closePath();
      ctx.fill();
      outline(ctx, p, 1.5);
      ctx.beginPath();
      ctx.arc(0, 0.655, 0.032, 0, Math.PI * 2);
      ctx.fillStyle = p.accentDeep;
      ctx.fill();
      outline(ctx, p, 1.5);
    },
  },

  /* --------------------------------------------------------------- Heathrow */
  // Piccadilly·Elizabeth 의 종점. 마지막 역에서 보상처럼 뜨는 그림이다.
  heathrow: {
    aspect: 1.5,
    height: 36,
    draw(ctx, p) {
      // 관제탑
      box(ctx, p, -0.06, 0, 0.12, 0.66, p.facade[4]);
      ctx.beginPath();
      ctx.moveTo(-0.2, 0.66);
      ctx.lineTo(-0.16, 0.86);
      ctx.lineTo(0.16, 0.86);
      ctx.lineTo(0.2, 0.66);
      ctx.closePath();
      ctx.fillStyle = p.window;
      ctx.fill();
      outline(ctx, p, 2);
      box(ctx, p, -0.18, 0.86, 0.36, 0.05, p.facadeShadow);

      // 터미널 (낮고 길게 — 관제탑의 수직을 받쳐 준다)
      box(ctx, p, -0.75, 0, 0.6, 0.24, p.facade[0]);
      windowGrid(ctx, p, -0.75, 0.04, 0.6, 0.16, 7, 1);
      box(ctx, p, 0.15, 0, 0.6, 0.28, p.facade[0]);
      windowGrid(ctx, p, 0.15, 0.04, 0.6, 0.2, 7, 1);

      // 이륙하는 비행기.
      // 옆모습에서 비행기를 비행기로 만드는 건 **뾰족한 기수 + 꼬리 날개**다.
      // 그 둘이 없으면 아무리 기울여도 그냥 붉은 다트로 보인다.
      ctx.save();
      ctx.translate(0.42, 0.74);
      ctx.rotate(-0.3);
      ctx.fillStyle = p.accentDeep;
      // 동체
      ctx.beginPath();
      ctx.moveTo(0.3, 0.025); // 기수
      ctx.quadraticCurveTo(0.2, 0.065, 0.05, 0.07);
      ctx.lineTo(-0.24, 0.065);
      ctx.quadraticCurveTo(-0.3, 0.055, -0.28, 0.01);
      ctx.lineTo(0.1, -0.01);
      ctx.quadraticCurveTo(0.22, -0.005, 0.3, 0.025);
      ctx.closePath();
      ctx.fill();
      outline(ctx, p, 1);
      // 주익 (뒤로 젖힌 삼각)
      ctx.beginPath();
      ctx.moveTo(0.06, 0.03);
      ctx.lineTo(-0.12, -0.16);
      ctx.lineTo(-0.02, -0.17);
      ctx.lineTo(0.14, 0.02);
      ctx.closePath();
      ctx.fill();
      outline(ctx, p, 1);
      // 수직 꼬리날개
      ctx.beginPath();
      ctx.moveTo(-0.24, 0.06);
      ctx.lineTo(-0.3, 0.2);
      ctx.lineTo(-0.19, 0.2);
      ctx.lineTo(-0.12, 0.065);
      ctx.closePath();
      ctx.fill();
      outline(ctx, p, 1);
      ctx.restore();
    },
  },

  /* --------------------------------------------------------- British Museum */
  "british-museum": {
    aspect: 1.8,
    height: 26,
    draw(ctx, p) {
      // 좌우 날개
      box(ctx, p, -0.9, 0, 0.36, 0.5, p.facade[0]);
      colonnade(ctx, p, -0.88, 0.04, 0.32, 0.42, 4);
      box(ctx, p, 0.54, 0, 0.36, 0.5, p.facade[0]);
      colonnade(ctx, p, 0.56, 0.04, 0.32, 0.42, 4);

      // 중앙 포르티코 — 그리스 신전 그 자체
      box(ctx, p, -0.52, 0, 1.04, 0.62, p.facade[0]);
      colonnade(ctx, p, -0.48, 0.05, 0.96, 0.52, 8);
      // 엔타블러처는 석재다. 금색을 쓰면 신전이 아니라 극장 간판처럼 보인다.
      box(ctx, p, -0.56, 0.57, 1.12, 0.07, p.facade[4]);
      pediment(ctx, p, 0, 0.64, 0.56, 0.26);

      // 계단
      box(ctx, p, -0.62, 0, 1.24, 0.05, p.facade[4]);
    },
  },

  /* ----------------------------------------------------------- Camden Town */
  // 캠던의 정체성은 건물이 아니라 **간판**이다. 가게 위로 튀어나온 입체 간판들.
  "camden-market": {
    aspect: 1.55,
    height: 24,
    draw(ctx, p) {
      // 벽돌 시장 건물
      box(ctx, p, -0.76, 0, 1.52, 0.58, p.facade[1]);
      // 아치 입구 세 개 — 캠던 록의 벽돌 아치가 이 그림의 뼈대다
      for (const x of [-0.44, 0, 0.44]) {
        ctx.beginPath();
        ctx.moveTo(x - 0.16, 0);
        ctx.lineTo(x - 0.16, 0.2);
        ctx.arc(x, 0.2, 0.16, Math.PI, 0);
        ctx.lineTo(x + 0.16, 0);
        ctx.closePath();
        ctx.fillStyle = p.facadeShadow;
        ctx.fill();
        outline(ctx, p, 1.5);
      }
      // 줄무늬 차양 — "시장"이라는 신호는 천막에서 온다
      for (const x of [-0.44, 0, 0.44]) {
        ctx.beginPath();
        ctx.moveTo(x - 0.22, 0.4);
        ctx.lineTo(x + 0.22, 0.4);
        ctx.lineTo(x + 0.17, 0.26);
        ctx.lineTo(x - 0.17, 0.26);
        ctx.closePath();
        ctx.fillStyle = p.paper;
        ctx.fill();
        outline(ctx, p, 1.5);
        ctx.save();
        ctx.clip();
        ctx.fillStyle = p.accentDeep;
        for (let i = 0; i < 4; i++) ctx.fillRect(x - 0.2 + i * 0.11, 0.26, 0.055, 0.15);
        ctx.restore();
      }
      // CAMDEN LOCK 간판 — 글자는 못 쓰니 리듬만 남긴다
      box(ctx, p, -0.5, 0.58, 1.0, 0.16, p.facade[3]);
      ctx.fillStyle = p.ink;
      for (let i = 0; i < 8; i++) ctx.fillRect(-0.42 + i * 0.108, 0.63, 0.07, 0.06);
      // 지붕 난간
      ctx.fillStyle = p.facadeShadow;
      for (let i = 0; i < 16; i++) ctx.fillRect(-0.74 + i * 0.095, 0.74, 0.025, 0.05);
    },
  },

  /* ---------------------------------------------------------------- Monument */
  "monument-great-fire": {
    aspect: 0.42,
    height: 32,
    draw(ctx, p) {
      // 기단
      box(ctx, p, -0.21, 0, 0.42, 0.14, p.facade[0]);
      box(ctx, p, -0.15, 0.14, 0.3, 0.06, p.facade[0]);
      // 도리스 기둥 — 세로 홈이 전부다
      box(ctx, p, -0.1, 0.2, 0.2, 0.6, p.facade[0]);
      ctx.strokeStyle = p.facadeShadow;
      ctx.lineWidth = unit * 1.2;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(-0.1 + (0.2 / 5) * i, 0.22);
        ctx.lineTo(-0.1 + (0.2 / 5) * i, 0.78);
        ctx.stroke();
      }
      // 전망대 (난간 있는 좁은 발코니)
      box(ctx, p, -0.16, 0.8, 0.32, 0.05, p.facade[0]);
      ctx.fillStyle = p.facadeShadow;
      for (let i = 0; i < 5; i++) ctx.fillRect(-0.14 + i * 0.065, 0.85, 0.02, 0.04);
      box(ctx, p, -0.1, 0.89, 0.2, 0.03, p.facade[0]);

      // 금빛 불꽃 — 팔레트의 accent 는 테라코타 붉은색이라 여기 쓰면 그냥
      // 붉은 혹이 된다. 금색은 facade[3] 이다.
      ctx.beginPath();
      ctx.moveTo(-0.07, 0.92);
      ctx.quadraticCurveTo(-0.05, 0.99, 0, 1.0);
      ctx.quadraticCurveTo(0.05, 0.99, 0.07, 0.92);
      ctx.closePath();
      ctx.fillStyle = p.facade[3];
      ctx.fill();
      outline(ctx, p, 1.5);
    },
  },

  /* ------------------------------------------------------------ SIS Building */
  // Vauxhall. Victoria line 에 랜드마크가 하나뿐이라 이걸 넣는다 —
  // 계단식 실루엣이라 작게 그려도 무엇인지 알아본다.
  "sis-building": {
    aspect: 1.35,
    height: 30,
    draw(ctx, p) {
      // 계단식 매스 — 바깥에서 안으로 올라간다
      const steps: Array<[number, number]> = [
        [0.66, 0.42],
        [0.46, 0.66],
        [0.28, 0.84],
        [0.13, 0.96],
      ];
      for (const [halfW, top] of steps) {
        box(ctx, p, -halfW, 0, halfW * 2, top, p.facade[0]);
      }
      // 창 띠 — 층을 읽히게 하는 가로선
      ctx.fillStyle = p.window;
      for (let i = 0; i < 7; i++) {
        const y = 0.06 + i * 0.12;
        const halfW =
          y > 0.84 ? 0.11 : y > 0.66 ? 0.26 : y > 0.42 ? 0.44 : 0.64;
        ctx.fillRect(-halfW + 0.02, y, halfW * 2 - 0.04, 0.045);
      }
      // 액센트: 꼭대기 초록 유리 (SIS 의 그 색 자리)
      box(ctx, p, -0.11, 0.84, 0.22, 0.12, p.facade[2]);
    },
  },

  /* -------------------------------------------------------------- Paddington */
  // 브루넬의 아치형 열차고. 아치 아래 작은 곰 하나가 이 그림의 농담이다.
  "paddington-station": {
    aspect: 1.45,
    height: 28,
    draw(ctx, p) {
      // 열차고 아치 세 겹
      const shed = (halfW: number, top: number, fill: string) => {
        ctx.beginPath();
        ctx.moveTo(-halfW, 0);
        ctx.lineTo(-halfW, top * 0.45);
        ctx.quadraticCurveTo(0, top * 1.35, halfW, top * 0.45);
        ctx.lineTo(halfW, 0);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        outline(ctx, p);
      };
      shed(0.72, 0.62, p.facade[0]);
      shed(0.52, 0.72, p.paper);

      // 유리 지붕 살
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-0.52, 0);
      ctx.lineTo(-0.52, 0.32);
      ctx.quadraticCurveTo(0, 0.97, 0.52, 0.32);
      ctx.lineTo(0.52, 0);
      ctx.closePath();
      ctx.clip();
      ctx.strokeStyle = p.ink;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = unit * 1.2;
      for (let i = -5; i <= 5; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 0.1, 0);
        ctx.lineTo(i * 0.1, 1);
        ctx.stroke();
      }
      ctx.restore();

      // 승강장 시계
      ctx.beginPath();
      ctx.arc(0, 0.56, 0.07, 0, Math.PI * 2);
      ctx.fillStyle = p.window;
      ctx.fill();
      outline(ctx, p, 2);

      // 곰 — 챙 넓은 모자와 여행가방. 작게 그리면 뭉치므로 실루엣을 크게 잡고
      // 모자챙을 몸통보다 넓게 뽑는다. 알아보는 건 결국 그 챙이다.
      ctx.fillStyle = p.accentDeep;
      ctx.beginPath();
      ctx.moveTo(-0.075, 0);
      ctx.lineTo(-0.075, 0.2);
      ctx.quadraticCurveTo(0, 0.26, 0.075, 0.2);
      ctx.lineTo(0.075, 0);
      ctx.closePath();
      ctx.fill(); // 더플코트
      outline(ctx, p, 1);
      ctx.beginPath();
      ctx.arc(0, 0.27, 0.055, 0, Math.PI * 2); // 머리
      ctx.fillStyle = p.facade[1];
      ctx.fill();
      outline(ctx, p, 1);
      ctx.fillStyle = p.facade[3];
      ctx.fillRect(-0.105, 0.305, 0.21, 0.025); // 모자 챙
      ctx.beginPath();
      ctx.moveTo(-0.055, 0.33);
      ctx.lineTo(-0.04, 0.4);
      ctx.lineTo(0.04, 0.4);
      ctx.lineTo(0.055, 0.33);
      ctx.closePath();
      ctx.fill(); // 모자 크라운
      outline(ctx, p, 1);
      ctx.fillStyle = p.facadeShadow;
      ctx.fillRect(0.085, 0.04, 0.075, 0.06); // 여행가방
      outline(ctx, p, 1);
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
