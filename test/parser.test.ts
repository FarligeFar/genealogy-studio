/**
 * ============================================================================
 * IEEE 829 Test Specification — Stage 1: GEDCOM 5.5.1 Parser
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-STAGE1-PARSER
 * 2. Test Items: `src/parser.ts` (`parseGedcom`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify low-level GEDCOM AST parsing: UTF-8 BOM stripping, `HEAD`/`TRLR`
 *    handling, `CONT`/`CONC` line continuations, `@@` unescaping, and
 *    preservation of vendor custom `_` tags.
 *
 * 4. Input / Preconditions:
 *    Uses the synthetic GEDCOM fixture (`test/fixtures/synthetic.ts`) only.
 *
 * 5. Test Cases:
 *    - TC-PAR-01: Strips UTF-8 BOM and parses `HEAD` and `TRLR` root records.
 *    - TC-PAR-02: Resolves `CONT`/`CONC` continuations, unescapes `@@` in
 *      emails, and preserves custom `_MARNM` tags.
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseGedcom } from '../src/parser.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('TS-STAGE1-PARSER: GEDCOM 5.5.1 Parser', () => {
  it('TC-PAR-01: strips UTF-8 BOM and parses HEAD/TRLR', () => {
    const ast = parseGedcom(SYNTHETIC_GEDCOM);
    assert.ok(ast.find((n) => n.tag === 'HEAD'));
    assert.ok(ast.find((n) => n.tag === 'TRLR'));
  });

  it('TC-PAR-02: resolves CONT/CONC continuations, @@ unescaping, and custom _ tags', () => {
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
