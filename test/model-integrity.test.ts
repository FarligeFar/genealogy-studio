import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { applyPrivacyFilter } from '../src/privacy.js';
import { PrivacyMode } from '../src/types.js';
import { validateModelIntegrity } from '../src/validator.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('Data Model Integrity', () => {
  it('passes referential integrity and privacy invariants for all privacy modes', () => {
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

  it('detects broken family references and unredacted living records', () => {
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
