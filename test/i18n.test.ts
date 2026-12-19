/**
 * ============================================================================
 * IEEE 829 Test Specification — Shared: Localization (i18n)
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-SHARED-I18N
 * 2. Test Items:
 *    - `src/i18n.ts` (`parseLocale`, `getLocale`)
 *    - Localized Stage 2 outputs (`planBook`, `formatDateForBook`, `buildPersonBiography`, `renderBookHtml`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify that the shared localization layer supports English (`en`) and
 *    Danish (`da`) output bundles, validates `--lang`, and translates dates,
 *    event labels, relationship codes, chapter titles, and HTML UI chrome.
 *
 * 4. Input / Preconditions:
 *    Uses `test/fixtures/synthetic.ts` and synthetic GEDCOM date values.
 *
 * 5. Test Cases:
 *    - TC-I18N-01: `parseLocale` accepts `en`/`da` case-insensitively, defaults
 *      to `en`, and throws on unsupported locales.
 *    - TC-I18N-02: Danish date formatting uses Danish month abbreviations and
 *      qualifiers (`ca.`, `mellem ... og ...`, `fra ... til ...`, `før`, `efter`).
 *    - TC-I18N-03: Danish family book renders `<html lang="da">` with Danish
 *      chapter titles, card headings (`Forældre`, `Ægteskab / Forhold`, `Børn`),
 *      bibliography, index, and event labels (`Født`, `Død`).
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildPersonBiography, formatDateForBook } from '../src/book/biography.js';
import { renderBookHtml } from '../src/book/html.js';
import { planBook } from '../src/book/planner.js';
import { parseGedcomDate } from '../src/dates.js';
import { getLocale, parseLocale } from '../src/i18n.js';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { applyPrivacyFilter } from '../src/privacy.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('TS-SHARED-I18N: Shared Localization (en / da)', () => {
  it('TC-I18N-01: validates and resolves locale codes', () => {
    assert.equal(parseLocale(undefined), 'en');
    assert.equal(parseLocale('DA'), 'da');
    assert.equal(parseLocale('en'), 'en');
    assert.throws(() => parseLocale('fr'), /Unsupported locale/);
  });

  it('TC-I18N-02: formats GEDCOM dates in Danish', () => {
    const da = getLocale('da');
    assert.equal(formatDateForBook(parseGedcomDate('10 MAY 1880'), da), '10 maj 1880');
    assert.equal(formatDateForBook(parseGedcomDate('ABT 1955'), da), 'ca. 1955');
    assert.equal(
      formatDateForBook(parseGedcomDate('BET 1882 AND 1884'), da),
      'mellem 1882 og 1884'
    );
    assert.equal(
      formatDateForBook(parseGedcomDate('FROM 1998 TO NOV 2001'), da),
      'fra 1998 til nov. 2001'
    );
    assert.equal(formatDateForBook(parseGedcomDate('BEF 1900'), da), 'før 1900');
  });

  it('TC-I18N-03: renders Stage 2 family book completely in Danish', () => {
    const raw = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));
    const model = applyPrivacyFilter(raw, { mode: 'full', referenceYear: 2026 });
    const plan = planBook(model, { mode: 'ancestors', lang: 'da', rootId: 'I3' });

    assert.equal(plan.title, 'Aner til Freja Lindbæk');
    assert.equal(plan.chapters[0].title, 'Generation 1 — Startperson');
    assert.equal(plan.chapters[1].title, 'Generation 2 — Forældre');

    const bio = buildPersonBiography(model.individuals['I1'], model, plan.sourceNumberById, getLocale('da'));
    assert.ok(bio.facts.some((f) => f.label === 'Født'));
    assert.ok(bio.facts.some((f) => f.label === 'Død'));

    const html = renderBookHtml(model, plan);
    assert.ok(html.includes('<html lang="da">'));
    assert.ok(html.includes('Udskriv / Gem som PDF'));
    assert.ok(html.includes('Indholdsfortegnelse'));
    assert.ok(html.includes('Kilder og bibliografi'));
    assert.ok(html.includes('Navneregister'));
    assert.ok(html.includes('<strong>Forældre:</strong>'));
    assert.ok(html.includes('<strong>Ægteskab:</strong>'));
    assert.ok(html.includes('<strong>Børn:</strong>'));
  });
});
