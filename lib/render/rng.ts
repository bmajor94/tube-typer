/**
 * 결정론적 난수. 같은 역은 언제 봐도 같은 건물이 서 있어야 한다 —
 * 매 프레임 새로 뽑으면 건물이 깜빡이고, 재시작할 때마다 도시가 바뀌면
 * "장소"라는 느낌이 사라진다.
 */

/** 문자열 → 32bit 시드 (FNV-1a) */
export function hashSeed(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 — 짧고 빠르고 품질이 충분하다 */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}
