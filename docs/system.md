# Genealogy Studio — System Documentation

> Living architecture and data-model reference for the 6-stage Genealogy Studio pipeline.

## Overview

Genealogy Studio transforms a raw GEDCOM 5.5 / 5.5.1 / 7.0 (`.ged`) export—supporting UTF-8 and legacy encodings (UTF-16, Windows-1252, ANSEL), European/Unicode characters, date phrases, and vendor custom tags (plain `.ged` text; `.gedz` archives, `SCHMA` definitions, and `FAMC.PEDI` are not unpacked explicitly)—into a normalized JSON model and a suite of presentable outputs across six stages:

| Stage | Purpose | Status | Details |
| --- | --- | --- | --- |
| **Stage 1** | Core Parser, Normalized Model, Privacy Filter & Data Quality Report | Complete | [Stage 1 Release Notes](stages/stage-1.md) |
| **Stage 2** | Printable Family Book (Self-contained HTML + Print CSS → Browser PDF; remote media URLs in scope) | Complete | [Stage 2 Release Notes](stages/stage-2.md) |
| **Stage 3** | Visual Charts & Posters (SVG / PDF) | Complete | [Stage 3 Release Notes](stages/stage-3.md) |
| **Stage 4** | Interactive Static Family Website (with local media cache in `output/media/`) | Complete | [Stage 4 Release Notes](stages/stage-4.md) |
| **Stage 5** | Slide Decks & Branch Stories | Complete | [Stage 5 Release Notes](stages/stage-5.md) |
| **Stage 6** | Data Quality Toolbox (Sniffer tools for dirty notes, name/tag anomalies, duplicate facts, fuzzy place typos, free-text privacy review & completeness gaps) | Complete | [Stage 6 Release Notes](stages/stage-6.md) |

## Architecture & Repository Layout

```text
genealogy-studio/
├── data/                  # Raw .ged exports (git-ignored except .gitkeep)
├── docs/
│   ├── system.md          # Top-level living system documentation (this file)
│   └── stages/
│       ├── stage-1.md     # Stage 1 release notes & implementation details
│       ├── stage-2.md     # Stage 2 release notes & implementation details
│       ├── stage-3.md     # Stage 3 release notes & implementation details
│       ├── stage-4.md     # Stage 4 release notes & implementation details
│       ├── stage-5.md     # Stage 5 release notes & implementation details
│       └── stage-6.md     # Stage 6 release notes & implementation details
├── output/                # Generated artifacts grouped by stage (git-ignored)
│   ├── models/            # Stage 1: <privacy>/model.json, report.md (Stage 4: model.cached.json)
│   ├── books/             # Stage 2: printable HTML books
│   ├── charts/            # Stage 3: SVG / HTML print posters
│   ├── site/              # Stage 4: interactive static website
│   ├── media/             # Stage 4: local cached photos & manifest.json
│   ├── publish/           # Stage 4: standalone web-host deploy packages
│   ├── slides/            # Stage 5: slide decks & branch stories
│   ├── quality/           # Stage 6: data quality toolbox reports (md, json, html)
├── src/
│   ├── types.ts           # Normalized FamilyTreeModel & GEDCOM AST interfaces
│   ├── i18n.ts            # Shared localization registry (--lang en|da)
│   ├── text.ts            # Shared text sanitization, URL decoding & HTML/XML escaping
│   ├── model-utils.ts     # Shared timestamp, display-name, surname, relationship status & portrait helpers
│   ├── encoding.ts        # File encoding detector & decoder (UTF-8/16, ANSI, ANSEL)
│   ├── parser.ts          # GEDCOM 5.5.1 parser (BOM, CONT/CONC, @@, _ tags)
│   ├── dates.ts           # Structured GEDCOM date parser & range comparators
│   ├── normalizer.ts      # AST -> FamilyTreeModel normalizer
│   ├── privacy.ts         # Living-status heuristic & full/redact/exclude filter
│   ├── quality.ts         # Tree statistics & data quality analyzers
│   ├── report.ts          # Markdown report renderer
│   ├── validator.ts       # Reusable FamilyTreeModel integrity validator
│   ├── validate.ts        # CLI to validate any .ged file parses & passes integrity
│   ├── cli.ts             # Stage 1 CLI entry point
│   ├── book/
│   │   ├── planner.ts     # Book chapter planner (ancestors, descendants, all)
│   │   ├── biography.ts   # Biography, date & citation formatter
│   │   └── html.ts        # Self-contained HTML + Print CSS book renderer
│   ├── book-cli.ts        # Stage 2 CLI entry point
│   ├── charts/
│   │   ├── layout.ts      # Shared traversal, cycle guards & Stage 4-ready photo resolver
│   │   ├── theme.ts       # Themes (classic, modern, mono), SVG primitives & XML escaping
│   │   ├── pedigree.ts    # Left-to-right orthogonal ancestor SVG renderer
│   │   ├── fan.ts         # Radial 180° ancestor fan poster SVG renderer
│   │   ├── descendants.ts # Top-to-bottom union/descendant SVG renderer
│   │   ├── bowtie.ts      # Couple-centered bowtie SVG renderer (left/right ancestors + children)
│   │   └── print-wrapper.ts # Companion HTML + @page print wrapper for PDF export
│   ├── charts-cli.ts      # Stage 3 CLI entry point
│   ├── media/
│   │   └── cache.ts       # Stage 4 atomic resumable media cache & owner index
│   ├── site/
│   │   ├── data.ts        # Lean client payload & inverted media metadata index
│   │   ├── styles.ts      # Theme-aware zero-dependency CSS (classic, modern, mono)
│   │   ├── charts-client.ts # Dynamic browser SVG chart generators (pedigree, fan, descendants, bowtie)
│   │   ├── assets.ts      # Hash-routed vanilla JS app shell composing styles & charts
│   │   └── renderer.ts    # Static site emitter & Stage 3 interactive chart bundler
│   ├── site-cli.ts        # Stage 4 CLI entry point
│   ├── publish-cli.ts     # Standalone WWW publish packager (npm run publish:site)
│   ├── slides/
│   │   ├── planner.ts     # Deck & story planner (branch, couple, highlights)
│   │   ├── styles.ts      # Theme-aware 16:9 CSS & landscape @page print rules
│   │   └── renderer.ts    # Self-contained HTML5 slide deck & vanilla JS viewer
│   ├── slides-cli.ts      # Stage 5 CLI entry point
│   ├── quality/
│   │   ├── sniffers.ts    # Stage 6 6-sniffer data quality & completeness engine
│   │   └── report.ts      # Stage 6 Markdown, JSON & interactive HTML renderers
│   └── quality-cli.ts     # Stage 6 CLI entry point
└── test/
    ├── fixtures/
    │   └── synthetic.ts   # Shared synthetic GEDCOM fixtures (no private data)
    ├── encoding.test.ts   # Multi-encoding decoder tests (UTF-8/16, ANSI, ANSEL)
    ├── parser.test.ts     # GEDCOM 5.5.1 parser tests
    ├── dates.test.ts      # Structured date parser & comparator tests
    ├── normalizer.test.ts # AST -> FamilyTreeModel normalizer tests
    ├── privacy.test.ts    # Privacy mode & media pruning tests
    ├── quality.test.ts    # Quality checks & report tests
    ├── model-integrity.test.ts # Referential & privacy invariant tests
    ├── i18n.test.ts       # Shared localization (en / da) tests
    ├── text.test.ts       # Shared text sanitization, URL decoding & escaping tests
    ├── model-utils.test.ts # Shared model/display utility tests (portrait, divorce, names)
    ├── book.test.ts       # Stage 2 book planner, biography & HTML tests
    ├── charts.test.ts     # Stage 3 SVG chart, bowtie, photo & print-wrapper tests
    ├── media-cache.test.ts # Stage 4 local media cache & manifest tests (mock HTTP)
    ├── site.test.ts       # Stage 4 static site, XSS, i18n, media metadata & chart tests
    ├── slides.test.ts     # Stage 5 slide deck modes, privacy, cutout & XSS tests
    └── quality-toolbox.test.ts # Stage 6 data quality sniffers, report, i18n & XSS tests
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
output/models/<privacy>/model.json ──▶ Consumed by Stages 2–5
  │
  ▼  analyzeTreeQuality()   [src/quality.ts + src/report.ts]
output/models/<privacy>/report.md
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

Every individual is evaluated by `evaluateLivingStatus()` plus family-based historical inference in [src/privacy.ts](../src/privacy.ts):
1. Has a `DEAT`, `BURI`, or `CREM` event → **deceased**.
2. Has a known birth year with `referenceYear - birthYear > maxLivingAge` (default `110`) → **deceased**.
3. Lacks own birth/death dates, **but** is linked to a historical event, marriage, child born before `cutoff + 12`, spouse born before `cutoff - 25`, or parent born before `cutoff - 80` → **deceased** (prevents redacting 1600s–1800s ancestors).
4. Otherwise (recent birth or unknown birth without historical links) → **living** (conservative default).

> *Note:* Privacy filtering operates on structured records (`INDI`, `FAM`, `OBJE`). Free-text mentions of living relatives inside a deceased person's narrative `NOTE` biography are not automatically redacted and should be reviewed before public sharing.

Supported modes (`--privacy`):
- **`full`**: Keeps all records and annotates `isLiving`.
- **`redact`** *(default)*: Masks living individuals as `"Living"`, clears personal events/attributes/notes/sources/media references, preserves family links (`FAMC`/`FAMS`), and prunes living-only `media` records.
- **`exclude`**: Removes living individuals, strips their IDs from `families`, and prunes living-only `media` records.

## Localization (i18n)

Code, types, and CLI flags remain in **English**, while generated user-facing artifacts across Stages 2–5 use the shared, strongly-typed localization registry in [src/i18n.ts](../src/i18n.ts):

- Supported output locales via `--lang`: **`en`** (English, default) and **`da`** (Danish).
- Covers month names, date qualifiers (`abt.`/`ca.`, `between`/`mellem`, `from`/`fra`), event and relationship labels, biography keywords, card headings, chapter titles, and UI chrome.
- Adding a new output language requires adding a single typed `LocaleStrings` entry in `src/i18n.ts`.

## Media Handling (Stage 2 vs. Stage 4)

GEDCOM `OBJE` records store `FILE` paths or remote CDN URLs (e.g., MyHeritage `https://sites-cf.mhcache.com/...` signed URLs, which carry an expiration timestamp `e=<unix_ts>` and will eventually expire).

- **Stage 1:** Records `file` verbatim in `output/models/<privacy>/model.json` with zero network calls and prunes living-only `media` in `redact`/`exclude` modes.
- **Stage 2 (Printable Family Book):** Uses remote `file` URLs directly in `<img src="...">` (or `localFile` if already cached).
- **Stage 4 (Interactive Static Family Website):** Must implement a local media cache (`output/media/`, git-ignored) that:
  1. Downloads reachable `media[id].file` URLs for non-redacted records into `output/media/` (skipping already-cached files).
  2. Records `localFile` on each `MediaObject` and serves `localFile ?? file` in the static site so images never break when signed CDN URLs expire.
  3. Handles expired/unreachable URLs gracefully (log warning + fallback placeholder) without failing the site build.

## Security & Data Hygiene

- Raw `.ged` files (`data/*` except `.gitkeep`) and generated outputs (`output/`, `dist/`) are git-ignored.
- Automated tests use **only synthetic GEDCOM fixtures** in `test/` so real family data is never committed or exposed in test runs.

## Project Conventions

- **Zero runtime dependencies:** Build with TypeScript and Node.js built-ins only (no runtime packages; use `npm.cmd` on Windows PowerShell 5.1).
- **Clean, reusable architecture:** Keep shared utilities in `src/` (e.g., `src/text.ts`, `src/i18n.ts`, `src/validator.ts`) and stage-specific code in its own subfolder (e.g., `src/book/`, `src/charts/`, `src/site/`, `src/slides/`).
- **Consistent output paths:** Stage 1 models live in `output/models/<privacy>/`; downstream outputs live in `output/books/`, `output/charts/`, `output/site/`, `output/media/`, `output/slides/`, and `output/quality/`.
- **Localization:** Code, types, CLI flags, and documentation stay in English; all user-facing generated text uses `src/i18n.ts` (`--lang en|da`).
- **Testing:** Use **only synthetic fixtures** in `test/` with **IEEE 829 specification headers** and `TS-...` / `TC-...` identifiers.
- **Read-only source data:** Never modify or commit `data/*.ged` exports.
- **Media scope:** Keep remote media URLs as-is (`localFile ?? file`) through Stages 2–3; local caching into `output/media/` is scoped to Stage 4.
