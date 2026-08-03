#!/usr/bin/env node
/**
 * 노선 데이터 검증기.
 * 노선 JSON을 수정했다면 반드시 실행하세요:  node scripts/validate.mjs
 */
import { readdir, readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LINES_DIR = join(ROOT, "data", "lines");

/** SPEC.md 3.1의 정규화 파이프라인 — lib/matcher.ts와 동일하게 유지할 것 */
export function normalize(input) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")   // 발음 구별 기호 제거
    .replace(/&/g, " and ")
    .replace(/[''`‘’]/g, "") // 아포스트로피 제거
    .replace(/[-–—.,/]/g, " ")         // 구두점 → 공백
    .replace(/\s+/g, " ")
    .trim();
}

/** 두 역 사이 대권 거리 (km) */
function haversineKm(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

let errors = 0;
let warnings = 0;
const err = (m) => { console.error(`  ✗ ${m}`); errors++; };
const warn = (m) => { console.warn(`  ! ${m}`); warnings++; };

const files = (await readdir(LINES_DIR)).filter((f) => f.endsWith(".json"));
if (files.length === 0) err("data/lines 에 노선 파일이 없습니다");

for (const file of files) {
  console.log(`\n▸ ${file}`);
  let line;
  try {
    line = JSON.parse(await readFile(join(LINES_DIR, file), "utf8"));
  } catch (e) {
    err(`JSON 파싱 실패: ${e.message}`);
    continue;
  }

  for (const key of ["id", "city", "name", "color", "stations"]) {
    if (!line[key]) err(`필수 필드 누락: ${key}`);
  }
  if (!Array.isArray(line.stations) || line.stations.length === 0) {
    err("stations 배열이 비어 있습니다");
    continue;
  }
  if (!/^#[0-9A-Fa-f]{6}$/.test(line.color ?? "")) {
    err(`color 가 hex 형식이 아닙니다: ${line.color}`);
  }
  if (line.stationCount && line.stationCount !== line.stations.length) {
    err(`stationCount(${line.stationCount}) ≠ 실제 역 수(${line.stations.length})`);
  }

  const ids = new Set();
  const normalized = new Map();

  for (const [i, st] of line.stations.entries()) {
    const at = `[${i}] ${st.name ?? "(이름없음)"}`;
    if (!st.id) err(`${at}: id 누락`);
    if (!st.name) err(`${at}: name 누락`);
    if (st.id && ids.has(st.id)) err(`${at}: id 중복 "${st.id}"`);
    ids.add(st.id);

    if (!Array.isArray(st.aliases)) err(`${at}: aliases 는 배열이어야 합니다`);

    // 좌표 — 지도 위에 노선을 그리는 근거라 하나만 틀려도 노선이 튄다.
    // 범위는 대런던이 아니라 **TfL 망 전체**다. Metropolitan 은 Buckinghamshire 의
    // Amersham(-0.61)까지, Elizabeth 는 Essex 의 Shenfield(+0.33)까지 나간다.
    if (typeof st.lat !== "number" || typeof st.lon !== "number") {
      err(`${at}: lat/lon 누락`);
    } else if (st.lat < 51.2 || st.lat > 51.8 || st.lon < -0.65 || st.lon > 0.4) {
      err(`${at}: 좌표가 TfL 망 범위 밖입니다 (${st.lat}, ${st.lon})`);
    }

    // 정규화 충돌 검사 — **서로 다른** 두 역이 같은 입력으로 매칭되면 치명적이다.
    // 같은 역을 두 번 지나는 건(Circle 의 Paddington) 충돌이 아니라 실제 운행이므로
    // id 가 아니라 표시 이름으로 비교한다.
    for (const form of [st.name, ...(st.aliases ?? [])]) {
      const n = normalize(form);
      if (!n) { err(`${at}: 정규화 결과가 빈 문자열 ("${form}")`); continue; }
      if (normalized.has(n) && normalized.get(n) !== st.name) {
        err(`${at}: 정규화 충돌 "${n}" — "${normalized.get(n)}" 와 겹침`);
      }
      normalized.set(n, st.name);
    }

    // 별칭 커버리지는 여기서 정규식으로 넘겨짚지 않는다. 아포스트로피·&·St 는
    // matcher.ts 가 이미 자동 전개하므로 그걸로 경고를 내면 전부 오탐이 되고,
    // 오탐이 섞인 경고는 아무도 안 읽는다. 실제 판정은 lib/lines.test.ts 가
    // matcher 를 그대로 돌려서 검사한다.
  }

  // 역 순서 검증 — 인접한 두 역이 지나치게 멀면 순서가 뒤집혔다는 뜻이다.
  // 순서가 틀린 노선 데이터는 게임 자체의 신뢰를 무너뜨린다.
  // 급행 구간이 있는 노선은 정차역을 건너뛰므로 line.maxGapKm 로 상한을 올린다.
  const maxGap = line.maxGapKm ?? 6;
  for (let i = 1; i < line.stations.length; i++) {
    const a = line.stations[i - 1];
    const b = line.stations[i];
    if (typeof a.lat !== "number" || typeof b.lat !== "number") continue;
    const km = haversineKm(a, b);
    if (km > maxGap) err(`[${i}] ${a.name} → ${b.name}: ${km.toFixed(1)}km — 순서를 확인하세요`);
    else if (km > maxGap * 0.58)
      warn(`[${i}] ${a.name} → ${b.name}: ${km.toFixed(1)}km (이례적으로 긴 구간)`);
  }

  const withArt = line.stations.filter((s) => s.landmark).length;
  console.log(`  ✓ ${line.stations.length}개역 · 랜드마크 ${withArt}개`);
}

console.log(
  `\n${errors === 0 ? "✅ 통과" : "❌ 실패"} — 오류 ${errors}건, 경고 ${warnings}건\n`
);
process.exit(errors === 0 ? 0 : 1);
