/**
 * ============================================================================
 * IEEE 829 Test Specification — Stage 1: GEDCOM Date Parser & Comparators
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-STAGE1-DATES
 * 2. Test Items: `src/dates.ts` (`parseGedcomDate`, `isDateStrictlyBefore`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify structured parsing of GEDCOM 5.5.1 dates (exact, qualified,
 *    ranges, periods, calendar escapes) and range-aware chronological
 *    comparison for partial dates.
 *
 * 4. Input / Preconditions:
 *    Synthetic GEDCOM date strings in memory.
 *
 * 5. Test Cases:
 *    - TC-DAT-01: Parses exact, `ABT`, `BET ... AND ...`, `FROM ... TO ...`,
 *      and `@#DJULIAN@` calendar-escaped dates.
 *    - TC-DAT-02: Compares partial dates using range bounds so `1925` is not
 *      flagged as strictly before `16 OCT 1925`, while `1924` is.
 *    - TC-DAT-03: Parses nested qualifiers inside `FROM ... TO ...` and
 *      `BET ... AND ...` (e.g., `FROM AFT 1954 TO ABT 1967`).
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isDateStrictlyBefore, parseGedcomDate } from '../src/dates.js';

describe('TS-STAGE1-DATES: GEDCOM Date Parser & Comparators', () => {
  it('TC-DAT-01: parses exact, qualified, range, and calendar-escaped dates', () => {
    assert.deepEqual(parseGedcomDate('26 DEC 1977'), {
      raw: '26 DEC 1977',
      kind: 'exact',
      calendar: 'GREGORIAN',
      day: 26,
      month: 12,
      year: 1977,
    });

    const abt = parseGedcomDate('ABT 1955');
    assert.equal(abt.kind, 'about');
    assert.equal(abt.year, 1955);

    const bet = parseGedcomDate('BET 1882 AND 1884');
    assert.equal(bet.kind, 'between');
    assert.equal(bet.year, 1882);
    assert.equal(bet.endYear, 1884);

    const fromTo = parseGedcomDate('FROM 1998 TO NOV 2001');
    assert.equal(fromTo.kind, 'from_to');
    assert.equal(fromTo.year, 1998);
    assert.equal(fromTo.endMonth, 11);
    assert.equal(fromTo.endYear, 2001);

    const julian = parseGedcomDate('@#DJULIAN@ 15 MAR 1720');
    assert.equal(julian.calendar, 'JULIAN');
    assert.equal(julian.year, 1720);
    assert.equal(julian.month, 3);
    assert.equal(julian.day, 15);
  });

  it('TC-DAT-02: compares partial dates using range bounds without false positives', () => {
    const partialYear = parseGedcomDate('1925');
    const exactLater = parseGedcomDate('16 OCT 1925');
    assert.equal(isDateStrictlyBefore(partialYear, exactLater), false);

    const earlierYear = parseGedcomDate('1924');
    assert.equal(isDateStrictlyBefore(earlierYear, exactLater), true);
  });

  it('TC-DAT-03: parses nested qualifiers inside FROM ... TO ... and BET ... AND ...', () => {
    const p1 = parseGedcomDate('FROM AFT 1954 TO ABT 1967');
    assert.equal(p1.kind, 'from_to');
    assert.equal(p1.year, 1954);
    assert.equal(p1.startQualifier, 'after');
    assert.equal(p1.endYear, 1967);
    assert.equal(p1.endQualifier, 'about');

    const p2 = parseGedcomDate('FROM BEF 1914 TO AFT 1925');
    assert.equal(p2.kind, 'from_to');
    assert.equal(p2.year, 1914);
    assert.equal(p2.startQualifier, 'before');
    assert.equal(p2.endYear, 1925);
    assert.equal(p2.endQualifier, 'after');
  });
});
