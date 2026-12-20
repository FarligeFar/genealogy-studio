# Stage 3 Release Notes — Visual Charts & Posters (SVG / PDF)

## Overview

Stage 3 consumes a validated Stage 1 `FamilyTreeModel` (`output/models/<privacy>/model.json`) and generates zero-dependency, print-ready vector **SVG** posters alongside a companion self-contained **HTML** print wrapper (`@page` sizing + **Print / Save as PDF** button).

## What Was Built

- **4 Chart Types** (`src/charts/`):
  - `pedigree.ts` — Left-to-right orthogonal ancestor tree with Ahnentafel badges and generation headers.
  - `fan.ts` — Radial 180° ancestor fan poster with dynamic generation rings, paternal/maternal branch tints, uniform 2-line wrapped labels, upright text rotation, and focus-person portrait in the center medallion.
  - `descendants.ts` — Top-to-bottom union tree with non-overlapping sibling subtrees, flanking 2-partner layout, overhead union rails for 3+ partners (dynamic `headerArea` for the root and dynamic `levelHeight` for non-root 3+/4+ partner rows), blood-descendant-centered child drop lines, dotted divorced union lines, and a localized footer legend.
  - `bowtie.ts` — Couple-centered chart (via `--family <id>` or inferred from `--root <id>`) with Partner 1's ancestors fanning left, Partner 2's ancestors fanning right, shared children below, dotted divorced union lines, and a localized footer legend.
- **Shared Engine**:
  - `layout.ts` — Cycle-safe ancestor/descendant traversal, bowtie family resolution, symmetric lifespan formatting (`YYYY–YYYY`, `YYYY–?`, `?–YYYY`, `?–?`, `?–living`/`?–nulevende`, `b. YYYY`/`f. YYYY`), divorce detection (`isFamilyDivorced()`), word-wrapping (`wrapTextLines()`), and Stage 4–ready portrait lookup (`getPrimaryPortrait()`, preferring `media.localFile ?? media.file`).
  - `theme.ts` — Three built-in visual themes (`classic`, `modern`, `mono`), XML escaping, uniform 2-line SVG cards (`<tspan>`, truncating line 2 with `…` only when needed), dotted union styling (`.chart-link-divorced`, `stroke-dasharray: 4 4`), and `<clipPath>` circular portraits.
  - `print-wrapper.ts` — Companion `.html` wrapper with `@page` sizing (`a4`, `a3`, `a2`, `a1`, `auto`) and a print button.
- **Localization** (`src/i18n.ts`): Strongly-typed `chart` strings added for both `en` and `da`.
- **CLI** (`src/charts-cli.ts` / `npm.cmd run stage3`): Emits **both** `.svg` and `.html` by default (use `--no-html` to skip `.html`).

## Usage Examples

```powershell
# Pedigree poster (A3, English, with Stage 4-ready portraits)
npm.cmd run stage3 -- --type pedigree --lang en --page a3 --photos

# Fan chart (Danish, modern theme)
npm.cmd run stage3 -- --type fan --lang da --theme modern --page a3

# Descendant chart
npm.cmd run stage3 -- --type descendants --root I1 --generations 4

# Bowtie chart for a specific couple family
npm.cmd run stage3 -- --type bowtie --family F1 --lang da --photos
```

## Stage 4 Readiness

When `--photos` is enabled, portrait `<image>` elements automatically resolve `media.localFile ?? media.file` (preferring `_PRIM` photos). Once Stage 4 populates `localFile` in `output/media/`, Stage 3 will seamlessly embed local cached images with no code changes.

## Verification

- Added IEEE 829 test suite `TS-STAGE3-CHARTS` ([test/charts.test.ts](../../test/charts.test.ts)) with 8 test cases (`TC-CHART-01` through `TC-CHART-08`), plus `TS-SHARED-MODEL-UTILS` ([test/model-utils.test.ts](../../test/model-utils.test.ts)) and `TC-TXT-04` ([test/text.test.ts](../../test/text.test.ts)) using synthetic fixtures only.
- All **55/55 tests across 12 suites** pass via `npm.cmd run test`.
- Coverage snapshot (`node --test --experimental-test-coverage dist/test/*.test.js`): **93.36% lines**, **90.84% functions**, **78.46% branches** (`model-utils.ts`, `pedigree.ts`, `print-wrapper.ts`, `i18n.ts`, and `book/html.ts` at 100% lines).

## Known Limitations & Deferred Scope

1. **No direct PDF binary export:** PDF output uses the companion `.html` print wrapper (`@page` CSS + browser **Print → Save as PDF**) to preserve zero runtime dependencies (consistent with Stage 2).
2. **Remote signed photo URLs when uncached:** When `--photos` is enabled against an uncached Stage 1 `model.json`, remote CDN URLs require network access and can expire. Pass `output/models/<privacy>/model.cached.json` (or run Stage 4 with `--write-model`) to automatically embed local cached files from `output/media/`.
3. **Wide descendant trees on paper:** Large multi-partner or wide-branch trees (e.g., 47 people across 5 generations and 7 partners) produce wide landscape SVGs (~3,400px+), which shrink significantly on A3 and are best viewed digitally or printed on A2/A1/banner paper.
4. **High-generation fan chart density (`--generations 7–8`):** Outer rings with 64–128 wedges become narrow enough that long names may truncate on line 2.
5. **Line crossings in extreme multi-partner trees:** Horizontal child-bus lanes are staggered vertically so different unions never merge, but vertical drop lines can still cross other horizontal lanes when partner order differs from child subtree order.
6. **Deferred chart types:** Hourglass and Timeline/Lifespan charts are out of scope for Stage 3 and can be added later without changing the shared engine.
