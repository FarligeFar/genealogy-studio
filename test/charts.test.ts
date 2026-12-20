/**
 * ============================================================================
 * IEEE 829 Test Specification — Stage 3: Visual Charts & Posters (SVG / PDF)
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-STAGE3-CHARTS
 * 2. Test Items:
 *    - `src/charts/layout.ts` (`buildAncestorTree`, `buildDescendantTree`,
 *      `buildBowtieData`, `getPrimaryPortrait`)
 *    - `src/charts/pedigree.ts` (`renderPedigreeChart`)
 *    - `src/charts/fan.ts` (`renderFanChart`)
 *    - `src/charts/descendants.ts` (`renderDescendantsChart`)
 *    - `src/charts/bowtie.ts` (`renderBowtieChart`)
 *    - `src/charts/print-wrapper.ts` (`renderPrintWrapperHtml`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify that a validated `FamilyTreeModel` renders into well-formed,
 *    localized (`en` / `da`) vector SVG posters across all four chart types
 *    (pedigree, fan, descendants, bowtie), supports Stage 4-ready portrait
 *    resolution (`localFile ?? file`), respects privacy filtering, and wraps
 *    output cleanly in a printable HTML page with `@page` CSS rules.
 *
 * 4. Input / Preconditions:
 *    - Uses only synthetic fixtures (`test/fixtures/synthetic.ts` and inline
 *      synthetic models). Zero real family data from `data/` is accessed.
 *
 * 5. Test Cases:
 *    - TC-CHART-01: Ancestor/descendant layout & cycle safety under cyclic
 *      references, plus privacy-mode redaction (`redact` / `exclude`).
 *    - TC-CHART-02: Pedigree SVG structure, Ahnentafel badges, XML escaping,
 *      and `en`/`da` localization.
 *    - TC-CHART-03: Fan chart wedge geometry, finite coordinates, and
 *      upright text rotations.
 *    - TC-CHART-04: Descendant chart union pairing and non-overlapping cards.
 *    - TC-CHART-05: Bowtie chart couple layout with left/right ancestor wings
 *      and shared children rendered below the union bar.
 *    - TC-CHART-06: Stage 4-ready portrait resolution (`--photos`) prefers
 *      `localFile` over remote `file`, emits `<clipPath>` + `<image>`, and
 *      omits pruned/living media.
 *    - TC-CHART-07: Themes (`classic`, `modern`, `mono`) and companion HTML
 *      print wrapper (`@page` dimensions, embedded SVG, print button).
 *    - TC-CHART-08: Staggered `busY` lanes for 3+ active unions with children,
 *      dynamic `levelHeight` expansion for non-root 4+ partners, and straight
 *      lone-child alignment (`coupleGap === siblingGap`).
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderBowtieChart } from '../src/charts/bowtie.js';
import { renderDescendantsChart } from '../src/charts/descendants.js';
import { renderFanChart } from '../src/charts/fan.js';
import {
  buildAncestorTree,
  buildBowtieData,
  buildDescendantTree,
  getPrimaryPortrait,
  wrapTextLines,
} from '../src/charts/layout.js';
import { renderPedigreeChart } from '../src/charts/pedigree.js';
import { renderPrintWrapperHtml } from '../src/charts/print-wrapper.js';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { applyPrivacyFilter } from '../src/privacy.js';
import { FamilyTreeModel } from '../src/types.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

function loadSyntheticModel(privacy: 'full' | 'redact' | 'exclude' = 'redact'): FamilyTreeModel {
  const ast = parseGedcom(SYNTHETIC_GEDCOM);
  const raw = normalizeGedcom(ast);
  return applyPrivacyFilter(raw, { mode: privacy, referenceYear: 2026 });
}

function buildMultiGenModel(): FamilyTreeModel {
  const ged = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Jens /Nielsen/
1 SEX M
1 BIRT
2 DATE 1820
1 DEAT
2 DATE 1890
1 FAMS @F1@
0 @I2@ INDI
1 NAME Maren /Hansen/
1 SEX F
1 BIRT
2 DATE 1822
1 DEAT
2 DATE 1895
1 FAMS @F1@
0 @I3@ INDI
1 NAME Niels /Jensen/
1 SEX M
1 BIRT
2 DATE 1850
1 DEAT
2 DATE 1920
1 FAMC @F1@
1 FAMS @F3@
0 @I4@ INDI
1 NAME Anders /Madsen/
1 SEX M
1 BIRT
2 DATE 1825
1 DEAT
2 DATE 1899
1 FAMS @F2@
0 @I5@ INDI
1 NAME Karen /Olsen/
1 SEX F
1 BIRT
2 DATE 1827
1 DEAT
2 DATE 1901
1 FAMS @F2@
0 @I6@ INDI
1 NAME Kirsten /Andersdatter/
1 SEX F
1 BIRT
2 DATE 1852
1 DEAT
2 DATE 1925
1 FAMC @F2@
1 FAMS @F3@
0 @I7@ INDI
1 NAME Peter /Nielsen/
1 SEX M
1 BIRT
2 DATE 1880
1 DEAT
2 DATE 1955
1 FAMC @F3@
0 @I8@ INDI
1 NAME Sofie /Nielsen/
1 SEX F
1 BIRT
2 DATE 1882
1 DEAT
2 DATE 1960
1 FAMC @F3@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
0 @F2@ FAM
1 HUSB @I4@
1 WIFE @I5@
1 CHIL @I6@
0 @F3@ FAM
1 HUSB @I3@
1 WIFE @I6@
1 CHIL @I7@
1 CHIL @I8@
0 TRLR`;
  const ast = parseGedcom(ged);
  return applyPrivacyFilter(normalizeGedcom(ast), {
    mode: 'full',
    referenceYear: 2026,
  });
}

describe('TS-STAGE3-CHARTS: Visual Charts & Posters', () => {
  it('TC-CHART-01: layout traversal guards cycles and respects privacy modes', () => {
    const model = loadSyntheticModel('redact');
    // Inject a cycle for testing safety
    model.families['F_CYCLE'] = {
      id: 'F_CYCLE',
      xref: '@F_CYCLE@',
      husbandId: 'I3',
      childrenIds: ['I1'],
      events: [],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };
    model.individuals['I1'].familyIdsAsChild.push('F_CYCLE');
    model.individuals['I3'].familyIdsAsSpouse.push('F_CYCLE');

    const anc = buildAncestorTree(model, 'I3', 6);
    assert.equal(anc.individual.id, 'I3');
    assert.ok(anc.father);
    assert.ok(anc.mother);

    const desc = buildDescendantTree(model, 'I1', 6);
    assert.equal(desc.individual.id, 'I1');

    // Redacted living individual should have label "Living" and no media
    const living = model.individuals['I3'];
    assert.equal(living.isLiving, true);
    assert.equal(living.mediaIds.length, 0);
    assert.equal(getPrimaryPortrait(living, model), undefined);

    const excluded = loadSyntheticModel('exclude');
    assert.equal(excluded.individuals['I3'], undefined);
  });

  it('TC-CHART-02: pedigree chart renders valid SVG with Ahnentafel, escaping, and en/da i18n', () => {
    const model = buildMultiGenModel();
    // Inject XML special chars in a name to verify escaping
    model.individuals['I7'].names[0].full = 'Peter <Test> & "Son"';

    const en = renderPedigreeChart(model, { rootId: 'I7', lang: 'en', maxGenerations: 4 });
    assert.equal(en.type, 'pedigree');
    assert.equal(en.generations, 3);
    assert.equal(en.peopleCount, 7);
    assert.match(en.svg, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.match(en.svg, /Pedigree Chart/);
    assert.match(en.svg, /Peter &lt;Test&gt; &amp; &quot;Son&quot;/);
    assert.match(en.svg, /class="chart-badge">1</);
    assert.match(en.svg, /class="chart-badge">2</);
    assert.match(en.svg, /class="chart-badge">3</);
    assert.match(en.svg, /Gen 1/);
    assert.doesNotMatch(en.svg, /NaN|Infinity/);

    const da = renderPedigreeChart(model, { rootId: 'I7', lang: 'da', maxGenerations: 4 });
    assert.match(da.svg, /lang="da"/);
    assert.match(da.svg, /Anetavle/);
    assert.match(da.svg, /generationer/);
  });

  it('TC-CHART-03: fan chart renders valid SVG arcs with finite coordinates', () => {
    const model = buildMultiGenModel();
    const res = renderFanChart(model, { rootId: 'I7', lang: 'en', maxGenerations: 3 });

    assert.equal(res.type, 'fan');
    assert.equal(res.generations, 3);
    assert.equal(res.peopleCount, 7);
    assert.match(res.svg, /Fan Chart/);
    assert.match(res.svg, /<path d="M [-\d.]+ [-\d.]+ A /);
    assert.match(res.svg, /rotate\([-\d.]+\)/);
    assert.doesNotMatch(res.svg, /NaN|Infinity|undefined/);

    // Deceased person with birth year but no death year should display `YYYY–?`
    delete model.individuals['I1'].death;
    const withUnknownDeath = renderFanChart(model, { rootId: 'I7', lang: 'da', maxGenerations: 3 });
    assert.match(withUnknownDeath.svg, /1820–\?/);

    // Missing birth + known death -> `?–YYYY`; both missing deceased -> `?–?`; both missing living -> `?–nulevende`
    delete model.individuals['I2'].birth;
    delete model.individuals['I4'].birth;
    delete model.individuals['I4'].death;
    delete model.individuals['I5'].birth;
    delete model.individuals['I5'].death;
    model.individuals['I5'].isLiving = true;
    const withMissingDates = renderFanChart(model, { rootId: 'I7', lang: 'da', maxGenerations: 3 });
    assert.match(withMissingDates.svg, /\?–1895/);
    assert.match(withMissingDates.svg, /\?–\?/);
    assert.match(withMissingDates.svg, /\?–nulevende/);
  });

  it('TC-CHART-04: descendants chart pairs spouses and avoids overlapping cards', () => {
    const model = buildMultiGenModel();
    const res = renderDescendantsChart(model, { rootId: 'I1', lang: 'en', maxGenerations: 4 });

    assert.equal(res.type, 'descendants');
    assert.equal(res.generations, 3);
    assert.ok(res.peopleCount >= 5);
    assert.match(res.svg, /Descendant Chart/);
    assert.match(res.svg, /data-id="I1"/);
    assert.match(res.svg, /data-id="I2"/);
    assert.match(res.svg, /data-id="I7"/);
    assert.match(res.svg, /data-id="I8"/);

    // Parse card bounding boxes and confirm no two cards overlap
    const cardRegex = /<g class="person-card"[^>]*><rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g;
    const boxes: Array<{ x: number; y: number; w: number; h: number }> = [];
    let m: RegExpExecArray | null;
    while ((m = cardRegex.exec(res.svg)) !== null) {
      boxes.push({
        x: Number(m[1]),
        y: Number(m[2]),
        w: Number(m[3]),
        h: Number(m[4]),
      });
    }
    assert.ok(boxes.length >= 5);
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlapsX = a.x < b.x + b.w && a.x + a.w > b.x;
        const overlapsY = a.y < b.y + b.h && a.y + a.h > b.y;
        assert.equal(overlapsX && overlapsY, false, `Cards ${i} and ${j} overlap`);
      }
    }

    // Two-partner regression: descendant sits BETWEEN Partner 1 and Partner 2
    model.individuals['I9'] = {
      id: 'I9',
      xref: '@I9@',
      names: [{ full: 'Partner Two', notes: [], sources: [] }],
      sex: 'F',
      events: [],
      attributes: [],
      familyIdsAsSpouse: ['F4'],
      familyIdsAsChild: [],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
      isLiving: false,
    };
    model.families['F4'] = {
      id: 'F4',
      xref: '@F4@',
      husbandId: 'I1',
      wifeId: 'I9',
      childrenIds: [],
      events: [{ tag: 'DIV', notes: [], sources: [], mediaIds: [] }],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };
    model.individuals['I1'].familyIdsAsSpouse.push('F4');

    const twoP = renderDescendantsChart(model, { rootId: 'I1', lang: 'en', maxGenerations: 3 });
    const getCardX = (id: string) => {
      const m = twoP.svg.match(new RegExp(`data-id="${id}"><rect x="([\\d.]+)"`));
      assert.ok(m, `Missing card ${id}`);
      return Number(m[1]);
    };
    const xP1 = getCardX('I2');
    const xRoot = getCardX('I1');
    const xP2 = getCardX('I9');
    assert.ok(xP1 < xRoot && xRoot < xP2, `Expected I2 (${xP1}) < I1 (${xRoot}) < I9 (${xP2})`);
    assert.match(twoP.svg, /chart-link-divorced/);
    assert.match(twoP.svg, /stroke-dasharray:\s*4 4/);
    assert.match(twoP.svg, /class="chart-legend"/);
    assert.match(twoP.svg, /Union \/ Married/);
    assert.match(twoP.svg, /Divorced \/ Separated/);
  });

  it('TC-CHART-05: bowtie chart renders left/right ancestor wings and children below', () => {
    const model = buildMultiGenModel();
    const bowtieData = buildBowtieData(model, { familyId: 'F3', maxGenerations: 3 });
    assert.equal(bowtieData.left?.id, 'I3');
    assert.equal(bowtieData.right?.id, 'I6');
    assert.equal(bowtieData.children.length, 2);
    assert.equal(bowtieData.totalPeople, 8);

    const res = renderBowtieChart(model, { familyId: 'F3', lang: 'da', maxGenerations: 3 });
    assert.equal(res.type, 'bowtie');
    assert.equal(res.peopleCount, 8);
    assert.match(res.svg, /Sløjfeoversigt/);
    assert.match(res.svg, /Børn/);
    assert.match(res.svg, /data-id="I1"/);
    assert.match(res.svg, /data-id="I4"/);
    assert.match(res.svg, /data-id="I7"/);
    assert.match(res.svg, /data-id="I8"/);
    assert.doesNotMatch(res.svg, /NaN|Infinity/);

    // Verify long names wrap onto two lines (<tspan>) rather than truncating early
    const wrapped = wrapTextLines('Niels "Nuller" Frederik Lindbæk Madsen', 24, 2);
    assert.equal(wrapped.length, 2);
    assert.equal(wrapped[0].includes('…'), false);
    model.individuals['I3'].names[0].full = 'Niels "Nuller" Frederik Lindbæk Madsen';
    const longRes = renderBowtieChart(model, { familyId: 'F3', lang: 'da', maxGenerations: 3 });
    assert.match(longRes.svg, /<tspan x="/);
  });

  it('TC-CHART-06: Stage 4-ready --photos prefers localFile over remote file', () => {
    const model = loadSyntheticModel('redact');
    const soren = model.individuals['I1'];
    const mediaId = soren.mediaIds[0];
    assert.ok(mediaId);
    const media = model.media[mediaId];
    media.file = 'https://example.com/expired.jpg';
    media.localFile = '../media/soren.jpg';

    const resolved = getPrimaryPortrait(soren, model);
    assert.ok(resolved);
    assert.equal(resolved.src, '../media/soren.jpg');
    assert.equal(resolved.isLocal, true);

    const withPhotos = renderPedigreeChart(model, { rootId: 'I3', includePhotos: true });
    assert.match(withPhotos.svg, /href="\.\.\/media\/soren\.jpg"/);
    assert.match(withPhotos.svg, /<clipPath id="ped-clip-/);

    const withoutPhotos = renderPedigreeChart(model, { rootId: 'I3', includePhotos: false });
    assert.doesNotMatch(withoutPhotos.svg, /<image /);
  });

  it('TC-CHART-07: themes and print wrapper produce valid HTML with @page CSS', () => {
    const model = buildMultiGenModel();
    const modern = renderPedigreeChart(model, { rootId: 'I7', theme: 'modern', page: 'a3' });
    assert.match(modern.svg, /width="420mm" height="297mm"/);

    const mono = renderFanChart(model, { rootId: 'I7', theme: 'mono', page: 'a4' });
    assert.match(mono.svg, /fill="#ffffff"/);

    const html = renderPrintWrapperHtml(modern, { page: 'a3', theme: 'modern' });
    assert.match(html, /^<!DOCTYPE html>/);
    assert.match(html, /@page \{ size: 420mm 297mm; margin: 0; \}/);
    assert.match(html, /window\.print\(\)/);
    assert.match(html, /<svg /);
    assert.doesNotMatch(html, /<\?xml/);
  });

  it('TC-CHART-08: staggers 3+ active union bus lanes, expands non-root levelHeight, and aligns lone child', () => {
    const model: FamilyTreeModel = {
      meta: { privacyMode: 'full', customFields: {} },
      individuals: {},
      families: {},
      sources: {},
      media: {},
      notes: {},
    };
    const addInd = (id: string, full: string, sex: 'M' | 'F') => {
      model.individuals[id] = {
        id,
        xref: `@${id}@`,
        names: [{ full, notes: [], sources: [] }],
        sex,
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
      };
    };

    // Root R -> 1 union -> Child C (non-root with 4 partners, 3 of whom have children)
    addInd('R', 'Root', 'M');
    addInd('RP', 'Root Partner', 'F');
    addInd('C', 'Center Child', 'M');
    addInd('P1', 'Partner One', 'F');
    addInd('P2', 'Partner Two', 'F');
    addInd('P3', 'Partner Three', 'F');
    addInd('P4', 'Partner Four', 'F');
    addInd('K1', 'Kid One', 'M');
    addInd('K1B', 'Kid One B', 'F');
    addInd('K2', 'Kid Two', 'F');
    addInd('K2B', 'Kid Two B', 'M');
    addInd('K3', 'Kid Three', 'M');
    addInd('K3B', 'Kid Three B', 'F');

    model.families['FR'] = {
      id: 'FR',
      xref: '@FR@',
      husbandId: 'R',
      wifeId: 'RP',
      childrenIds: ['C'],
      events: [],
      mediaIds: [],
      noteIds: [],
      inlineNotes: [],
      sources: [],
      customFields: {},
    };
    model.individuals['R'].familyIdsAsSpouse.push('FR');
    model.individuals['RP'].familyIdsAsSpouse.push('FR');
    model.individuals['C'].familyIdsAsChild.push('FR');

    const unionDefs: Array<[string, string, string[]]> = [
      ['F1', 'P1', ['K1', 'K1B']],
      ['F2', 'P2', ['K2', 'K2B']],
      ['F3', 'P3', ['K3', 'K3B']],
      ['F4', 'P4', []],
    ];
    for (const [fid, pid, kids] of unionDefs) {
      model.families[fid] = {
        id: fid,
        xref: `@${fid}@`,
        husbandId: 'C',
        wifeId: pid,
        childrenIds: kids,
        events: [],
        mediaIds: [],
        noteIds: [],
        inlineNotes: [],
        sources: [],
        customFields: {},
      };
      model.individuals['C'].familyIdsAsSpouse.push(fid);
      model.individuals[pid].familyIdsAsSpouse.push(fid);
      for (const kid of kids) model.individuals[kid].familyIdsAsChild.push(fid);
    }

    const res = renderDescendantsChart(model, { rootId: 'R', lang: 'en', maxGenerations: 4 });

    // 1. Dynamic levelHeight expanded above default 122px to accommodate non-root 4-partner rails & 3 bus lanes
    const cardY = (id: string) => {
      const m = res.svg.match(new RegExp(`data-id="${id}"><rect x="[\\d.]+" y="([\\d.]+)"`));
      assert.ok(m, `Missing card ${id}`);
      return Number(m[1]);
    };
    const levelHeight = cardY('C') - cardY('R');
    assert.ok(levelHeight > 122, `Expected expanded levelHeight > 122, got ${levelHeight}`);

    // 2. Per-mother column alignment: each partner sits centered directly over her own children (zero crossing columns)
    const cardBounds = (id: string) => {
      const m = res.svg.match(
        new RegExp(`data-id="${id}"><rect x="([\\d.]+)" y="([\\d.]+)" width="([\\d.]+)"`)
      );
      assert.ok(m, `Missing card ${id}`);
      const x = Number(m[1]);
      const w = Number(m[3]);
      return { x, w, cx: x + w / 2, right: x + w };
    };
    const p1 = cardBounds('P1');
    const p2 = cardBounds('P2');
    const p3 = cardBounds('P3');
    const k1 = cardBounds('K1');
    const k1b = cardBounds('K1B');
    const k2 = cardBounds('K2');
    const k2b = cardBounds('K2B');
    const k3 = cardBounds('K3');
    const k3b = cardBounds('K3B');

    assert.ok(Math.abs(p1.cx - (k1.cx + k1b.cx) / 2) < 1, 'P1 should center over K1/K1B');
    assert.ok(Math.abs(p2.cx - (k2.cx + k2b.cx) / 2) < 1, 'P2 should center over K2/K2B');
    assert.ok(Math.abs(p3.cx - (k3.cx + k3b.cx) / 2) < 1, 'P3 should center over K3/K3B');
    assert.ok(k1b.right < k2.x, 'P1 children must stay left of P2 children');
    assert.ok(k2b.right < k3.x, 'P2 children must stay left of P3 children');

    // 3. Clean simple lone-child chart has razor-straight vertical drop line (coupleGap === siblingGap)
    const simpleModel = buildMultiGenModel();
    simpleModel.families['F3'].childrenIds = ['I7'];
    const loneRes = renderDescendantsChart(simpleModel, { rootId: 'I3', lang: 'en', maxGenerations: 3 });
    const getCx = (id: string) => {
      const m = loneRes.svg.match(new RegExp(`data-id="${id}"><rect x="([\\d.]+)" y="[\\d.]+" width="([\\d.]+)"`));
      assert.ok(m, `Missing card ${id}`);
      return Number(m[1]) + Number(m[2]) / 2;
    };
    const unionMid = (getCx('I3') + getCx('I6')) / 2;
    assert.equal(getCx('I7'), unionMid);
  });
});
