# Genealogy Studio

Turn a GEDCOM (`.ged`) family history export into presentable materials through a staged pipeline:

1. **Stage 1 — Core Parser, Data Model & Quality Report:** Parse `.ged` files into a normalized JSON model with a privacy filter for living individuals and a data health report.
2. **Stage 2 — Printable Family Book (HTML → PDF):** Generate chapters by branch or generation with readable biographies, source citations, and an index.
3. **Stage 3 — Visual Charts & Posters (SVG / PDF):** Export ancestor fan charts, descendant trees, and timelines for printing.
4. **Stage 4 — Interactive Family Website (Static Site):** Searchable profiles, tree navigation, timelines, and parish/place maps.
5. **Stage 5 — Slides & Branch Stories:** Curated presentations for family gatherings.

## Setup

Place your `.ged` file in `data/` (git-ignored by default so private family data is never committed).
