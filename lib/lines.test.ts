/**
 * 노선 데이터 × matcher 통합 검사.
 *
 * scripts/validate.mjs 는 구조와 좌표만 본다. "이 역명을 사람이 실제로 치는 대로
 * 쳤을 때 통과하는가"는 matcher 를 그대로 돌려봐야만 알 수 있고, 그게 이 게임에서
 * 유저가 이탈하는 유일한 지점이다. 그래서 여기서 232개 역 전부를 돌린다.
 */

import { describe, expect, it } from "vitest";
import { getAllLines } from "./lines";
import { acceptedForms, matchInput, normalize } from "./matcher";
import type { Station } from "./types";

const lines = getAllLines();

describe("노선 데이터", () => {
  it("11개 노선이 모두 로드된다", () => {
    expect(lines.map((l) => l.id).sort()).toEqual([
      "bakerloo",
      "central",
      "circle",
      "district",
      "elizabeth",
      "hammersmith-city",
      "jubilee",
      "metropolitan",
      "northern",
      "piccadilly",
      "victoria",
    ]);
  });

  it.each(lines.map((l) => [l.id, l] as const))("%s: 역이 2개 이상이고 id 가 유일하다", (_, line) => {
    expect(line.stations.length).toBeGreaterThan(1);
    const ids = line.stations.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(lines.map((l) => [l.id, l] as const))(
    "%s: 랜드마크는 렌더러에 등록된 벡터만 쓴다",
    async (_, line) => {
      // 등록되지 않은 id 를 쓰면 캔버스가 절차적 건물로 대체해서, 데이터에는
      // 랜드마크가 있는데 화면에는 안 나오는 조용한 실패가 된다.
      const { LANDMARKS } = await import("./render/landmarks");
      for (const station of line.stations) {
        if (!station.landmark) continue;
        expect(LANDMARKS, `${line.id}/${station.id}`).toHaveProperty(station.landmark.id);
      }
    },
  );
});

describe("정답 판정 — 전 노선", () => {
  it.each(lines.map((l) => [l.id, l] as const))("%s: 모든 역이 자기 이름을 받는다", (_, line) => {
    for (const station of line.stations) {
      expect(matchInput(station.name, station), station.name).toBe("complete");
      // 실제 사람은 소문자로 치고 공백을 흘린다
      expect(matchInput(`  ${station.name.toLowerCase()} `, station)).toBe("complete");
    }
  });

  it.each(lines.map((l) => [l.id, l] as const))(
    "%s: 아포스트로피·& 를 생략해도 받는다",
    (_, line) => {
      for (const station of line.stations) {
        const stripped = station.name.replace(/['‘’]/g, "").replace(/\s*&\s*/g, " and ");
        expect(matchInput(stripped, station), station.name).toBe("complete");
      }
    },
  );

  it.each(lines.map((l) => [l.id, l] as const))("%s: 별칭이 전부 통과한다", (_, line) => {
    for (const station of line.stations) {
      for (const alias of station.aliases) {
        expect(matchInput(alias, station), `${station.name} ← ${alias}`).toBe("complete");
      }
    }
  });

  /**
   * 같은 입력이 한 노선 안의 서로 다른 두 역을 열면, 유저는 "맞게 쳤는데 왜 안 가지"를
   * 겪는다. 별칭을 늘릴수록 위험해지는 지점이라 매번 전개형까지 펼쳐서 확인한다.
   */
  it.each(lines.map((l) => [l.id, l] as const))("%s: 역끼리 판정이 겹치지 않는다", (_, line) => {
    const owner = new Map<string, Station>();
    for (const station of line.stations) {
      for (const form of acceptedForms(station)) {
        const existing = owner.get(form);
        // 같은 역을 두 번 지나는 경우(Circle 의 Paddington)는 충돌이 아니다.
        // 그때는 id 만 다르고 이름이 같으므로 이름으로 비교한다.
        expect(
          existing === undefined || existing.name === station.name,
          `"${form}" 가 ${existing?.name} 와 ${station.name} 양쪽에 매칭됩니다`,
        ).toBe(true);
        owner.set(form, station);
      }
    }
  });

  it.each(lines.map((l) => [l.id, l] as const))(
    "%s: 한 글자씩 쳐 나가는 동안 mismatch 가 없다",
    (_, line) => {
      for (const station of line.stations) {
        const target = normalize(station.name);
        for (let i = 1; i <= target.length; i++) {
          const status = matchInput(target.slice(0, i), station);
          expect(status, `${station.name} 의 "${target.slice(0, i)}"`).not.toBe("mismatch");
        }
      }
    },
  );
});

describe("런던 사람들이 실제로 치는 형태", () => {
  const find = (lineId: string, stationId: string) => {
    const station = getAllLines()
      .find((l) => l.id === lineId)!
      .stations.find((s) => s.id === stationId);
    if (!station) throw new Error(`${lineId}/${stationId} 를 찾을 수 없습니다`);
    return station;
  };

  const cases: Array<[string, string, string]> = [
    ["circle", "kings-cross-st-pancras", "kings cross"],
    ["circle", "kings-cross-st-pancras", "kx"],
    ["circle", "kings-cross-st-pancras", "King's Cross St Pancras"],
    ["circle", "st-jamess-park", "st james park"],
    ["circle", "st-jamess-park", "saint james park"],
    ["central", "st-pauls", "st pauls"],
    ["central", "st-pauls", "saint pauls"],
    ["central", "shepherds-bush", "shepherds bush"],
    ["victoria", "highbury-islington", "highbury islington"],
    ["victoria", "highbury-islington", "highbury & islington"],
    ["bakerloo", "elephant-castle", "elephant castle"],
    ["bakerloo", "elephant-castle", "elephant and castle"],
    ["bakerloo", "harrow-wealdstone", "harrow wealdstone"],
    ["piccadilly", "heathrow-terminals-2-3", "heathrow terminals 2 and 3"],
    ["piccadilly", "heathrow-terminals-2-3", "heathrow t2 t3"],
    ["piccadilly", "heathrow-terminal-5", "heathrow t5"],
    ["northern", "totteridge-whetstone", "totteridge whetstone"],
    ["jubilee", "st-johns-wood", "st johns wood"],
    ["jubilee", "st-johns-wood", "saint john's wood"],
    ["jubilee", "baker-street", "baker st"],
    ["jubilee", "finchley-road", "finchley rd"],
    ["elizabeth", "paddington", "london paddington"],
    ["metropolitan", "chalfont-latimer", "chalfont and latimer"],
    ["district", "earls-court", "earls court"],
  ];

  it.each(cases)("%s/%s ← %s", (lineId, stationId, typed) => {
    expect(matchInput(typed, find(lineId, stationId))).toBe("complete");
  });

  it("확실한 오답은 오답으로 남는다", () => {
    const westminster = find("circle", "westminster");
    expect(matchInput("westminister", westminster)).toBe("mismatch");
    expect(matchInput("west minister abbey", westminster)).toBe("mismatch");
    expect(matchInput("victoria", westminster)).toBe("mismatch");
  });
});
