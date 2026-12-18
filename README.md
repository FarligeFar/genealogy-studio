# Genealogy Studio

Turn a GEDCOM (`.ged`) family history export into presentable materials through a staged pipeline:

1. **Stage 1 — Core Parser, Data Model & Quality Report:** Parse `.ged` files into a normalized JSON model with a privacy filter for living individuals and a data health report.
2. **Stage 2 — Printable Family Book (HTML + Print CSS → PDF):** Generate a self-contained, print-ready HTML book (chapters by branch or generation, readable biographies, source citations, and an index) that exports to A4 PDF via browser Print-to-PDF.
3. **Stage 3 — Visual Charts & Posters (SVG / PDF):** Export ancestor fan charts, descendant trees, and timelines for printing.
4. **Stage 4 — Interactive Family Website (Static Site):** Searchable profiles, tree navigation, timelines, and parish/place maps.
5. **Stage 5 — Slides & Branch Stories:** Curated presentations for family gatherings.

## Documentation

- [System Documentation](docs/system.md) — Top-level architecture, `output/model.json` schema, and privacy model
- [Stage 1 Release Notes](docs/stages/stage-1.md) — Parser, date handling, quality checks, and CLI details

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

Parse a GEDCOM file into `output/model.json` and `output/report.md` (defaults to `data/18-12-2026.ged` with `--privacy redact`):

```bash
npm run stage1
```

Or pass custom CLI options:

```bash
node dist/src/cli.js --input data/18-12-2026.ged --out-dir output --privacy redact --max-age 110 --full-report
```

- `--privacy`: `full` (keep all data), `redact` (mask living individuals as `"Living"` while preserving family links), or `exclude` (omit living individuals and prune living-only media).
- `--full-report`: emit all quality check items in `output/report.md` instead of capping each section at 50 items.
