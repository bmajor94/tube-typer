# Tube Typer — 실행 로드맵

각 Phase는 **끝나면 남에게 보여줄 수 있는 상태**로 정의했습니다.

---

## Phase 0 — 셋업 (반나절)

- [ ] `npx create-next-app@latest . --typescript --tailwind --app --eslint`
- [ ] Zustand, vitest 설치
- [ ] `data/lines/jubilee.json` 로더 + 타입 정의 (`lib/types.ts`)
- [ ] `node scripts/validate.mjs` 통과 확인

**완료 기준:** `npm run dev` 로 빈 페이지가 뜨고 Jubilee 데이터가 콘솔에 찍힘

---

## Phase 1 — 플레이 가능한 코어 (핵심)

> 이 Phase가 전부입니다. 여기서 재미없으면 나머지는 의미 없습니다.

- [ ] **`lib/matcher.ts` 먼저 작성 + 테스트** (SPEC.md 3장 전체)
      → 다른 어떤 것보다 먼저. 테스트 통과 전엔 다음으로 넘어가지 마세요.
- [ ] 게임 상태 스토어 (현재 역 인덱스, 입력값, 타수, 정확도, 경과 시간)
- [ ] 타이핑 입력 UI + 글자 단위 실시간 정오 표시
- [ ] Canvas 패럴랙스 렌더러
      - 절차적 일반 건물 생성기 (seed 기반, 결정론적)
      - 선로 + 플랫폼 스크롤
      - 역 도착 시 감속 → 정지 → 가속 이징
- [ ] 랜드마크 5~6개 배치 (Westminster, Waterloo, London Bridge, Canary Wharf,
      North Greenwich, Wembley Park)
- [ ] 결과 화면 (시간 / WPM / 정확도)
- [ ] 키 사운드 (Web Audio API, on/off 토글)

**완료 기준:** Jubilee line을 처음부터 끝까지 완주할 수 있고,
친구에게 보여줬을 때 "한 번 더" 소리가 나옴

**⚠️ 이 시점에서 냉정하게 판단하세요.** 재미없으면 Phase 2로 가지 말고 루프를 고치세요.

---

## Phase 2 — 콘텐츠 확장 + 공유 ✅

- [x] 나머지 런던 노선 데이터 (Central, Piccadilly, Victoria, Northern,
      District, Circle, Bakerloo, Hammersmith & City, Metropolitan, Elizabeth)
      → 11개 노선 232개역. `scripts/fetch-lines.mjs` 가 TfL API 에서 생성한다.
      대표 경로·별칭·랜드마크만 `scripts/lines.config.mjs` 에서 사람이 정한다
- [x] 노선 선택 화면 (튜브 라인 컬러 적용) — `/`
- [x] 구간 선택 (시작역/도착역 자유 지정) — `lib/segment.ts`, 역순 주행도 지원
- [x] Blind 모드
- [x] **결과 공유 이미지 자동 생성** — `next/og` (별도 패키지 불필요).
      노선 카드 11장은 빌드 타임, 기록 카드는 `/share/[line]/[stats]` 에서 요청 시
- [x] 노선별 SEO 정적 페이지 (`/london/[line]`) — 역 목록·랜드마크를 DOM 에 렌더
- [x] 모바일 입력 UX — 3글자 이상 맞게 친 뒤에만 뜨는 완성 칩.
      넘겨받은 글자는 타수에 넣지 않는다

**완료 기준:** 트위터/레딧에 결과를 공유하면 카드가 예쁘게 뜸

- [x] 랜드마크 벡터 11 → 22개. 모든 노선이 최소 3개를 갖는다
      (St Pancras·Gherkin·St Paul's·Tower Bridge·Piccadilly Circus·Heathrow·
      British Museum·Camden·Monument·SIS·Paddington).
      환승역에 붙이는 한 장이 가장 많은 노선을 살린다 — St Pancras 한 장이 6개 노선,
      Gherkin 한 장이 5개 노선을 덮는다.
      확인은 `/dev/landmarks` 컨택트 시트에서 한다 (개발 전용, 실제 렌더러 사용).

---

## Phase 3 — 출시 + 유통

- [ ] 도메인 확보 (tubetyper.com 등) + Vercel 배포
- [ ] Plausible/Umami 애널리틱스 (GA4보다 가벼움)
- [ ] 랭킹 (Supabase). 익명 닉네임 기반, 계정 없이
- [ ] 결과 화면 광고 슬롯
- [ ] **시딩:** r/london, Show HN, Londonist·Time Out·Secret London 컨택
- [ ] 랜드마크 아트 확충 (반응 좋으면 계속 채움)

**완료 기준:** 유기적 트래픽이 발생하고, 리텐션 데이터가 쌓임

---

## Phase 4 — 수익화

- [ ] Pro 결제 (Stripe / Lemon Squeezy — 개인 개발자는 후자가 세금 처리 편함)
- [ ] 스킨 시스템 (테마 엔진 + 3~4종)
- [ ] 사운드팩
- [ ] 상세 통계 대시보드

---

## Phase 5 — 확장

- [ ] 파리 (2순위 시장 — 역명 짧고 수요 검증됨)
- [ ] 뉴욕 (K지하철과 정면 충돌. 웹+아트로 차별화)
- [ ] 멀티플레이 대전
- [ ] PWA / 앱스토어 래핑

---

## 마일스톤별 냉정한 체크포인트

| 시점 | 질문 | No면 |
|---|---|---|
| Phase 1 끝 | 내가 시키지 않아도 한 판 더 하고 싶은가? | 루프 재설계 |
| Phase 3 +2주 | 유기적 유입이 하루 100명 이상인가? | 유통 전략 재검토 |
| Phase 3 +1개월 | 7일 리텐션 10% 이상인가? | 콘텐츠/모드 부족 |
| Phase 4 +1개월 | Pro 전환율 1% 이상인가? | 가격/가치 재설계 |

---

## 속도가 곧 방어력입니다

K지하철은 이미 4개국 11개 도시를 커버하고 있고, 런던 추가는
그들에게 데이터 작업 며칠짜리입니다. **우리의 해자는 아트와 주행감이지
데이터 커버리지가 아닙니다.** Phase 1의 퀄리티에 자원을 집중하세요.
노선 수로 경쟁하려 들면 집니다.
