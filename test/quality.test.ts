/**
 * ============================================================================
 * IEEE 829 Test Specification — Stage 1: Data Quality Checks & Report
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-STAGE1-QUALITY
 * 2. Test Items: `src/quality.ts` (`analyzeTreeQuality`), `src/report.ts` (`renderQualityReport`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify tree statistics, unlinked-person detection, range-aware date
 *    checks, duplicate candidate grouping, bilingual place normalization, and
 *    Markdown report truncation vs. `--full-report`.
 *
 * 4. Input / Preconditions:
 *    Uses `test/fixtures/synthetic.ts` and an inline bilingual place fixture.
 *
 * 5. Test Cases:
 *    - TC-QLT-01: Detects unlinked individuals, impossible dates (without
 *      partial-date false positives), duplicates, and place variations.
 *    - TC-QLT-02: Groups bilingual place variants (`Denmark`/`Danmark`,
 *      `Copenhagen`/`København`) and enforces 50-item truncation vs. `fullReport`.
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { applyPrivacyFilter } from '../src/privacy.js';
import { analyzeTreeQuality } from '../src/quality.js';
import { renderQualityReport } from '../src/report.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('TS-STAGE1-QUALITY: Data Quality Checks & Report', () => {
  it('TC-QLT-01: detects unlinked people, impossible dates, duplicates, and place variations', () => {
    const raw = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));
    const full = applyPrivacyFilter(raw, { mode: 'full', referenceYear: 2026 });
    const report = analyzeTreeQuality(full, 2026);

    assert.equal(report.unlinkedIndividuals.length, 2);
    assert.ok(report.dateIssues.some((d) => d.kind === 'death_before_birth' && d.recordId === 'I4'));
    assert.ok(report.dateIssues.some((d) => d.kind === 'child_after_parent_death' && d.recordId === 'I3'));
    assert.ok(!report.dateIssues.some((d) => d.kind === 'burial_before_death' && d.recordId === 'I5'));

    assert.equal(report.potentialDuplicates.length, 1);
    assert.equal(report.potentialDuplicates[0].individuals.length, 2);
    assert.equal(report.placeVariations.length, 1);

    const md = renderQualityReport(full, report);
    assert.ok(md.includes('Tree Statistics'));
    assert.ok(md.includes('death_before_birth'));
  });

  it('TC-QLT-02: groups bilingual place variants (Denmark/Danmark/DK, Copenhagen/København) and supports fullReport', () => {
    const bilingualGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME A /B/
1 BIRT
2 DATE 1850
2 PLAC Strynø, Sunds, Svendborg, Denmark
0 @I2@ INDI
1 NAME C /D/
1 BIRT
2 DATE 1852
2 PLAC Strynø, Sunds, Svendborg, Danmark
0 @I3@ INDI
1 NAME E /F/
1 BIRT
2 DATE 1854
2 PLAC Copenhagen
0 @I4@ INDI
1 NAME G /H/
1 BIRT
2 DATE 1856
2 PLAC København
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(bilingualGed)), {
      mode: 'full',
      referenceYear: 2026,
    });
    const report = analyzeTreeQuality(model, 2026);
    assert.equal(report.placeVariations.length, 2);

    // Build >50 unlinked individuals to verify truncation vs fullReport
    for (let i = 10; i < 70; i++) {
      model.individuals[`EXTRA_${i}`] = {
        id: `EXTRA_${i}`,
        xref: `@EXTRA_${i}@`,
        names: [{ full: `Person ${i}`, notes: [], sources: [] }],
        sex: 'U',
        events: [],
        attributes: [],
        familyIdsAsSpouse: [],
        familyIdsAsChild: [],
        mediaIds: [],
        noteIds: [],
        inlineNotes: [],
        sources: [],
        customFields: {},
        isLiving: false,
      };
    }

    const bigReport = analyzeTreeQuality(model, 2026);
    const truncatedMd = renderQualityReport(model, bigReport);
    assert.ok(truncatedMd.includes('...and 14 more.'));

    const fullMd = renderQualityReport(model, bigReport, { fullReport: true });
    assert.ok(!fullMd.includes('...and '));
    assert.ok(fullMd.includes('EXTRA_69'));
  });
});
