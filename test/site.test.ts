/**
 * IEEE 829 Test Specification
 * Test Suite ID: TS-STAGE4-SITE
 * Component:     Stage 4 Interactive Static Website (src/site/*, Stage 3 chart hooks)
 * Data Policy:   Synthetic fixtures only (no real family data from data/).
 */

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { applyPrivacyFilter } from '../src/privacy.js';
import { buildSiteData, sanitizeWebUrl, SiteDataPayload } from '../src/site/data.js';
import { renderSite } from '../src/site/renderer.js';
import { FamilyTreeModel } from '../src/types.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

function buildSyntheticModel(): FamilyTreeModel {
  const ast = parseGedcom(SYNTHETIC_GEDCOM);
  return normalizeGedcom(ast);
}

describe('TS-STAGE4-SITE: Interactive Static Website & Chart Hooks', () => {
  let tempRoot: string;

  before(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'gs-stage4-site-'));
  });

  after(() => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('TC-SITE-01: Sanitizes WWW URLs to allow only http/https schemes', () => {
    assert.equal(sanitizeWebUrl('https://example.dk/profile'), 'https://example.dk/profile');
    assert.equal(sanitizeWebUrl('http://example.com'), 'http://example.com/');
    assert.equal(sanitizeWebUrl('javascript:alert(1)'), undefined);
    assert.equal(sanitizeWebUrl('data:text/html,<script>alert(1)</script>'), undefined);
    assert.equal(sanitizeWebUrl('not-a-url'), undefined);
  });

  it('TC-SITE-02: Enforces redact/exclude privacy invariants on people, WWW, and media', () => {
    const raw = buildSyntheticModel();
    const redacted = applyPrivacyFilter(raw, { mode: 'redact', referenceYear: 2026 });
    const data = buildSiteData(redacted, {
      lang: 'da',
      theme: 'classic',
      siteDir: join(tempRoot, 'site-redact'),
    });

    const living = data.people.I3;
    assert.ok(living);
    assert.equal(living.isLiving, true);
    assert.equal(living.name, 'Nulevende');
    assert.deepEqual(living.mediaIds, []);
    assert.deepEqual(living.websites, []);
    assert.equal(Object.values(data.media).some((m) => (m.originalUrl ?? '').includes('freja')), false);

    const excluded = applyPrivacyFilter(raw, { mode: 'exclude', referenceYear: 2026 });
    const exData = buildSiteData(excluded, {
      lang: 'en',
      theme: 'modern',
      siteDir: join(tempRoot, 'site-exclude'),
    });
    assert.equal(exData.people.I3, undefined);
  });

  it('TC-SITE-03: Preserves media notes & builds inverted multi-person tag index', () => {
    const model = applyPrivacyFilter(buildSyntheticModel(), { mode: 'full', referenceYear: 2026 });
    const fakeCached = join(tempRoot, 'SHARED-M_TEST.jpg');
    writeFileSync(fakeCached, Buffer.from([0xff, 0xd8, 0xff, 0xe0]));

    model.media.M_TEST = {
      id: 'M_TEST',
      file: 'https://example.org/shared.jpg',
      localFile: fakeCached,
      form: 'jpg',
      title: 'Family Reunion',
      album: 'Summer 1920',
      place: 'København',
      notes: ['<p>Line 1 &amp; <b>Line 2</b></p>'],
      customFields: {},
    };
    model.individuals.I1.mediaIds.push('M_TEST');
    model.individuals.I2.mediaIds.push('M_TEST');

    const siteDir = join(tempRoot, 'site-media-meta');
    const data = buildSiteData(model, {
      lang: 'en',
      theme: 'classic',
      siteDir,
      copyMedia: false,
    });

    const m = data.media.M_TEST;
    assert.ok(m);
    assert.equal(m.status, 'cached');
    assert.equal(m.isLocal, true);
    assert.ok(m.src?.endsWith('SHARED-M_TEST.jpg'));
    assert.equal(m.title, 'Family Reunion');
    assert.equal(m.album, 'Summer 1920');
    assert.equal(m.place, 'København');
    assert.deepEqual(m.notes, ['Line 1 & Line 2']);
    assert.equal(m.taggedIndividuals.length, 2);
    assert.deepEqual(
      m.taggedIndividuals.map((t) => t.id).sort(),
      ['I1', 'I2']
    );
    assert.ok(data.people.I1.mediaIds.includes('M_TEST'));
    assert.ok(data.people.I2.mediaIds.includes('M_TEST'));
  });

  it('TC-SITE-04: Renders self-contained site with interactive Stage 3 charts and data-person-id hooks', () => {
    const model = applyPrivacyFilter(buildSyntheticModel(), { mode: 'redact', referenceYear: 2026 });
    const siteDir = join(tempRoot, 'site-full');

    const result = renderSite(model, {
      outDir: siteDir,
      lang: 'en',
      theme: 'modern',
      rootId: 'I1',
      generations: 4,
      includeCharts: true,
      includePhotos: true,
      title: 'Test <Family> & "Tree"',
    });

    assert.equal(existsSync(result.indexPath), true);
    assert.equal(existsSync(join(siteDir, 'styles.css')), true);
    assert.equal(existsSync(join(siteDir, 'app.js')), true);
    assert.equal(existsSync(join(siteDir, 'data.js')), true);
    assert.equal(existsSync(join(siteDir, 'charts.js')), true);
    assert.ok(result.chartsCount >= 3);

    const html = readFileSync(result.indexPath, 'utf8');
    assert.ok(html.includes('lang="en"'));
    assert.ok(html.includes('Test &lt;Family&gt; &amp; &quot;Tree&quot;'));
    assert.equal(html.includes('Test <Family>'), false);

    // Embedded Stage 3 SVGs include clickable hooks (data-id on cards, data-person-id on fan)
    const chartsJs = readFileSync(join(siteDir, 'charts.js'), 'utf8');
    assert.ok(chartsJs.includes('data-person-id='));
    assert.ok(chartsJs.includes('data-id='));
    assert.ok(chartsJs.includes('I1'));
    assert.ok(existsSync(join(siteDir, 'charts', 'I1-pedigree.svg')));
    assert.ok(existsSync(join(siteDir, 'charts', 'I1-fan.svg')));
    assert.ok(existsSync(join(siteDir, 'charts', 'I1-descendants.svg')));

    const pedigreeSvg = readFileSync(join(siteDir, 'charts', 'I1-pedigree.svg'), 'utf8');
    assert.ok(pedigreeSvg.includes('data-id="I1"'));
    const fanSvg = readFileSync(join(siteDir, 'charts', 'I1-fan.svg'), 'utf8');
    assert.ok(fanSvg.includes('data-person-id="I1"'));
  });

  it('TC-SITE-05: Escapes </script> sequences in data.js, strips script tags from notes, and supports Danish localization', () => {
    const model = applyPrivacyFilter(buildSyntheticModel(), { mode: 'full', referenceYear: 2026 });
    model.individuals.I1.inlineNotes.push('</script><script>alert("xss")</script>');

    const siteDir = join(tempRoot, 'site-da-xss');
    renderSite(model, {
      outDir: siteDir,
      lang: 'da',
      theme: 'classic',
      includeCharts: false,
      title: 'Slægt </script><script>',
    });

    const html = readFileSync(join(siteDir, 'index.html'), 'utf8');
    assert.ok(html.includes('lang="da"'));
    assert.ok(html.includes('Oversigt'));
    assert.ok(html.includes('Personer'));
    assert.ok(html.includes('Tavler'));

    const dataJs = readFileSync(join(siteDir, 'data.js'), 'utf8');
    assert.equal(dataJs.includes('</script>'), false);
    assert.ok(dataJs.includes('\\u003c/script\\u003e'));

    const jsonStr = dataJs.replace(/^window\.TREE_DATA = /, '').replace(/;\s*$/, '');
    const parsed = JSON.parse(jsonStr) as SiteDataPayload;
    assert.equal(parsed.meta.lang, 'da');
    assert.equal(parsed.chartSets.length, 0);
    assert.equal(parsed.people.I1.notes.some((n) => n.includes('<script')), false);
  });

  it('TC-SITE-06: Maps all 7 family relationship statuses cleanly (divorced, separated, married, engaged, partners, contract, unknown)', () => {
    const base = applyPrivacyFilter(buildSyntheticModel(), { mode: 'full', referenceYear: 2026 });
    const makeFam = (id: string, events: FamilyTreeModel['families'][string]['events']) => ({
      id,
      xref: `@${id}@`,
      husbandId: 'I1',
      wifeId: 'I2',
      childrenIds: [],
      events,
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    });
    base.families = {
      F_DIV: makeFam('F_DIV', [{ tag: 'MARR', notes: [], sources: [], mediaIds: [] }, { tag: 'DIV', notes: [], sources: [], mediaIds: [] }]),
      F_SEP: makeFam('F_SEP', [{ tag: 'EVEN', type: 'Separation', notes: [], sources: [], mediaIds: [] }]),
      F_MARR: makeFam('F_MARR', [{ tag: 'MARR', notes: [], sources: [], mediaIds: [] }]),
      F_ENGA: makeFam('F_ENGA', [{ tag: 'EVEN', type: 'Trolovelse', notes: [], sources: [], mediaIds: [] }]),
      F_PART: makeFam('F_PART', [{ tag: 'EVEN', type: 'MYHERITAGE:REL_PARTNERS', notes: [], sources: [], mediaIds: [] }]),
      F_CONT: makeFam('F_CONT', [{ tag: 'MARC', notes: [], sources: [], mediaIds: [] }]),
      F_UNK: makeFam('F_UNK', []),
    };

    const data = buildSiteData(base, { lang: 'da', theme: 'classic', siteDir: join(tempRoot, 'site-rel') });
    assert.equal(data.families.F_DIV.relationshipStatus, 'divorced');
    assert.equal(data.families.F_SEP.relationshipStatus, 'separated');
    assert.equal(data.families.F_MARR.relationshipStatus, 'married');
    assert.equal(data.families.F_ENGA.relationshipStatus, 'engaged');
    assert.equal(data.families.F_PART.relationshipStatus, 'partners');
    assert.equal(data.families.F_CONT.relationshipStatus, 'contract');
    assert.equal(data.families.F_UNK.relationshipStatus, 'unknown');
  });

  it('TC-SITE-07: Falls back surname -> marriedName -> formerName before Unknown Surname', () => {
    const model = applyPrivacyFilter(buildSyntheticModel(), { mode: 'full', referenceYear: 2026 });
    model.individuals.I1.names = [{ full: 'Else Eline', given: 'Else Eline', marriedName: 'Madsen', notes: [], sources: [] }];
    model.individuals.I2.names = [{ full: 'Klara', given: 'Klara', formerName: 'Olsen', notes: [], sources: [] }];
    model.individuals.I4.names = [{ full: 'Uden', given: 'Uden', notes: [], sources: [] }];

    const data = buildSiteData(model, { lang: 'da', theme: 'classic', siteDir: join(tempRoot, 'site-surnames') });
    assert.equal(data.people.I1.surname, 'Madsen');
    assert.equal(data.people.I2.surname, 'Olsen');
    assert.equal(data.people.I4.surname, 'Ukendt efternavn');
  });

  it('TC-SITE-08: Includes cutout filter, name-only search, multi-format media viewer, and dynamic charts in app.js', () => {
    const model = applyPrivacyFilter(buildSyntheticModel(), { mode: 'full', referenceYear: 2026 });
    const siteDir = join(tempRoot, 'site-features');
    renderSite(model, { outDir: siteDir, lang: 'da', theme: 'classic', includeCharts: false });

    const appJs = readFileSync(join(siteDir, 'app.js'), 'utf8');
    assert.ok(appJs.includes('m-cutouts'));
    assert.ok(appJs.includes('p-name-only'));
    assert.ok(appJs.includes('getMediaKind'));
    assert.ok(appJs.includes('pdf-frame'));
    assert.ok(appJs.includes('<video controls'));
    assert.ok(appJs.includes('<audio controls'));
    assert.ok(appJs.includes('buildDynamicDescendantsSvg'));
    assert.ok(appJs.includes('buildDynamicPedigreeSvg'));
    assert.ok(appJs.includes('buildDynamicFanSvg'));
    assert.ok(appJs.includes('buildDynamicBowtieSvg'));
    assert.equal(appJs.includes('Original URL'), false);
    assert.equal(appJs.includes('Stage 4'), false);
  });
});
