/**
 * ============================================================================
 * IEEE 829 Test Specification — Stage 2: Printable Family Book
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-STAGE2-BOOK
 * 2. Test Items:
 *    - `src/book/planner.ts` (`planBook`)
 *    - `src/book/biography.ts` (`buildPersonBiography`, `formatDateForBook`)
 *    - `src/book/html.ts` (`renderBookHtml`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify that a validated `FamilyTreeModel` is planned into chapters,
 *    formatted into readable biographies with numbered source citations, and
 *    rendered into self-contained, print-ready UTF-8 HTML without leaking
 *    redacted living details.
 *
 * 4. Input / Preconditions:
 *    - Uses the synthetic GEDCOM fixture (`test/fixtures/synthetic.ts`) only;
 *      no real family data from `data/` is read.
 *    - Input model is normalized and filtered via `applyPrivacyFilter`.
 *
 * 5. Test Cases:
 *    - TC-BOOK-01: Ancestor book planning produces Ahnentafel-numbered chapters
 *      in ascending generation order, prevents cycles, and numbers cited sources.
 *    - TC-BOOK-02: Descendant and full-tree (`all`) modes group people
 *      correctly, keep redacted `"Living"` individuals out of the Name Index,
 *      and preserve family structure.
 *    - TC-BOOK-03: Date formatting, biography assembly (portraits, notes,
 *      citations), and HTML rendering produce valid UTF-8 HTML with `@page`
 *      print CSS and a `window.print()` trigger.
 *    - TC-BOOK-04: Embedded HTML tags (`<p>`, `<br />`) and HTML entities
 *      (`&oslash;`, `&aring;`, `&aelig;`) in `NOTE` fields are decoded cleanly.
 *    - TC-BOOK-05: Life events and attributes are sorted in chronological order
 *      and formatted as `date, age - event details - location`.
 *    - TC-BOOK-06: Person cards place the family section (Parents, Marriage /
 *      Union, Children) before the chronological events list.
 *    - TC-BOOK-07: Family `EVEN` types such as `MYHERITAGE:REL_UNKNOWN` and
 *      `Trolovelse` are promoted to readable labels without raw vendor codes.
 *    - TC-BOOK-08: Parents section is always rendered, showing localized
 *      `Unknown` / `Ukendt` when a parent is missing.
 *    - TC-BOOK-09: Empty vital events render localized `date unknown` /
 *      `dato ukendt` (never raw `DEAT`), vendor `EVEN` codes such as
 *      `MYHERITAGE:BABY_NAMING` / `MYHERITAGE:LINEAGE` are mapped, trailing
 *      colons on custom `EVEN` types are stripped, and nested date qualifiers
 *      format cleanly in Danish.
 *    - TC-BOOK-10: Dual `FAMC` records receive unique `#Na` / `#Nb` Ahnentafel
 *      branch labels propagated to ancestors with an explanatory chapter note,
 *      while technical metadata resides in the Colophon section.
 *    - TC-BOOK-11: Skips empty stray `FAM` records, renders `Forhold: Ukendt`
 *      for real unknown-partner families, localizes `AGE About`, filters
 *      MyHeritage noise notes, translates Danish `EVEN.TYPE` labels, sets
 *      dynamic `relationshipLabel` for `DIV`/`ENGA`/`REL_PARTNERS`, and
 *      deduplicates empty `MYHERITAGE:REL_*` lines.
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildPersonBiography, cleanNoteText, formatDateForBook } from '../src/book/biography.js';
import { renderBookHtml } from '../src/book/html.js';
import { planBook } from '../src/book/planner.js';
import { parseGedcomDate } from '../src/dates.js';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { applyPrivacyFilter } from '../src/privacy.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

describe('TS-STAGE2-BOOK: Printable Family Book (Planner, Biography & HTML)', () => {
  it('TC-BOOK-01: plans ancestor chapters with Ahnentafel numbering and numbered sources', () => {
    const raw = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));
    const model = applyPrivacyFilter(raw, { mode: 'full', referenceYear: 2026 });

    const plan = planBook(model, { mode: 'ancestors', rootId: 'I3' });
    assert.equal(plan.mode, 'ancestors');
    assert.equal(plan.chapters.length, 2);
    assert.equal(plan.chapters[0].entries[0].individual.id, 'I3');
    assert.equal(plan.chapters[0].entries[0].ahnentafel, 1);
    assert.deepEqual(
      plan.chapters[1].entries.map((e) => [e.individual.id, e.ahnentafel]),
      [
        ['I1', 2],
        ['I2', 3],
      ]
    );
    assert.equal(plan.sources.length, 1);
    assert.equal(plan.sources[0].id, 'S1');
  });

  it('TC-BOOK-02: plans descendant and full-tree modes while excluding "Living" from the Name Index', () => {
    const raw = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));
    const model = applyPrivacyFilter(raw, { mode: 'redact', referenceYear: 2026 });

    const descPlan = planBook(model, { mode: 'descendants', rootId: 'I1' });
    assert.equal(descPlan.chapters.length, 2);
    assert.equal(descPlan.chapters[0].entries[0].individual.id, 'I1');
    assert.equal(descPlan.chapters[1].entries[0].individual.id, 'I3');
    assert.equal(descPlan.chapters[1].entries[0].individual.names[0].full, 'Living');

    const allPlan = planBook(model, { mode: 'all' });
    assert.equal(allPlan.totalPeople, 5);
    assert.ok(allPlan.chapters.some((c) => c.title === 'Living Individuals'));
    assert.ok(allPlan.index.every((entry) => entry.name !== 'Living'));
  });

  it('TC-BOOK-03: formats dates, builds biographies, and renders self-contained print-ready HTML', () => {
    assert.equal(formatDateForBook(parseGedcomDate('ABT 1955')), 'abt. 1955');
    assert.equal(formatDateForBook(parseGedcomDate('FROM 1998 TO NOV 2001')), 'from 1998 to Nov 2001');

    const raw = normalizeGedcom(parseGedcom(SYNTHETIC_GEDCOM));
    const model = applyPrivacyFilter(raw, { mode: 'full', referenceYear: 2026 });
    model.meta.inputFile = 'synthetic.ged';
    const plan = planBook(model, { mode: 'ancestors', rootId: 'I3' });

    const bioI1 = buildPersonBiography(model.individuals['I1'], model, plan.sourceNumberById);
    assert.equal(bioI1.displayName, 'Søren Lindbæk');
    assert.ok(bioI1.portraitSrc?.includes('soren.jpg'));
    assert.ok(bioI1.notes[0].includes('Anden linje fortsat'));

    const html = renderBookHtml(model, plan);
    assert.ok(html.includes('<!DOCTYPE html>'));
    assert.ok(html.includes('@page'));
    assert.ok(html.includes('Ancestors of Freja Lindbæk'));
    assert.ok(html.includes('id="chapter-colophon"'));
    assert.ok(html.includes('<dd>synthetic.ged</dd>'));
    assert.match(html, /<dd>\d{4}-\d{2}-\d{2} \d{2}:\d{2}<\/dd>/);
    assert.ok(html.includes('Kirkebog for Rødovre Sogn'));
    assert.ok(html.includes('window.print()'));
  });

  it('TC-BOOK-04: cleans embedded HTML tags, entities, and leaked inline CSS from GEDCOM notes', () => {
    const rawNote =
      '<p>257. KAREN, f&oslash;dt i Svenstrup.<br />G&aring;rdmand, 6 B&oslash;rn &amp; Sl&aelig;gt &#230;.</p>';
    const cleaned = cleanNoteText(rawNote);
    assert.equal(cleaned, '257. KAREN, født i Svenstrup.\nGårdmand, 6 Børn & Slægt æ.');

    const cssNote = `Biografi fra Tree
mal; letter-spacing: 0.3px; orphans: 2; display: inline !important;">- Forfatter ukendt
"border: 0px; margin: 0px; font-family: 'Helvetica Neue', sans-serif;">Anders blev født 1895.
izing: border-box; color: #333333; font-family: Arial; letter-s`;
    assert.equal(
      cleanNoteText(cssNote),
      'Biografi fra Tree\n- Forfatter ukendt\nAnders blev født 1895.'
    );
  });

  it('TC-BOOK-05: sorts life events and attributes in chronological order', () => {
    const unorderedGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Test /Person/
1 RESI
2 PHON 12345678
1 RESI
2 DATE FROM 2007
2 ADDR
3 CITY København
1 EDUC
2 DATE 1998
1 BIRT
2 DATE 26 DEC 1977
1 CENS
2 DATE 1980
1 DEAT
2 DATE 2020
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(unorderedGed)), {
      mode: 'full',
      referenceYear: 2026,
    });
    const bio = buildPersonBiography(model.individuals['I1'], model, new Map());
    assert.deepEqual(
      bio.facts.map((f) => f.label),
      ['Born', 'Census', 'Education', 'Residence', 'Died', 'Contact']
    );
  });

  it('TC-BOOK-06: renders family section before events and formats event text cleanly', () => {
    const sampleGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Far /Hansen/
1 SEX M
1 FAMS @F1@
0 @I2@ INDI
1 NAME Mor /Hansen/
1 SEX F
1 FAMS @F1@
0 @I3@ INDI
1 NAME Barn /Hansen/
1 SEX M
1 FAMC @F1@
1 FAMS @F2@
1 EDUC Datamatiker
2 DATE FROM 1998 TO NOV 2001
2 AGE 20
2 PLAC Hillerød Erhvervsakademi
0 @I4@ INDI
1 NAME Partner /Olsen/
1 SEX F
1 FAMS @F2@
0 @I5@ INDI
1 NAME Barnebarn /Hansen/
1 SEX F
1 FAMC @F2@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
0 @F2@ FAM
1 HUSB @I3@
1 WIFE @I4@
1 CHIL @I5@
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(sampleGed)), {
      mode: 'full',
      referenceYear: 2026,
    });
    const plan = planBook(model, { mode: 'all' });
    const bio = buildPersonBiography(model.individuals['I3'], model, plan.sourceNumberById);
    assert.equal(
      bio.facts[0].text,
      'from 1998 to Nov 2001 (age 20) - Datamatiker - Hillerød Erhvervsakademi'
    );

    const html = renderBookHtml(model, plan);
    const cardStart = html.indexOf('id="person-I3"');
    const cardEnd = html.indexOf('</article>', cardStart);
    const card = html.slice(cardStart, cardEnd);

    const parentsPos = card.indexOf('<strong>Parents:</strong>');
    const marriagePos = card.indexOf('<strong>Relationship:</strong>');
    const childrenPos = card.indexOf('<strong>Children:</strong>');
    const eventsPos = card.indexOf('<strong>Education:</strong>');

    assert.ok(parentsPos > -1 && marriagePos > -1 && childrenPos > -1 && eventsPos > -1);
    assert.ok(parentsPos < marriagePos, 'Parents must appear before Marriage / Union');
    assert.ok(marriagePos < childrenPos, 'Marriage / Union must appear before Children');
    assert.ok(childrenPos < eventsPos, 'Children must appear before Events');
  });

  it('TC-BOOK-07: maps MyHeritage relationship codes and family EVEN types to readable labels', () => {
    const relGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Anders /Example/
1 FAMS @F1@
0 @I2@ INDI
1 NAME Klara /Example/
1 FAMS @F1@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 EVEN
2 TYPE MYHERITAGE:REL_UNKNOWN
2 DATE ABT 1 MAR 1930
2 NOTE DNA note
1 EVEN
2 TYPE Trolovelse
2 DATE 1929
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(relGed)), {
      mode: 'full',
      referenceYear: 2026,
    });
    const bio = buildPersonBiography(model.individuals['I1'], model, new Map());
    assert.equal(bio.families.length, 1);
    assert.deepEqual(bio.families[0].otherEvents, [
      { label: 'Relationship (unknown status)', text: 'abt. 1 Mar 1930 - DNA note' },
      { label: 'Trolovelse', text: '1929' },
    ]);
  });

  it('TC-BOOK-08: always renders Parents section with Unknown when missing', () => {
    const soloGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Solo /Person/
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(soloGed)), {
      mode: 'full',
      referenceYear: 2026,
    });
    const enPlan = planBook(model, { mode: 'all', lang: 'en' });
    const enHtml = renderBookHtml(model, enPlan);
    assert.ok(enHtml.includes('<strong>Parents:</strong> Father: Unknown · Mother: Unknown'));

    const daPlan = planBook(model, { mode: 'all', lang: 'da' });
    const daHtml = renderBookHtml(model, daPlan);
    assert.ok(daHtml.includes('<strong>Forældre:</strong> Far: Ukendt · Mor: Ukendt'));
  });

  it('TC-BOOK-09: handles empty DEAT, MYHERITAGE:* event codes, trailing colons, and nested Danish dates', () => {
    const edgeGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Ane /Test/
1 DEAT Y
1 RESI
2 DATE FROM AFT 1954 TO ABT 1967
1 OCCU Husmand
2 DATE FROM BEF 1914 TO AFT 1925
1 EVEN Ane Cecilies bedstemor
2 TYPE MYHERITAGE:BABY_NAMING
1 EVEN
2 TYPE Bosted:
2 PLAC Randers
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(edgeGed)), {
      mode: 'full',
      referenceYear: 2026,
    });
    const daPlan = planBook(model, { mode: 'all', lang: 'da' });
    const daHtml = renderBookHtml(model, daPlan);

    assert.ok(daHtml.includes('<strong>Død:</strong> dato ukendt'));
    assert.ok(!daHtml.includes(':</strong> DEAT'));
    assert.ok(daHtml.includes('fra efter 1954 til ca. 1967'));
    assert.ok(daHtml.includes('fra før 1914 til efter 1925'));
    assert.ok(daHtml.includes('<strong>Navngivning:</strong> Ane Cecilies bedstemor'));
    assert.ok(!daHtml.includes('MYHERITAGE:BABY_NAMING'));
    assert.ok(daHtml.includes('<strong>Bosted:</strong> Randers'));
    assert.ok(!daHtml.includes('Bosted::'));
  });

  it('TC-BOOK-10: assigns unique #Na/#Nb Ahnentafel labels for dual FAMC branches and splits Cover/TOC/Colophon', () => {
    const dualFamcGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Child /Test/
1 FAMC @F1@
1 FAMC @F2@
0 @I2@ INDI
1 NAME BioFather /A/
1 FAMS @F1@
1 FAMC @F3@
0 @I3@ INDI
1 NAME LegalFather /B/
1 FAMS @F2@
1 FAMC @F4@
0 @I4@ INDI
1 NAME Mother /M/
1 FAMS @F1@
0 @I5@ INDI
1 NAME BioGrandpa /A/
1 FAMS @F3@
0 @I6@ INDI
1 NAME LegalGrandpa /B/
1 FAMS @F4@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I4@
1 CHIL @I1@
0 @F2@ FAM
1 HUSB @I3@
1 CHIL @I1@
0 @F3@ FAM
1 HUSB @I5@
1 CHIL @I2@
0 @F4@ FAM
1 HUSB @I6@
1 CHIL @I3@
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(dualFamcGed)), {
      mode: 'full',
      referenceYear: 2026,
    });
    const plan = planBook(model, { mode: 'ancestors', rootId: 'I1', lang: 'en' });

    assert.deepEqual(
      plan.chapters[1].entries.map((e) => [e.individual.id, e.relationLabel]),
      [
        ['I2', '#2a'],
        ['I3', '#2b'],
        ['I4', '#3'],
      ]
    );
    assert.deepEqual(
      plan.chapters[2].entries.map((e) => [e.individual.id, e.relationLabel]),
      [
        ['I5', '#4a'],
        ['I6', '#4b'],
      ]
    );
    assert.ok(plan.chapters[1].subtitle?.includes('secondary parent branch'));

    const html = renderBookHtml(model, plan);
    const titlePage = html.slice(html.indexOf('class="title-page"'), html.indexOf('class="toc"'));
    assert.ok(!titlePage.includes('Privacy:'));
    assert.ok(!titlePage.includes('Source:'));
    assert.ok(html.includes('@bottom-center'));
    assert.ok(html.includes('id="chapter-colophon"'));
  });

  it('TC-BOOK-11: covers stray FAM, unknown partner, About age, noise flags, Danish EVEN labels, and REL headings', () => {
    const edgeGed = `0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Main /Person/
1 FAMS @F_STRAY@
1 FAMS @F_UNKNOWN_PARTNER@
1 FAMS @F_PARTNERS@
1 FAMS @F_DIV@
1 FAMS @F_ENGA@
1 RESI
2 DATE 1990
2 AGE About 30-31
2 NOTE Current address:1
2 PLAC København
1 OCCU Engineer
2 NOTE Current occupation:1
1 EVEN Test degree
2 TYPE Degree
1 EVEN Test illness
2 TYPE Illness
1 EVEN Test move
2 TYPE Move
1 EVEN Test funeral
2 TYPE Funeral
1 EVEN Test spouse death
2 TYPE Death of Spouse
1 EVEN Test marriage
2 TYPE Marriage
1 EVEN Test alt chr
2 TYPE Alternate Christening
1 EVEN Test comment
2 TYPE Comment
1 EVEN Test lineage
2 TYPE MYHERITAGE:LINEAGE
0 @I2@ INDI
1 NAME Child /Only/
1 FAMC @F_UNKNOWN_PARTNER@
0 @I3@ INDI
1 NAME Partner /One/
1 FAMS @F_PARTNERS@
0 @I4@ INDI
1 NAME Ex /Spouse/
1 FAMS @F_DIV@
0 @I5@ INDI
1 NAME Fiance /Person/
1 FAMS @F_ENGA@
0 @F_STRAY@ FAM
1 HUSB @I1@
0 @F_UNKNOWN_PARTNER@ FAM
1 HUSB @I1@
1 CHIL @I2@
0 @F_PARTNERS@ FAM
1 HUSB @I1@
1 WIFE @I3@
1 EVEN
2 TYPE MYHERITAGE:REL_PARTNERS
0 @F_DIV@ FAM
1 HUSB @I1@
1 WIFE @I4@
1 DIV
2 DATE 1995
0 @F_ENGA@ FAM
1 HUSB @I1@
1 WIFE @I5@
1 ENGA
2 DATE 1988
0 TRLR`;

    const model = applyPrivacyFilter(normalizeGedcom(parseGedcom(edgeGed)), {
      mode: 'full',
      referenceYear: 2026,
    });
    const daPlan = planBook(model, { mode: 'all', lang: 'da' });
    const daHtml = renderBookHtml(model, daPlan);
    const cardStart = daHtml.indexOf('id="person-I1"');
    const card = daHtml.slice(cardStart, daHtml.indexOf('</article>', cardStart));

    // Empty stray FAM skipped, real unknown-partner FAM rendered as Forhold: Ukendt
    assert.equal(card.match(/class="family-link"/g)?.length, 4);
    assert.ok(card.includes('<strong>Forhold:</strong> Ukendt'));

    // Dynamic relationship headings + empty MYHERITAGE:REL_PARTNERS not duplicated
    assert.ok(card.includes('<strong>Partnere:</strong>'));
    assert.ok(!card.includes('<strong>Partnere:</strong> dato ukendt'));
    assert.ok(card.includes('<strong>Skilt:</strong>'));
    assert.ok(card.includes('<strong>Forlovet:</strong>'));

    // Localized AGE About + filtered noise flags
    assert.ok(card.includes('alder ca. 30-31'));
    assert.ok(!card.includes('alder About'));
    assert.ok(!card.includes('Current address:1'));
    assert.ok(!card.includes('Current occupation:1'));

    // Translated Danish EVEN.TYPE labels
    for (const label of [
      'Grad',
      'Sygdom',
      'Flytning',
      'Bisættelse / Begravelse',
      'Ægtefælles død',
      'Vielse',
      'Anden dåb',
      'Kommentar',
      'Slægtslinje',
    ]) {
      assert.ok(card.includes(`<strong>${label}:</strong>`), `Missing Danish label: ${label}`);
    }
  });
});
