# Stage 4 Release Notes — Interactive Static Website & Local Media Cache

## Overview

Stage 4 adds a resumable, interrupt-safe **local media cache** (`output/media/`) and a self-contained, zero-dependency **interactive static family website** (`output/site/`) localized in `en` and `da`. It reuses Stage 1 privacy filtering, shared utilities (`src/model-utils.ts`, `src/text.ts`, `src/i18n.ts`, `src/validator.ts`), Stage 2 biography formatting (`src/book/biography.ts`), and Stage 3 SVG chart renderers (`pedigree`, `fan`, `descendants`, `bowtie`).

## What Was Built

- **Local Media Cache** (`src/media/cache.ts`):
  - Downloads reachable remote `http(s)://` media URLs into `output/media/` (git-ignored) and populates `localFile` on each `MediaObject` so Stages 2, 3, and 4 all serve `localFile ?? file`.
  - Clean single-hyphen deterministic filenames: `<personId>-<mediaId><ext>`, `<familyId|sourceId>-<mediaId><ext>`, `SHARED-<mediaId><ext>`, or `UNLINKED-<mediaId><ext>` (sanitized, deduplicated so shared media is downloaded once).
  - Supports **images** (`.jpg`, `.png`, `.webp`, `.gif`, `.svg`, `.bmp`, `.avif`, `.tif`, `.heic`), **video** (`.mp4`, `.webm`, `.mov`, `.avi`, `.mkv`, `.ogv`, `.m4v`), **audio** (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`, `.aac`, `.wma`), **documents/archives** (`.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.ppt`, `.pptx`, `.odt`, `.rtf`, `.txt`, `.csv`, `.html`, `.xml`, `.json`, `.zip`, `.rar`, `.7z`, `.tar`, `.gz`), and safely falls back to **`.bin`** (never `.jpg`) for unknown MIME types.
  - Atomic downloads (`<file>.part` → rename on HTTP 2xx) with `AbortSignal` / `SIGINT` cleanup and a resumable `output/media/manifest.json` index.
  - Skips already-cached files and previously failed/expired URLs (override with `--force-media` / `--retry-failed`), with `--concurrency`, `--timeout-ms`, `--max-mb`, `--limit`, and `--skip-media` flags.
  - Scoped downloads via `--person <ids>`, `--scope all|person|ancestors|descendants`, `--generations <n>`, and `--include-family-media`.
  - Exports `buildMediaOwnerIndex()` for reuse across the site builder.
- **Interactive Static Website** (`src/site/`):
  - `data.ts` — Builds a lean, localized client payload with an inverted media index (`mediaId → all tagged individuals/families/sources`), full preserved media metadata (title, album, date, place, cleaned multi-line `notes`, format/size, cache status, primary/cutout flags), `http`/`https`-only `WWW` URL sanitization, surname fallback (`surname → marriedName → formerName → Unknown Surname`), unified 7-state family relationship status (`divorced`, `separated`, `married`, `engaged`, `partners`, `contract`, `unknown`), and source backlinks.
  - `assets.ts` — Zero-dependency CSS (matching Stage 3 themes: `classic`, `modern`, `mono`) and hash-routed vanilla JS supporting `file://` and HTTP hosting:
    - **Overview (`#/`):** Clean generic title, search bar, clickable stat cards (*People*, *Families*, *Sources*, *Media*), year span, and surname chips.
    - **People Directory (`#/people`):** Instant full-text search with **name-first ranking** + **`Kun navn` (`Name only`)** checkbox, living/sex/surname/has-photo filters, and locale-aware sorting.
    - **Person Profiles (`#/person/<id>`):** Portrait avatar, **`Vis i tavle`** button, clickable mini-pedigree, timeline, notes, sanitized web links, citations, and deduplicated **Photos & Media** grid (MyHeritage `_CUTOUT Y` duplicates hidden while kept for avatars).
    - **Families (`#/families` & `#/family/<id>`):** Clean bottom-row relationship badges (*Gift*, *Skilt*, *Separeret*, *Forlovet*, *Partnere*, *Ægtepagt*), proper singular/plural child counts (`1 barn` / `4 børn`), events, notes, and family media.
    - **Sources (`#/sources`):** Searchable bibliography with backlinks to referencing people & families.
    - **Media Gallery (`#/media`) + Lightbox:** Inverted multi-person tags, album/person/status filters, **`Vis profiludklip`** (`Show profile cutouts`) toggle (off by default), `Cachet lokalt: X / Y` summary, and native viewers for images (`<img>`), PDFs (`<iframe>` + **PDF ↗**), video (`<video controls>`), audio (`<audio controls>`), and other documents (open/download link). Original signed CDN URLs are hidden from the reader UI.
    - **Dynamic Interactive Charts (`#/charts` & `#/charts/<type>/<id>`):** Live client-side SVG generators for **all 4 chart types** (`pedigree`, `fan`, `descendants`, `bowtie`) centered on **any person** via searchable picker, generation depth `2–8`, circular portraits, pan/zoom, click-to-profile, double-click to re-center, **Download SVG**, **Print / PDF**, and optional Stage 3 print poster links. Multi-partner descendants use **per-mother column alignment** (zero crossing child lines, straight vertical solid lines to children, dotted lines strictly on divorced/separated partner connectors).
  - `renderer.ts` — Emits `index.html`, `styles.css`, `data.js` (with `</script>` escaping), `charts.js`, `app.js`, standalone `charts/*.svg`, and optional `--copy-media` portability into `output/site/media/`.
- **Stage 3 Interactive Chart Hook** (`src/charts/fan.ts`):
  - Added `data-person-id` attributes on fan wedges and labels/center medallion (preserving existing `data-id` on `.person-card` in `src/charts/theme.ts`).
- **Localization** (`src/i18n.ts`): Added strongly-typed `site` strings for both `en` and `da` (`Generated by Genealogy Studio` / `Genereret af Genealogy Studio`).
- **CLI** (`src/site-cli.ts` / `npm.cmd run stage4`):
  - Non-destructive by default: writes populated `localFile` paths to `<inputDir>/model.cached.json` (pass `--write-model` to update the input `model.json` in place, or `--model-out <path>` for a custom location).
- **WWW Publish Packager** (`src/publish-cli.ts` / `npm.cmd run publish:site`):
  - Builds a completely standalone deployment folder in `output/publish/<name>/` ready to upload directly to a web host root (`copyMedia: true` always enabled, zero `../` escaping paths).
  - Runs an automated portability check (`escapingRefs`, `remoteUnCachedRefs`), reports total file count and size, and prints a privacy warning whenever `privacyMode === 'full'`.
  - Uses already-cached files from `output/media/` offline by default (pass `--download-media` to fetch any missing remote media before packaging).

## Usage Examples

```powershell
# Build English interactive website with media cache and Stage 3 charts
npm.cmd run stage4 -- --root I500001 --lang en --theme classic

# Build directly with node when --title contains "&" (avoids cmd.exe "^" escaping)
node dist/src/site-cli.js --input output/models/full/model.json --out output/site/full-da --lang da --skip-media --title "Person A & Person B"

# Download media only for a specific person and ancestors (3 generations), Danish site
npm.cmd run stage4 -- --person I500001 --scope ancestors --generations 3 --include-family-media --lang da

# Offline rebuild reusing already-cached media in output/media/ and copying into output/site/media/
npm.cmd run stage4 -- --skip-media --copy-media --root I500001 --lang en

# Build a standalone WWW publish package ready to upload directly to a web host root
npm.cmd run publish:site -- --input output/models/redact/model.json --out output/publish/family-site --root I500001 --lang da
```

## Verification

- IEEE 829 test suite `TS-STAGE4-MEDIA` ([test/media-cache.test.ts](../../test/media-cache.test.ts)) with 7 test cases (`TC-MEDIA-01` through `TC-MEDIA-07`) using a local loopback `node:http` mock server and synthetic fixtures.
- IEEE 829 test suite `TS-STAGE4-SITE` ([test/site.test.ts](../../test/site.test.ts)) with 8 test cases (`TC-SITE-01` through `TC-SITE-08`) using synthetic fixtures only.
- All **70/70 tests across 14 suites** pass via `npm.cmd run test`.
- Coverage snapshot (`node --test --experimental-test-coverage dist/test/*.test.js`): **94.24% lines**, **90.49% functions**, **78.66% branches** (`site/assets.ts`, `i18n.ts`, `model-utils.ts`, `book/html.ts`, `charts/pedigree.ts`, and `charts/print-wrapper.ts` at 100% lines).

## Known Limitations & Deferred Scope

1. **Separate server/client chart engines:** Stage 3 SVG posters (`src/charts/*.ts`) and Stage 4 live browser charts (`src/site/assets.ts`) maintain separate layout code to preserve zero runtime dependencies and no browser bundler.
2. **Free-text notes & shared media privacy:** Consistent with Stages 1–3, privacy filtering operates on structured records (`INDI`, `FAM`, `OBJE`). Free-text mentions of living relatives inside a deceased person's notes or a photo shared between deceased and living people are not auto-redacted.
3. **No parish/place map view yet:** Places are searchable in `#/people` and displayed in timelines/media; a dedicated Places index/map is deferred.
