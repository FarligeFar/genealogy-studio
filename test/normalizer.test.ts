import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('GEDCOM Normalizer', () => {
  it('normalizes INDI, FAM, SOUR, OBJE, and NOTE records with Danish UTF-8 and custom tags', () => {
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

  it('preserves diverse European UTF-8 characters (German, French, Polish, Spanish)', () => {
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
});
