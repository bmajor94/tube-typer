# Tube Typer

Type every station on a London Underground line, in order, and ride it end to end — with vector landmarks sliding past the window as you go.

**Play live:** [tube-typer.vercel.app](https://tube-typer.vercel.app)

> 🇰🇷 한국어 시작 가이드는 [docs/CLAUDE_START.ko.md](docs/CLAUDE_START.ko.md)를 보세요.

## Why this exists

Korea already has this exact format — type the stations in order, watch the train move — proven out at huge scale (metrotyping.kr, K지하철). London has plenty of tube quizzes (Metro Memory, Metroguessr, Tubedoku), but none of them are "type the line in order." Metro Memory alone pulled in 100k+ players testing the same audience from a different angle, so the demand is already validated — the "type it in order, ride it end to end" format just doesn't exist yet for London. Tube Typer is that.

## Features

- All 11 London Underground lines, 232 stations, sourced from the TfL Unified API
- **Journey** mode (station names shown) and **Blind** mode (type from memory)
- Segment picker — ride any stretch of a line, not just the whole thing
- Vector landmark illustrations drawn on canvas, not static images
- English and Korean UI
- Daily Ride — a shared, deterministic daily challenge segment
- Local personal bests and per-line mastery tracking (no account, no server)

## Quick start

Requires Node 20+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm test` | Run the test suite (vitest) |
| `npm run lint` | Lint with eslint |
| `npm run validate` | Validate `data/lines/*.json` (duplicate IDs, normalization collisions, missing aliases) |
| `node scripts/fetch-lines.mjs` | Regenerate line data from the TfL API |

## Project layout

```
tube-typer/
├── data/lines/*.json      # 11 lines, 232 stations — generated, don't hand-edit
├── lib/
│   ├── matcher.ts          # answer matching — the heart of the game
│   ├── motion.ts           # train physics
│   ├── geo.ts              # progress → lat/lon
│   ├── store.ts            # game state (zustand)
│   ├── records.ts          # local personal bests
│   ├── daily.ts            # deterministic daily challenge
│   └── render/             # map, tiles, and landmark canvas renderer
├── app/
│   ├── page.tsx            # line picker
│   ├── london/[line]/      # play + SEO landing page
│   └── share/[line]/[stats]/  # shareable result page + OG image
├── components/             # Game, MapView, TypingInput, Hud, ResultScreen, …
└── scripts/
    ├── fetch-lines.mjs     # generates data/lines/*.json from the TfL Unified API
    ├── lines.config.mjs    # which stations/landmarks to include per line
    └── validate.mjs        # data validator
```

## Data & attribution

Station order and coordinates come from the **TfL Unified API** — it's the only source that returns sequence and coordinates in one response, which matters on branching lines where inferring order from adjacency (e.g. from Wikidata) goes wrong.

**Don't hand-edit `data/lines/*.json`.** Change `scripts/lines.config.mjs`, then run:

```bash
node scripts/fetch-lines.mjs
node scripts/validate.mjs
npm test
```

Map tiles are CARTO/OpenStreetMap — the attribution in `MapView` must stay. Tube Typer is not affiliated with Transport for London.

## Contributing

Before opening a PR:

```bash
node scripts/validate.mjs
npm test
```

If you touch `lib/matcher.ts` (the answer-matching logic — handling apostrophes, ampersands, abbreviations in station names), add test cases to `lib/matcher.test.ts` for whatever you changed.

## License

MIT, see [LICENSE](LICENSE) — code only. TfL data and CARTO/OpenStreetMap tiles keep their own terms.

Not affiliated with Transport for London.
