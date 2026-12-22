# Genealogy Studio

Turn a GEDCOM (`.ged`) family history export into presentable materials through a staged pipeline:

1. **Stage 1 — Core Parser, Data Model & Quality Report:** Parse `.ged` files into a normalized JSON model with a privacy filter for living individuals and a data health report.
2. **Stage 2 — Printable Family Book (HTML + Print CSS → PDF):** Generate a self-contained, print-ready HTML book (chapters by branch or generation, readable biographies, source citations, and an index) that exports to A4 PDF via browser Print-to-PDF.
3. **Stage 3 — Visual Charts & Posters (SVG / PDF):** Export pedigree, fan, descendant, and bowtie charts as vector `.svg` posters with companion `@page` `.html` print wrappers (`en`/`da`, optional `--photos`).
4. **Stage 4 — Interactive Family Website & Local Media Cache:** Self-contained static site (`output/site/`) with instant search, person/family/source profiles, media gallery + lightbox (notes & multi-person tags), interactive Stage 3 charts (click-to-profile), and a resumable local media cache (`output/media/`).
5. **Stage 5 — Slide Decks & Branch Stories:** Zero-dependency, self-contained HTML5 presentations (`output/slides/`) with `branch`, `couple`, and `highlights` modes, embedded Stage 3 SVG charts, keyboard/overview navigation, and landscape Print-to-PDF.
6. **Stage 6 — Data Quality Toolbox:** Read-only sniffer tools to detect dirty notes, name/tag anomalies, duplicate facts, fuzzy place typos, free-text privacy risks, and completeness/evidence gaps (`output/quality/quality-report.{md,json,html}`).

## Documentation

- [System Documentation](docs/system.md) — Top-level architecture, `output/model.json` schema, and privacy model
- [Stage 1 Release Notes](docs/stages/stage-1.md) — Parser, date handling, quality checks, and CLI details
- [Stage 2 Release Notes](docs/stages/stage-2.md) — Printable HTML + Print CSS family book generator
- [Stage 3 Release Notes](docs/stages/stage-3.md) — Vector SVG charts & posters (pedigree, fan, descendants, bowtie)
- [Stage 4 Release Notes](docs/stages/stage-4.md) — Interactive static website & atomic resumable local media cache
- [Stage 5 Release Notes](docs/stages/stage-5.md) — Slide decks & branch stories (HTML5 + landscape Print-to-PDF)
- [Stage 6 Release Notes](docs/stages/stage-6.md) — Data quality toolbox (6 sniffers + Markdown/JSON/HTML reports)

## Setup

Place your `.ged` file in `data/` (git-ignored by default so private family data is never committed), then install dependencies:

```bash
npm install
```

## Stage 1 Usage

Run the modular test suite (synthetic fixtures):

```bash
npm test
```

Validate that a specific `.ged` file parses cleanly and passes data model integrity checks across all privacy modes:

```bash
npm run validate -- data/18-12-2026.ged
```

Parse a GEDCOM file into `output/models/<privacy>/model.json` and `report.md` (defaults to `data/18-12-2026.ged` with `--privacy redact`):

```bash
npm run stage1
```

Or pass custom CLI options:

```bash
node dist/src/cli.js --input data/18-12-2026.ged --out-dir output/models/full --privacy full --max-age 110 --full-report
```

- `--privacy`: `full` (keep all data), `redact` (mask living individuals as `"Living"` while preserving family links), or `exclude` (omit living individuals and prune living-only media).
- `--full-report`: emit all quality check items in `output/report.md` instead of capping each section at 50 items.

## Stage 2 Usage

Generate a printable HTML family book (`output/books/book-<lang>.html`) from `output/models/redact/model.json`, then open it in your browser and use **Print → Save as PDF**:

### Book Modes (`--mode`)

| Mode | Requires `--root`? | Description |
| --- | --- | --- |
| `all` *(default without `--root`)* | No | Entire tree grouped alphabetically by surname (`Living` / `Unknown Surname` last). |
| `ancestors` *(default with `--root`)* | Yes (`--root <id>`) | Ahnentafel-numbered ancestor chapters upward from a starting person. |
| `descendants` | Yes (`--root <id>`) | Descending generation chapters downward from an ancestor. |

Combine any mode with `--lang en|da`, `--generations <n>`, `--title "..."`, `--input <model.json>`, and `--out <book.html>`:

```bash
npm run stage2
npm run stage2 -- --lang da --out output/books/book-da.html
npm run stage2 -- --mode ancestors --root I500001 --generations 6 --lang da --out output/books/ancestors-i500001-da.html
npm run stage2 -- --mode descendants --root I500100 --title "Family Descendants"
```

## Stage 3 Usage

Generate vector SVG posters (`output/charts/<type>-<lang>.svg`) together with a companion printable `.html` wrapper (`@page` sizing + **Print / Save as PDF** button; pass `--no-html` to emit SVG only):

### Chart Types (`--type`)

| Type | Key Flag | Description |
| --- | --- | --- |
| `pedigree` *(default)* | `--root <id>` | Left-to-right orthogonal ancestor tree with Ahnentafel badges. |
| `fan` | `--root <id>` | 180° radial ancestor fan poster (focus-person portrait with `--photos`). |
| `descendants` | `--root <id>` | Top-to-bottom union tree with multi-partner rails, staggered child lanes, dotted divorce lines, and footer legend. |
| `bowtie` | `--family <id>` or `--root <id>` | Couple-centered chart with Partner 1's ancestors fanning left, Partner 2's right, and shared children below. |

Combine any type with `--lang en|da`, `--generations <n>`, `--theme classic|modern|mono`, `--page a4|a3|a2|a1|auto`, `--photos` (Stage 4-ready: resolves `localFile ?? file`), `--title "..."`, `--input <model.json>`, and `--out <chart.svg>`:

```bash
npm run stage3 -- --type pedigree --lang en --page a3 --photos
npm run stage3 -- --type fan --lang da --theme modern --page a3 --photos
npm run stage3 -- --type descendants --root I500005 --lang da --generations 8 --photos
npm run stage3 -- --type bowtie --family F500002 --lang da --generations 4 --page a3 --photos
```

## Stage 4 Usage

Cache reachable remote photos into `output/media/` (atomic downloads, resumable `manifest.json`, single-hyphen `<ownerId>-<mediaId>.<ext>` filenames) and generate a self-contained interactive static website in `output/site/` (`index.html`, `styles.css`, `app.js`, `data.js`, `charts.js`, and `charts/*.svg`):

```bash
# Default build (English, classic theme, caches media + embeds Stage 3 charts)
npm run stage4 -- --root I500001 --lang en --theme classic

# Scoped media download for one person + ancestors (3 generations), Danish site
npm run stage4 -- --person I500001 --scope ancestors --generations 3 --include-family-media --lang da

# Offline rebuild reusing already-cached media and copying into output/site/media/
npm run stage4 -- --skip-media --copy-media --root I500001 --lang en

# Persist localFile paths back into model.json so Stages 2–3 reuse cached photos
npm run stage4 -- --write-model --root I500001
```

Key options: `--input <model.json>`, `--out <dir>`, `--media-dir <dir>`, `--root <id>`, `--chart-roots <ids>`, `--family <id>`, `--generations <n>`, `--lang en|da`, `--theme classic|modern|mono`, `--title "..."`, `--no-charts`, `--no-photos`, `--person <ids>`, `--scope all|person|ancestors|descendants`, `--include-family-media`, `--skip-media`, `--force-media`, `--retry-failed`, `--copy-media`, `--write-model`, `--model-out <path>`, `--concurrency <n>`, `--timeout-ms <ms>`, `--max-mb <mb>`, `--limit <n>`.

> **Windows PowerShell tip:** If `--title` contains `&`, run `node dist/src/site-cli.js ...` directly after `npm run build` to avoid `cmd.exe` inserting `^` escape characters through `npm.cmd`.

### Publish Package (ready to upload to a web host root)

Creates a completely standalone folder in `output/publish/<name>/` with all cached media copied into `media/`, zero `../` escaping paths, a portability check, and a privacy warning if `privacyMode` is `full`:

```bash
npm run publish:site -- --input output/models/bowtie-F500024/model.json --out output/publish/bowtie-F500024 --root I500001 --family F500024 --lang da --generations 4
```

Upload the **contents** of `output/publish/<name>/` directly to your web host root (add `--download-media` to fetch any missing remote media before packaging).

## Stage 5 Usage

Generate self-contained HTML5 slide decks and branch stories in `output/slides/` (keyboard/click/touch navigation, overview grid, fullscreen, and landscape **Print → Save as PDF**):

```bash
# Highlights overview deck (English, classic theme)
npm run stage5 -- --mode highlights --lang en --theme classic

# Branch story centered on an ancestor (Danish, modern theme, embedded fan chart)
npm run stage5 -- --mode branch --root I1 --generations 4 --lang da --theme modern

# Couple story from a family record (embedded bowtie chart)
npm run stage5 -- --mode couple --family F1 --lang en --theme mono
```

Key options: `--input <path>`, `--out <path>`, `--mode branch|couple|highlights`, `--root <id>`, `--family <id>`, `--generations <n>`, `--max-photos <n>`, `--max-stories <n>`, `--lang en|da`, `--theme classic|modern|mono`, `--chart pedigree|fan|descendants|bowtie`, `--title <text>`, `--no-photos`.

## Stage 6 Usage

Run the read-only data quality toolbox against a normalized model (`output/quality/quality-report.md`, `.json`, and interactive `.html`):

```bash
# Default (English, classic theme, all 3 output formats)
npm run stage6

# Danish interactive HTML dashboard with modern theme and edit distance 2
npm run stage6 -- --lang da --theme modern --format html --fuzzy-distance 2

# High-severity review only in JSON format
npm run stage6 -- --min-severity high --format json --max-items 200
```

Key options: `--input <path>`, `--out-dir <dir>` (default `output/quality`), `--lang en|da`, `--theme classic|modern|mono`, `--max-items <n>`, `--format md|json|html|all`, `--min-severity low|medium|high`, `--fuzzy-distance 1|2`.
