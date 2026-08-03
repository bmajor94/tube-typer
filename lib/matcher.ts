/**
 * 정답 판정 — 이 게임의 심장.
 *
 * 영어 역명은 아포스트로피·&·괄호·약어 표기가 제각각이라, 원문 문자열 비교로는
 * 게임이 성립하지 않는다. 여기서 한 번이라도 억울하게 틀리면 유저는 이탈한다.
 *
 * 전략은 두 단계다:
 *   1. 정규화  — 표기 차이를 지운다 (SPEC.md 3.1)
 *   2. 변형 생성 — 한 역이 받아들일 수 있는 모든 형태를 미리 펼쳐 둔다 (SPEC.md 3.2)
 *
 * 2번을 자동 생성하는 이유: 270개 역에 별칭을 손으로 다 붙이는 건 불가능하고,
 * 빠뜨린 역이 곧 유저 이탈 지점이 되기 때문이다. JSON의 `aliases` 는 자동 생성이
 * 못 잡는 예외(`kx`, `heathrow t2 t3` 같은 것)에만 쓴다.
 */

import type { Station } from "./types";

/* ------------------------------------------------------------------ 정규화 */

/** `(...)` 안의 내용을 통째로 제거. `Shepherd's Bush (Central)` → `Shepherd's Bush` */
function stripParentheticals(input: string): string {
  return input.replace(/\([^)]*\)/g, " ");
}

/**
 * SPEC.md 3.1 의 정규화 파이프라인.
 * scripts/validate.mjs 의 normalize() 와 반드시 동일하게 유지할 것.
 */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // 발음 구별 기호
    .replace(/&/g, " and ")
    .replace(/['‘’`´]/g, "") // 아포스트로피는 제거(공백 아님): king's → kings
    .replace(/[-–—.,/()[\]]/g, " ") // 그 외 구두점 → 공백
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------------------------------------- 변형 생성기 */

/** 각 변형기는 토큰 배열을 받아 "다른 형태"를 0개 이상 돌려준다. */
type TokenVariant = (tokens: string[]) => string[][];

/** `Highbury and Islington` → `highbury islington` (SPEC 3.2 별칭 규칙) */
const dropAnd: TokenVariant = (tokens) => {
  if (!tokens.includes("and")) return [];
  const dropped = tokens.filter((t) => t !== "and");
  // 'and' 를 빼서 한 단어만 남으면 다른 역과 충돌할 위험이 커진다.
  return dropped.length >= 2 ? [dropped] : [];
};

/** `St John's Wood` ↔ `Saint John's Wood`. 맨 앞 토큰일 때만 성인(saint)으로 본다. */
const saintForms: TokenVariant = ([first, ...rest]) => {
  if (first === "st") return [["saint", ...rest]];
  if (first === "saint") return [["st", ...rest]];
  return [];
};

/** 끝에 붙는 도로 종별 약어. `Baker Street` ↔ `Baker St`, `Finchley Road` ↔ `Finchley Rd` */
const ROAD_ABBREVIATIONS: Record<string, string> = {
  street: "st",
  road: "rd",
};
const ROAD_EXPANSIONS: Record<string, string> = Object.fromEntries(
  Object.entries(ROAD_ABBREVIATIONS).map(([long, short]) => [short, long]),
);

const roadForms: TokenVariant = (tokens) => {
  if (tokens.length < 2) return [];
  const last = tokens[tokens.length - 1];
  const head = tokens.slice(0, -1);
  if (ROAD_ABBREVIATIONS[last]) return [[...head, ROAD_ABBREVIATIONS[last]]];
  if (ROAD_EXPANSIONS[last]) return [[...head, ROAD_EXPANSIONS[last]]];
  return [];
};

const VARIANTS: TokenVariant[] = [dropAnd, saintForms, roadForms];

/**
 * 하나의 표기에서 파생 가능한 모든 정규화 형태를 만든다.
 * 변형기를 반복 적용해 조합까지 커버한다 (`St Johns Road` → `saint johns rd`).
 */
function expand(form: string): string[] {
  const seen = new Set<string>();
  const queue: string[][] = [];

  for (const raw of [form, stripParentheticals(form)]) {
    const normalized = normalize(raw);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    queue.push(normalized.split(" "));
  }

  // 너비 우선으로 변형을 전개. 역명은 짧아서 폭발하지 않는다.
  for (let i = 0; i < queue.length; i++) {
    for (const variant of VARIANTS) {
      for (const next of variant(queue[i])) {
        const key = next.join(" ");
        if (!key || seen.has(key)) continue;
        seen.add(key);
        queue.push(next);
      }
    }
  }

  return [...seen];
}

/* ------------------------------------------------------------------ 공개 API */

const formsCache = new WeakMap<Station, string[]>();

/**
 * 이 역이 정답으로 받아주는 모든 정규화 문자열.
 * 역 객체 단위로 캐시한다 — 키 입력마다 재계산하면 프레임을 잡아먹는다.
 */
export function acceptedForms(station: Station): string[] {
  const cached = formsCache.get(station);
  if (cached) return cached;

  const forms = new Set<string>();
  for (const raw of [station.name, ...(station.aliases ?? [])]) {
    for (const form of expand(raw)) forms.add(form);
  }
  // 긴 형태를 먼저 둬야 bestCandidate 가 더 구체적인 후보를 고른다.
  const result = [...forms].sort((a, b) => b.length - a.length);

  formsCache.set(station, result);
  return result;
}

export type MatchStatus =
  /** 정답 완성 — 열차 출발 */
  | "complete"
  /** 아직 치는 중이고 어긋난 곳은 없음 */
  | "partial"
  /** 어느 후보와도 맞지 않음 — 빨강 + shake */
  | "mismatch";

export interface MatchOptions {
  /**
   * 오타 허용 (SPEC 3.3). 기본 off — Phase 2에서 켠다.
   * 켜더라도 "통과는 시켜주되 기록은 정직하게" 원칙을 지킬 것.
   */
  typoTolerance?: boolean;
}

/**
 * 매 키 입력마다 호출된다. 문자열 비교만 하므로 O(후보 수 × 길이) 로 충분히 싸다.
 */
export function matchInput(
  input: string,
  station: Station,
  options: MatchOptions = {},
): MatchStatus {
  const typed = normalize(input);
  if (typed === "") return "partial"; // 빈 입력은 아직 틀린 게 아니다

  const forms = acceptedForms(station);

  if (forms.includes(typed)) return "complete";
  if (forms.some((form) => form.startsWith(typed))) return "partial";

  if (options.typoTolerance && forms.some((form) => isNearMatch(typed, form))) {
    return "complete";
  }

  return "mismatch";
}

/**
 * 현재 입력에 가장 잘 맞는 후보. 실시간 고스트 텍스트/자동완성 표시에 쓴다.
 * 어느 후보와도 안 맞으면 가장 대표적인 형태(첫 후보)를 돌려준다.
 */
export function bestCandidate(input: string, station: Station): string {
  const typed = normalize(input);
  const forms = acceptedForms(station);
  // 아직 아무것도 안 쳤으면 약어가 아니라 정식 표기를 보여줘야 한다
  if (typed === "") return normalize(station.name);

  // startsWith 를 만족하는 것 중 가장 짧은 것 = 가장 빨리 끝나는 길
  let best: string | null = null;
  for (const form of forms) {
    if (form.startsWith(typed) && (best === null || form.length < best.length)) {
      best = form;
    }
  }
  return best ?? forms[0] ?? "";
}

/* ------------------------------------------------------------- 오타 허용 */

/** 편집 거리. 한계치를 넘으면 조기 종료한다. */
export function levenshtein(a: string, b: string, limit = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > limit) return limit + 1;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > limit) return limit + 1;
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

/** SPEC 3.3 — 역명 길이에 비례한 허용 오타 수. */
export function typoBudget(length: number): number {
  if (length <= 8) return 0;
  if (length <= 15) return 1;
  return 2;
}

export function isNearMatch(typed: string, target: string): boolean {
  const budget = typoBudget(target.length);
  if (budget === 0) return typed === target;
  return levenshtein(typed, target, budget) <= budget;
}
