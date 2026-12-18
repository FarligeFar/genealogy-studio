import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseGedcom } from '../src/parser.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('GEDCOM 5.5.1 Parser', () => {
  it('strips UTF-8 BOM and parses HEAD/TRLR', () => {
    const ast = parseGedcom(SYNTHETIC_GEDCOM);
    assert.ok(ast.find((n) => n.tag === 'HEAD'));
    assert.ok(ast.find((n) => n.tag === 'TRLR'));
  });

  it('resolves CONT/CONC continuations, @@ unescaping, and MyHeritage _ tags', () => {
    const ast = parseGedcom(SYNTHETIC_GEDCOM);

    const i1 = ast.find((n) => n.xref === '@I1@');
    const note = i1?.children.find((c) => c.tag === 'NOTE');
    assert.equal(note?.value, 'Første linje af note\nAnden linje fortsat');

    const i3 = ast.find((n) => n.xref === '@I3@');
    const resi = i3?.children.find((c) => c.tag === 'RESI');
    const email = resi?.children.find((c) => c.tag === 'EMAIL');
    assert.equal(email?.value, 'freja@example.dk');

    const i2 = ast.find((n) => n.xref === '@I2@');
    const nameNode = i2?.children.find((c) => c.tag === 'NAME');
    assert.equal(nameNode?.children.find((c) => c.tag === '_MARNM')?.value, 'Lindbæk');
  });
});
