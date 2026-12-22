# Stage 6 — Data Quality Toolbox

> **Status:** Complete
> **CLI:** `npm run stage6` (`src/quality-cli.ts`)
> **Outputs:** `output/quality/quality-report.{md,json,html}`

## Overview

Stage 6 is the final stage of the Genealogy Studio pipeline. It performs strictly **read-only**, GED-agnostic data quality auditing across a normalized `FamilyTreeModel` (`output/models/redact/model.json` or any custom `--input` model) using zero runtime dependencies.

## Modules

- **`src/quality/sniffers.ts`** — Pure TypeScript sniffer suite returning normalized `QualityFinding[]` plus summary metrics:
  1. **Dirty Notes (`dirty-notes`)** — Embedded HTML tags, raw/numeric/double-encoded HTML entities, leaked inline CSS / `data-*` attributes, Unicode replacement characters (`\uFFFD`), and long unformatted lines (`>= 450` chars).
  2. **Name & Tag Anomalies (`name-tag-anomalies`)** — Empty/placeholder/numeric names, unbalanced parentheses/brackets/quotes, duplicate whitespace, stray punctuation, unusual custom `EVEN.TYPE` values, and vendor `_` custom tags (skipping redacted `"Living"` placeholders).
  3. **Duplicate Facts (`duplicate-facts`)** — Duplicate individual and family events/attributes using `normalizePlaceKey()` for bilingual place aliases (`Danmark`/`DK`/`Denmark`, `København`/`Copenhagen`, `Sverige`/`Sweden`, `Norge`/`Norway`, `Tyskland`/`Germany`).
  4. **Fuzzy Place Typos (`fuzzy-places`)** — Pure-TS bounded Levenshtein edit-distance comparison inside suffix + first-character buckets, always flagging the rarer spelling as the likely typo (`distance 1` = `medium`, `distance 2` = `low`).
  5. **Free-Text Privacy Risk Scanner (`privacy-risk`)** — Flags emails, phone numbers, ID-like patterns (e.g., CPR/SSN), street addresses, recent years, and living relatives' full names inside deceased individuals' notes/descriptions for manual review (**never auto-redacts**).
  6. **Completeness & Evidence Gaps (`completeness`)** — Disconnected family islands (graph BFS), unparseable raw dates, deceased individuals without vital dates or person-level sources (skipping redacted living records), and summary KPIs for unsourced events and families.
  7. **Tree Consistency Checks (`consistency`)** — Standard genealogical consistency rules: `living_but_too_old` (≥ 110), `fact_before_birth`, `fact_after_death`, `family_event_after_spouse_death`, `divorce_before_marriage`, `overlapping_marriages`, `multiple_biological_families`, `ancestor_cycle`, `baptism_far_from_birth` (> 1 yr), `multiple_birth_facts`, `multiple_death_facts`, `multiple_marriages_same_couple`, `siblings_too_close` (2–289 days apart, excluding Twin/Triplet markers), `siblings_same_first_name` (grouped per family+name with necronym annotation), `large_spouse_age_gap` (≥ 35 yrs), `married_name_as_maiden_name`, `prefix_in_given_name`, `suffix_in_given_name`, `inconsistent_name_casing`, `place_looks_like_date`, `tagged_in_photo_before_birth`, `orphaned_source`, `orphaned_note`, `orphaned_media`, `duplicate_media_url`, and advisory parent-age review thresholds (`parent_age_young_review` 12–15, `parent_age_old_review` father 65–85 / mother 60–65).
  - Also folds in **Stage 1 baseline** checks (`analyzeTreeQuality()`) and **model integrity** checks (`validateModelIntegrity()`).
- **`src/quality/report.ts`** — Renders three outputs with full localization (`en` / `da`):
  - `quality-report.md` — Grouped by severity (`high | medium | low`) and category.
  - `quality-report.json` — Structured machine-readable output with metadata, stats, completeness KPIs, counts, and capped findings.
  - `quality-report.html` — Self-contained interactive dashboard with live search, category pills, severity & check-code dropdown filters, CSV export, KPI cards, XSS escaping (`escapeHtml()` + script-safe JSON), print CSS, and themes (`classic | modern | mono`).
- **`src/quality-cli.ts`** — CLI entry point wired as `npm run stage6`.

## CLI Usage

```bash
# Default (English, classic theme, emits md + json + html into output/quality/)
npm run stage6

# Danish HTML dashboard with modern theme and edit distance 2
npm run stage6 -- --lang da --theme modern --format html --fuzzy-distance 2

# High-severity review only in JSON format
npm run stage6 -- --min-severity high --format json --max-items 200
```

| Flag | Default | Description |
| --- | --- | --- |
| `-i, --input <path>` | `model.cached.json` or `redact/model.json` | Input `FamilyTreeModel` JSON path |
| `-o, --out-dir <dir>` | `output/quality` | Output directory |
| `-l, --lang <en\|da>` | `en` | Output language |
| `--theme <classic\|modern\|mono>` | `classic` | HTML dashboard theme |
| `--max-items <n>` | `500` | Max findings emitted per section / output |
| `--format <md\|json\|html\|all>` | `all` | Output format(s) to generate |
| `--min-severity <low\|medium\|high>` | `low` | Minimum severity threshold |
| `--fuzzy-distance <1\|2>` | `1` | Max Levenshtein distance for fuzzy place typos |

## Testing

- **Suite:** `TS-STAGE6-QUALITY` ([test/quality-toolbox.test.ts](../../test/quality-toolbox.test.ts))
- **Fixtures:** 100% synthetic in-memory `FamilyTreeModel` records (zero private data).
- **Coverage:** All 7 sniffers (including standard tree consistency checks, conflicting vital assertions vs. duplicates, missing citation locators, alternate-name/media-place/source-title/non-posthumous `EVEN` checks, and SHA-256 + CLI reproducibility metadata), bounded Levenshtein helper, read-only immutability, severity filtering, Markdown/JSON/HTML output, full `en`/`da` localization, `classic`/`modern`/`mono` themes, and XSS escaping.
