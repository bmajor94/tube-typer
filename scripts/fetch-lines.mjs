#!/usr/bin/env node
/**
 * 노선 데이터 생성기.
 *
 *   node scripts/fetch-lines.mjs            # 전 노선 갱신
 *   node scripts/fetch-lines.mjs victoria   # 특정 노선만
 *   node scripts/fetch-lines.mjs --dry-run  # 파일을 쓰지 않고 결과만 출력
 *
 * 출처는 TfL Unified API 의 Route/Sequence 다. 키가 필요 없고, **역 순서와 좌표를
 * 한 응답에서 같이** 준다. Wikidata 는 좌표는 정확하지만 순서를 인접역 관계로
 * 되짚어야 해서 지선에서 어긋난다 — 순서가 틀린 노선은 게임 자체를 무너뜨린다.
 *
 * 사람이 정하는 값(대표 경로·별칭·랜드마크)은 전부 scripts/lines.config.mjs 에 있다.
 * 생성 후에는 반드시 `node scripts/validate.mjs` 를 돌릴 것.
 */
import { writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { LINES, ALIASES, LANDMARKS } from "./lines.config.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "data", "lines");
const API = "https://api.tfl.gov.uk/Line";

/* ------------------------------------------------------------------ 이름 정리 */

/** TfL 이 붙이는 운영상 접미사. 게임 화면에는 역 이름만 남아야 한다. */
const SUFFIXES = [
  / Underground Station$/,
  / Rail Station$/,
  / DLR Station$/,
  / Station$/,
  // `Paddington (H&C Line)-Underground` 처럼 하이픈으로 붙는 형태도 있다.
  // 괄호를 지우고 나면 `Paddington-Underground` 가 남아 역 이름처럼 보인다.
  /-(Underground|Rail|DLR)$/,
];

/**
 * 괄호 중 "노선 구분용"만 지운다.
 * `Edgware Road (Circle Line)` 은 Bakerloo 쪽 Edgware Road 와 구분하려는 운영 표기일
 * 뿐이고, 한 노선 안에서는 중복이 없다. 반대로 `Shepherd's Bush (Central)` 같은
 * 지명 구분은 남겨 둔다 — matcher 가 괄호를 생략 가능으로 처리한다.
 */
const LINE_PARENS =
  /\s*\((Circle Line|H&C Line|Bakerloo|District Line|Dist&Picc Line|Central|London|Berkshire|for ExCeL)\)/gi;

function cleanName(raw) {
  let name = raw.trim();
  for (const re of SUFFIXES) name = name.replace(re, "");
  name = name.replace(LINE_PARENS, "");
  // TfL 데이터는 `St. Paul's`, 튜브 노선도는 `St Paul's` 다. 화면에 뜨는 건 노선도 쪽이다.
  name = name.replace(/\bSt\.\s/g, "St ");
  // Elizabeth line 은 내셔널레일 표기를 그대로 물려받아 London 접두사가 붙는다
  name = name.replace(/^London (Paddington|Liverpool Street|Waterloo|Victoria)$/, "$1");
  return name.replace(/\s+/g, " ").trim();
}

function slugify(name) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['‘’`]/g, "") // 아포스트로피는 지운다: king's → kings
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/* ------------------------------------------------------------------ 경로 선택 */

/** TfL 의 route name 은 `Epping  &harr;  West Ruislip ` 꼴로 온다. */
function routeName(raw) {
  return raw.replace(/&harr;/g, "↔").replace(/\s+/g, " ").trim();
}

/**
 * `High Barnet ↔ Morden via Bank` → `{ ends: [high barnet, morden], via: bank }`
 * 방향은 config 가 따로 정하므로 종점 두 개를 집합으로 비교한다 — TfL 이 어느 쪽을
 * 먼저 쓰는지에 우리 설정이 끌려다닐 이유가 없다.
 */
function routeKey(raw) {
  let via = "";
  const name = routeName(raw).replace(/\s+via\s+(.+)$/i, (_, v) => {
    via = v.trim().toLowerCase();
    return "";
  });
  const ends = name
    .split("↔")
    .map((s) => cleanName(s).toLowerCase())
    .sort();
  return `${ends.join(" ↔ ")}${via ? ` via ${via}` : ""}`;
}

function pickRoute(payload, wanted) {
  const routes = payload.orderedLineRoutes ?? [];
  const key = routeKey(wanted);
  const found = routes.find((r) => routeKey(r.name) === key);
  if (found) return found;
  const available = routes.map((r) => `    ${routeName(r.name)} (${r.naptanIds.length})`);
  throw new Error(
    `대표 경로 "${wanted}" 를 찾지 못했습니다. 사용 가능한 경로:\n${available.join("\n")}`,
  );
}

/* ------------------------------------------------------------------ 생성 본체 */

async function fetchLine(cfg) {
  const url = `${API}/${cfg.tfl}/Route/Sequence/inbound?excludeCrowding=true`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TfL API ${res.status} — ${url}`);
  const payload = await res.json();

  // 좌표·zone 은 stopPointSequences 안에만 들어 있다
  const stops = new Map();
  for (const seq of payload.stopPointSequences ?? []) {
    for (const stop of seq.stopPoint) stops.set(stop.id, stop);
  }

  const route = pickRoute(payload, cfg.route);
  const [head] = cfg.route.split("↔").map((s) => s.trim());

  let ids = [...route.naptanIds];
  // 방향 맞추기 — config 에 적은 "A ↔ B" 의 A 에서 출발해야 한다
  const firstName = cleanName(stops.get(ids[0])?.name ?? "");
  if (firstName !== cleanName(head)) ids.reverse();

  // 순환 노선은 시종착이 같은 역으로 두 번 나온다. 두 번째를 지우고 isCircular 로 표시한다.
  const seen = new Set();
  let circular = false;
  ids = ids.filter((id) => {
    if (seen.has(id)) {
      circular = true;
      return false;
    }
    seen.add(id);
    return true;
  });

  // 한 노선이 같은 역을 두 번 지날 수 있다. Circle 은 나선형이라 Paddington 을
  // 두 번 들르고, 그건 데이터 오류가 아니라 실제 운행이다. 표시 이름은 그대로 두고
  // id 만 유일하게 만든다 — id 가 겹치면 검증과 렌더링이 둘을 같은 역으로 본다.
  const slugCount = new Map();

  const stations = ids.map((id) => {
    const stop = stops.get(id);
    if (!stop) throw new Error(`${cfg.id}: naptanId ${id} 의 좌표를 찾을 수 없습니다`);
    const name = cleanName(stop.name);
    const slug = slugify(name);
    if (typeof stop.lat !== "number" || typeof stop.lon !== "number") {
      throw new Error(`${cfg.id}: ${name} 에 좌표가 없습니다`);
    }
    const visit = (slugCount.get(slug) ?? 0) + 1;
    slugCount.set(slug, visit);
    return {
      id: visit === 1 ? slug : `${slug}-${visit}`,
      name,
      aliases: ALIASES[slug] ?? [],
      lat: round6(stop.lat),
      lon: round6(stop.lon),
      zone: stop.zone ?? "",
      landmark: LANDMARKS[slug] ?? null,
    };
  });

  return {
    id: cfg.id,
    city: "london",
    name: cfg.name,
    displayName: cfg.displayName,
    color: cfg.color,
    textColor: cfg.textColor,
    opened: cfg.opened,
    stationCount: stations.length,
    isCircular: cfg.isCircular ?? circular,
    ...(cfg.maxGapKm ? { maxGapKm: cfg.maxGapKm } : {}),
    notes: cfg.notes,
    stations,
  };
}

const round6 = (n) => Math.round(n * 1e6) / 1e6;

/* ------------------------------------------------------------------ 엔트리 */

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const only = args.filter((a) => !a.startsWith("--"));
const targets = only.length ? LINES.filter((l) => only.includes(l.id)) : LINES;

if (targets.length === 0) {
  console.error(`알 수 없는 노선: ${only.join(", ")}`);
  process.exit(1);
}

let failed = 0;
for (const cfg of targets) {
  try {
    const line = await fetchLine(cfg);
    const path = join(OUT_DIR, `${cfg.id}.json`);
    if (!dryRun) await writeFile(path, JSON.stringify(line, null, 2) + "\n");
    const marks = line.stations.filter((s) => s.landmark).length;
    console.log(
      `✓ ${cfg.id.padEnd(18)} ${String(line.stations.length).padStart(2)}개역 · 랜드마크 ${marks}개` +
        `  ${line.stations[0].name} → ${line.stations.at(-1).name}${dryRun ? "  (dry-run)" : ""}`,
    );
  } catch (e) {
    console.error(`✗ ${cfg.id}: ${e.message}`);
    failed++;
  }
}

console.log(
  `\n${failed === 0 ? "완료" : "실패"} — ${targets.length - failed}/${targets.length} 노선` +
    `\n다음: node scripts/validate.mjs\n`,
);
process.exit(failed === 0 ? 0 : 1);
