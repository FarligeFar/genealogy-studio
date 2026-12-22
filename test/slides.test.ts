/**
 * ============================================================================
 * IEEE 829 Test Specification — TS-STAGE5-SLIDES
 * ============================================================================
 * Test Suite ID : TS-STAGE5-SLIDES
 * Target Module : src/slides/planner.ts, src/slides/styles.ts, src/slides/renderer.ts
 * Fixtures      : Synthetic only (test/fixtures/synthetic.ts) — no private data
 *
 * Test Cases:
 *   TC-SLIDE-01 : Branch story mode (--root) builds title, embedded SVG chart,
 *                 generation slides, sources & colophon with ahnentafel badges.
 *   TC-SLIDE-02 : Couple story mode (--family) builds title, bowtie SVG, partner
 *                 spotlights, shared timeline with relationship status & children.
 *   TC-SLIDE-03 : Highlights/overview mode builds stats, top surnames, chart,
 *                 featured stories, sources & colophon with no hardcoded names.
 *   TC-SLIDE-04 : Localization (en vs. da) translates chrome, headings, badges,
 *                 and html[lang] attribute.
 *   TC-SLIDE-05 : Visual themes (classic, modern, mono) and @page landscape
 *                 Print-to-PDF rules + keyboard/hash navigation hooks.
 *   TC-SLIDE-06 : Stage 1 privacy parity (full | redact | exclude) masks or
 *                 omits living individuals and prevents leaked facts/photos.
 *   TC-SLIDE-07 : Media handling prefers localFile ?? file and excludes
 *                 MyHeritage _CUTOUT Y duplicates from gallery slides while
 *                 keeping them usable for portraits.
 *   TC-SLIDE-08 : XSS & URL safety escapes HTML/JSON payloads, neutralizes
 *                 </script>, and drops non-http(s) external links.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeGedcom } from '../src/normalizer.js';
import { parseGedcom } from '../src/parser.js';
import { applyPrivacyFilter } from '../src/privacy.js';
import { buildSlideDeck, isCutoutMedia, sanitizeHttpUrl } from '../src/slides/planner.js';
import { renderSlideDeckHtml } from '../src/slides/renderer.js';
import { FamilyTreeModel } from '../src/types.js';
import { SYNTHETIC_GEDCOM } from './fixtures/synthetic.js';

function buildSyntheticModel(privacyMode: 'full' | 'redact' | 'exclude' = 'redact'): FamilyTreeModel {
  const ast = parseGedcom(SYNTHETIC_GEDCOM);
  const raw = normalizeGedcom(ast);
  return applyPrivacyFilter(raw, { mode: privacyMode, referenceYear: 2026, maxLivingAge: 110 });
}

describe('TS-STAGE5-SLIDES — Stage 5 Slide Decks & Branch Stories', () => {
  it('TC-SLIDE-01: builds a branch story deck with embedded fan SVG and generation cards', () => {
    const model = buildSyntheticModel('redact');
    const deck = buildSlideDeck(model, {
      mode: 'branch',
      rootId: 'I3',
      generations: 3,
      lang: 'en',
      theme: 'classic',
    });

    assert.equal(deck.mode, 'branch');
    assert.equal(deck.lang, 'en');
    assert.ok(deck.slides.length >= 5);
    assert.equal(deck.slides[0].kind, 'title');
    assert.equal(deck.slides[1].kind, 'chart');
    assert.ok(deck.slides.some((s) => s.kind === 'generation'));
    // Empty sources slides are omitted so decks never include useless blank slides
    const srcSlide = deck.slides.find((s) => s.kind === 'sources');
    if (srcSlide && srcSlide.kind === 'sources') {
      assert.ok(srcSlide.sources.length > 0);
    }
    assert.equal(deck.slides[deck.slides.length - 1].kind, 'colophon');

    // Deck with zero sources must omit the sources slide completely
    const noSrcModel = buildSyntheticModel('redact');
    noSrcModel.sources = {};
    for (const ind of Object.values(noSrcModel.individuals)) ind.sources = [];
    for (const fam of Object.values(noSrcModel.families)) fam.sources = [];
    const noSrcDeck = buildSlideDeck(noSrcModel, { mode: 'highlights', lang: 'en' });
    assert.equal(noSrcDeck.slides.some((s) => s.kind === 'sources'), false);

    const html = renderSlideDeckHtml(deck);
    assert.match(html, /<svg[\s>]/);
    assert.match(html, /data-chart-type="fan"/);
    // Embedded SVG poster header is stripped so it does not duplicate the slide title
    assert.doesNotMatch(html, /<text[^>]*class="chart-title"/);
    assert.doesNotMatch(html, /<text[^>]*class="chart-subtitle"/);
    assert.match(html, /Søren Lindbæk/);
    assert.match(html, /Anna Møller/);
    assert.match(html, /#1/);
  });

  it('TC-SLIDE-02: builds a couple story deck with bowtie SVG, partners, and shared timeline', () => {
    const model = buildSyntheticModel('redact');
    const deck = buildSlideDeck(model, {
      mode: 'couple',
      familyId: 'F1',
      lang: 'en',
      theme: 'modern',
    });

    assert.equal(deck.mode, 'couple');
    const chartSlide = deck.slides.find((s) => s.kind === 'chart');
    assert.ok(chartSlide && chartSlide.kind === 'chart');
    assert.equal(chartSlide.chartType, 'bowtie');
    // Couple slide combines both partners with the shared timeline & children
    const timeline = deck.slides.find((s) => s.kind === 'timeline');
    assert.ok(timeline && timeline.kind === 'timeline');
    assert.equal(timeline.partners?.length, 2);
    assert.equal(deck.slides.filter((s) => s.kind === 'person').length, 0);
    assert.equal(timeline.statusBadge, 'Married');
    assert.equal(timeline.isDivorced, false);
    assert.equal(timeline.children.length, 1);
    // Derived shared milestones (anniversaries + partner deaths) appear chronologically
    assert.ok(timeline.events.some((e) => e.label.includes('Silver wedding')));
    assert.ok(timeline.events.some((e) => e.label.includes('passed away')));

    const html = renderSlideDeckHtml(deck);
    assert.match(html, /data-chart-type="bowtie"/);
    assert.match(html, /Couple Story/);
  });

  it('TC-SLIDE-03: builds a highlights overview deck with stats, top surnames, and stories', () => {
    const model = buildSyntheticModel('redact');
    const deck = buildSlideDeck(model, {
      mode: 'highlights',
      maxStories: 3,
      lang: 'en',
    });

    assert.equal(deck.mode, 'highlights');
    const stats = deck.slides.find((s) => s.kind === 'stats');
    assert.ok(stats && stats.kind === 'stats');
    assert.ok(stats.stats.some((st) => st.value === '5'));
    assert.ok(stats.topSurnames.length > 0);
    const storySlides = deck.slides.filter((s) => s.kind === 'person');
    assert.ok(storySlides.length > 0 && storySlides.length <= 3);
    assert.ok(storySlides.every((s) => s.kind === 'person' && typeof s.score === 'number' && Boolean(s.scoreLegend)));
    const html = renderSlideDeckHtml(deck);
    assert.match(html, /Family Score: \d+/);
    assert.match(html, /score-legend/);
  });

  it('TC-SLIDE-04: localizes UI chrome, headings, and html[lang] for en and da', () => {
    const model = buildSyntheticModel('redact');
    const enHtml = renderSlideDeckHtml(buildSlideDeck(model, { mode: 'highlights', lang: 'en' }));
    const daHtml = renderSlideDeckHtml(buildSlideDeck(model, { mode: 'highlights', lang: 'da' }));

    assert.match(enHtml, /<html lang="en">/);
    assert.match(enHtml, /Family History Highlights/);
    assert.match(enHtml, /Print \/ PDF/);
    assert.match(enHtml, /aria-label="Slide controls"/);

    assert.match(daHtml, /<html lang="da">/);
    assert.match(daHtml, /Slægtshistoriens højdepunkter/);
    assert.match(daHtml, /Udskriv \/ PDF/);
    assert.match(daHtml, /aria-label="Slide-styring"/);
    assert.match(daHtml, /Nulevende/);
  });

  it('TC-SLIDE-05: supports classic/modern/mono themes, landscape print CSS, and keyboard navigation', () => {
    const model = buildSyntheticModel('redact');
    for (const theme of ['classic', 'modern', 'mono'] as const) {
      const html = renderSlideDeckHtml(buildSlideDeck(model, { mode: 'highlights', theme }));
      assert.match(html, new RegExp(`data-theme="${theme}"`));
      assert.match(html, /@page\s*\{[^}]*size:\s*landscape/s);
      assert.match(html, /@media print/);
      assert.match(html, /ArrowRight/);
      assert.match(html, /ArrowLeft/);
      assert.match(html, /hashchange/);
      assert.match(html, /#slide-/);
      assert.match(html, /id="btn-overview"/);
      assert.match(html, /id="overview-overlay"/);
      assert.match(html, /id="btn-fullscreen"/);
    }
  });

  it('TC-SLIDE-06: enforces Stage 1 privacy parity across full, redact, and exclude modes', () => {
    const fullHtml = renderSlideDeckHtml(
      buildSlideDeck(buildSyntheticModel('full'), { mode: 'branch', rootId: 'I3', lang: 'en' })
    );
    assert.match(fullHtml, /Freja Lindbæk/);

    const redactHtml = renderSlideDeckHtml(
      buildSlideDeck(buildSyntheticModel('redact'), { mode: 'branch', rootId: 'I3', lang: 'en' })
    );
    assert.doesNotMatch(redactHtml, /Freja Lindbæk/);
    assert.doesNotMatch(redactHtml, /freja\.jpg/);
    assert.match(redactHtml, /Living/);

    const excludeModel = buildSyntheticModel('exclude');
    assert.equal(excludeModel.individuals['I3'], undefined);
    const excludeHtml = renderSlideDeckHtml(
      buildSlideDeck(excludeModel, { mode: 'couple', familyId: 'F1', lang: 'en' })
    );
    assert.doesNotMatch(excludeHtml, /Freja Lindbæk/);
    assert.doesNotMatch(excludeHtml, /freja\.jpg/);
  });

  it('TC-SLIDE-07: prefers localFile over file and hides _CUTOUT Y duplicates in gallery slides', () => {
    const model = buildSyntheticModel('redact');
    model.media['O_NORMAL'] = {
      id: 'O_NORMAL',
      file: 'https://example.com/remote-normal.jpg',
      localFile: 'media/I1-O_NORMAL.jpg',
      form: 'jpg',
      title: 'Normal Portrait',
      isPrimary: false,
      notes: [],
      customFields: {},
    };
    model.media['O_CUTOUT'] = {
      id: 'O_CUTOUT',
      file: 'https://example.com/remote-cutout.jpg',
      localFile: 'media/I1-O_CUTOUT.jpg',
      form: 'jpg',
      title: 'Profile Cutout',
      isPrimary: true,
      isCutout: true,
      notes: [],
      customFields: { _CUTOUT: ['Y'] },
    };
    model.individuals['I1'].mediaIds = ['O_CUTOUT', 'O_NORMAL'];

    assert.equal(isCutoutMedia(model.media['O_CUTOUT']), true);
    assert.equal(isCutoutMedia(model.media['O_NORMAL']), false);

    const deck = buildSlideDeck(model, { mode: 'couple', familyId: 'F1', lang: 'en' });
    const titleSlide = deck.slides.find((s) => s.kind === 'title');
    assert.ok(titleSlide && titleSlide.kind === 'title');
    // Portrait slot keeps primary cutout and prefers localFile
    assert.ok(titleSlide.portraits.some((p) => p.src === 'media/I1-O_CUTOUT.jpg'));

    const gallery = deck.slides.find((s) => s.kind === 'gallery');
    assert.ok(gallery && gallery.kind === 'gallery');
    // Gallery excludes _CUTOUT Y duplicates, prefers localFile, and tags people + relationships
    const normalPhoto = gallery.photos.find((p) => p.id === 'O_NORMAL');
    assert.ok(normalPhoto && normalPhoto.src === 'media/I1-O_NORMAL.jpg');
    assert.ok(normalPhoto.tagged.some((t) => t.name === 'Søren Lindbæk' && t.role === 'Partner'));
    assert.ok(!gallery.photos.some((p) => p.id === 'O_CUTOUT'));
  });

  it('TC-SLIDE-08: escapes XSS payloads and allows only http/https external URLs', () => {
    assert.equal(sanitizeHttpUrl('javascript:alert(1)'), undefined);
    assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>'), undefined);
    assert.equal(sanitizeHttpUrl('https://example.org/record?id=1'), 'https://example.org/record?id=1');

    const model = buildSyntheticModel('redact');
    model.individuals['I1'].inlineNotes.push('Hello <script>alert("xss")</script> </script>');
    model.individuals['I1'].customFields['WWW'] = [
      'javascript:alert(1)',
      'https://example.org/safe-link',
    ];

    const deck = buildSlideDeck(model, {
      mode: 'highlights',
      title: 'Title <img src=x onerror=alert(1)> </script>',
      lang: 'en',
    });
    const html = renderSlideDeckHtml(deck);

    assert.doesNotMatch(html, /<script>alert\("xss"\)<\/script>/);
    assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
    assert.doesNotMatch(html, /href="javascript:/i);
    assert.match(html, /https:\/\/example\.org\/safe-link/);
    assert.match(html, /\\u003c\/script>/);
  });
});
