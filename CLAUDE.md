# Tube Typer — 프로젝트 컨텍스트

> 이 파일은 Claude Code가 세션 시작 시 자동으로 읽습니다.
> 작업 전 `docs/SPEC.md`와 `docs/ROADMAP.md`를 반드시 함께 읽으세요.

## 한 줄 요약

런던 지하철 노선을 **역 이름을 순서대로 타이핑하며 완주**하는 웹 게임.
타이핑할 때마다 열차가 전진하고, 배경에 그 역의 **랜드마크 그래픽이 지나갑니다.**

## 왜 하는가

한국에서 동일 포맷(metrotyping.kr, K지하철)이 수천만 뷰 규모로 검증됐습니다.
영국에는 **"기억해서 맞히기" 퀴즈만 있고(Metro Memory, Metroguessr, Tubedoku),
"순서대로 타이핑하며 노선 완주" 포맷은 존재하지 않습니다.**

- Metro Memory는 런던에서 바이럴로 터져 10만+ 플레이어를 모았음 → **소재 수요는 이미 검증됨**
- 우리의 차별점은 **주행감(rhythm) + 랜드마크 그래픽**. 경쟁작은 전부 정적 텍스트/지도 UI

## 경쟁 지형 (실제 조사 결과)

| 서비스 | 지역 | 포맷 | 위협도 |
|---|---|---|---|
| K지하철 (kjihacheol.com) | 한국·일본·뉴욕·타이베이 | **동일 포맷 타이핑** | ⚠️ 최고. 단 앱 중심, 런던 미지원 |
| metrotyping.kr | 한국 전용 | 동일 포맷 타이핑 | 낮음 (해외 미진출) |
| Metro Memory | 런던·파리·뉴욕·베를린 | 기억 퀴즈 (순서 없음) | 중 (브랜드 인지도 높음) |
| Metroguessr / Tubedoku / Mind the Map | 런던 | 퀴즈·퍼즐 | 낮음 |
| Rail Typer / 電車でタイピング | 일본 | 동일 포맷 | 낮음 (일본 한정) |

**핵심 리스크: K지하철이 런던을 추가하기 전에 선점해야 합니다.**

## 기술 스택 (결정됨)

- **Next.js (App Router) + TypeScript** — 노선별 정적 랜딩 페이지로 SEO 유입을 노리는 게 유통 전략이라 SPA가 아닌 Next 선택
- **Canvas 2D + requestAnimationFrame** — 지도 타일·노선·랜드마크를 직접 그림.
  MapLibre 같은 지도 엔진을 안 쓰는 이유: 우리가 필요한 건 "배경 그림 + 좌표 변환"뿐인데
  800KB짜리 WebGL 엔진과 워커를 끌고 다닐 이유가 없고, 직접 그려야 타일을 우리 팔레트로
  물들일 수 있습니다. (`lib/render/mercator.ts`, `tiles.ts`, `scene.ts`)
- **CARTO 래스터 타일** — 키 불필요, 저작자 표시 필수
- **Zustand** — 게임 상태
- **Tailwind CSS** — UI
- **Vercel** — 배포
- **정적 JSON** — 역 데이터. DB는 랭킹 도입(Phase 3) 전까지 불필요

## 디렉토리 구조

```
tube-typer/
├── CLAUDE.md              ← 이 파일
├── docs/
│   ├── SPEC.md            ← 제품 스펙 (게임 메커닉, 정답 판정, 수익 모델)
│   ├── ROADMAP.md         ← 단계별 실행 계획
│   └── ART_PROMPTS.md     ← GPT 이미지 생성 프롬프트 시트
├── data/lines/
│   └── *.json             ← 11개 노선 232개역. **손으로 고치지 말 것** —
│                             scripts/fetch-lines.mjs 가 TfL API 에서 생성한다
├── lib/
│   ├── matcher.ts         ← 정답 판정 (이 게임의 심장)
│   ├── motion.ts          ← 열차 물리 (정지 ↔ 슉 리듬)
│   ├── geo.ts             ← 진행도 → 위경도
│   ├── store.ts           ← 게임 상태 (zustand)
│   └── render/            ← 지도·타일·랜드마크 캔버스 렌더러
│   ├── segment.ts         ← 구간 잘라내기 (구간도 그냥 짧은 Line 이다)
│   ├── share.ts           ← 결과 공유 URL 인코딩
│   └── og.tsx             ← 공유 이미지(Satori) 공통 레이아웃
├── app/
│   ├── page.tsx           ← 노선 선택 (서버 컴포넌트)
│   ├── london/[line]/     ← 플레이 + SEO 랜딩 + 노선 OG 이미지
│   └── share/[line]/[stats]/  ← 기록 공유 페이지 + 동적 OG 이미지
├── components/            ← MapView, TypingInput, StationBar, Hud, …
└── scripts/
    ├── fetch-lines.mjs    ← 노선 데이터 생성 (TfL Unified API)
    ├── lines.config.mjs   ← 대표 경로·별칭·랜드마크 (사람이 정하는 값)
    └── validate.mjs       ← 데이터 검증
```

## 절대 원칙

1. **정답 판정 로직(`lib/matcher.ts`)이 이 게임의 심장입니다.**
   영어 역명은 아포스트로피·&·하이픈·약어가 지옥입니다.
   `King's Cross St Pancras`를 `kings cross`로 쳐도 통과해야 합니다.
   여기서 짜증나면 유저는 즉시 이탈합니다. 최우선으로 견고하게 만들고 테스트를 붙이세요.

2. **60fps를 사수하세요.** 타이핑 게임에서 입력 지연은 치명적입니다.
   Canvas 렌더링과 입력 처리를 분리하고, React 리렌더가 키 입력마다 발생하지 않게 하세요.

3. **모바일에서도 되게 하되, 데스크톱 키보드가 1순위입니다.**
   모바일은 Phase 2에서 별도 입력 UX(자동완성 칩)로 대응합니다.

4. **랜드마크는 캔버스 벡터로, 포스터 문법으로 그립니다.** (`lib/render/landmarks.ts`)
   값은 네 개뿐입니다 — `ink`(주 실루엣) · `soft`(뒤로 물러난 평면) ·
   `paper`(도려낸 빛) · `accent`(색면과 강조, 화면당 한 곳). 자세한 규칙은 SPEC 4.2.
   값을 늘리는 순간 22장의 통일감이 무너집니다. 색을 더하지 말고 형태를 다듬으세요.
   작업은 반드시 `/dev/landmarks` 를 켜 두고 하세요.
   생성 이미지 11장은 프롬프트를 통일해도 스타일이 미묘하게 어긋나고,
   나란히 놓으면 바로 티가 납니다. 벡터는 어느 배율에서도 선명하고 페이로드가 0이며,
   팔레트를 바꾸면 전부 따라옵니다. PNG 워크플로(`docs/ART_PROMPTS.md`)는 보류 상태입니다.

5. **데이터 정확성.** 역 순서와 좌표가 틀리면 지도 위 노선이 튑니다.
   출처는 **TfL Unified API** 입니다 — 순서와 좌표를 한 응답에서 같이 주기 때문입니다
   (Wikidata 는 좌표는 정확하지만 순서를 인접역 관계로 되짚어야 해서 지선에서 어긋납니다).
   `data/lines/*.json` 을 직접 편집하지 말고 `scripts/lines.config.mjs` 를 고친 뒤
   `node scripts/fetch-lines.mjs` → `node scripts/validate.mjs` → `npm test` 순으로 돌리세요.
   별칭 커버리지는 `lib/lines.test.ts` 가 실제 matcher 로 232개역 전부를 검사합니다.

6. **지도 타일은 CARTO/OpenStreetMap입니다.** 저작자 표시(`MapView`)를 지우지 마세요.
   트래픽이 커지면 자체 타일 호스팅이나 유료 플랜을 검토해야 합니다.

## 개발 명령어

```bash
npm run dev        # 개발 서버
npm run build      # 프로덕션 빌드
npm test           # 테스트 (matcher 테스트 필수)
node scripts/validate.mjs      # 노선 데이터 검증
node scripts/fetch-lines.mjs   # 노선 데이터 재생성 (TfL API)
```

## 지금 해야 할 일

Phase 1·2 완료. 랜드마크 22개로 모든 노선이 최소 3개를 갖습니다.
`docs/ROADMAP.md`의 **Phase 3(출시·유통)** 이 다음입니다 — 도메인·배포·애널리틱스·시딩.

랜드마크를 더 그릴 때는 `/dev/landmarks` 컨택트 시트를 켜 두고 작업하세요.
안 보고 그리면 반드시 어긋나고, 어긋난 한 장이 나머지 스물한 장의 인상을 같이 깎습니다.
