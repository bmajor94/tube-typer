/**
 * 색을 밝게/어둡게. 지금 랜드마크가 납작해 보이는 가장 큰 이유는 한 덩어리에
 * 색이 하나씩만 쓰였기 때문이다. 면마다 톤이 갈리면 그라디언트 없이도 부피가 생긴다.
 *
 * 팔레트에 어두운 색을 추가하지 않고 계산으로 만드는 이유: 팔레트를 바꿔도
 * (스킨 시스템) 22개 랜드마크의 명암 관계가 저절로 따라오게 하려는 것이다.
 */

function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/**
 * @param amount -1 (완전한 검정) ~ +1 (완전한 흰색). 실제로는 ±0.3 을 넘길 일이 없다.
 */
export function tone(hex: string, amount: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const mix = (c: number) => clamp255(c + (t - c) * p);
  return `#${((mix(r) << 16) | (mix(g) << 8) | mix(b)).toString(16).padStart(6, "0")}`;
}
