/**
 * Daily Ride — 날짜별로 고정된 구간을 모두가 똑같이 받는다.
 *
 * `Math.random`이나 `Date`를 순수 함수 안에서 읽지 않는다. 날짜 문자열을 FNV-1a로
 * 해시해 mulberry32 PRNG의 씨앗으로 쓰면, 같은 날짜는 서버든 클라이언트든 어디서
 * 돌려도 같은 결과가 나온다 — 그래야 공유 링크와 "오늘의 기록" 비교가 성립한다.
 */

export function todayUTC(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface DailyChallenge {
  date: string;
  lineId: string;
  from: number;
  to: number;
  stops: number;
}

function fnv1a(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickDaily(
  date: string,
  lines: { id: string; stationCount: number }[],
): DailyChallenge {
  const rand = mulberry32(fnv1a(date));

  const lineIndex = Math.floor(rand() * lines.length);
  const line = lines[lineIndex];
  const stops = 8 + Math.floor(rand() * 3); // 8–10
  const forward = rand() >= 0.5;

  // 전 구간보다 역이 적으면 1역짜리 구간이 나올 수 있다 — sliceLine 은 그걸
  // from===to 로 보고 전 구간을 돌려주는데, 그러면 "오늘의 구간"이 말없이 바뀐다.
  // 그럴 바엔 처음부터 전 구간으로 고정한다.
  if (line.stationCount < stops) {
    return { date, lineId: line.id, from: 0, to: line.stationCount - 1, stops: line.stationCount };
  }

  const last = line.stationCount - 1;
  const maxStart = last - (stops - 1);
  const start = Math.floor(rand() * (maxStart + 1));
  const end = start + (stops - 1);

  return forward
    ? { date, lineId: line.id, from: start, to: end, stops }
    : { date, lineId: line.id, from: end, to: start, stops };
}
