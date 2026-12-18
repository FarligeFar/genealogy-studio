import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { applyPrivacyFilter } from '../src/privacy.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('Privacy Filter', () => {
  it('applies full, redact, and exclude modes and prunes living-only media', () => {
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
