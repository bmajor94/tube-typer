import { describe, expect, it } from "vitest";
import {
  acceptedForms,
  bestCandidate,
  isNearMatch,
  levenshtein,
  matchInput,
  normalize,
  typoBudget,
} from "./matcher";
import type { Station } from "./types";
import jubilee from "@/data/lines/jubilee.json";

/** 테스트용 역 생성. 실제 JSON 스키마와 같은 모양이면 된다. */
function station(name: string, aliases: string[] = []): Station {
  // 좌표는 판정과 무관하다. 스키마를 채우기 위한 더미값.
  return { id: name, name, aliases, lat: 51.5, lon: -0.1, zone: "1", landmark: null };
}

/** 이 입력들이 전부 정답 처리되어야 한다 */
function accepts(st: Station, ...inputs: string[]) {
  for (const input of inputs) {
    expect(matchInput(input, st), `"${input}" 는 통과해야 한다`).toBe("complete");
  }
}

/** 이 입력들은 확실히 오답이어야 한다 (false positive 방지) */
function rejects(st: Station, ...inputs: string[]) {
  for (const input of inputs) {
    expect(matchInput(input, st), `"${input}" 는 막아야 한다`).toBe("mismatch");
  }
}

describe("normalize", () => {
  it("소문자화한다", () => {
    expect(normalize("WeStMiNsTeR")).toBe("westminster");
  });

  it("발음 구별 기호를 벗긴다", () => {
    expect(normalize("Café")).toBe("cafe");
  });

  it("& 를 and 로 편다", () => {
    expect(normalize("Elephant & Castle")).toBe("elephant and castle");
  });

  it("아포스트로피는 공백이 아니라 삭제한다", () => {
    expect(normalize("King's Cross")).toBe("kings cross");
  });

  it("하이픈·마침표·쉼표를 공백으로 바꾼다", () => {
    expect(normalize("St. John's Wood")).toBe("st johns wood");
    expect(normalize("Hammersmith—Broadway")).toBe("hammersmith broadway");
  });

  it("앞뒤 공백과 중복 공백을 정리한다", () => {
    expect(normalize("  bond   street  ")).toBe("bond street");
  });
});

describe("아포스트로피", () => {
  const st = station("St John's Wood");

  it("있든 없든 통과한다", () => {
    accepts(st, "St John's Wood", "st johns wood", "ST JOHNS WOOD", " st johns wood ");
  });

  it("St 와 Saint 를 양방향으로 받는다", () => {
    accepts(st, "saint johns wood", "Saint John's Wood");
  });
});

describe("& 와 and", () => {
  const st = station("Elephant & Castle");

  it("양방향으로 통과한다", () => {
    accepts(st, "elephant & castle", "elephant and castle");
  });

  it("and 를 생략해도 통과한다", () => {
    accepts(st, "elephant castle");
  });

  it("숫자가 섞여도 처리한다", () => {
    const heathrow = station("Heathrow Terminals 2 & 3");
    accepts(heathrow, "heathrow terminals 2 and 3", "heathrow terminals 2 3");
  });
});

describe("괄호", () => {
  const st = station("Shepherd's Bush (Central)");

  it("괄호 부분을 생략해도 통과한다", () => {
    accepts(st, "shepherds bush");
  });

  it("괄호 내용을 다 쳐도 통과한다", () => {
    accepts(st, "shepherds bush central", "Shepherd's Bush (Central)");
  });
});

describe("도로 약어", () => {
  it("Street ↔ St 를 양방향으로 받는다", () => {
    accepts(station("Baker Street"), "baker street", "baker st");
  });

  it("Road ↔ Rd 를 양방향으로 받는다", () => {
    accepts(station("Finchley Road"), "finchley road", "finchley rd");
  });
});

describe("수동 별칭", () => {
  const st = station("King's Cross St Pancras", ["kings cross", "kx", "kings x"]);

  it("JSON 에 적은 별칭이 그대로 먹힌다", () => {
    accepts(st, "kings cross", "kx", "KINGS X", "kings cross st pancras");
  });
});

describe("실시간 접두사 판정", () => {
  const st = station("Canary Wharf");

  it("빈 입력은 아직 틀린 게 아니다", () => {
    expect(matchInput("", st)).toBe("partial");
  });

  it("맞게 치는 중이면 partial", () => {
    for (const prefix of ["c", "can", "canary", "canary w"]) {
      expect(matchInput(prefix, st)).toBe("partial");
    }
  });

  it("어긋나는 순간 mismatch", () => {
    expect(matchInput("canx", st)).toBe("mismatch");
  });

  it("여러 별칭 중 하나만 맞아도 partial 이다", () => {
    const kx = station("King's Cross St Pancras", ["kx"]);
    expect(matchInput("k", kx)).toBe("partial");
    expect(matchInput("kx", kx)).toBe("complete");
  });
});

describe("오답은 확실히 막는다 (false positive 방지)", () => {
  it("다른 역 이름을 거부한다", () => {
    rejects(station("Westminster"), "waterloo", "westminister");
  });

  it("접두사는 partial 이지 complete 가 아니다", () => {
    // "west" 는 아직 치는 중이므로 mismatch 가 아니다. 다만 통과시켜서도 안 된다.
    expect(matchInput("west", station("Westminster"))).toBe("partial");
  });

  it("정답보다 길면 거부한다", () => {
    rejects(station("Bond Street"), "bond street station", "bond streets");
  });

  it("공백을 지운 붙여쓰기는 통과시키지 않는다", () => {
    // 붙여쓰기까지 허용하면 서로 다른 역이 겹칠 위험이 커진다.
    rejects(station("Green Park"), "greenpark");
  });

  it("오타 허용이 꺼져 있으면 한 글자만 틀려도 오답", () => {
    rejects(station("Bermondsey"), "bermondsy");
  });
});

describe("오타 허용 (Phase 2, 기본 off)", () => {
  it("길이에 따라 허용치가 달라진다", () => {
    expect(typoBudget(6)).toBe(0);
    expect(typoBudget(12)).toBe(1);
    expect(typoBudget(20)).toBe(2);
  });

  it("편집 거리를 정확히 센다", () => {
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("abc", "abc")).toBe(0);
  });

  it("한계치를 넘으면 조기 종료해도 결과가 한계치보다 크다", () => {
    expect(levenshtein("aaaaaaaaaa", "bbbbbbbbbb", 2)).toBeGreaterThan(2);
  });

  it("켜면 한 글자 오타를 통과시킨다", () => {
    const st = station("Bermondsey"); // 10자 → 허용 1
    expect(matchInput("bermondsy", st, { typoTolerance: true })).toBe("complete");
  });

  it("짧은 역명은 켜도 오타를 안 봐준다", () => {
    const st = station("Kilburn"); // 7자 → 허용 0
    expect(matchInput("kilbrn", st, { typoTolerance: true })).toBe("mismatch");
    expect(isNearMatch("kilbrn", "kilburn")).toBe(false);
  });
});

describe("bestCandidate", () => {
  const st = station("Baker Street", ["baker st"]);

  it("아직 안 쳤으면 약어가 아니라 정식 표기를 준다", () => {
    expect(bestCandidate("", st)).toBe("baker street");
  });

  it("치는 중이면 가장 빨리 끝나는 후보를 준다", () => {
    expect(bestCandidate("baker", st)).toBe("baker st");
  });
});

describe("Jubilee 노선 전체 무결성", () => {
  const stations = jubilee.stations as Station[];

  it("모든 역의 정식 표기가 스스로 통과한다", () => {
    for (const st of stations) {
      expect(matchInput(st.name, st), `${st.name} 가 스스로를 통과 못 함`).toBe(
        "complete",
      );
    }
  });

  it("자동 생성한 변형끼리 역 간 충돌이 없다", () => {
    // 충돌하면 한 입력이 두 역의 정답이 된다 = 판정이 무너진다.
    const owner = new Map<string, string>();
    for (const st of stations) {
      for (const form of acceptedForms(st)) {
        const existing = owner.get(form);
        expect(existing ?? st.id, `"${form}" 가 ${existing} 와 ${st.id} 에 겹침`).toBe(
          st.id,
        );
        owner.set(form, st.id);
      }
    }
  });

  it("오타 허용을 켜도 역 간 충돌이 없다", () => {
    for (const a of stations) {
      for (const b of stations) {
        if (a.id === b.id) continue;
        expect(
          matchInput(a.name, b, { typoTolerance: true }),
          `${a.name} 가 ${b.name} 으로 통과됨`,
        ).not.toBe("complete");
      }
    }
  });
});
