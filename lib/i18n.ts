/**
 * 다국어.
 *
 * next-intl 같은 라이브러리를 안 쓰는 이유: 언어가 둘뿐이고 문자열이 40개 남짓이다.
 * 라우팅까지 건드리는 프레임워크를 끌어오면 Phase 2의 SEO 정적 페이지 구조가
 * 먼저 묶여 버린다. 그건 노선별 랜딩 페이지를 만들 때 결정할 문제다.
 *
 * 기본은 영어다. 이 게임의 시장은 런던이다.
 */

import { create } from "zustand";

export const LOCALES = [
  { id: "en", label: "EN", name: "English" },
  { id: "ko", label: "한국어", name: "Korean" },
] as const;

export type Locale = (typeof LOCALES)[number]["id"];

type Dict = Record<string, string>;

const EN: Dict = {
  "select.title": "Type the Tube",
  "select.subtitle":
    "Pick a line. Type every station in order and ride it end to end, past every landmark on the way.",
  "select.stations": "{count} stops",
  "select.landmarks": "{count} landmarks",
  "select.landmarks.one": "1 landmark",
  "select.circular": "Loop",
  "select.opened": "Opened {year}",
  "select.footer": "Station order and coordinates from Transport for London. Not affiliated with TfL.",
  "select.pb": "PB {wpm} WPM · {time}",
  "select.mastery": "{done}/{total} lines completed",

  "start.eyebrow": "Tube Typer",
  "start.summary": "{stations} stations · {landmarks} landmarks",
  "start.summary.one": "{stations} stations · 1 landmark",
  "start.board": "Board the train",
  "start.hint": 'Type "kings cross" — King\'s Cross St Pancras still counts.',
  "start.route": "Route",
  "start.from": "From",
  "start.to": "To",
  "start.fullLine": "Whole line",
  "start.segmentLength": "{count} stops this run",

  "mode.journey": "Journey",
  "mode.journey.desc": "Station names are shown. Type them in order to the end of the line.",
  "mode.blind": "Blind",
  "mode.blind.desc": "Names are hidden. Ride the whole line from memory.",

  "hud.time": "Time",
  "hud.wpm": "WPM",
  "hud.accuracy": "Acc",
  "hud.stop": "Stop",
  "hud.streak": "{count} clean",

  "daily.title": "Daily Ride",
  "daily.sub": "{from} → {to} · {stops} stops",
  "daily.done": "Done today",
  "daily.badge": "DAILY",

  "key.escape": "Esc to restart",

  "bar.previous": "Previous",
  "bar.nowTyping": "Now typing",
  "bar.whichStop": "Which stop?",
  "bar.next": "Next",
  "bar.terminus": "Terminus",

  "input.aria": "Type the station name",
  "input.hint": "Hint (+1 letter)",
  "input.complete": "Tap to finish",

  "result.eyebrow": "Terminus reached",
  "result.time": "Time",
  "result.wpm": "WPM",
  "result.accuracy": "Accuracy",
  "result.slowest": "Slowest stops",
  "result.again": "Ride again",
  "result.copy": "Copy result",
  "result.copied": "Copied",
  "result.lines": "Lines",
  "result.share":
    "I rode the whole {line} in {time} — {wpm} WPM, {accuracy}% accuracy. #TubeTyper",
  "result.share.segment":
    "I rode the {line} from {from} to {to} in {time} — {wpm} WPM, {accuracy}% accuracy. #TubeTyper",
  "result.share.daily":
    "Daily Ride {date} — {line} in {time}, {wpm} WPM, {accuracy}% accuracy. #TubeTyper",
  "result.pb": "NEW PB!",
  "result.streak": "Best clean streak",

  "sound.title": "Sound",
  "sound.on": "on",
  "sound.off": "off",
  "sound.volume": "Volume",
  "sound.switches": "Keyboard switch",
  "sound.tapToHear": "Tap one to hear it",

  "switch.clicky.desc": "Sharp, high-pitched click. The loudest and the most fun.",
  "switch.tactile.desc": "Soft mid-range bump. Easy to live with all day.",
  "switch.linear.desc": "No bump, just the bottom-out. Quiet and fast.",
  "switch.thock.desc": "Deep and muted. That heavy custom-board sound.",
  "switch.typewriter.desc": "Metallic ring that lingers. Fits the Underground.",

  "lang.label": "Language",
};

const KO: Dict = {
  "select.title": "런던 지하철 타이핑",
  "select.subtitle":
    "노선을 고르세요. 역 이름을 순서대로 치면서 종점까지, 지나가는 랜드마크를 보며 완주합니다.",
  "select.stations": "{count}개 역",
  "select.landmarks": "랜드마크 {count}개",
  "select.landmarks.one": "랜드마크 1개",
  "select.circular": "순환",
  "select.opened": "{year}년 개통",
  "select.footer": "역 순서와 좌표 출처는 Transport for London. TfL 과 무관한 팬 프로젝트입니다.",
  "select.pb": "PB {wpm} WPM · {time}",
  "select.mastery": "{total}개 노선 중 {done}개 완주",

  "start.eyebrow": "Tube Typer",
  "start.summary": "{stations}개 역 · 랜드마크 {landmarks}개",
  "start.summary.one": "{stations}개 역 · 랜드마크 1개",
  "start.board": "열차 타기",
  "start.hint": "King's Cross St Pancras 는 \"kings cross\" 로 쳐도 통과합니다.",
  "start.route": "구간",
  "start.from": "출발",
  "start.to": "도착",
  "start.fullLine": "전 구간",
  "start.segmentLength": "이번 판 {count}개 역",

  "mode.journey": "Journey",
  "mode.journey.desc": "역 이름이 보입니다. 순서대로 치면서 완주하세요.",
  "mode.blind": "Blind",
  "mode.blind.desc": "역 이름이 가려집니다. 기억으로 완주하세요.",

  "hud.time": "시간",
  "hud.wpm": "타수",
  "hud.accuracy": "정확도",
  "hud.stop": "역",
  "hud.streak": "{count}연속 무오타",

  "daily.title": "오늘의 노선",
  "daily.sub": "{from} → {to} · {stops}개 역",
  "daily.done": "오늘 완료",
  "daily.badge": "DAILY",

  "key.escape": "Esc 로 재시작",

  "bar.previous": "이전 역",
  "bar.nowTyping": "이번 역",
  "bar.whichStop": "어느 역?",
  "bar.next": "다음 역",
  "bar.terminus": "종점",

  "input.aria": "역 이름 입력",
  "input.hint": "힌트 (+1글자)",
  "input.complete": "눌러서 완성",

  "result.eyebrow": "종점 도착",
  "result.time": "시간",
  "result.wpm": "타수",
  "result.accuracy": "정확도",
  "result.slowest": "오래 걸린 역",
  "result.again": "한 번 더",
  "result.copy": "결과 복사",
  "result.copied": "복사됨",
  "result.lines": "노선 목록",
  "result.share": "{line} 완주 — {time}, {wpm} WPM, 정확도 {accuracy}% #TubeTyper",
  "result.share.segment":
    "{line} {from} → {to} 구간 완주 — {time}, {wpm} WPM, 정확도 {accuracy}% #TubeTyper",
  "result.share.daily":
    "오늘의 노선 {date} — {line} {time}, {wpm} WPM, 정확도 {accuracy}% #TubeTyper",
  "result.pb": "신기록!",
  "result.streak": "최고 무오타 연속",

  "sound.title": "사운드",
  "sound.on": "켜짐",
  "sound.off": "꺼짐",
  "sound.volume": "볼륨",
  "sound.switches": "키보드 스위치",
  "sound.tapToHear": "눌러서 소리를 들어보세요",

  "switch.clicky.desc": "높고 날카로운 걸림음. 가장 시끄럽고 가장 신난다.",
  "switch.tactile.desc": "중간 대역의 부드러운 걸림음. 오래 쳐도 안 피곤하다.",
  "switch.linear.desc": "걸림 없이 바닥만. 조용하고 빠른 연타에 어울린다.",
  "switch.thock.desc": "깊고 먹먹한 저음. 커스텀 키보드 특유의 묵직함.",
  "switch.typewriter.desc": "금속 링잉이 남는 활자기 소리. 런던 지하철과 잘 맞는다.",

  "lang.label": "언어",
};

const DICTS: Record<Locale, Dict> = { en: EN, ko: KO };

const STORAGE_KEY = "tube-typer:locale";

interface LocaleStore {
  locale: Locale;
  setLocale(locale: Locale): void;
}

export const useLocaleStore = create<LocaleStore>((set) => ({
  locale: "en",
  setLocale(locale) {
    set({ locale });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, locale);
      } catch {
        /* 사파리 프라이빗 모드 등 — 저장 실패는 게임에 영향 없다 */
      }
      document.documentElement.lang = locale;
    }
  },
}));

/** 클라이언트에서 한 번만 호출 — 저장된 언어를 되살린다 */
export function hydrateLocale() {
  if (typeof window === "undefined") return;
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    saved = null;
  }
  if (saved && LOCALES.some((l) => l.id === saved)) {
    useLocaleStore.getState().setLocale(saved as Locale);
  }
}

export function translate(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
): string {
  // 키가 없으면 영어로, 그것도 없으면 키 자체를 보여준다.
  // 화면이 비는 것보다 뭐가 빠졌는지 보이는 게 낫다.
  let out = DICTS[locale][key] ?? EN[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}

/** 컴포넌트용. 언어가 바뀌면 이 컴포넌트만 다시 그린다. */
export function useT() {
  const locale = useLocaleStore((s) => s.locale);
  return (key: string, params?: Record<string, string | number>) =>
    translate(locale, key, params);
}
