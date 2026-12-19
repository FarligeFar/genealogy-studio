/**
 * ============================================================================
 * IEEE 829 Test Specification — Stage 1: Privacy Filter
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-STAGE1-PRIVACY
 * 2. Test Items: `src/privacy.ts` (`applyPrivacyFilter`, `evaluateLivingStatus`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify living-person detection and enforcement of `full`, `redact`, and
 *    `exclude` privacy modes, including family link preservation in `redact`,
 *    removal in `exclude`, and pruning of living-only media records.
 *
 * 4. Input / Preconditions:
 *    Uses `test/fixtures/synthetic.ts` with `referenceYear: 2026`.
 *
 * 5. Test Cases:
 *    - TC-PRV-01: Applies `full`, `redact`, and `exclude` modes accurately and
 *      prunes living-only media in `redact` and `exclude` modes.
 *    - TC-PRV-02: Infers deceased status for historical ancestors without own
 *      birth/death dates via family links (child/spouse/event dates) while
 *      still redacting modern individuals.
 *    - TC-PRV-03: Infers deceased status for parents of an undated deceased
 *      child from the child's spouse-family marriage or grandchild birth year.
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
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('TS-STAGE1-PRIVACY: Privacy Filter', () => {
  it('TC-PRV-01: applies full, redact, and exclude modes and prunes living-only media', () => {
    const raw = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));

    const full = applyPrivacyFilter(raw, { mode: 'full', referenceYear: 2026 });
    assert.equal(full.individuals['I3'].isLiving, true);
    assert.equal(full.individuals['I3'].names[0].full, 'Freja Lindbæk');
    assert.equal(full.individuals['I1'].isLiving, false);
    assert.equal(Object.keys(full.media).length, 2);

    const redact = applyPrivacyFilter(raw, { mode: 'redact', referenceYear: 2026 });
    assert.equal(redact.individuals['I3'].isLiving, true);
    assert.equal(redact.individuals['I3'].names[0].full, 'Living');
    assert.equal(redact.individuals['I3'].birth, undefined);
    assert.deepEqual(redact.families['F1'].childrenIds, ['I3']);
    assert.equal(Object.keys(redact.media).length, 1);

    const exclude = applyPrivacyFilter(raw, { mode: 'exclude', referenceYear: 2026 });
    assert.equal(exclude.individuals['I3'], undefined);
    assert.deepEqual(exclude.families['F1'].childrenIds, []);
    assert.equal(Object.keys(exclude.media).length, 1);
  });

  it('TC-PRV-02: infers historical ancestors without own dates as deceased', () => {
    const histGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME OldFather /UnknownDates/
1 FAMS @F1@
0 @I2@ INDI
1 NAME OldChild /Born1712/
1 BIRT
2 DATE 1712
1 FAMC @F1@
0 @I3@ INDI
1 NAME OldSpouse /UnknownDates/
1 FAMS @F2@
0 @I4@ INDI
1 NAME Born1688 /Person/
1 BIRT
2 DATE 1688
1 FAMS @F2@
0 @I5@ INDI
1 NAME ModernUnknown /Person/
0 @F1@ FAM
1 HUSB @I1@
1 CHIL @I2@
0 @F2@ FAM
1 HUSB @I4@
1 WIFE @I3@
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(histGed)), {
      mode: 'redact',
      referenceYear: 2026,
    });
    assert.equal(model.individuals['I1'].isLiving, false);
    assert.equal(model.individuals['I1'].names[0].full, 'OldFather UnknownDates');
    assert.equal(model.individuals['I3'].isLiving, false);
    assert.equal(model.individuals['I3'].names[0].full, 'OldSpouse UnknownDates');
    assert.equal(model.individuals['I5'].isLiving, true);
    assert.equal(model.individuals['I5'].names[0].full, 'Living');
  });

  it('TC-PRV-03: infers parents of undated deceased child from child spouse-family marriage/grandchild', () => {
    const ged = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME OldParent /Beck/
1 FAMS @F1@
0 @I2@ INDI
1 NAME UndatedChild /Beck/
1 DEAT
1 FAMC @F1@
1 FAMS @F2@
0 @I3@ INDI
1 NAME GrandChild /Hartmeier/
1 BIRT
2 DATE 1789
1 FAMC @F2@
0 @F1@ FAM
1 HUSB @I1@
1 CHIL @I2@
0 @F2@ FAM
1 WIFE @I2@
1 MARR
2 DATE 28 SEP 1787
1 CHIL @I3@
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(ged)), {
      mode: 'redact',
      referenceYear: 2026,
    });
    assert.equal(model.individuals['I1'].isLiving, false);
    assert.equal(model.individuals['I1'].names[0].full, 'OldParent Beck');
  });
});
