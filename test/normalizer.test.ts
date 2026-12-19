/**
 * ============================================================================
 * IEEE 829 Test Specification — Stage 1: GEDCOM Normalizer
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-STAGE1-NORMALIZER
 * 2. Test Items: `src/normalizer.ts` (`normalizeGedcom`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify normalization of raw GEDCOM AST nodes into `FamilyTreeModel`
 *    (`INDI`, `FAM`, `SOUR`, `OBJE`, `NOTE`), including inline media/notes,
 *    vendor custom fields, and diverse European UTF-8 characters.
 *
 * 4. Input / Preconditions:
 *    Uses `test/fixtures/synthetic.ts` and an inline European UTF-8 fixture.
 *
 * 5. Test Cases:
 *    - TC-NRM-01: Normalizes `INDI`, `FAM`, `SOUR`, `OBJE`, and `NOTE` records
 *      with Danish UTF-8 characters and custom tags.
 *    - TC-NRM-02: Preserves German, French, Polish, and Spanish UTF-8
 *      characters in names and places verbatim.
 *    - TC-NRM-03: Extracts `ADDR` sub-fields, `AGE`, `CAUS`, `PHON`, and `WWW`
 *      from events/attributes.
 *    - TC-NRM-04: Preserves Cyrillic UTF-8 characters verbatim.
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('TS-STAGE1-NORMALIZER: GEDCOM Normalizer', () => {
  it('TC-NRM-01: normalizes INDI, FAM, SOUR, OBJE, and NOTE records with Danish UTF-8 and custom tags', () => {
    const model = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));
    assert.equal(Object.keys(model.individuals).length, 5);
    assert.equal(Object.keys(model.families).length, 1);
    assert.equal(Object.keys(model.sources).length, 1);
    assert.equal(Object.keys(model.media).length, 2);
    assert.equal(Object.keys(model.notes).length, 1);

    const i1 = model.individuals['I1'];
    assert.equal(i1.names[0].full, 'Søren Lindbæk');
    assert.equal(i1.birth?.place, 'Rødovre, København');
    assert.equal(i1.mediaIds.length, 1);
    const media = model.media[i1.mediaIds[0]];
    assert.equal(media.isPrimary, true);
    assert.equal(media.album, 'Gamle Billeder');

    const i2 = model.individuals['I2'];
    assert.equal(i2.names[0].marriedName, 'Lindbæk');
  });

  it('TC-NRM-02: preserves diverse European UTF-8 characters (German, French, Polish, Spanish)', () => {
    const euroGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I10@ INDI
1 NAME René-François /Müller-García/
1 BIRT
2 PLAC Łódź, Straße der Einheit, Zürich
0 TRLR`;

    const model = normalizeGedcom(parseGedcom(euroGed));
    const ind = model.individuals['I10'];
    assert.equal(ind.names[0].full, 'René-François Müller-García');
    assert.equal(ind.names[0].given, 'René-François');
    assert.equal(ind.names[0].surname, 'Müller-García');
    assert.equal(ind.birth?.place, 'Łódź, Straße der Einheit, Zürich');
  });

  it('TC-NRM-03: extracts ADDR sub-fields, AGE, CAUS, PHON, and WWW from events/attributes', () => {
    const resiGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I11@ INDI
1 NAME Jens /Hansen/
1 RESI
2 DATE FROM 1954 TO 1967
2 AGE 32
2 PHON +45 12345678
2 WWW Facebook%3A+https%3A%2F%2Fwww.facebook.com%2Fprofile.php%3Fid%3D123
2 ADDR
3 ADR1 Hovedgaden 12
3 CITY Rødovre
3 CTRY Denmark
1 DEAT
2 DATE 1990
2 CAUS Pneumonia
0 TRLR`;

    const model = normalizeGedcom(parseGedcom(resiGed));
    const resi = model.individuals['I11'].attributes[0];
    assert.equal(resi.tag, 'RESI');
    assert.equal(resi.address, 'Hovedgaden 12, Rødovre, Denmark');
    assert.equal(resi.age, '32');
    assert.equal(resi.phone, '+45 12345678');
    assert.equal(resi.website, 'Facebook: https://www.facebook.com/profile.php?id=123');
    assert.equal(model.individuals['I11'].death?.cause, 'Pneumonia');
  });

  it('TC-NRM-04: preserves Cyrillic UTF-8 characters verbatim', () => {
    const cyrillicGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I12@ INDI
1 NAME Василий /Герасимов/
1 BIRT
2 PLAC Київ, Україна
0 TRLR`;

    const model = normalizeGedcom(parseGedcom(cyrillicGed));
    const ind = model.individuals['I12'];
    assert.equal(ind.names[0].full, 'Василий Герасимов');
    assert.equal(ind.names[0].given, 'Василий');
    assert.equal(ind.names[0].surname, 'Герасимов');
    assert.equal(ind.birth?.place, 'Київ, Україна');
  });
});
