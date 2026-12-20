/**
 * ============================================================================
 * IEEE 829 Test Specification — Shared: Model & Display Utilities
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-SHARED-MODEL-UTILS
 * 2. Test Items:
 *    - `src/model-utils.ts` (`formatLocalTimestamp`, `getDisplayName`,
 *      `isFamilyDivorced`, `getPrimaryPortrait`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify the shared, stage-agnostic helpers extracted for Stages 2–5
 *    (Books, Charts, Interactive Website, Slide Decks) behave identically
 *    across locales, privacy modes, family divorce states, and Stage 4-ready
 *    local/remote portrait resolution.
 *
 * 4. Input / Preconditions:
 *    Uses synthetic in-memory records only; no real family data from `data/`.
 *
 * 5. Test Cases:
 *    - TC-MU-01: `formatLocalTimestamp()` zero-pads local date/time components.
 *    - TC-MU-02: `getDisplayName()` localizes empty names (`Unknown`/`Ukendt`)
 *      and redacted living placeholders (`Living`/`Nulevende`).
 *    - TC-MU-03: `isFamilyDivorced()` detects `DIV`, `MYHERITAGE:REL_DIVORCED`,
 *      and `MYHERITAGE:REL_SEPARATED` while ignoring normal marriages.
 *    - TC-MU-04: `getPrimaryPortrait()` prefers `_PRIM` photos, prefers
 *      `localFile` over remote `file`, skips non-image media, and returns
 *      `undefined` when `mediaIds` is empty/pruned.
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getLocale } from '../src/i18n.js';
import {
  formatLocalTimestamp,
  getDisplayName,
  getEffectiveSurname,
  getPrimaryPortrait,
  isFamilyDivorced,
  resolveFamilyRelationshipStatus,
} from '../src/model-utils.js';
import { Family, FamilyTreeModel, Individual } from '../src/types.js';

function makeInd(overrides: Partial<Individual> = {}): Individual {
  return {
    id: 'I1',
    xref: '@I1@',
    names: [{ full: 'Test Person', notes: [], sources: [] }],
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
    ...overrides,
  };
}

function makeFam(events: Family['events']): Family {
  return {
    id: 'F1',
    xref: '@F1@',
    husbandId: 'I1',
    wifeId: 'I2',
    childrenIds: [],
    events,
    mediaIds: [],
    noteIds: [],
    inlineNotes: [],
    sources: [],
    customFields: {},
  };
}

describe('TS-SHARED-MODEL-UTILS: Shared Model & Display Utilities', () => {
  it('TC-MU-01: formats local timestamps with zero-padding', () => {
    const d = new Date(2026, 0, 5, 9, 4);
    assert.equal(formatLocalTimestamp(d), '2026-01-05 09:04');
  });

  it('TC-MU-02: resolves localized display names for blank and living records', () => {
    const en = getLocale('en');
    const da = getLocale('da');

    assert.equal(getDisplayName(makeInd({ names: [] }), en), 'Unknown');
    assert.equal(getDisplayName(makeInd({ names: [] }), da), 'Ukendt');
    assert.equal(
      getDisplayName(makeInd({ names: [{ full: '   ', notes: [], sources: [] }] }), da),
      'Ukendt'
    );
    assert.equal(
      getDisplayName(makeInd({ isLiving: true, names: [{ full: 'Living', notes: [], sources: [] }] }), da),
      'Nulevende'
    );
    assert.equal(
      getDisplayName(makeInd({ isLiving: false, names: [{ full: 'Living', notes: [], sources: [] }] }), da),
      'Living'
    );
  });

  it('TC-MU-03: detects divorced and separated family events', () => {
    assert.equal(isFamilyDivorced(undefined), false);
    assert.equal(
      isFamilyDivorced(makeFam([{ tag: 'MARR', notes: [], sources: [], mediaIds: [] }])),
      false
    );
    assert.equal(
      isFamilyDivorced(makeFam([{ tag: 'DIV', notes: [], sources: [], mediaIds: [] }])),
      true
    );
    assert.equal(
      isFamilyDivorced(
        makeFam([{ tag: 'EVEN', type: 'MYHERITAGE:REL_DIVORCED', notes: [], sources: [], mediaIds: [] }])
      ),
      true
    );
    assert.equal(
      isFamilyDivorced(
        makeFam([{ tag: 'EVEN', type: 'MYHERITAGE:REL_SEPARATED', notes: [], sources: [], mediaIds: [] }])
      ),
      true
    );
  });

  it('TC-MU-04: resolves Stage 4-ready primary portraits and ignores non-images', () => {
    const model: FamilyTreeModel = {
      meta: { privacyMode: 'full', customFields: {} },
      individuals: {},
      families: {},
      sources: {},
      notes: {},
      media: {
        M_PDF: {
          id: 'M_PDF',
          file: 'https://example.com/doc.pdf',
          form: 'pdf',
          notes: [],
          customFields: {},
        },
        M_FALLBACK: {
          id: 'M_FALLBACK',
          file: 'https://example.com/fallback.jpg',
          form: 'jpg',
          notes: [],
          customFields: {},
        },
        M_PRIMARY: {
          id: 'M_PRIMARY',
          file: 'https://example.com/expired.jpg',
          localFile: '../media/primary.jpg',
          form: 'jpg',
          isPrimary: true,
          title: 'Portrait',
          notes: [],
          customFields: {},
        },
      },
    };

    assert.equal(getPrimaryPortrait(makeInd({ mediaIds: [] }), model), undefined);
    assert.equal(getPrimaryPortrait(makeInd({ mediaIds: ['M_PDF'] }), model), undefined);

    const resolved = getPrimaryPortrait(
      makeInd({ mediaIds: ['M_PDF', 'M_FALLBACK', 'M_PRIMARY'] }),
      model
    );
    assert.deepEqual(resolved, {
      id: 'M_PRIMARY',
      src: '../media/primary.jpg',
      isLocal: true,
      title: 'Portrait',
    });

    const fallback = getPrimaryPortrait(makeInd({ mediaIds: ['M_FALLBACK'] }), model);
    assert.deepEqual(fallback, {
      id: 'M_FALLBACK',
      src: 'https://example.com/fallback.jpg',
      isLocal: false,
    });
  });

  it('TC-MU-05: classifies all 7 family relationship statuses including Danish Separation and Trolovelse', () => {
    assert.equal(resolveFamilyRelationshipStatus(undefined), 'unknown');
    assert.equal(resolveFamilyRelationshipStatus(makeFam([])), 'unknown');
    assert.equal(
      resolveFamilyRelationshipStatus(makeFam([{ tag: 'MARC', notes: [], sources: [], mediaIds: [] }])),
      'contract'
    );
    assert.equal(
      resolveFamilyRelationshipStatus(
        makeFam([{ tag: 'EVEN', type: 'MYHERITAGE:REL_PARTNERS', notes: [], sources: [], mediaIds: [] }])
      ),
      'partners'
    );
    assert.equal(
      resolveFamilyRelationshipStatus(
        makeFam([{ tag: 'EVEN', type: 'Trolovelse', notes: [], sources: [], mediaIds: [] }])
      ),
      'engaged'
    );
    assert.equal(
      resolveFamilyRelationshipStatus(makeFam([{ tag: 'MARR', notes: [], sources: [], mediaIds: [] }])),
      'married'
    );
    assert.equal(
      resolveFamilyRelationshipStatus(
        makeFam([{ tag: 'EVEN', type: 'Separation', notes: [], sources: [], mediaIds: [] }])
      ),
      'separated'
    );
    assert.equal(
      isFamilyDivorced(
        makeFam([{ tag: 'EVEN', type: 'Separation', notes: [], sources: [], mediaIds: [] }])
      ),
      true
    );
    assert.equal(
      resolveFamilyRelationshipStatus(
        makeFam([
          { tag: 'MARR', notes: [], sources: [], mediaIds: [] },
          { tag: 'DIV', notes: [], sources: [], mediaIds: [] },
        ])
      ),
      'divorced'
    );
  });

  it('TC-MU-06: resolves effective surname precedence and redacted living label', () => {
    const da = getLocale('da');
    const en = getLocale('en');

    assert.equal(
      getEffectiveSurname(makeInd({ names: [{ full: 'A B', surname: 'Maiden', marriedName: 'Married', notes: [], sources: [] }] }), da),
      'Maiden'
    );
    assert.equal(
      getEffectiveSurname(makeInd({ names: [{ full: 'Else Eline', marriedName: 'Madsen', notes: [], sources: [] }] }), da),
      'Madsen'
    );
    assert.equal(
      getEffectiveSurname(makeInd({ names: [{ full: 'Klara', formerName: 'Olsen', notes: [], sources: [] }] }), da),
      'Olsen'
    );
    assert.equal(
      getEffectiveSurname(makeInd({ names: [{ full: 'Only', notes: [], sources: [] }] }), en),
      'Unknown Surname'
    );
    assert.equal(
      getEffectiveSurname(makeInd({ isLiving: true, names: [{ full: 'Living', notes: [], sources: [] }] }), da),
      'Nulevende personer'
    );
  });
});
