/**
 * 결과 공유 URL.
 *
 * 기록을 **경로에** 싣는다. 쿼리스트링이 아니라 경로인 이유: OG 이미지 파일 규약
 * (opengraph-image.tsx)은 params 만 받고 searchParams 는 못 본다. 쿼리로 실으면
 * 공유 카드에 기록이 안 찍히고, 그러면 공유할 이유가 사라진다.
 *
 *   /share/victoria/167-68-96        전 구간
 *   /share/victoria/167-68-96-9-15   9번역 → 15번역 구간
 */

export interface ShareStats {
  /** 완주 시간 (초) */
  seconds: number;
  wpm: number;
  /** 0–100 */
  accuracy: number;
  /** 구간 플레이일 때만. 노선 원본 기준 인덱스이며 역순(from > to)도 그대로 보존한다. */
  from?: number;
  to?: number;
}

export function encodeShareStats(stats: ShareStats): string {
  const head = [
    Math.max(0, Math.round(stats.seconds)),
    Math.max(0, Math.round(stats.wpm)),
    clampPercent(stats.accuracy),
  ];
  const tail =
    stats.from === undefined || stats.to === undefined ? [] : [stats.from, stats.to];
  return [...head, ...tail].join("-");
}

/** 잘못된 URL 은 null. 남이 손으로 고친 링크로 페이지가 터지면 안 된다. */
export function parseShareStats(raw: string): ShareStats | null {
  const parts = raw.split("-");
  if (parts.length !== 3 && parts.length !== 5) return null;
  if (!parts.every((p) => /^\d+$/.test(p))) return null;

  const [seconds, wpm, accuracy, from, to] = parts.map(Number);
  if (accuracy > 100) return null;
  // 24시간을 넘는 기록은 조작이거나 오류다. 그런 값으로 이미지를 구워 줄 이유가 없다.
  if (seconds > 86400 || wpm > 1000) return null;

  const stats: ShareStats = { seconds, wpm, accuracy };
  if (parts.length === 5) {
    if (from === to) return null;
    stats.from = from;
    stats.to = to;
  }
  return stats;
}

export function shareHref(lineId: string, stats: ShareStats): string {
  return `/share/${lineId}/${encodeShareStats(stats)}`;
}

/** mm:ss — store.formatDuration 과 같은 표기를 URL 쪽에서도 쓴다. */
export function formatSeconds(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function clampPercent(n: number): number {
  return Math.min(100, Math.max(0, Math.round(n)));
}
