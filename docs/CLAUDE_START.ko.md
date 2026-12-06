# Tube Typer

런던 지하철 노선을 역 이름 순서대로 타이핑하며 완주하는 웹 게임.
타이핑할 때마다 열차가 전진하고, 창밖으로 랜드마크가 지나갑니다.

---

## 🚀 Claude Code에서 시작하기

### 1. 터미널에서 이 폴더를 열고 Claude Code 실행

```bash
cd ~/Projects/code/tube-typer
claude
```

### 2. 첫 프롬프트 — 그대로 복사해서 붙여넣으세요

```
CLAUDE.md, docs/SPEC.md, docs/ROADMAP.md 를 먼저 읽어줘.

읽고 나서 ROADMAP의 Phase 0을 실행해줘:
1. 이 디렉토리에 Next.js 프로젝트를 초기화 (TypeScript, Tailwind, App Router, ESLint)
   — 기존 CLAUDE.md / docs / data / scripts / public 폴더는 절대 덮어쓰지 마
2. zustand, vitest 설치
3. lib/types.ts 에 Line / Station / Landmark 타입 정의
   (data/lines/jubilee.json 구조에 정확히 맞춰서)
4. lib/lines.ts 에 노선 데이터 로더 작성
5. npm run dev 가 뜨고 Jubilee 데이터가 로드되는지 확인

Phase 0 끝나면 멈추고 결과를 보고해줘. Phase 1은 내 확인 후에 시작할 거야.
```

### 3. Phase 0 확인되면 다음 프롬프트

```
이제 Phase 1을 시작하자. 단, 순서를 지켜줘.

가장 먼저 lib/matcher.ts 를 작성해줘.
docs/SPEC.md 3장(정답 판정)의 정규화 파이프라인과 별칭 규칙을 그대로 구현하고,
lib/matcher.test.ts 에 3.5절의 테스트 케이스를 전부 작성해줘.
정규화 함수는 scripts/validate.mjs 의 normalize() 와 동작이 동일해야 해.

테스트가 전부 통과하기 전에는 다른 파일을 건드리지 마.
```

> 💡 **왜 이 순서인가:** 정답 판정이 부정확하면 게임 자체가 짜증나는 경험이 됩니다.
> Canvas 그래픽보다 이게 먼저입니다.

---

## 📁 구조

| 경로 | 내용 |
|---|---|
| `CLAUDE.md` | Claude Code가 자동으로 읽는 프로젝트 컨텍스트 |
| `docs/SPEC.md` | 제품 스펙 — 게임 메커닉, 정답 판정, 아트, 수익 모델, 유통 |
| `docs/ROADMAP.md` | Phase 0~5 실행 계획 + 냉정한 체크포인트 |
| `docs/ART_PROMPTS.md` | GPT 이미지 생성용 프롬프트 시트 (스타일 앵커 포함) |
| `data/lines/jubilee.json` | Jubilee line 27개역 · 랜드마크 11개 매핑 |
| `scripts/validate.mjs` | 노선 데이터 검증기 |
| `public/art/landmarks/` | 생성한 랜드마크 PNG 저장 위치 |

---

## 🎨 아트 작업 (Claude Code와 병렬로 진행 가능)

`docs/ART_PROMPTS.md` 를 열고:

1. **Big Ben 하나만** 스타일 앵커 프롬프트로 먼저 생성 — 마음에 들 때까지 반복
2. 확정된 이미지를 레퍼런스로 첨부해서 나머지 5개 생성
3. `public/art/landmarks/` 에 지정된 파일명으로 저장

Phase 1 목표는 **6개**입니다. 27개 다 채우려 하지 마세요.

---

## ✅ 데이터 검증

노선 JSON을 수정했다면 반드시:

```bash
node scripts/validate.mjs
```

역 id 중복, 정규화 충돌(서로 다른 두 역이 같은 입력으로 매칭되는 치명적 버그),
누락된 별칭을 잡아줍니다.

---

## 🎯 왜 이걸 하는가 (한 문단)

한국에서 이 포맷은 이미 검증됐고(metrotyping.kr, K지하철), 런던에서는
Metro Memory가 바이럴로 10만+ 플레이어를 모아 **소재 수요까지 검증됐습니다.**
그런데 런던에 "순서대로 타이핑하며 완주" 포맷은 **아직 없습니다.**
경쟁작은 전부 정적인 퀴즈 UI입니다. 우리는 주행감과 랜드마크 그래픽을 팝니다.

**단, K지하철은 이미 4개국 11개 도시를 커버 중이고 런던 추가는 그들에게 며칠짜리입니다.
속도가 곧 방어력입니다.**
