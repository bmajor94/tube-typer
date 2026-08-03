/**
 * 랜드마크를 캔버스 벡터로 직접 그린다.
 *
 * PNG 를 안 쓰는 이유:
 *   - 생성 이미지 22장은 아무리 프롬프트를 통일해도 스타일이 미묘하게 어긋난다.
 *     같은 손이 그린 게 아니면 화면에 나란히 놓았을 때 바로 티가 난다.
 *   - 벡터는 어느 거리에서도 선명하고, 페이로드가 0바이트다.
 *   - 팔레트를 바꾸면 22개가 동시에 따라온다 (스킨 시스템의 전제).
 *
 * ── 그림 문법 (포스터) ──────────────────────────────────────────────
 * 1930년대 London Transport 여행 포스터의 어휘를 따른다. 네 가지 값만 쓴다:
 *
 *   ink    주 실루엣    — 대상의 정체성은 형태에서 온다. 디테일이 아니라 윤곽이다.
 *   soft   이차 평면    — 뒤로 물러난 덩어리. 전부 잉크로 칠하면 검은 혹이 된다.
 *   paper  도려낸 빛    — 창·기둥·리브는 "그리는" 게 아니라 실루엣에서 "뚫는다".
 *   accent 색면(해)·강조 — 화면당 한 곳. 두 곳이 되는 순간 포스터가 아니게 된다.
 *
 * 값이 늘어나면 인쇄물이 아니라 일러스트가 되고, 22장을 나란히 놓았을 때
 * 통일감이 가장 먼저 무너진다. 색을 더하고 싶으면 대신 형태를 다듬을 것.
 *
 * 좌표계: 각 draw() 안에서 y 는 위가 +, 바닥이 0, 꼭대기가 1 이다.
 * x 는 같은 스케일이며 좌우 폭이 곧 aspect 가 된다.
 *
 * ⚠️ y 축이 뒤집혀 있으므로 **위로 부푸는 호는 반드시 anticlockwise=true** 다.
 *    `arc(cx, cy, r, Math.PI, 0, true)`. 빠뜨리면 돔이 아래로 뒤집힌다.
 *
 * 확인은 /dev/landmarks 에서. 안 보고 그리면 반드시 어긋난다.
 */

import type { Palette } from "./palette";
import { tone } from "./tone";

export interface LandmarkSpec {
  /** 가로/세로 비율 */
  aspect: number;
  /** 월드 단위 높이 — 다른 건물(20~30)과 비교되는 스케일 */
  height: number;
  draw(ctx: CanvasRenderingContext2D, p: Palette): void;
}

/** 로컬 좌표계에서 굵기 1px 을 만들기 위한 값 (draw 진입 시 세팅) */
let unit = 0.004;

/* --------------------------------------------------------------- 공용 어휘 */

/** 뒤로 물러난 평면의 색. 잉크보다 밝아서 실루엣이 서로 붙지 않는다. */
const soft = (p: Palette) => tone(p.ink, 0.3);

/**
 * 뒤에 깔리는 해.
 * 대상 뒤 정중앙에 같은 크기로 놓으면 둘이 서로를 지운다. 반드시 옆·위로 밀 것.
 * 그 자체가 둥근 랜드마크(런던아이·O2)에는 쓰지 않는다 — 원이 두 개가 된다.
 */
function sun(ctx: CanvasRenderingContext2D, p: Palette, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = p.accent;
  ctx.fill();
  // 아래쪽 옅은 띠 — 잉크 실루엣과 만나는 경계를 부드럽게
  ctx.save();
  ctx.clip();
  ctx.fillStyle = tone(p.accent, -0.16);
  ctx.fillRect(cx - r, cy - r, r * 2, r * 0.55);
  ctx.restore();
}

/** 실루엣에서 도려낸 빛 — 창문은 그리는 게 아니라 뚫는 것이다. */
function cut(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.fillStyle = p.paper;
  ctx.fillRect(x, y, w, h);
}

/** 뾰족아치로 도려낸 빛. 고딕 건물의 창이 사각형이면 벽돌 사무실이 된다. */
function cutArch(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + h * 0.62);
  ctx.lineTo(x + w / 2, y + h);
  ctx.lineTo(x + w, y + h * 0.62);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fillStyle = p.paper;
  ctx.fill();
}

/** 일정 간격으로 도려낸 세로 빛 — 열주와 창의 리듬을 한 번에 만든다. */
function cutRow(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  fill = 0.42,
) {
  const step = w / count;
  for (let i = 0; i < count; i++) {
    cut(ctx, p, x + step * (i + (1 - fill) / 2), y, step * fill, h);
  }
}

/** 지면 — 대상이 허공에 뜨지 않게 받쳐 주는 얇은 띠. */
function ground(ctx: CanvasRenderingContext2D, p: Palette, halfW: number, h = 0.035) {
  ctx.fillStyle = soft(p);
  ctx.fillRect(-halfW, 0, halfW * 2, h);
}

/** 발치의 낮은 건물들. 탑이 얼마나 높은지는 옆에 뭔가 있어야 읽힌다. */
function skyline(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  blocks: Array<[x: number, w: number, h: number]>,
) {
  ctx.fillStyle = soft(p);
  for (const [x, w, h] of blocks) ctx.fillRect(x, 0.02, w, h);
}

export const LANDMARKS: Record<string, LandmarkSpec> = {
  /* ------------------------------------------------------------- Big Ben */
  "big-ben": {
    aspect: 0.82,
    height: 62,
    draw(ctx, p) {
      sun(ctx, p, 0.14, 0.62, 0.3);
      ground(ctx, p, 0.42);

      // 의사당은 뒤로 물러난 평면 — 탑과 같은 잉크로 칠하면 한 덩어리가 된다
      ctx.fillStyle = soft(p);
      ctx.fillRect(0.0, 0.03, 0.4, 0.41);
      for (let i = 0; i < 5; i++) {
        const x = 0.03 + i * 0.075;
        ctx.beginPath();
        ctx.moveTo(x, 0.44);
        ctx.lineTo(x + 0.018, 0.53);
        ctx.lineTo(x + 0.036, 0.44);
        ctx.closePath();
        ctx.fill();
      }
      for (let c = 0; c < 4; c++) cutArch(ctx, p, 0.05 + c * 0.085, 0.12, 0.04, 0.22);

      // 시계탑 — 실제 비례는 폭:높이 ≒ 1:8. 두꺼우면 굴뚝이 된다.
      ctx.fillStyle = p.ink;
      ctx.beginPath();
      ctx.moveTo(-0.22, 0.03);
      ctx.lineTo(-0.22, 0.76);
      ctx.lineTo(-0.24, 0.76);
      ctx.lineTo(-0.24, 0.8);
      ctx.lineTo(-0.21, 0.8);
      // 오목하게 들어가는 첨탑 곡선이 이 탑의 특징이다
      ctx.quadraticCurveTo(-0.16, 0.88, -0.12, 1.0);
      ctx.quadraticCurveTo(-0.08, 0.88, -0.03, 0.8);
      ctx.lineTo(0.0, 0.8);
      ctx.lineTo(0.0, 0.76);
      ctx.lineTo(-0.02, 0.76);
      ctx.lineTo(-0.02, 0.03);
      ctx.closePath();
      ctx.fill();

      cutRow(ctx, p, -0.2, 0.78, 0.16, 0.06, 3, 0.5);
      for (const y of [0.2, 0.36, 0.52]) {
        cutArch(ctx, p, -0.185, y, 0.035, 0.1);
        cutArch(ctx, p, -0.115, y, 0.035, 0.1);
      }

      // 시계판 — 화면에서 가장 밝은 점
      ctx.beginPath();
      ctx.arc(-0.12, 0.7, 0.072, 0, Math.PI * 2);
      ctx.fillStyle = p.paper;
      ctx.fill();
      ctx.strokeStyle = p.facade[3];
      ctx.lineWidth = unit * 2.5;
      ctx.stroke();
      ctx.strokeStyle = p.ink;
      ctx.beginPath();
      ctx.moveTo(-0.12, 0.7);
      ctx.lineTo(-0.12, 0.752);
      ctx.moveTo(-0.12, 0.7);
      ctx.lineTo(-0.08, 0.7);
      ctx.stroke();
    },
  },

  /* ----------------------------------------------------------- London Eye */
  // 자기 자신이 원이라 해를 쓰지 않는다. 대신 바퀴 자체가 색면 역할을 한다.
  "london-eye": {
    aspect: 1.0,
    height: 54,
    draw(ctx, p) {
      const cy = 0.54;
      const r = 0.42;
      skyline(ctx, p, [
        [-0.5, 0.12, 0.1],
        [0.3, 0.16, 0.13],
      ]);
      ground(ctx, p, 0.5);

      // A 프레임
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = unit * 5;
      ctx.beginPath();
      ctx.moveTo(-0.42, 0.02);
      ctx.lineTo(-0.02, cy);
      ctx.moveTo(-0.26, 0.02);
      ctx.lineTo(-0.02, cy);
      ctx.stroke();

      // 림을 색면으로 — 이 랜드마크의 액센트는 원 그 자체다
      ctx.beginPath();
      ctx.arc(0, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = unit * 7;
      ctx.stroke();

      // 스포크는 빛으로
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = unit * 1.4;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        ctx.moveTo(0, cy);
        ctx.lineTo(Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.stroke();

      // 캡슐
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * (r + 0.024), cy + Math.sin(a) * (r + 0.024), 0.026, 0.019, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.paper;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(0, cy, 0.05, 0, Math.PI * 2);
      ctx.fillStyle = p.ink;
      ctx.fill();
    },
  },

  /* ------------------------------------------------------------ The Shard */
  "the-shard": {
    aspect: 0.46,
    height: 78,
    draw(ctx, p) {
      sun(ctx, p, 0.16, 0.4, 0.2);
      skyline(ctx, p, [
        [-0.3, 0.12, 0.12],
        [0.14, 0.14, 0.09],
      ]);
      ground(ctx, p, 0.34);

      const shard = () => {
        ctx.beginPath();
        ctx.moveTo(-0.2, 0.02);
        ctx.lineTo(-0.035, 0.94);
        ctx.lineTo(-0.012, 0.82);
        ctx.lineTo(0.012, 1.0);
        ctx.lineTo(0.038, 0.86);
        ctx.lineTo(0.2, 0.02);
        ctx.closePath();
      };
      shard();
      ctx.fillStyle = p.ink;
      ctx.fill();

      // 유리 멀리언 — 빛으로 뚫는다. 위로 갈수록 모여야 뾰족해 보인다.
      ctx.save();
      shard();
      ctx.clip();
      ctx.strokeStyle = p.paper;
      ctx.lineWidth = unit * 1.6;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 0.05, 0);
        ctx.lineTo(i * 0.012, 1);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.45;
      for (let i = 1; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(-0.25, i / 10);
        ctx.lineTo(0.25, i / 10);
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  /* ---------------------------------------------------- One Canada Square */
  "one-canada-square": {
    aspect: 0.76,
    height: 66,
    draw(ctx, p) {
      sun(ctx, p, 0.26, 0.72, 0.2);
      ground(ctx, p, 0.42);

      // 양옆 저층 — soft 로 물러나게
      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.38, 0.02, 0.17, 0.48);
      ctx.fillRect(0.21, 0.02, 0.17, 0.54);
      cutRow(ctx, p, -0.36, 0.08, 0.13, 0.34, 3, 0.35);
      cutRow(ctx, p, 0.23, 0.08, 0.13, 0.4, 3, 0.35);

      // 본탑 + 피라미드를 한 붓으로
      ctx.fillStyle = p.ink;
      ctx.beginPath();
      ctx.moveTo(-0.16, 0.02);
      ctx.lineTo(-0.16, 0.86);
      ctx.lineTo(0, 1.0);
      ctx.lineTo(0.16, 0.86);
      ctx.lineTo(0.16, 0.02);
      ctx.closePath();
      ctx.fill();
      // 창은 세로 슬롯 세 줄 — 격자로 찍으면 자글거린다
      cutRow(ctx, p, -0.13, 0.06, 0.26, 0.76, 3, 0.3);
      ctx.fillStyle = p.facade[3];
      ctx.fillRect(-0.02, 0.96, 0.04, 0.03);
    },
  },

  /* --------------------------------------------------------------- The O2 */
  "the-o2": {
    aspect: 1.75,
    height: 34,
    draw(ctx, p) {
      ground(ctx, p, 0.9, 0.03);
      // 마스트가 먼저 — 돔 뒤에 깔려야 한다
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = unit * 3;
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const x = -0.78 + t * 1.56;
        const dome = Math.sqrt(Math.max(0, 1 - (x / 0.8) ** 2)) * 0.52;
        ctx.beginPath();
        ctx.moveTo(x, 0.02);
        ctx.lineTo(x * 0.86, dome + 0.46);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.ellipse(0, 0.02, 0.8, 0.54, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fillStyle = p.ink;
      ctx.fill();

      // 심 라인은 빛으로
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = p.paper;
      ctx.lineWidth = unit * 1.6;
      for (let i = 1; i < 12; i++) {
        const a = (i / 12) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(0, 0.02);
        ctx.lineTo(Math.cos(a) * 1.2, 0.02 + Math.sin(a) * 1.2);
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
      ground(ctx, p, 0.8, 0.03);
      // 아치가 주인공이므로 아치에 액센트를 준다
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = unit * 6;
      ctx.beginPath();
      ctx.moveTo(-0.72, 0.1);
      ctx.quadraticCurveTo(0, 1.42, 0.72, 0.1);
      ctx.stroke();
      ctx.strokeStyle = tone(p.accent, -0.25);
      ctx.lineWidth = unit * 1.4;
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const ax = -0.72 + t * 1.44;
        const ay = (1 - t) * t * 4 * 0.66 + 0.1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax * 0.72, 0.42);
        ctx.stroke();
      }

      // 경기장 보울
      ctx.beginPath();
      ctx.ellipse(0, 0.1, 0.62, 0.34, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fillStyle = p.ink;
      ctx.fill();
      cutRow(ctx, p, -0.5, 0.16, 1.0, 0.12, 9, 0.5);
      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.62, 0.02, 1.24, 0.1);
    },
  },

  /* -------------------------------------------------- Buckingham Palace */
  "buckingham-palace": {
    aspect: 1.9,
    height: 26,
    draw(ctx, p) {
      sun(ctx, p, 0.0, 0.82, 0.26);
      ground(ctx, p, 0.95, 0.05);

      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.9, 0.04, 1.8, 0.68);
      // 중앙부를 한 단 올린다 — 정면 대칭을 깨는 유일한 요소
      ctx.fillRect(-0.28, 0.04, 0.56, 0.82);
      cutRow(ctx, p, -0.86, 0.14, 0.56, 0.2, 5, 0.45);
      cutRow(ctx, p, 0.3, 0.14, 0.56, 0.2, 5, 0.45);
      cutRow(ctx, p, -0.86, 0.44, 0.56, 0.18, 5, 0.45);
      cutRow(ctx, p, 0.3, 0.44, 0.56, 0.18, 5, 0.45);
      cutRow(ctx, p, -0.24, 0.14, 0.48, 0.2, 4, 0.4);
      // 발코니 — 금색은 여기 하나
      ctx.fillStyle = p.facade[3];
      ctx.fillRect(-0.16, 0.44, 0.32, 0.16);
      ctx.fillStyle = p.ink;
      for (let i = 0; i < 5; i++) ctx.fillRect(-0.14 + i * 0.065, 0.44, 0.015, 0.16);
      // 지붕 난간
      ctx.fillStyle = soft(p);
      for (let i = 0; i < 24; i++) ctx.fillRect(-0.88 + i * 0.076, 0.72, 0.022, 0.05);
      ctx.fillRect(-0.28, 0.86, 0.56, 0.05);
    },
  },

  /* ----------------------------------------------------------- Tate Modern */
  "tate-modern": {
    aspect: 1.2,
    height: 34,
    draw(ctx, p) {
      sun(ctx, p, -0.32, 0.6, 0.22);
      ground(ctx, p, 0.65, 0.04);
      ctx.fillStyle = p.ink;
      // 굴뚝이 오른쪽으로 치우쳐 있어야 실제 건물처럼 보인다
      ctx.fillRect(-0.6, 0.03, 1.2, 0.46);
      ctx.fillRect(0.02, 0.49, 0.19, 0.51);
      cutRow(ctx, p, -0.55, 0.1, 1.1, 0.3, 9, 0.4);
      cut(ctx, p, 0.05, 0.9, 0.13, 0.05);
    },
  },

  /* ----------------------------------------------------------- Abbey Road */
  "abbey-road": {
    aspect: 1.6,
    height: 22,
    draw(ctx, p) {
      // 이 랜드마크의 정체성은 건물이 아니라 **횡단보도**다.
      // 그래서 화면의 절반을 도로에 준다. 집을 주인공으로 두면 그냥 주택이 된다.
      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.5, 0.46, 1.0, 0.4);
      cutRow(ctx, p, -0.44, 0.56, 0.88, 0.2, 4, 0.4);
      ctx.beginPath();
      ctx.moveTo(-0.56, 0.86);
      ctx.lineTo(0, 0.98);
      ctx.lineTo(0.56, 0.86);
      ctx.closePath();
      ctx.fillStyle = p.ink;
      ctx.fill();
      // 담장
      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.8, 0.46, 0.28, 0.14);
      ctx.fillRect(0.52, 0.46, 0.28, 0.14);

      // 도로 + 흰 줄무늬
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.8, 0.02, 1.6, 0.44);
      ctx.fillStyle = p.paper;
      for (let i = 0; i < 6; i++) ctx.fillRect(-0.72 + i * 0.245, 0.06, 0.13, 0.36);
    },
  },

  /* ------------------------------------------------------ 221B Baker Street */
  "baker-street-221b": {
    aspect: 0.66,
    height: 24,
    draw(ctx, p) {
      sun(ctx, p, 0.2, 0.78, 0.18);
      ground(ctx, p, 0.36, 0.04);
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.3, 0.03, 0.6, 0.87);
      ctx.fillRect(-0.34, 0.9, 0.68, 0.07);
      cutRow(ctx, p, -0.26, 0.34, 0.52, 0.18, 2, 0.5);
      cutRow(ctx, p, -0.26, 0.6, 0.52, 0.18, 2, 0.5);
      // 현관 — 반원 채광창이 이 집의 표식
      ctx.beginPath();
      ctx.moveTo(-0.1, 0.03);
      ctx.lineTo(-0.1, 0.22);
      ctx.arc(0, 0.22, 0.1, Math.PI, 0, true);
      ctx.lineTo(0.1, 0.03);
      ctx.closePath();
      ctx.fillStyle = p.paper;
      ctx.fill();
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.075, 0.03, 0.15, 0.17);
      ctx.fillStyle = p.facade[3];
      ctx.fillRect(-0.015, 0.24, 0.03, 0.04);
    },
  },

  /* ------------------------------------------------ ArcelorMittal Orbit */
  "arcelormittal-orbit": {
    aspect: 0.72,
    height: 44,
    draw(ctx, p) {
      ground(ctx, p, 0.34, 0.03);
      // 얽힌 루프 자체가 색면이다
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = unit * 3.5;
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        ctx.beginPath();
        ctx.ellipse((t - 0.5) * 0.2, 0.22 + t * 0.5, 0.3 - t * 0.12, 0.16 + t * 0.06, t * 1.1, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = unit * 5;
      ctx.beginPath();
      ctx.moveTo(-0.04, 0.02);
      ctx.lineTo(0.02, 0.86);
      ctx.stroke();
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.16, 0.84, 0.34, 0.07);
    },
  },

  /* -------------------------------------------------------- St Pancras */
  "st-pancras": {
    aspect: 0.98,
    height: 46,
    draw(ctx, p) {
      sun(ctx, p, -0.3, 0.66, 0.24);
      ground(ctx, p, 0.5, 0.04);

      // 호텔 동 — 급경사 지붕이 빅토리안 고딕의 인상을 만든다
      ctx.fillStyle = soft(p);
      ctx.beginPath();
      ctx.moveTo(-0.48, 0.03);
      ctx.lineTo(-0.48, 0.56);
      ctx.lineTo(-0.3, 0.8);
      ctx.lineTo(0.04, 0.8);
      ctx.lineTo(0.16, 0.56);
      ctx.lineTo(0.16, 0.03);
      ctx.closePath();
      ctx.fill();
      for (let c = 0; c < 5; c++) {
        cutArch(ctx, p, -0.44 + c * 0.115, 0.12, 0.05, 0.14);
        cutArch(ctx, p, -0.44 + c * 0.115, 0.34, 0.05, 0.14);
      }
      cutRow(ctx, p, -0.26, 0.6, 0.26, 0.07, 3, 0.45);

      // 시계탑
      ctx.fillStyle = p.ink;
      ctx.beginPath();
      ctx.moveTo(0.14, 0.03);
      ctx.lineTo(0.14, 0.8);
      ctx.lineTo(0.12, 0.8);
      ctx.lineTo(0.28, 1.0);
      ctx.lineTo(0.44, 0.8);
      ctx.lineTo(0.42, 0.8);
      ctx.lineTo(0.42, 0.03);
      ctx.closePath();
      ctx.fill();
      cutArch(ctx, p, 0.18, 0.16, 0.05, 0.14);
      cutArch(ctx, p, 0.33, 0.16, 0.05, 0.14);
      cutArch(ctx, p, 0.18, 0.38, 0.05, 0.14);
      cutArch(ctx, p, 0.33, 0.38, 0.05, 0.14);
      // 시계판
      ctx.beginPath();
      ctx.arc(0.28, 0.68, 0.075, 0, Math.PI * 2);
      ctx.fillStyle = p.paper;
      ctx.fill();
      ctx.strokeStyle = p.facade[3];
      ctx.lineWidth = unit * 2.5;
      ctx.stroke();
      ctx.strokeStyle = p.ink;
      ctx.beginPath();
      ctx.moveTo(0.28, 0.68);
      ctx.lineTo(0.28, 0.73);
      ctx.moveTo(0.28, 0.68);
      ctx.lineTo(0.32, 0.68);
      ctx.stroke();
    },
  },

  /* ---------------------------------------------------------- The Gherkin */
  "the-gherkin": {
    aspect: 0.52,
    height: 58,
    draw(ctx, p) {
      sun(ctx, p, 0.1, 0.7, 0.24);
      skyline(ctx, p, [
        [-0.26, 0.1, 0.16],
        [-0.13, 0.07, 0.09],
        [0.15, 0.12, 0.11],
      ]);
      ground(ctx, p, 0.3);

      const path = () => {
        ctx.beginPath();
        ctx.moveTo(-0.1, 0.03);
        ctx.bezierCurveTo(-0.21, 0.18, -0.22, 0.53, -0.12, 0.8);
        ctx.bezierCurveTo(-0.09, 0.92, -0.04, 0.99, 0, 1.0);
        ctx.bezierCurveTo(0.04, 0.99, 0.09, 0.92, 0.12, 0.8);
        ctx.bezierCurveTo(0.22, 0.53, 0.21, 0.18, 0.1, 0.03);
        ctx.closePath();
      };
      path();
      ctx.fillStyle = p.ink;
      ctx.fill();

      ctx.save();
      path();
      ctx.clip();
      // 왼쪽 가장자리의 밝은 띠 하나가 이 덩어리를 원통으로 만든다
      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.24, 0, 0.06, 1);
      ctx.strokeStyle = p.paper;
      ctx.lineWidth = unit * 2;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-0.32 + i * 0.16, -0.05);
        ctx.lineTo(0.12 + i * 0.16, 1.05);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.28;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0.32 - i * 0.16, -0.05);
        ctx.lineTo(-0.12 - i * 0.16, 1.05);
        ctx.stroke();
      }
      ctx.restore();

      ctx.beginPath();
      ctx.ellipse(0, 0.968, 0.026, 0.035, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.facade[3];
      ctx.fill();
    },
  },

  /* -------------------------------------------------- St Paul's Cathedral */
  "st-pauls-cathedral": {
    aspect: 1.45,
    height: 44,
    draw(ctx, p) {
      // 해는 돔보다 작고 옆으로 물러나야 한다. 같은 크기로 뒤에 깔면 서로를 지운다.
      sun(ctx, p, 0.34, 0.74, 0.24);
      ground(ctx, p, 0.75, 0.04);

      // 서쪽 두 탑 — 돔보다 낮게, 바깥으로.
      // soft 로 칠하면 모래색 배경 위에서 하얀 병처럼 떠 보인다. 잉크로 붙인다.
      ctx.fillStyle = p.ink;
      for (const x of [-0.66, 0.5]) {
        ctx.beginPath();
        ctx.moveTo(x, 0.22);
        ctx.lineTo(x, 0.46);
        ctx.arc(x + 0.08, 0.46, 0.08, Math.PI, 0, true);
        ctx.lineTo(x + 0.16, 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x + 0.068, 0.54, 0.024, 0.05);
        cutRow(ctx, p, x + 0.02, 0.27, 0.12, 0.13, 2, 0.4);
      }

      // 돔 + 드럼 + 기단을 한 붓으로 — 끊기면 성당이 아니라 블록이 된다
      ctx.fillStyle = p.ink;
      ctx.beginPath();
      ctx.moveTo(-0.72, 0.03);
      ctx.lineTo(-0.72, 0.24);
      ctx.lineTo(-0.3, 0.24);
      ctx.lineTo(-0.3, 0.46);
      ctx.ellipse(0, 0.46, 0.3, 0.4, 0, Math.PI, 0, true);
      ctx.lineTo(0.3, 0.24);
      ctx.lineTo(0.72, 0.24);
      ctx.lineTo(0.72, 0.03);
      ctx.closePath();
      ctx.fill();

      cutRow(ctx, p, -0.68, 0.06, 1.36, 0.14, 12, 0.35);
      cutRow(ctx, p, -0.26, 0.28, 0.52, 0.14, 7, 0.38);

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0.46, 0.3, 0.4, 0, Math.PI, 0, true);
      ctx.clip();
      ctx.strokeStyle = p.paper;
      ctx.lineWidth = unit * 1.8;
      for (let i = 1; i < 6; i++) {
        const a = (i / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(0, 0.46);
        ctx.lineTo(Math.cos(a) * 0.38, 0.46 + Math.sin(a) * 0.46);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.05, 0.86, 0.1, 0.08);
      cut(ctx, p, -0.025, 0.875, 0.018, 0.045);
      ctx.strokeStyle = p.facade[3];
      ctx.lineWidth = unit * 2.8;
      ctx.beginPath();
      ctx.moveTo(0, 0.94);
      ctx.lineTo(0, 1.0);
      ctx.moveTo(-0.022, 0.972);
      ctx.lineTo(0.022, 0.972);
      ctx.stroke();
    },
  },

  /* ---------------------------------------------------------- Tower Bridge */
  "tower-bridge": {
    aspect: 1.9,
    height: 36,
    draw(ctx, p) {
      // 두 탑 사이로 해가 걸리는 고전적인 구도
      sun(ctx, p, -0.02, 0.56, 0.28);

      // 강물
      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.95, 0, 1.9, 0.14);
      ctx.strokeStyle = p.paper;
      ctx.lineWidth = unit * 1.6;
      for (const [x, y, w] of [
        [-0.7, 0.05, 0.22],
        [-0.3, 0.09, 0.16],
        [0.35, 0.06, 0.26],
        [0.05, 0.03, 0.14],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.stroke();
      }

      ctx.strokeStyle = p.ink;
      ctx.lineWidth = unit * 3.5;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 0.44, 0.66);
        ctx.quadraticCurveTo(dir * 0.68, 0.26, dir * 0.9, 0.3);
        ctx.stroke();
      }

      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.95, 0.16, 1.9, 0.06);
      for (const dir of [-1, 1]) ctx.fillRect(dir * 0.9 - 0.03, 0.14, 0.06, 0.18);

      for (const x of [-0.48, 0.24]) {
        ctx.beginPath();
        ctx.moveTo(x, 0.1);
        ctx.lineTo(x, 0.72);
        ctx.lineTo(x - 0.02, 0.72);
        ctx.lineTo(x + 0.12, 1.0);
        ctx.lineTo(x + 0.26, 0.72);
        ctx.lineTo(x + 0.24, 0.72);
        ctx.lineTo(x + 0.24, 0.1);
        ctx.closePath();
        ctx.fillStyle = p.ink;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + 0.06, 0.1);
        ctx.lineTo(x + 0.06, 0.22);
        ctx.arc(x + 0.12, 0.22, 0.06, Math.PI, 0, true);
        ctx.lineTo(x + 0.18, 0.1);
        ctx.closePath();
        ctx.fillStyle = p.paper;
        ctx.fill();
        cutArch(ctx, p, x + 0.045, 0.4, 0.05, 0.14);
        cutArch(ctx, p, x + 0.145, 0.4, 0.05, 0.14);
        cut(ctx, p, x + 0.09, 0.6, 0.06, 0.05);
      }

      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.36, 0.6, 0.72, 0.07);
      cut(ctx, p, -0.32, 0.615, 0.64, 0.035);
      ctx.fillRect(-0.36, 0.7, 0.72, 0.04);
    },
  },

  /* ------------------------------------------------------ Piccadilly Circus */
  // 네온이 이 장면의 색면이다. 해를 또 깔면 색이 두 개가 되어 무너진다.
  "piccadilly-circus": {
    aspect: 1.25,
    height: 28,
    draw(ctx, p) {
      ground(ctx, p, 0.65, 0.04);
      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.62, 0.03, 1.24, 0.5);
      cutRow(ctx, p, -0.56, 0.1, 1.12, 0.16, 8, 0.4);

      // 광고판
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.5, 0.53, 1.0, 0.4);
      const bands = [p.accent, p.paper, tone(p.accent, -0.3)];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(-0.45, 0.58 + i * 0.1, 0.9 - i * 0.18, 0.07);
      }

      // 분수 + 에로스 — 실루엣 하나로 충분하다
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.3, 0.03, 0.6, 0.07);
      ctx.fillRect(-0.2, 0.1, 0.4, 0.06);
      ctx.fillRect(-0.05, 0.16, 0.1, 0.22);
      ctx.beginPath();
      ctx.moveTo(-0.02, 0.38);
      ctx.lineTo(-0.15, 0.56);
      ctx.lineTo(-0.03, 0.51);
      ctx.lineTo(0, 0.62);
      ctx.lineTo(0.03, 0.51);
      ctx.lineTo(0.15, 0.56);
      ctx.lineTo(0.02, 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0.655, 0.032, 0, Math.PI * 2);
      ctx.fill();
    },
  },

  /* --------------------------------------------------------------- Heathrow */
  heathrow: {
    aspect: 1.5,
    height: 36,
    draw(ctx, p) {
      sun(ctx, p, -0.4, 0.5, 0.2);
      ground(ctx, p, 0.78, 0.04);

      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.75, 0.03, 0.6, 0.22);
      ctx.fillRect(0.15, 0.03, 0.6, 0.26);
      cutRow(ctx, p, -0.7, 0.09, 0.5, 0.1, 6, 0.4);
      cutRow(ctx, p, 0.2, 0.09, 0.5, 0.12, 6, 0.4);

      // 관제탑
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.06, 0.03, 0.12, 0.64);
      ctx.beginPath();
      ctx.moveTo(-0.2, 0.67);
      ctx.lineTo(-0.16, 0.87);
      ctx.lineTo(0.16, 0.87);
      ctx.lineTo(0.2, 0.67);
      ctx.closePath();
      ctx.fill();
      cut(ctx, p, -0.15, 0.71, 0.3, 0.11);
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.18, 0.87, 0.36, 0.04);

      // 이륙하는 비행기 — 기수와 꼬리날개가 없으면 그냥 붉은 다트다
      ctx.save();
      ctx.translate(0.44, 0.74);
      ctx.rotate(-0.3);
      ctx.fillStyle = p.accentDeep;
      ctx.beginPath();
      ctx.moveTo(0.3, 0.025);
      ctx.quadraticCurveTo(0.2, 0.065, 0.05, 0.07);
      ctx.lineTo(-0.24, 0.065);
      ctx.quadraticCurveTo(-0.3, 0.055, -0.28, 0.01);
      ctx.lineTo(0.1, -0.01);
      ctx.quadraticCurveTo(0.22, -0.005, 0.3, 0.025);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0.06, 0.03);
      ctx.lineTo(-0.12, -0.16);
      ctx.lineTo(-0.02, -0.17);
      ctx.lineTo(0.14, 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.24, 0.06);
      ctx.lineTo(-0.3, 0.2);
      ctx.lineTo(-0.19, 0.2);
      ctx.lineTo(-0.12, 0.065);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  },

  /* --------------------------------------------------------- British Museum */
  "british-museum": {
    aspect: 1.8,
    height: 26,
    draw(ctx, p) {
      sun(ctx, p, 0.0, 0.7, 0.24);
      ground(ctx, p, 0.95, 0.05);

      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.9, 0.04, 0.38, 0.48);
      ctx.fillRect(0.52, 0.04, 0.38, 0.48);
      cutRow(ctx, p, -0.86, 0.1, 0.3, 0.34, 4, 0.4);
      cutRow(ctx, p, 0.56, 0.1, 0.3, 0.34, 4, 0.4);

      // 중앙 포르티코
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.54, 0.04, 1.08, 0.6);
      cutRow(ctx, p, -0.5, 0.1, 1.0, 0.46, 8, 0.4);
      ctx.fillRect(-0.58, 0.6, 1.16, 0.07);
      ctx.beginPath();
      ctx.moveTo(-0.58, 0.67);
      ctx.lineTo(0, 0.93);
      ctx.lineTo(0.58, 0.67);
      ctx.closePath();
      ctx.fill();
      // 페디먼트 조각 — 빛으로 살짝
      cut(ctx, p, -0.16, 0.71, 0.32, 0.035);
    },
  },

  /* ----------------------------------------------------------- Camden Town */
  "camden-market": {
    aspect: 1.55,
    height: 24,
    draw(ctx, p) {
      ground(ctx, p, 0.8, 0.03);
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.76, 0.02, 1.52, 0.6);
      // 아치 세 개를 빛으로 뚫는다
      for (const x of [-0.44, 0, 0.44]) {
        ctx.beginPath();
        ctx.moveTo(x - 0.15, 0.02);
        ctx.lineTo(x - 0.15, 0.2);
        ctx.arc(x, 0.2, 0.15, Math.PI, 0, true);
        ctx.lineTo(x + 0.15, 0.02);
        ctx.closePath();
        ctx.fillStyle = p.paper;
        ctx.fill();
      }
      // 줄무늬 차양 — "시장"이라는 신호는 천막에서 온다
      for (const x of [-0.44, 0, 0.44]) {
        ctx.beginPath();
        ctx.moveTo(x - 0.22, 0.42);
        ctx.lineTo(x + 0.22, 0.42);
        ctx.lineTo(x + 0.17, 0.28);
        ctx.lineTo(x - 0.17, 0.28);
        ctx.closePath();
        ctx.fillStyle = p.paper;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = p.accent;
        for (let i = 0; i < 4; i++) ctx.fillRect(x - 0.2 + i * 0.11, 0.28, 0.055, 0.15);
        ctx.restore();
      }
      // 간판 띠 — 글자는 못 쓰니 리듬만
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.5, 0.62, 1.0, 0.16);
      cutRow(ctx, p, -0.46, 0.66, 0.92, 0.08, 8, 0.55);
      ctx.fillStyle = soft(p);
      for (let i = 0; i < 16; i++) ctx.fillRect(-0.74 + i * 0.095, 0.78, 0.025, 0.05);
    },
  },

  /* ---------------------------------------------------------------- Monument */
  "monument-great-fire": {
    aspect: 0.44,
    height: 32,
    draw(ctx, p) {
      sun(ctx, p, 0.13, 0.78, 0.15);
      ground(ctx, p, 0.24, 0.04);
      ctx.fillStyle = p.ink;
      ctx.fillRect(-0.21, 0.03, 0.42, 0.13);
      ctx.fillRect(-0.15, 0.16, 0.3, 0.05);
      ctx.fillRect(-0.1, 0.21, 0.2, 0.59);
      // 도리스 홈 — 빛으로
      cutRow(ctx, p, -0.085, 0.24, 0.17, 0.53, 3, 0.3);
      ctx.fillRect(-0.16, 0.8, 0.32, 0.05);
      cutRow(ctx, p, -0.14, 0.85, 0.28, 0.04, 4, 0.45);
      ctx.fillRect(-0.1, 0.89, 0.2, 0.03);
      // 금빛 불꽃 — accent 는 테라코타라 금색은 facade[3] 이다
      ctx.beginPath();
      ctx.moveTo(-0.07, 0.92);
      ctx.quadraticCurveTo(-0.05, 0.99, 0, 1.0);
      ctx.quadraticCurveTo(0.05, 0.99, 0.07, 0.92);
      ctx.closePath();
      ctx.fillStyle = p.facade[3];
      ctx.fill();
    },
  },

  /* ------------------------------------------------------------ SIS Building */
  "sis-building": {
    aspect: 1.35,
    height: 30,
    draw(ctx, p) {
      sun(ctx, p, 0.5, 0.62, 0.18);
      // 강물
      ctx.fillStyle = soft(p);
      ctx.fillRect(-0.7, 0, 1.4, 0.06);

      ctx.fillStyle = p.ink;
      const steps: Array<[number, number]> = [
        [0.66, 0.44],
        [0.46, 0.68],
        [0.28, 0.86],
        [0.13, 0.97],
      ];
      for (const [halfW, top] of steps) ctx.fillRect(-halfW, 0.05, halfW * 2, top - 0.05);
      // 층 띠 — 계단식이라는 걸 읽히게 하는 유일한 장치
      for (let i = 0; i < 7; i++) {
        const y = 0.12 + i * 0.115;
        const halfW = y > 0.84 ? 0.11 : y > 0.66 ? 0.26 : y > 0.42 ? 0.44 : 0.64;
        cut(ctx, p, -halfW + 0.03, y, halfW * 2 - 0.06, 0.04);
      }
      ctx.fillStyle = p.facade[2];
      ctx.fillRect(-0.1, 0.86, 0.2, 0.1);
    },
  },

  /* -------------------------------------------------------------- Paddington */
  "paddington-station": {
    aspect: 1.45,
    height: 28,
    draw(ctx, p) {
      ground(ctx, p, 0.75, 0.03);
      // 브루넬의 열차고 — 넓은 아치 볼트
      const shed = (halfW: number, top: number, fill: string) => {
        ctx.beginPath();
        ctx.moveTo(-halfW, 0.02);
        ctx.lineTo(-halfW, top * 0.42);
        ctx.quadraticCurveTo(0, top * 1.5, halfW, top * 0.42);
        ctx.lineTo(halfW, 0.02);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      shed(0.72, 0.6, soft(p));
      shed(0.56, 0.68, p.ink);

      // 유리 지붕 살을 빛으로
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-0.56, 0.02);
      ctx.lineTo(-0.56, 0.29);
      ctx.quadraticCurveTo(0, 1.02, 0.56, 0.29);
      ctx.lineTo(0.56, 0.02);
      ctx.closePath();
      ctx.clip();
      ctx.strokeStyle = p.paper;
      ctx.lineWidth = unit * 1.6;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 0.09, 0);
        ctx.lineTo(i * 0.09, 1);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.5;
      for (const y of [0.25, 0.42]) {
        ctx.beginPath();
        ctx.moveTo(-0.6, y);
        ctx.lineTo(0.6, y);
        ctx.stroke();
      }
      ctx.restore();

      // 승강장 시계
      ctx.beginPath();
      ctx.arc(0, 0.56, 0.07, 0, Math.PI * 2);
      ctx.fillStyle = p.paper;
      ctx.fill();
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = unit * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0.56);
      ctx.lineTo(0, 0.605);
      ctx.moveTo(0, 0.56);
      ctx.lineTo(0.038, 0.56);
      ctx.stroke();

      // 곰 — 알아보게 만드는 건 결국 챙 넓은 모자다
      ctx.fillStyle = p.accentDeep;
      ctx.beginPath();
      ctx.moveTo(-0.075, 0.02);
      ctx.lineTo(-0.075, 0.2);
      ctx.quadraticCurveTo(0, 0.26, 0.075, 0.2);
      ctx.lineTo(0.075, 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0.27, 0.052, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.facade[3];
      ctx.fillRect(-0.1, 0.3, 0.2, 0.025);
      ctx.beginPath();
      ctx.moveTo(-0.05, 0.325);
      ctx.lineTo(-0.038, 0.39);
      ctx.lineTo(0.038, 0.39);
      ctx.lineTo(0.05, 0.325);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.ink;
      ctx.fillRect(0.085, 0.04, 0.075, 0.06);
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
  if (!spec) return;
  drawSpec(ctx, spec, cx, baseY, h, palette, alpha);
}

/** 레지스트리를 거치지 않고 스펙을 직접 그린다. */
export function drawSpec(
  ctx: CanvasRenderingContext2D,
  spec: LandmarkSpec,
  cx: number,
  baseY: number,
  h: number,
  palette: Palette,
  alpha: number,
): void {
  if (h < 2) return;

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
