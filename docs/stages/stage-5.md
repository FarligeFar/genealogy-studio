# Stage 5 Release Notes — Slide Decks & Branch Stories

*Parent doc: [System Documentation](../system.md)*

## Overview

Stage 5 transforms a validated Stage 1/4 `FamilyTreeModel` into zero-dependency, self-contained HTML5 **slide decks and branch stories** (`output/slides/`). Decks run directly from `file://` or HTTP, support keyboard, click, touch, and URL-hash navigation, include a slide overview grid and fullscreen mode, and print cleanly to landscape PDF (`@page { size: landscape; margin: 0; }`).

## What Was Built

- **Slide Deck Planner** (`src/slides/planner.ts`):
  - Strictly GED-agnostic (zero hardcoded names, IDs, or filenames) with 3 curated modes:
    - **`branch`** (`--root <id>`): Title slide with portrait, embedded Stage 3 chart (`fan` default or `--chart`), generation story slides with meaningful localized titles (*Focus Person*, *Parents*, *Grandparents*, *Great-Grandparents*, *N× Great-Grandparents*) and Ahnentafel badges, deduplicated photo gallery slide(s), optional cited sources bibliography, and colophon.
    - **`couple`** (`--family <id>` or inferred from `--root <id>`): Couple title slide with portraits and 7-state relationship badge, embedded Stage 3 `bowtie` chart, **single combined couple slide** (both partners side-by-side above the **enriched shared timeline** & children), family photo gallery slide(s), optional sources, and colophon.
    - **`highlights`**: Tree overview deck with counts/year span/top surnames (`getEffectiveSurname`), optional focal chart (`pedigree` default), top-scored notable story slides with a **top-right Family Score badge and scoring legend**, curated photo highlights, optional sources, and colophon.
  - **Enriched shared couple timeline** (`buildSharedCoupleTimeline()`): Chronologically merges direct `FAM` events (`MARR`, `ENGA`, `MARC`, `DIV`, custom `EVEN`), shared residences/censuses (`RESI`/`CENS`, same year + normalized place), shared moves/emigrations (`EMIG`/`IMMI`/`MOVE`), children's births, applicable **Silver (25 yr) / Golden (50 yr) wedding anniversaries**, and partner deaths (respecting privacy filters).
  - **Family Score gamification** (`scoreIndividualForHighlight()`): Birth date `+2`, death date `+2` (deceased without date = `0`), unique children `+1` each, events `+1` (max `5`), attributes/facts `+1` (max `3`), notes `+3` each, photo/media `+4`. Redacted living records are excluded (`-1`).
  - **Canonical photo deduplication & relationship tags** (`canonicalPhotoKey()`): Groups inline `OBJE` clones sharing `_PHOTO_RIN` / `localFile` / `file`, merges all tagged non-redacted people onto each photo card via `buildMediaOwnerIndex()`, sorts focal relationship chips first (`#N · Focus Person`, `#2 · Father`, `#3 · Mother`, `Grandparent`, `Great-grandparent`, `Partner`, `Child`), and hides MyHeritage `_CUTOUT Y` duplicates in gallery slides while keeping them available for portraits.
  - **Embedded chart header stripping** (`stripEmbeddedSvgHeader()`): Removes the standalone Stage 3 poster `.chart-title`, `.chart-subtitle`, and top divider line (`y="74"`), crops `78px` from the SVG `viewBox` top so charts render larger without duplicating the slide heading, and places the people count in the slide subtitle.
  - **Empty sources omission**: Omits the `sources` slide completely when zero sources are cited in the deck.
  - Reuses shared helpers (`src/model-utils.ts`, `src/text.ts`, `src/i18n.ts`, `src/validator.ts`), Stage 2 biography helpers (`src/book/biography.ts`), Stage 3 SVG chart renderers (`src/charts/`), and Stage 4 local media cache (`localFile ?? file`).
  - Enforces Stage 1 privacy parity (`full | redact | exclude`) and `http:` / `https:` URL sanitization (`sanitizeHttpUrl()`).
- **Theme-Aware Styles** (`src/slides/styles.ts`):
  - Reuses Stage 3 `CHART_THEMES` (`classic`, `modern`, `mono`) for consistent visual branding.
  - Explicit `2×2` generation card grid (`.few-cards` for ≤2 cards) with clean `-webkit-line-clamp: 2` ellipsis clamping so long facts never clip mid-line.
  - Top-right `.slide-score-badge`, compact `.score-legend`, `.photo-tag-chip` badges, `.couple-combined` layout, floating toolbar, overview modal, and `@media print` landscape rules.
- **Self-Contained HTML Renderer** (`src/slides/renderer.ts`):
  - Escapes all HTML text, attributes, and inline JSON (`</script>` neutralized as `\u003c/script>`).
  - Zero-dependency vanilla JS supporting `ArrowLeft`/`ArrowRight`/`Space`/`PageUp`/`PageDown`/`Home`/`End`, `O`/`G` overview toggle, `F` fullscreen toggle, `Escape`, touch swipe, `#slide-N` hash sync, and `window.print()`.
- **Localization** (`src/i18n.ts`):
  - Added strongly-typed `slides` strings for both `en` and `da` (including relationship titles, role labels, shared timeline milestones, and Family Score badge/legend).
- **CLI** (`src/slides-cli.ts` / `npm.cmd run stage5`):
  - Automatically prefers `output/models/redact/model.cached.json` when present (falling back to `output/models/redact/model.json`).
  - Validates the input model with `validateModelIntegrity()` before rendering.

## Usage Examples

```powershell
# Highlights overview deck (English, classic theme)
npm.cmd run stage5 -- --mode highlights --lang en --theme classic

# Branch story centered on an ancestor (Danish, modern theme, embedded fan chart)
npm.cmd run stage5 -- --mode branch --root I1 --generations 4 --lang da --theme modern

# Couple story from a family record (embedded bowtie chart + combined partner/timeline slide)
npm.cmd run stage5 -- --mode couple --family F1 --lang en --theme mono

# Custom title, no photos, explicit output path
node dist/src/slides-cli.js --input output/models/redact/model.json --mode branch --root I1 --no-photos --out output/slides/custom.html
```

Key options: `--input <path>`, `--out <path>`, `--mode branch|couple|highlights`, `--root <id>`, `--family <id>`, `--generations <n>`, `--max-photos <n>`, `--max-stories <n>`, `--lang en|da`, `--theme classic|modern|mono`, `--chart pedigree|fan|descendants|bowtie`, `--title <text>`, `--no-photos`.

## Verification

- Added IEEE 829 synthetic-only test suite `TS-STAGE5-SLIDES` ([test/slides.test.ts](../../test/slides.test.ts)) with 8 test cases (`TC-SLIDE-01` through `TC-SLIDE-08`).
- At Stage 5 release: **81/81 tests across 15 suites** (`94.67%` lines, `88.34%` functions, `77.68%` branches).
- Current repo total (after Stage 6): **92/92 tests across 16 suites** (`94.99%` lines, `88.99%` functions, `77.94%` branches).

## Known Limitations

- **Browser Print-to-PDF:** Like Stages 2–3, PDF export uses the browser's Print dialog with `@page { size: landscape; margin: 0; }` rather than a headless PDF binary dependency.
- **Free-text privacy:** Consistent with Stages 1–4, privacy filtering operates on structured records (`INDI`, `FAM`, `OBJE`), not free-text mentions inside deceased individuals' notes. Use [Stage 6 — Data Quality Toolbox](stage-6.md) (`privacy-risk` sniffer) to review free-text notes before public sharing.
