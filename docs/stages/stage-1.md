# Stage 1 Release Notes — Core Parser, Model, Privacy & Quality Report

*Parent doc: [System Documentation](../system.md)*

## Summary

Stage 1 establishes the TypeScript (Node.js ESM) foundation and produces `output/model.json` and `output/report.md` from a GEDCOM 5.5 / 5.5.1 / 7.0 (`.ged`) export (plain UTF-8 or legacy-encoded text; `.gedz` archives, `SCHMA` definitions, and `FAMC.PEDI` are not unpacked explicitly).

## Implemented Capabilities

### 1. Encoding Decoder & GEDCOM 5.5.1 Parser ([src/encoding.ts](../../src/encoding.ts), [src/parser.ts](../../src/parser.ts))
- Automatically detects and decodes **UTF-8** (with/without BOM), **UTF-16 LE/BE**, **Windows-1252 / ANSI**, **ISO-8859-1**, **Macintosh**, **ASCII**, and legacy GEDCOM **ANSEL** (including combining diacritics) via BOM and `1 CHAR` header inspection.
- Strips UTF-8 BOM (`\uFEFF`) and handles `\r\n`, `\n`, and `\r` line endings.
- Resolves `CONT` (newline continuation) and `CONC` (direct concatenation) at any nesting level.
- Unescapes GEDCOM literal `@@` to `@` (e.g., email addresses) while preserving `@XREF@` pointers.
- Preserves MyHeritage custom `_` tags across all record levels.

### 2. Structured Date Parser ([src/dates.ts](../../src/dates.ts))
- Parses exact dates (`DD MMM YYYY`, `MMM YYYY`, `YYYY`) and dual-year notation (`1723/24`).
- Supports qualifiers and ranges: `ABT`, `CAL`, `EST`, `BEF`, `AFT`, `BET ... AND ...`, `FROM ... TO ...`, `FROM`, `TO`, `INT ... (...)`, and `(phrase)`.
- Extracts calendar escapes (`@#DGREGORIAN@`, `@#DJULIAN@`, `@#DHEBREW@`, `@#DFRENCH R@`).
- Provides range-aware comparison (`isDateStrictlyBefore`) so partial dates (e.g., `1925` vs. `16 OCT 1925`) do not produce false-positive ordering errors.

### 3. Normalizer & Privacy Filter ([src/normalizer.ts](../../src/normalizer.ts), [src/privacy.ts](../../src/privacy.ts))
- Normalizes `HEAD`, `INDI`, `FAM`, `SOUR`, and both top-level and inline `OBJE`/`NOTE` records.
- Extracts MyHeritage custom name/media tags (`_MARNM`, `_FORMERNAME`, `_PRIM`, `_ALBUM`, `_PHOTO_RIN`, `_FILESIZE`, `_POSITION`, `_DATE`, `_PLACE`, `_UPD`, `_UID`).
- Applies `full`, `redact`, or `exclude` privacy filtering, including pruning living-only `media` entries in `redact`/`exclude` modes.

### 4. Data Quality Report ([src/quality.ts](../../src/quality.ts), [src/report.ts](../../src/report.ts))
Generates `output/report.md` with tree statistics (counts, sex breakdown, date span, top 10 surnames and places) and four quality checks:
- **Unlinked individuals:** People with no `FAMC`/`FAMS` or family references.
- **Impossible / suspicious dates:**
  - `death_before_birth`, `burial_before_birth`, `burial_before_death`
  - `unrealistic_lifespan` (> 115 years) and `future_date` (> reference year)
  - `child_before_parent_birth`, `parent_too_young` (< 12), `parent_too_old` (> 65 mother / > 85 father), `child_after_parent_death` (mother any time after death; father > 1 year after death)
  - `marriage_before_birth`, `marriage_after_death`, `marriage_too_young` (< 12)
- **Potential duplicates:** Individuals sharing the same normalized name and birth year (excluding `"Living"`).
- **Place name variations:** Distinct place strings that normalize to the same lowercase/punctuation/whitespace key, including bilingual country/city aliases (`Denmark`/`Danmark`/`DK`, `Copenhagen`/`København`, `Sweden`/`Sverige`, `Norway`/`Norge`, `Germany`/`Tyskland`).
- **Truncation:** Sections default to top 50 entries; pass `--full-report` to include all items.

### 5. Model Integrity & GEDCOM Validator ([src/validator.ts](../../src/validator.ts), [src/validate.ts](../../src/validate.ts))
- `validateModelIntegrity()` verifies map key/ID consistency, referential integrity (`FAMC`/`FAMS`, `HUSB`/`WIFE`/`CHIL`, `mediaIds`, `noteIds`, `sources`), and privacy invariants across `full`, `redact`, and `exclude` modes.
- `npm run validate -- <path.ged>` validates any `.ged` file parses (`HEAD`/`TRLR`), normalizes, and passes integrity checks across all three privacy modes.

## CLI Usage

```bash
npm test
npm run validate -- data/18-12-2026.ged
npm run stage1
node dist/src/cli.js --input data/18-12-2026.ged --out-dir output/models/redact --privacy redact --max-age 110 --full-report
```
