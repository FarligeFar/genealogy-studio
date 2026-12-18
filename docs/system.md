# Genealogy Studio — System Documentation

> Living architecture and data-model reference for the 5-stage Genealogy Studio pipeline.

## Overview

Genealogy Studio transforms a raw GEDCOM 5.5 / 5.5.1 (`.ged`) export—supporting UTF-8 and legacy encodings (UTF-16, Windows-1252, ANSEL), European/Unicode characters, and vendor custom tags—into a normalized JSON model and a suite of presentable outputs across five stages:

| Stage | Purpose | Status | Details |
| --- | --- | --- | --- |
| **Stage 1** | Core Parser, Normalized Model, Privacy Filter & Data Quality Report | Complete | [Stage 1 Release Notes](stages/stage-1.md) |
| **Stage 2** | Printable Family Book (Self-contained HTML + Print CSS → Browser PDF) | Planned | — |
| **Stage 3** | Visual Charts & Posters (SVG / PDF) | Planned | — |
| **Stage 4** | Interactive Static Family Website | Planned | — |
| **Stage 5** | Slide Decks & Branch Stories | Planned | — |

## Architecture & Repository Layout

```text
genealogy-studio/
├── data/                  # Raw .ged exports (git-ignored except .gitkeep)
├── docs/
│   ├── system.md          # Top-level living system documentation (this file)
│   └── stages/
│       └── stage-1.md     # Stage 1 release notes & implementation details
├── output/                # Generated artifacts: model.json, report.md (git-ignored)
├── src/
│   ├── types.ts           # Normalized FamilyTreeModel & GEDCOM AST interfaces
│   ├── encoding.ts        # File encoding detector & decoder (UTF-8/16, ANSI, ANSEL)
│   ├── parser.ts          # GEDCOM 5.5.1 parser (BOM, CONT/CONC, @@, _ tags)
│   ├── dates.ts           # Structured GEDCOM date parser & range comparators
│   ├── normalizer.ts      # AST -> FamilyTreeModel normalizer
│   ├── privacy.ts         # Living-status heuristic & full/redact/exclude filter
│   ├── quality.ts         # Tree statistics & data quality analyzers
│   ├── report.ts          # Markdown report renderer
│   ├── validator.ts       # Reusable FamilyTreeModel integrity validator
│   ├── validate.ts        # CLI to validate any .ged file parses & passes integrity
│   └── cli.ts             # Stage 1 CLI entry point
└── test/
    ├── fixtures/
    │   └── synthetic.ts   # Shared synthetic GEDCOM fixtures (no private data)
    ├── encoding.test.ts   # Multi-encoding decoder tests (UTF-8/16, ANSI, ANSEL)
    ├── parser.test.ts     # GEDCOM 5.5.1 parser tests
    ├── dates.test.ts      # Structured date parser & comparator tests
    ├── normalizer.test.ts # AST -> FamilyTreeModel normalizer tests
    ├── privacy.test.ts    # Privacy mode & media pruning tests
    ├── quality.test.ts    # Quality checks & report tests
    └── model-integrity.test.ts # Referential & privacy invariant tests
```

## Core Data Flow (Stage 1 → Stages 2–5)

```text
data/*.ged
  │
  ▼  decodeGedcomBuffer()   [src/encoding.ts]
  ▼  parseGedcom()          [src/parser.ts]
GedcomNode[] (AST)
  │
  ▼  normalizeGedcom()      [src/normalizer.ts + src/dates.ts]
FamilyTreeModel (raw)
  │
  ▼  applyPrivacyFilter()   [src/privacy.ts]
output/model.json ─────────▶ Consumed by Stages 2–5
  │
  ▼  analyzeTreeQuality()   [src/quality.ts + src/report.ts]
output/report.md
```

## Normalized Data Model (`output/model.json`)

All downstream stages consume `FamilyTreeModel` (defined in [src/types.ts](../src/types.ts)):

- **`meta`**: Export metadata (`source`, `sourceName`, `version`, `encoding`, `exportedAt`, `file`, `privacyMode`, `customFields`).
- **`individuals`**: Map of `id -> Individual` (`names[]` with `given`, `surname`, `marriedName`, `formerName`; `sex`; `birth`, `death`, `burial`; `events[]`; `attributes[]`; `familyIdsAsSpouse[]`; `familyIdsAsChild[]`; `mediaIds[]`; `noteIds[]`; `inlineNotes[]`; `sources[]`; `customFields`; `isLiving`; `livingReason`).
- **`families`**: Map of `id -> Family` (`husbandId?`, `wifeId?`, `childrenIds[]`, `events[]`, `mediaIds[]`, `noteIds[]`, `inlineNotes[]`, `sources[]`, `customFields`).
- **`sources`**: Map of `id -> Source` (`title`, `author`, `publication`, `repository`, `text`, `mediaIds[]`, `noteIds[]`, `inlineNotes[]`, `customFields`).
- **`media`**: Map of `id -> MediaObject` (both top-level `0 @O...@ OBJE` and inline `1 OBJE` records, plus vendor photo/media custom tags such as `_PRIM`, `_ALBUM`, `_PHOTO_RIN`, `_FILESIZE`, `_POSITION`, `_DATE`, `_PLACE`).
- **`notes`**: Map of `id -> NoteRecord` (top-level `0 @N...@ NOTE` records).

## Privacy Model

Every individual is evaluated by `evaluateLivingStatus()` in [src/privacy.ts](../src/privacy.ts):
1. Has a `DEAT`, `BURI`, or `CREM` event → **deceased**.
2. Has a known birth year with `referenceYear - birthYear > maxLivingAge` (default `110`) → **deceased**.
3. Otherwise (recent birth or unknown birth without death record) → **living** (conservative default).

Supported modes (`--privacy`):
- **`full`**: Keeps all records and annotates `isLiving`.
- **`redact`** *(default)*: Masks living individuals as `"Living"`, clears personal events/attributes/notes/sources/media references, preserves family links (`FAMC`/`FAMS`), and prunes living-only `media` records.
- **`exclude`**: Removes living individuals, strips their IDs from `families`, and prunes living-only `media` records.

## Security & Data Hygiene

- Raw `.ged` files (`data/*` except `.gitkeep`) and generated outputs (`output/`, `dist/`) are git-ignored.
- Automated tests use **only synthetic GEDCOM fixtures** in `test/` so real family data is never committed or exposed in test runs.
