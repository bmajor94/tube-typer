/**
 * 1930년대 London Transport 여행 포스터 팔레트.
 *
 * 포스터 스타일의 핵심은 색 수를 극단적으로 줄이는 것이다. 색이 늘어나는 순간
 * "게임 배경"처럼 보이고, 줄일수록 "인쇄물"처럼 보인다. 여기서 색을 더하지 말 것.
 */
export interface Palette {
  name: string;
  skyTop: string;
  skyBottom: string;
  sun: string;
  /** 원경 스카이라인 실루엣 */
  farSkyline: string;
  ground: string;
  ballast: string;
  rail: string;
  sleeper: string;
  /** 건물 파사드 — 앞쪽일수록 진한 색을 쓴다 */
  facade: string[];
  facadeShadow: string;
  window: string;
  ink: string;
  /** 랜드마크 강조색 (포스터의 스팟 컬러) */
  accent: string;
  accentDeep: string;
  /** 열차 창틀 / 하단 밴드 */
  cabin: string;
  paper: string;
}

export const DAY: Palette = {
  name: "Poster Day",
  skyTop: "#E8C87A",
  skyBottom: "#F2E4C9",
  sun: "#F5EFE3",
  farSkyline: "#9AA6A8",
  ground: "#C4B392",
  ballast: "#8E7D66",
  rail: "#E4DCCB",
  sleeper: "#6B5B48",
  facade: ["#C9B394", "#B5533C", "#4A5A6A", "#D9A441", "#8E8071"],
  facadeShadow: "#22303F",
  window: "#F5EFE3",
  ink: "#22303F",
  accent: "#B5533C",
  accentDeep: "#8C3B2A",
  cabin: "#22303F",
  paper: "#F5EFE3",
};

export const DUSK: Palette = {
  name: "Poster Dusk",
  skyTop: "#3C4A66",
  skyBottom: "#D98E5A",
  sun: "#F0C27B",
  farSkyline: "#2B3448",
  ground: "#4A4453",
  ballast: "#332E3D",
  rail: "#C3CBD9",
  sleeper: "#231F2B",
  facade: ["#3A4459", "#6B3B44", "#2E3A50", "#8A6A4B", "#454C60"],
  facadeShadow: "#1A2030",
  window: "#F0C27B",
  ink: "#141A28",
  accent: "#E0764A",
  accentDeep: "#A84C2E",
  cabin: "#141A28",
  paper: "#F2E4C9",
};

export const PALETTES = { day: DAY, dusk: DUSK } as const;
export type PaletteId = keyof typeof PALETTES;
