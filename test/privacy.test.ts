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
});
