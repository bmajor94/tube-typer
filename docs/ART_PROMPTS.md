# 랜드마크 아트 프롬프트 시트

> ⚠️ **현재 보류 상태입니다.**
> Phase 1 랜드마크 11개는 전부 `lib/render/landmarks.ts` 에 캔버스 벡터로 그려져 있습니다.
> 이유는 `docs/SPEC.md` 4.3 참고 — 요약하면 생성 이미지는 스타일 일관성을 못 지키고,
> 벡터는 페이로드가 0이며 팔레트 교체가 공짜입니다.
> 이 문서는 나중에 PNG 방식으로 되돌릴 때만 참고하세요.

GPT / 이미지 생성으로 랜드마크 스프라이트를 만들 때 쓰는 시트입니다.

---

## 1. 스타일 앵커 (가장 중요)

여러 이미지를 따로 생성하면 스타일이 제각각이 되어 게임이 조잡해집니다.
**반드시 이 공통 블록을 모든 프롬프트 앞에 붙이세요.**

```
Flat vector illustration of a single building, front elevation view,
no perspective distortion, no ground shadow, no background — fully
transparent background. Clean geometric shapes with 2px darker outline.
Limited palette: warm cream (#F5EFE3), slate blue-grey (#4A5A6A),
brick red (#B5533C), deep navy (#22303F), muted gold (#D9A441).
Soft flat shading only, light source from upper left. No text, no logos,
no people, no vehicles. The building base must sit flush at the very
bottom edge of the canvas. Centered horizontally. Square 1:1 composition.
```

### 워크플로우 권장

1. 먼저 **Big Ben 하나만** 위 스타일로 생성해서 마음에 들 때까지 반복
2. 확정되면 그 이미지를 레퍼런스로 첨부하고 "match this exact style" 로 나머지 생성
3. 이게 스타일 일관성을 잡는 가장 빠른 방법입니다

---

## 2. Phase 1 대상 (priority 1 — 6개)

### 2.1 Big Ben — `big-ben.png`
```
[스타일 앵커]
Subject: The Elizabeth Tower (Big Ben) with the adjoining Houses of
Parliament facade to its right. Gothic revival vertical ribs, four clock
faces on the tower with the front face visible, pointed spire on top.
The tower should be tall and slender, occupying the upper two-thirds of
the frame. Parliament facade is lower and wider, filling the bottom right.
```

### 2.2 London Eye — `london-eye.png`
```
[스타일 앵커]
Subject: A large observation wheel. Perfect circle rim with thin radial
spokes, 32 evenly spaced oval passenger capsules mounted on the outside
of the rim. A-frame support leg on the left side anchoring to the base.
The wheel dominates the frame. Keep the spokes thin and airy so the
transparent background shows through between them.
```

### 2.3 The Shard — `the-shard.png`
```
[스타일 앵커]
Subject: A tapering glass skyscraper, pyramid-like, made of eight
irregular sloping glass facets that do not quite meet at the top,
leaving an open fractured spire. Vertical mullion lines suggest glass
panels. Very tall and narrow, filling the full height of the frame.
```

### 2.4 One Canada Square — `one-canada-square.png`
```
[스타일 앵커]
Subject: A tall rectangular office tower clad in stainless steel with a
distinctive pyramid roof on top. Regular grid of windows across the
facade. Two smaller flanking towers, one on each side, at roughly
two-thirds the height of the central tower.
```

### 2.5 The O2 — `the-o2.png`
```
[스타일 앵커]
Subject: A vast low white dome, wide and shallow like an upturned saucer,
with radial seam lines across the surface. Twelve tall thin yellow lattice
masts arranged around the perimeter, piercing upward past the dome's
silhouette and leaning slightly inward. Wide horizontal composition.
```

### 2.6 Wembley Stadium — `wembley-stadium.png`
```
[스타일 앵커]
Subject: A modern oval stadium bowl, low and wide, with a single enormous
lattice arch soaring over it from left to right. The arch is the dominant
element and should reach near the top of the frame. Stadium facade below
is banded horizontally with light grey and white.
```

---

## 3. Phase 2 이후 (priority 2~3)

- `buckingham-palace.png` — Neoclassical palace facade, three horizontal tiers, central pediment, symmetrical, wide and low, ornate iron gate implied at the base
- `arcelormittal-orbit.png` — A red steel sculptural tower of looping tangled tubular curves wrapping a central spiral staircase, observation platform near the top
- `tate-modern.png` — A long brick industrial building with a single tall square chimney rising from the centre, rows of small rectangular windows
- `abbey-road.png` — A simple white zebra crossing in front of a modest London townhouse with a low garden wall, viewed straight on
- `baker-street-221b.png` — A narrow Victorian London townhouse, dark brick, white window frames, a black door with a fanlight, iron railings at the base

---

## 4. 파일 처리 체크리스트

생성 후 `public/art/landmarks/` 에 넣기 전에:

- [ ] 배경이 진짜 투명한지 확인 (흰색 배경이면 제거)
- [ ] 1024×1024로 리사이즈
- [ ] 건물 바닥이 캔버스 하단에 정확히 닿는지 (여백 있으면 크롭)
- [ ] PNG 최적화 (`pngquant` 또는 `sharp`) — 각 파일 200KB 이하 목표
- [ ] 6개를 나란히 놓고 봤을 때 같은 세계관인지 눈으로 확인 ← 제일 중요

---

## 5. 저작권 참고

- 여기 나열한 건축물은 **실제 존재하는 랜드마크**이고, 우리가 만드는 건
  사진이 아니라 **원본 일러스트**입니다. 일반적으로 문제되지 않습니다.
- 다만 **The Shard, The O2, Wembley** 등은 상표권이 있는 이름입니다.
  게임 내에서는 **역 이름이 정답이고 랜드마크는 배경 장식**이므로,
  브랜드명을 전면에 내세우거나 후원 관계를 암시하지 마세요.
- 로고·간판·브랜드 텍스트는 이미지에 절대 넣지 마세요 (프롬프트에 이미 명시됨).
- TfL의 **튜브 노선도(맵) 자체와 라운델 로고는 저작권/상표 보호 대상**입니다.
  노선 컬러와 역 이름은 사실 정보라 문제없지만, 공식 노선도를 그대로 베끼거나
  라운델을 쓰지 마세요. 규모가 커지면 TfL 라이선싱을 확인하는 게 안전합니다.
