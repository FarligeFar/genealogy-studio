/**
 * ============================================================================
 * IEEE 829 Test Specification — TS-STAGE6-QUALITY
 * ============================================================================
 * Test Suite ID : TS-STAGE6-QUALITY
 * Target Module : src/quality/sniffers.ts, src/quality/report.ts
 * Fixtures      : Synthetic only (in-memory models) — no private data
 *
 * Test Cases:
 *   TC-QUAL-01 : Dirty Notes sniffer detects embedded HTML, entities, double-
 *                encoded entities, inline CSS / data-*, \uFFFD, and long lines.
 *   TC-QUAL-02 : Name & Tag Anomalies sniffer detects empty, placeholder,
 *                numeric, unbalanced parens, duplicate whitespace, stray
 *                punctuation, unusual EVEN.TYPE, and vendor custom tags.
 *   TC-QUAL-03 : Duplicate Facts sniffer detects duplicate individual/family
 *                events across bilingual place aliases (normalizePlaceKey).
 *   TC-QUAL-04 : Fuzzy Place Typos sniffer uses bounded Levenshtein distance
 *                (1 and 2) and always flags the rarer spelling.
 *   TC-QUAL-05 : Free-Text Privacy Risk scanner flags emails, phones, ID-like
 *                patterns, street addresses, recent years, and living names
 *                in deceased notes without mutating the model.
 *   TC-QUAL-06 : Completeness & Evidence sniffer detects disconnected family
 *                islands, unparseable dates, deceased without vital dates/
 *                sources (skipping redacted living), and summarizes missing
 *                event/family sources.
 *   TC-QUAL-07 : Report renderers emit valid Markdown, JSON, and self-contained
 *                HTML across themes (classic, modern, mono), locales (en, da),
 *                minSeverity filters, and XSS-escaped payloads.
 *   TC-QUAL-08 : Tree Consistency sniffer detects standard genealogical
 *                consistency issues (living too old, fact before birth/after
 *                death, multiple birth/death/marriage, suffix in given name,
 *                casing, place looks like date, photo before birth, large
 *                spouse gap, married name as maiden name, siblings too close,
 *                siblings same first name).
 *   TC-QUAL-09 : Extended graph/date/orphan checks detect overlapping marriages,
 *                multiple biological families, ancestor cycles, divorce before
 *                marriage, family event after spouse death, baptism far from
 *                birth, prefix in given name, orphaned source/media/note,
 *                duplicate media URL, necronym grouping, and CSV/code filter UI.
 *   TC-QUAL-10 : Full Danish localization (lang: 'da') translates finding
 *                detail, suggestion, evidence, refs, GEDCOM dates, codeLabels,
 *                and Markdown sections with zero English sentence leaks.
 *   TC-QUAL-11 : Stage 6.1 scientific checks distinguish conflicting vital
 *                assertions from identical duplicates, flag citations missing
 *                a page/locator, catch alternate-name/media-place/source-title/
 *                non-posthumous EVEN blind spots, and propagate SHA-256 + CLI
 *                reproducibility metadata.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  renderQualityHtml,
  renderQualityJson,
  renderQualityMarkdown,
} from '../src/quality/report.js';
import {
  levenshteinBounded,
  runQualityToolbox,
} from '../src/quality/sniffers.js';
import { FamilyTreeModel, Individual } from '../src/types.js';

function makeIndi(overrides: Partial<Individual> & { id: string }): Individual {
  return {
    xref: overrides.id,
    names: [{ full: 'Test Person', given: 'Test', surname: 'Person', notes: [], sources: [] }],
    sex: 'M',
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

function makeBaseModel(): FamilyTreeModel {
  return {
    meta: {
      source: 'SYNTHETIC',
      sourceName: 'Synthetic Quality Fixture',
      version: '5.5.1',
      encoding: 'UTF-8',
      privacyMode: 'full',
      customFields: {},
    },
    individuals: {},
    families: {},
    sources: {},
    media: {},
    notes: {},
  };
}

describe('TS-STAGE6-QUALITY — Stage 6 Data Quality Toolbox', () => {
  it('TC-QUAL-01: detects dirty notes (HTML, entities, double-encoded, CSS/data-*, U+FFFD, long lines)', () => {
    const model = makeBaseModel();
    const longLine = 'A'.repeat(480);
    model.notes.N1 = {
      id: 'N1',
      text: '<p>Hello &amp;nbsp; world</p>\nfont-family: Arial; !important; data-path-to-node="1"\nBad\uFFFDchar\n' + longLine,
    };
    model.notes.N2 = {
      id: 'N2',
      text: 'Plain &nbsp; entity note',
    };

    const report = runQualityToolbox(model, { referenceYear: 2026 });
    const codes = new Set(
      report.findings.filter((f) => f.category === 'dirty-notes').map((f) => f.code)
    );

    assert.ok(codes.has('replacement_char'));
    assert.ok(codes.has('embedded_html'));
    assert.ok(codes.has('double_encoded_entity'));
    assert.ok(codes.has('html_entity'));
    assert.ok(codes.has('leaked_css_or_data_attr'));
    assert.ok(codes.has('long_unformatted_line'));
  });

  it('TC-QUAL-02: detects name and custom tag anomalies while ignoring redacted Living', () => {
    const model = makeBaseModel();
    model.individuals.I1 = makeIndi({
      id: 'I1',
      names: [{ full: '   ', notes: [], sources: [] }],
    });
    model.individuals.I2 = makeIndi({
      id: 'I2',
      names: [{ full: 'Unknown', notes: [], sources: [] }],
    });
    model.individuals.I3 = makeIndi({
      id: 'I3',
      names: [{ full: '12345', notes: [], sources: [] }],
    });
    model.individuals.I4 = makeIndi({
      id: 'I4',
      names: [{ full: 'Hans (Nielsen', notes: [], sources: [] }],
    });
    model.individuals.I5 = makeIndi({
      id: 'I5',
      names: [{ full: 'Anna  Jensen,', notes: [], sources: [] }],
      customFields: { _MY_CUSTOM: ['val'] },
      events: [
        {
          tag: 'EVEN',
          type: 'STRANGE_CUSTOM_FACT',
          notes: [],
          sources: [],
          mediaIds: [],
        },
      ],
    });
    model.individuals.I6 = makeIndi({
      id: 'I6',
      isLiving: true,
      names: [{ full: 'Living', notes: [], sources: [] }],
    });

    const report = runQualityToolbox(model, { referenceYear: 2026 });
    const nameFindings = report.findings.filter((f) => f.category === 'name-tag-anomalies');
    const codes = new Set(nameFindings.map((f) => f.code));

    assert.ok(codes.has('empty_name'));
    assert.ok(codes.has('placeholder_name'));
    assert.ok(codes.has('numeric_name'));
    assert.ok(codes.has('unbalanced_punctuation'));
    assert.ok(codes.has('duplicate_whitespace'));
    assert.ok(codes.has('stray_punctuation'));
    assert.ok(codes.has('unusual_even_type'));
    assert.ok(codes.has('vendor_custom_tag'));
    assert.equal(
      nameFindings.some((f) => f.recordId === 'I6'),
      false,
      'Redacted Living placeholder should not be flagged as a name anomaly'
    );
  });

  it('TC-QUAL-03: detects duplicate facts using bilingual place normalization', () => {
    const model = makeBaseModel();
    model.individuals.I1 = makeIndi({
      id: 'I1',
      events: [
        {
          tag: 'RESI',
          date: { raw: '1901', kind: 'exact', calendar: 'GREGORIAN', year: 1901 },
          place: 'København, Danmark',
          notes: [],
          sources: [],
          mediaIds: [],
        },
        {
          tag: 'RESI',
          date: { raw: '1901', kind: 'exact', calendar: 'GREGORIAN', year: 1901 },
          place: 'Copenhagen, Denmark',
          notes: [],
          sources: [],
          mediaIds: [],
        },
      ],
    });

    const report = runQualityToolbox(model, { referenceYear: 2026 });
    const dups = report.findings.filter((f) => f.category === 'duplicate-facts');
    assert.equal(dups.length, 1);
    assert.equal(dups[0].code, 'duplicate_event');
    assert.equal(dups[0].recordId, 'I1');
  });

  it('TC-QUAL-04: detects fuzzy place typos with bounded Levenshtein and flags rarer spelling', () => {
    assert.equal(levenshteinBounded('odense', 'odense', 2), 0);
    assert.equal(levenshteinBounded('odense', 'odesne', 2), 2);
    assert.equal(levenshteinBounded('odense', 'odens', 1), 1);
    assert.equal(levenshteinBounded('odense', 'aarhus', 1), 2);

    const model = makeBaseModel();
    const places = [
      'Aarhus, Denmark',
      'Aarhus, Denmark',
      'Aarhus, Denmark',
      'Aarhuss, Denmark', // distance 1 (rare)
      'Roskilde, Denmark',
      'Roskilde, Denmark',
      'Roskilxe, Denmark', // distance 1
    ];
    places.forEach((place, idx) => {
      model.individuals[`I${idx + 1}`] = makeIndi({
        id: `I${idx + 1}`,
        birth: {
          tag: 'BIRT',
          place,
          notes: [],
          sources: [],
          mediaIds: [],
        },
      });
    });

    const reportD1 = runQualityToolbox(model, { referenceYear: 2026, fuzzyDistance: 1 });
    const fuzzy = reportD1.findings.filter((f) => f.category === 'fuzzy-places');
    assert.ok(fuzzy.some((f) => f.recordId === 'Aarhuss, Denmark' && f.code === 'fuzzy_place_typo_d1'));
    assert.ok(fuzzy.some((f) => f.recordId === 'Roskilxe, Denmark' && f.code === 'fuzzy_place_typo_d1'));
  });

  it('TC-QUAL-05: flags free-text privacy risks in deceased notes without mutating the model', () => {
    const model = makeBaseModel();
    model.individuals.I1 = makeIndi({
      id: 'I1',
      isLiving: false,
      inlineNotes: [
        'Contact Alice Example at alice@example.com or +45 12 34 56 78. ID 010290-1234. Lives at Bredgade 12 since 2020.',
      ],
    });
    model.individuals.I2 = makeIndi({
      id: 'I2',
      isLiving: true,
      names: [{ full: 'Alice Example', given: 'Alice', surname: 'Example', notes: [], sources: [] }],
    });

    const beforeSnapshot = JSON.stringify(model);
    const report = runQualityToolbox(model, { referenceYear: 2026 });
    const afterSnapshot = JSON.stringify(model);

    assert.equal(afterSnapshot, beforeSnapshot, 'Toolbox must be strictly read-only');
    const codes = new Set(
      report.findings.filter((f) => f.category === 'privacy-risk').map((f) => f.code)
    );
    assert.ok(codes.has('email_in_text'));
    assert.ok(codes.has('id_number_in_text'));
    assert.ok(codes.has('street_address_in_text'));
    assert.ok(codes.has('recent_year_in_text'));
    assert.ok(codes.has('living_name_in_deceased_note'));
  });

  it('TC-QUAL-06: detects completeness gaps (disconnected islands, bad dates, deceased missing vitals/sources)', () => {
    const model = makeBaseModel();
    // Main component (3 people)
    model.individuals.I1 = makeIndi({ id: 'I1', familyIdsAsSpouse: ['F1'], sources: [{ sourceId: 'S1', notes: [] }] });
    model.individuals.I2 = makeIndi({ id: 'I2', sex: 'F', familyIdsAsSpouse: ['F1'], sources: [{ sourceId: 'S1', notes: [] }] });
    model.individuals.I3 = makeIndi({
      id: 'I3',
      familyIdsAsChild: ['F1'],
      birth: {
        tag: 'BIRT',
        date: { raw: 'NOT A VALID DATE', kind: 'unknown', calendar: 'GREGORIAN' },
        notes: [],
        sources: [],
        mediaIds: [],
      },
    });
    model.families.F1 = {
      id: 'F1',
      xref: 'F1',
      husbandId: 'I1',
      wifeId: 'I2',
      childrenIds: ['I3'],
      events: [],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };
    model.sources.S1 = {
      id: 'S1',
      xref: 'S1',
      title: 'Parish Register',
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      customFields: {},
    };

    // Disconnected island (2 people)
    model.individuals.I4 = makeIndi({ id: 'I4', familyIdsAsSpouse: ['F2'] });
    model.individuals.I5 = makeIndi({ id: 'I5', sex: 'F', familyIdsAsSpouse: ['F2'], isLiving: true, names: [{ full: 'Living', notes: [], sources: [] }] });
    model.families.F2 = {
      id: 'F2',
      xref: 'F2',
      husbandId: 'I4',
      wifeId: 'I5',
      childrenIds: [],
      events: [],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };

    const report = runQualityToolbox(model, { referenceYear: 2026 });
    assert.equal(report.completeness.disconnectedComponents, 1);
    assert.equal(report.completeness.disconnectedIndividuals, 2);
    assert.equal(report.completeness.unparseableDates, 1);
    assert.equal(report.completeness.familiesWithoutSource, 2);
    assert.equal(report.completeness.eventsWithoutSource, 1);
    // I5 is living so must not be counted in deceasedWithoutSources
    assert.equal(
      report.findings.some((f) => f.code === 'deceased_no_sources' && f.recordId === 'I5'),
      false
    );
  });

  it('TC-QUAL-07: renders Markdown, JSON, and XSS-safe themed HTML in en and da', () => {
    const model = makeBaseModel();
    model.notes.N1 = {
      id: 'N1',
      text: '<script>alert("xss")</script> &nbsp; test@example.com',
    };

    const reportHigh = runQualityToolbox(model, { referenceYear: 2026, minSeverity: 'high' });
    assert.ok(reportHigh.findings.every((f) => f.severity === 'high'));

    const mdDa = renderQualityMarkdown(reportHigh, { lang: 'da' });
    assert.match(mdDa, /Datakvalitetsrapport/);
    assert.match(mdDa, /Høj/);

    const json = JSON.parse(renderQualityJson(reportHigh, { lang: 'en' }));
    assert.equal(json.meta.minSeverity, 'high');
    assert.equal(json.totalFindings, reportHigh.findings.length);

    const htmlModern = renderQualityHtml(reportHigh, { lang: 'en', theme: 'modern' });
    assert.match(htmlModern, /data-theme="modern"/);
    assert.match(htmlModern, /lang="en"/);
    assert.doesNotMatch(htmlModern, /<script>alert\("xss"\)<\/script>/);

    const htmlMonoDa = renderQualityHtml(reportHigh, { lang: 'da', theme: 'mono' });
    assert.match(htmlMonoDa, /data-theme="mono"/);
    assert.match(htmlMonoDa, /lang="da"/);
    assert.match(htmlMonoDa, /Datakvalitetsrapport/);
  });

  it('TC-QUAL-08: detects standard genealogical tree consistency issues', () => {
    const model = makeBaseModel();
    model.media.M1 = {
      id: 'M1',
      title: 'Old Photo',
      date: { raw: '1918', kind: 'exact', calendar: 'GREGORIAN', year: 1918 },
      notes: [],
      customFields: {},
    };
    model.individuals.I1 = makeIndi({
      id: 'I1',
      isLiving: true,
      names: [{ full: 'Elder Person', given: 'Elder', surname: 'Person', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1900', kind: 'exact', calendar: 'GREGORIAN', year: 1900 }, notes: [], sources: [], mediaIds: [] },
    });
    model.individuals.I2 = makeIndi({
      id: 'I2',
      names: [{ full: 'Pierre Arnold III Test=Case', given: 'Pierre Arnold III', surname: 'Test=Case', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '10 MAY 1925', kind: 'exact', calendar: 'GREGORIAN', year: 1925, month: 5, day: 10 }, notes: [], sources: [], mediaIds: [] },
      death: { tag: 'DEAT', date: { raw: '1990', kind: 'exact', calendar: 'GREGORIAN', year: 1990 }, notes: [], sources: [], mediaIds: [] },
      mediaIds: ['M1'],
      events: [
        { tag: 'BIRT', date: { raw: '11 MAY 1925', kind: 'exact', calendar: 'GREGORIAN', year: 1925, month: 5, day: 11 }, notes: [], sources: [], mediaIds: [] },
        { tag: 'DEAT', date: { raw: '1991', kind: 'exact', calendar: 'GREGORIAN', year: 1991 }, notes: [], sources: [], mediaIds: [] },
        { tag: 'CENS', date: { raw: '1920', kind: 'exact', calendar: 'GREGORIAN', year: 1920 }, place: '16 jan 1755', notes: [], sources: [], mediaIds: [] },
        { tag: 'RESI', date: { raw: '1995', kind: 'exact', calendar: 'GREGORIAN', year: 1995 }, notes: [], sources: [], mediaIds: [] },
      ],
    });
    // Family with large spouse age gap, married name as maiden name, multiple marriages, siblings too close & same first name
    model.individuals.H1 = makeIndi({
      id: 'H1',
      names: [{ full: 'Hans Holm', given: 'Hans', surname: 'Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1800', kind: 'exact', calendar: 'GREGORIAN', year: 1800 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsSpouse: ['F1'],
    });
    model.individuals.W1 = makeIndi({
      id: 'W1',
      sex: 'F',
      names: [{ full: 'Anna Holm', given: 'Anna', surname: 'Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1840', kind: 'exact', calendar: 'GREGORIAN', year: 1840 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsSpouse: ['F1'],
    });
    model.individuals.C1 = makeIndi({
      id: 'C1',
      names: [{ full: 'Maren Holm', given: 'Maren', surname: 'Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1 JAN 1860', kind: 'exact', calendar: 'GREGORIAN', year: 1860, month: 1, day: 1 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsChild: ['F1'],
    });
    model.individuals.C2 = makeIndi({
      id: 'C2',
      names: [{ full: 'Maren Holm', given: 'Maren', surname: 'Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1 MAR 1860', kind: 'exact', calendar: 'GREGORIAN', year: 1860, month: 3, day: 1 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsChild: ['F1'],
    });
    model.families.F1 = {
      id: 'F1',
      xref: 'F1',
      husbandId: 'H1',
      wifeId: 'W1',
      childrenIds: ['C1', 'C2'],
      events: [
        { tag: 'MARR', date: { raw: '1858', kind: 'exact', calendar: 'GREGORIAN', year: 1858 }, notes: [], sources: [], mediaIds: [] },
        { tag: 'MARR', date: { raw: '1859', kind: 'exact', calendar: 'GREGORIAN', year: 1859 }, notes: [], sources: [], mediaIds: [] },
      ],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };

    const report = runQualityToolbox(model, { referenceYear: 2026 });
    const codes = new Set(
      report.findings.filter((f) => f.category === 'consistency').map((f) => f.code)
    );

    assert.ok(codes.has('living_but_too_old'));
    assert.ok(codes.has('fact_before_birth'));
    assert.ok(codes.has('fact_after_death'));
    assert.ok(codes.has('conflicting_vital_dates'));
    assert.ok(codes.has('suffix_in_given_name'));
    assert.ok(codes.has('inconsistent_name_casing'));
    assert.ok(codes.has('place_looks_like_date'));
    assert.ok(codes.has('tagged_in_photo_before_birth'));
    assert.ok(codes.has('multiple_marriages_same_couple'));
    assert.ok(codes.has('large_spouse_age_gap'));
    assert.ok(codes.has('married_name_as_maiden_name'));
    assert.ok(codes.has('siblings_too_close'));
    assert.ok(codes.has('siblings_same_first_name'));
  });

  it('TC-QUAL-09: detects graph cycles, overlapping marriages, divorce/death order, orphans, necronyms & UI hooks', () => {
    const model = makeBaseModel();
    // Overlapping marriages + prefix in given name + baptism far from birth + multiple FAMC
    model.individuals.P1 = makeIndi({
      id: 'P1',
      names: [{ full: 'Mrs. Clara Holm', given: 'Mrs. Clara', surname: 'Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1850', kind: 'exact', calendar: 'GREGORIAN', year: 1850 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsChild: ['F_CYCLE', 'F_EXTRA'],
      familyIdsAsSpouse: ['F1', 'F2'],
      events: [
        { tag: 'CHR', date: { raw: '1855', kind: 'exact', calendar: 'GREGORIAN', year: 1855 }, notes: [], sources: [], mediaIds: [] },
      ],
    });
    model.individuals.S1 = makeIndi({
      id: 'S1',
      birth: { tag: 'BIRT', date: { raw: '1848', kind: 'exact', calendar: 'GREGORIAN', year: 1848 }, notes: [], sources: [], mediaIds: [] },
      death: { tag: 'DEAT', date: { raw: '1890', kind: 'exact', calendar: 'GREGORIAN', year: 1890 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsSpouse: ['F1'],
    });
    model.individuals.S2 = makeIndi({
      id: 'S2',
      birth: { tag: 'BIRT', date: { raw: '1852', kind: 'exact', calendar: 'GREGORIAN', year: 1852 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsSpouse: ['F2'],
    });
    model.families.F1 = {
      id: 'F1',
      xref: 'F1',
      husbandId: 'S1',
      wifeId: 'P1',
      childrenIds: [],
      events: [
        { tag: 'MARR', date: { raw: '1875', kind: 'exact', calendar: 'GREGORIAN', year: 1875 }, notes: [], sources: [], mediaIds: [] },
        { tag: 'DIV', date: { raw: '1870', kind: 'exact', calendar: 'GREGORIAN', year: 1870 }, notes: [], sources: [], mediaIds: [] },
        { tag: 'RESI', date: { raw: '1895', kind: 'exact', calendar: 'GREGORIAN', year: 1895 }, notes: [], sources: [], mediaIds: [] },
      ],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };
    model.families.F2 = {
      id: 'F2',
      xref: 'F2',
      husbandId: 'S2',
      wifeId: 'P1',
      childrenIds: [],
      events: [
        { tag: 'MARR', date: { raw: '1880', kind: 'exact', calendar: 'GREGORIAN', year: 1880 }, notes: [], sources: [], mediaIds: [] },
      ],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };
    // Ancestor cycle: P1 is own parent in F_CYCLE
    model.families.F_CYCLE = {
      id: 'F_CYCLE',
      xref: 'F_CYCLE',
      husbandId: 'P1',
      childrenIds: ['P1'],
      events: [],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };
    model.families.F_EXTRA = {
      id: 'F_EXTRA',
      xref: 'F_EXTRA',
      childrenIds: ['P1'],
      events: [],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };
    // Orphaned source, note, media + duplicate media URL
    model.sources.SO1 = { id: 'SO1', xref: 'SO1', title: 'Unused Source', mediaIds: [], noteIds: [], inlineNotes: [], customFields: {} };
    model.notes.NO1 = { id: 'NO1', text: 'Unused Note' };
    model.media.MO1 = { id: 'MO1', file: 'https://example.com/same.jpg', notes: [], customFields: {} };
    model.media.MO2 = { id: 'MO2', file: 'https://example.com/same.jpg', notes: [], customFields: {} };

    // Necronym siblings in F3 (grouped into 1 finding)
    model.individuals.K1 = makeIndi({
      id: 'K1',
      names: [{ full: 'Maren Holm', given: 'Maren', surname: 'Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1876', kind: 'exact', calendar: 'GREGORIAN', year: 1876 }, notes: [], sources: [], mediaIds: [] },
      death: { tag: 'DEAT', date: { raw: '1877', kind: 'exact', calendar: 'GREGORIAN', year: 1877 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsChild: ['F3'],
    });
    model.individuals.K2 = makeIndi({
      id: 'K2',
      names: [{ full: 'Maren Holm', given: 'Maren', surname: 'Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1879', kind: 'exact', calendar: 'GREGORIAN', year: 1879 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsChild: ['F3'],
    });
    model.individuals.K3 = makeIndi({
      id: 'K3',
      names: [{ full: 'Maren Holm', given: 'Maren', surname: 'Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1881', kind: 'exact', calendar: 'GREGORIAN', year: 1881 }, notes: [], sources: [], mediaIds: [] },
      familyIdsAsChild: ['F3'],
    });
    model.families.F3 = {
      id: 'F3',
      xref: 'F3',
      childrenIds: ['K1', 'K2', 'K3'],
      events: [],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };

    const report = runQualityToolbox(model, { referenceYear: 2026 });
    const codes = new Set(report.findings.map((f) => f.code));

    assert.ok(codes.has('prefix_in_given_name'));
    assert.ok(codes.has('multiple_biological_families'));
    assert.ok(codes.has('baptism_far_from_birth'));
    assert.ok(codes.has('overlapping_marriages'));
    assert.ok(codes.has('divorce_before_marriage'));
    assert.ok(codes.has('family_event_after_spouse_death'));
    assert.ok(codes.has('ancestor_cycle'));
    assert.ok(codes.has('orphaned_source'));
    assert.ok(codes.has('orphaned_note'));
    assert.ok(codes.has('orphaned_media'));
    assert.ok(codes.has('duplicate_media_url'));

    const sameNameF3 = report.findings.filter((f) => f.code === 'siblings_same_first_name' && f.recordId === 'F3');
    assert.equal(sameNameF3.length, 1, 'Same-name siblings should be grouped into one finding per family+name');
    assert.match(sameNameF3[0].detail, /necronym/i);

    const html = renderQualityHtml(report, { lang: 'en', theme: 'classic' });
    assert.match(html, /id="code-filter"/);
    assert.match(html, /id="export-csv-btn"/);
    assert.match(html, /id="kpi-grid"/);
    assert.match(html, /data-kpi-kind="severity"/);
    assert.match(html, /data-kpi-kind="code"/);
  });

  it('TC-QUAL-10: localizes Stage 6 findings, dates, suggestions, refs, and codeLabels in Danish', () => {
    const model = makeBaseModel();
    model.notes.N1 = {
      id: 'N1',
      text: '<p>Test &amp;nbsp; font-family: Arial; ' + 'X'.repeat(460) + '</p>',
    };
    model.notes.N2 = {
      id: 'N2',
      text: 'Plain &nbsp; entity',
    };
    model.individuals.I1 = makeIndi({
      id: 'I1',
      names: [{ full: 'Unknown', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '28 JUN 1848', kind: 'exact', calendar: 'GREGORIAN', year: 1848, month: 6, day: 28 }, place: 'Aarhus, Denmark', notes: [], sources: [], mediaIds: [] },
      death: { tag: 'DEAT', date: { raw: '27 DEC 1840', kind: 'exact', calendar: 'GREGORIAN', year: 1840, month: 12, day: 27 }, notes: [], sources: [], mediaIds: [] },
      burial: { tag: 'BURI', date: { raw: '20 DEC 1840', kind: 'exact', calendar: 'GREGORIAN', year: 1840, month: 12, day: 20 }, place: 'Aarhuss, Denmark', notes: [], sources: [], mediaIds: [] },
      inlineNotes: ['Email test@example.com ID 010290-1234 at Bredgade 10 in 2022'],
      events: [
        { tag: 'CENS', date: { raw: 'ABT 1835', kind: 'about', calendar: 'GREGORIAN', year: 1835 }, notes: [], sources: [], mediaIds: [] },
        { tag: 'RESI', date: { raw: '1890', kind: 'exact', calendar: 'GREGORIAN', year: 1890 }, place: 'København, Danmark', notes: [], sources: [], mediaIds: [] },
        { tag: 'RESI', date: { raw: '1890', kind: 'exact', calendar: 'GREGORIAN', year: 1890 }, place: 'Copenhagen, Denmark', notes: [], sources: [], mediaIds: [] },
      ],
    });
    model.individuals.I2 = makeIndi({
      id: 'I2',
      names: [{ full: 'Mrs. Anna Jensen', given: 'Mrs. Anna', surname: 'Jensen', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: '1850', kind: 'exact', calendar: 'GREGORIAN', year: 1850 }, place: 'Aarhus, Denmark', notes: [], sources: [], mediaIds: [] },
    });
    model.individuals.I3 = makeIndi({
      id: 'I3',
      names: [{ full: 'Hans (Holm', notes: [], sources: [] }],
      birth: { tag: 'BIRT', date: { raw: 'BAD DATE', kind: 'unknown', calendar: 'GREGORIAN' }, place: '16 jan 1755', notes: [], sources: [], mediaIds: [] },
      events: [
        { tag: 'EVEN', type: 'ODD_EVENT', notes: [], sources: [], mediaIds: [] },
      ],
      customFields: { _VEND: ['1'] },
    });
    model.sources.SO_UNUSED = { id: 'SO_UNUSED', xref: 'SO_UNUSED', title: 'Orphan Source', mediaIds: [], noteIds: [], inlineNotes: [], customFields: {} };

    const reportDa = runQualityToolbox(model, { lang: 'da', referenceYear: 2026 });
    const enLeakRe = /\b(is before|is after|Verify |Check whether|Contains |Individual has|Primary name|Edit distance|Date value|Place value|Free text|Remove |Replace |Merge |Attach |Standardize |Confirm |Search |Review )\b/;
    for (const f of reportDa.findings) {
      assert.equal(enLeakRe.test(f.detail), false, `English leak in detail for ${f.code}: ${f.detail}`);
      assert.equal(enLeakRe.test(f.suggestion ?? ''), false, `English leak in suggestion for ${f.code}: ${f.suggestion}`);
    }

    const deathBeforeBirth = reportDa.findings.find((f) => f.code === 'death_before_birth');
    assert.ok(deathBeforeBirth);
    assert.match(deathBeforeBirth.detail, /Død \(27 dec\. 1840\) er før fødsel \(28 jun\. 1848\)\./);

    const fuzzy = reportDa.findings.find((f) => f.code === 'fuzzy_place_typo_d1');
    assert.ok(fuzzy);
    assert.match(fuzzy.detail, /Redigeringsafstand 1/);
    assert.match(fuzzy.evidence ?? '', /sjælden=/);
    assert.match(fuzzy.evidence ?? '', /almindelig=/);

    const mdTrunc = renderQualityMarkdown(reportDa, { lang: 'da', maxItems: 1 });
    assert.match(mdTrunc, /Begravelse før død|Død før fødsel/);
    assert.match(mdTrunc, /Viser de første 1 af/);
    assert.match(mdTrunc, /Berørte poster:/);

    const emptyModel = makeBaseModel();
    const emptyMd = renderQualityMarkdown(runQualityToolbox(emptyModel, { lang: 'da' }), { lang: 'da' });
    assert.match(emptyMd, /Ingen fund matcher/);
  });

  it('TC-QUAL-11: handles conflicting vitals, missing citation locators, blind spots, and SHA-256 metadata', () => {
    const model = makeBaseModel();
    model.meta.inputSha256 = 'abc123def456';
    model.sources.S1 = {
      id: 'S1',
      xref: 'S1',
      title: '<b>Church Book</b>',
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      customFields: {},
    };
    model.media.M1 = {
      id: 'M1',
      place: 'Aarhus, Denmark',
      notes: [],
      customFields: {},
    };
    model.media.M2 = {
      id: 'M2',
      place: 'Aarhuss, Denmark',
      notes: [],
      customFields: {},
    };
    model.individuals.I1 = makeIndi({
      id: 'I1',
      names: [
        { full: 'Hans Jensen', given: 'Hans', surname: 'Jensen', notes: [], sources: [] },
        { full: 'Hans (Alt', notes: [], sources: [] },
      ],
      birth: { tag: 'BIRT', date: { raw: '1880', kind: 'exact', calendar: 'GREGORIAN', year: 1880 }, notes: [], sources: [], mediaIds: [] },
      death: { tag: 'DEAT', date: { raw: '1940', kind: 'exact', calendar: 'GREGORIAN', year: 1940 }, notes: [], sources: [], mediaIds: [] },
      sources: [{ sourceId: 'S1', notes: [] }], // missing page locator
      events: [
        // Identical duplicate BIRT -> multiple_birth_facts
        { tag: 'BIRT', date: { raw: '1880', kind: 'exact', calendar: 'GREGORIAN', year: 1880 }, notes: [], sources: [], mediaIds: [] },
        // Conflicting Alternate Death -> conflicting_vital_dates
        { tag: 'EVEN', type: 'Alternate Death', date: { raw: '1942', kind: 'exact', calendar: 'GREGORIAN', year: 1942 }, notes: [], sources: [], mediaIds: [] },
        // Non-posthumous Danish EVEN after death -> fact_after_death
        { tag: 'EVEN', type: 'Folketælling', date: { raw: '1945', kind: 'exact', calendar: 'GREGORIAN', year: 1945 }, notes: [], sources: [], mediaIds: [] },
      ],
    });

    const report = runQualityToolbox(model, {
      lang: 'en',
      referenceYear: 2026,
      cliArgs: ['--lang', 'en'],
    });
    const codes = new Set(report.findings.map((f) => f.code));

    assert.equal(report.meta.inputSha256, 'abc123def456');
    assert.deepEqual(report.meta.cliArgs, ['--lang', 'en']);
    assert.equal(report.completeness.citationsWithoutLocator, 1);
    assert.ok(codes.has('citation_missing_locator'));
    assert.ok(codes.has('multiple_birth_facts'));
    assert.ok(codes.has('conflicting_vital_dates'));
    assert.ok(codes.has('fact_after_death'));
    assert.ok(codes.has('alt_name_anomaly'));
    assert.ok(codes.has('embedded_html'));
    assert.ok(codes.has('fuzzy_place_typo_d1'));
  });
});
