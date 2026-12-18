import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isDateStrictlyBefore, parseGedcomDate } from '../src/dates.js';

describe('GEDCOM Date Parser & Comparators', () => {
  it('parses exact, qualified, range, and calendar-escaped dates', () => {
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

  it('compares partial dates using range bounds without false positives', () => {
    const partialYear = parseGedcomDate('1925');
    const exactLater = parseGedcomDate('16 OCT 1925');
    assert.equal(isDateStrictlyBefore(partialYear, exactLater), false);

    const earlierYear = parseGedcomDate('1924');
    assert.equal(isDateStrictlyBefore(earlierYear, exactLater), true);
  });
});
