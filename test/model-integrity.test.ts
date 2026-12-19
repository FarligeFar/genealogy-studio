/**
 * ============================================================================
 * IEEE 829 Test Specification — Cross-Stage: Data Model Integrity
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-MODEL-INTEGRITY
 * 2. Test Items: `src/validator.ts` (`validateModelIntegrity`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify structural, referential, and privacy invariants of
 *    `FamilyTreeModel` before consumption by downstream stages (Stages 2–5).
 *
 * 4. Input / Preconditions:
 *    Uses `test/fixtures/synthetic.ts` across `full`, `redact`, and `exclude`
 *    modes, plus an intentionally corrupted model for negative testing.
 *
 * 5. Test Cases:
 *    - TC-INT-01: Valid normalized & filtered models pass integrity checks
 *      with 0 errors across all three privacy modes.
 *    - TC-INT-02: Broken family child references and unredacted living names in
 *      `redact` mode are detected and reported as validation errors.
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
import { PrivacyMode } from '../src/types.js';
import { validateModelIntegrity } from '../src/validator.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('TS-MODEL-INTEGRITY: Data Model Integrity', () => {
  it('TC-INT-01: passes referential integrity and privacy invariants for all privacy modes', () => {
    const raw = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));
    const modes: PrivacyMode[] = ['full', 'redact', 'exclude'];

    for (const mode of modes) {
      const model = applyPrivacyFilter(raw, { mode, referenceYear: 2026 });
      const result = validateModelIntegrity(model);
      assert.equal(
        result.valid,
        true,
        `Expected valid model for mode=${mode}, got errors: ${result.errors.join('; ')}`
      );
      assert.equal(result.errors.length, 0);
    }
  });

  it('TC-INT-02: detects broken family references and unredacted living records', () => {
    const raw = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));
    const model = applyPrivacyFilter(raw, { mode: 'redact', referenceYear: 2026 });

    // Inject broken reference and privacy leak
    model.families['F1'].childrenIds.push('MISSING_ID');
    model.individuals['I3'].names[0].full = 'Leaked Name';

    const result = validateModelIntegrity(model);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('MISSING_ID')));
    assert.ok(result.errors.some((e) => e.includes('redact mode')));
  });
});
