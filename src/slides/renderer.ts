/**
 * Zero-dependency, self-contained HTML5 Slide Deck Renderer for Stage 5.
 * Escapes all text, attributes, and inline JSON; supports keyboard/click/hash
 * navigation, slide overview grid, fullscreen, and landscape Print-to-PDF.
 */

import { getLocale } from '../i18n.js';
import { escapeHtml } from '../text.js';
import { sanitizeHttpUrl, SlideContent, SlideDeck, SlidePersonCard } from './planner.js';
import { buildSlideDeckCss } from './styles.js';

function escapeJsonForScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function renderPersonCard(
  card: SlidePersonCard,
  spotlight: boolean,
  labels: { parents: string; partners: string; children: string }
): string {
  const avatar = card.portraitSrc
    ? `<img class="person-avatar" src="${escapeHtml(card.portraitSrc)}" alt="${escapeHtml(card.name)}" loading="lazy" onerror="this.style.display='none'">`
    : '';

  const ahn =
    card.ahnentafel !== undefined ? `<span class="ahn-badge">#${card.ahnentafel}</span>` : '';

  const factItems: string[] = card.facts.map(
    (f) => `<li><strong>${escapeHtml(f.label)}:</strong> ${escapeHtml(f.text)}</li>`
  );
  if (card.parentsLabel) {
    factItems.push(`<li><strong>${escapeHtml(labels.parents)}:</strong> ${escapeHtml(card.parentsLabel)}</li>`);
  }
  if (card.partnersLabel) {
    factItems.push(`<li><strong>${escapeHtml(labels.partners)}:</strong> ${escapeHtml(card.partnersLabel)}</li>`);
  }
  if (card.childrenCount && card.childrenCount > 0) {
    factItems.push(`<li><strong>${escapeHtml(labels.children)}:</strong> ${card.childrenCount}</li>`);
  }

  const noteHtml =
    spotlight && card.noteExcerpt
      ? `<p class="person-note">${escapeHtml(card.noteExcerpt)}</p>`
      : '';

  const safeLinks = card.websites
    .map((u) => sanitizeHttpUrl(u))
    .filter((u): u is string => Boolean(u));
  const linksHtml =
    spotlight && safeLinks.length > 0
      ? `<div class="person-links">${safeLinks
          .map((u) => `<a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">${escapeHtml(u)}</a>`)
          .join('')}</div>`
      : '';

  return `<article class="person-card${spotlight ? ' spotlight' : ''}">
  ${avatar}
  <div class="person-info">
    <div class="person-header">
      ${ahn}
      <span class="person-name">${escapeHtml(card.name)}</span>
    </div>
    <div class="person-span">${escapeHtml(card.lifespan)}</div>
    ${factItems.length > 0 ? `<ul class="fact-list">${factItems.join('')}</ul>` : ''}
    ${noteHtml}
    ${linksHtml}
  </div>
</article>`;
}

function renderSlideInner(slide: SlideContent, deck: SlideDeck): string {
  const locale = getLocale(deck.lang);
  const personLabels = {
    parents: locale.slides.parentsLabel,
    partners: locale.slides.partnersLabel,
    children: locale.slides.childrenLabel,
  };

  switch (slide.kind) {
    case 'title': {
      const portraits =
        slide.portraits.length > 0
          ? `<div class="title-portraits">${slide.portraits
              .map(
                (p) =>
                  `<img class="title-portrait" src="${escapeHtml(p.src)}" alt="${escapeHtml(p.alt)}" onerror="this.style.display='none'">`
              )
              .join('')}</div>`
          : '';
      const badges =
        slide.badges.length > 0
          ? `<div class="badge-row">${slide.badges.map((b) => `<span class="badge">${escapeHtml(b)}</span>`).join('')}</div>`
          : '';
      return `<div class="slide-body slide-title-layout">
  <div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
  ${portraits}
  <h1 class="slide-title">${escapeHtml(slide.title)}</h1>
  <div class="title-rule"></div>
  <p class="slide-subtitle">${escapeHtml(slide.subtitle)}</p>
  ${badges}
</div>`;
    }

    case 'stats': {
      const statsHtml = slide.stats
        .map(
          (s) =>
            `<div class="stat-card"><div class="stat-value">${escapeHtml(s.value)}</div><div class="stat-label">${escapeHtml(s.label)}</div></div>`
        )
        .join('');
      const surnamesHtml =
        slide.topSurnames.length > 0
          ? `<div class="surnames-box">
  <h3>${escapeHtml(locale.slides.topSurnamesTitle)}</h3>
  <div class="badge-row">${slide.topSurnames
    .map((s) => `<span class="badge">${escapeHtml(s.surname)} (${s.count})</span>`)
    .join('')}</div>
</div>`
          : '';
      return `<div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
<h2 class="slide-title">${escapeHtml(slide.title)}</h2>
<div class="slide-body">
  <div class="stats-grid">${statsHtml}</div>
  ${surnamesHtml}
</div>`;
    }

    case 'chart': {
      return `<div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
<h2 class="slide-title">${escapeHtml(slide.title)}</h2>
${slide.subtitle ? `<p class="slide-subtitle">${escapeHtml(slide.subtitle)}</p>` : ''}
<div class="slide-body">
  <div class="chart-frame" data-chart-type="${escapeHtml(slide.chartType)}">${slide.svg}</div>
</div>`;
    }

    case 'generation': {
      const few = slide.cards.length <= 2 ? ' few-cards' : '';
      return `<div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
<h2 class="slide-title">${escapeHtml(slide.title)}</h2>
<div class="slide-body">
  <div class="cards-grid${few}">${slide.cards.map((c) => renderPersonCard(c, false, personLabels)).join('')}</div>
</div>`;
    }

    case 'person': {
      const scoreBadge =
        slide.score !== undefined
          ? `<div class="slide-score-badge" title="${escapeHtml(slide.scoreLegend ?? '')}">${escapeHtml(locale.slides.scoreBadge(slide.score))}</div>`
          : '';
      const legendHtml = slide.scoreLegend
        ? `<p class="score-legend">${escapeHtml(slide.scoreLegend)}</p>`
        : '';
      return `${scoreBadge}<div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
<h2 class="slide-title">${escapeHtml(slide.title)}</h2>
<div class="slide-body">
  ${renderPersonCard(slide.person, true, personLabels)}
  ${legendHtml}
</div>`;
    }

    case 'timeline': {
      const badge = slide.statusBadge
        ? `<span class="badge${slide.isDivorced ? ' divorced' : ''}">${escapeHtml(slide.statusBadge)}</span>`
        : '';
      const partnersHtml =
        slide.partners && slide.partners.length > 0
          ? `<div class="couple-partners-row">${slide.partners
              .map((p) => renderPersonCard(p, false, personLabels))
              .join('')}</div>`
          : '';
      const eventsHtml =
        slide.events.length > 0
          ? `<ul class="timeline-list">${slide.events
              .map((e) => `<li><strong>${escapeHtml(e.label)}:</strong> ${escapeHtml(e.text)}</li>`)
              .join('')}</ul>`
          : `<p class="person-span">${escapeHtml(locale.slides.noEventsRecorded)}</p>`;
      const childrenHtml =
        slide.children.length > 0
          ? `<ul class="timeline-list">${slide.children
              .map((c) => `<li><strong>${escapeHtml(c.name)}</strong> — ${escapeHtml(c.yearSpan)}</li>`)
              .join('')}</ul>`
          : `<p class="person-span">—</p>`;

      return `<div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
<h2 class="slide-title">${escapeHtml(slide.title)} ${badge}</h2>
<div class="slide-body${partnersHtml ? ' couple-combined' : ''}">
  ${partnersHtml}
  <div class="timeline-split">
    <div class="panel-box">
      <h3>${escapeHtml(locale.slides.eyebrowTimeline)}</h3>
      ${eventsHtml}
    </div>
    <div class="panel-box">
      <h3>${escapeHtml(locale.slides.childrenTitle)} (${slide.children.length})</h3>
      ${childrenHtml}
    </div>
  </div>
</div>`;
    }

    case 'gallery': {
      const cards = slide.photos
        .map((p) => {
          const meta = [p.date, p.place].filter(Boolean).join(' · ');
          const tagsHtml =
            p.tagged.length > 0
              ? `<div class="photo-tags">${p.tagged
                  .map((t) => {
                    const label = t.role ? `${t.name} (${t.role})` : t.name;
                    return `<span class="photo-tag-chip">${escapeHtml(label)}</span>`;
                  })
                  .join('')}</div>`
              : '';
          return `<figure class="photo-card" data-media-id="${escapeHtml(p.id)}">
  <div class="photo-frame">
    <img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.title ?? locale.slides.galleryTitle)}" loading="lazy" onerror="this.parentElement.classList.add('broken')">
    <span class="photo-fallback">${escapeHtml(locale.slides.photoUnavailable)}</span>
  </div>
  <figcaption class="photo-caption">
    ${p.title ? `<strong>${escapeHtml(p.title)}</strong>` : ''}
    ${tagsHtml}
    ${meta ? `<div>${escapeHtml(meta)}</div>` : ''}
    ${p.caption ? `<div>${escapeHtml(p.caption)}</div>` : ''}
  </figcaption>
</figure>`;
        })
        .join('');
      return `<div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
<h2 class="slide-title">${escapeHtml(slide.title)}</h2>
${slide.subtitle ? `<p class="slide-subtitle">${escapeHtml(slide.subtitle)}</p>` : ''}
<div class="slide-body">
  <div class="gallery-grid">${cards}</div>
</div>`;
    }

    case 'sources': {
      const body =
        slide.sources.length > 0
          ? `<ol class="sources-list">${slide.sources
              .map((s) => `<li value="${s.number}">${escapeHtml(s.text)}</li>`)
              .join('')}</ol>`
          : `<p class="slide-subtitle">${escapeHtml(locale.slides.noSources)}</p>`;
      return `<div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
<h2 class="slide-title">${escapeHtml(slide.title)}</h2>
<div class="slide-body">${body}</div>`;
    }

    case 'colophon': {
      const rows = slide.rows
        .map((r) => `<tr><th>${escapeHtml(r.label)}</th><td>${escapeHtml(r.value)}</td></tr>`)
        .join('');
      return `<div class="slide-eyebrow">${escapeHtml(slide.eyebrow)}</div>
<h2 class="slide-title">${escapeHtml(slide.title)}</h2>
<div class="slide-body">
  <table class="colophon-table">${rows}</table>
  <p class="colophon-note">${escapeHtml(slide.footerNote)}</p>
</div>`;
    }
  }
}

function getSlideOverviewLabel(slide: SlideContent): string {
  if ('title' in slide && slide.title) return slide.title;
  return slide.eyebrow;
}

/**
 * Render a SlideDeck to a completely self-contained, zero-dependency HTML document.
 */
export function renderSlideDeckHtml(deck: SlideDeck): string {
  const locale = getLocale(deck.lang);
  const total = deck.slides.length;
  const css = buildSlideDeckCss(deck.theme);

  const slidesHtml = deck.slides
    .map((slide, idx) => {
      const num = idx + 1;
      const active = idx === 0 ? ' active' : '';
      const footer =
        slide.kind === 'title'
          ? ''
          : `<div class="slide-footer"><span>${escapeHtml(deck.title)}</span><span>${escapeHtml(locale.slides.slideCounter(num, total))}</span></div>`;
      return `<section class="slide${active}" id="slide-${num}" data-index="${idx}" data-kind="${slide.kind}" aria-label="${escapeHtml(getSlideOverviewLabel(slide))}">
  <div class="slide-accent-bar"></div>
  ${renderSlideInner(slide, deck)}
  ${footer}
</section>`;
    })
    .join('\n');

  const metaJson = escapeJsonForScript({
    title: deck.title,
    mode: deck.mode,
    lang: deck.lang,
    theme: deck.theme,
    total,
    slides: deck.slides.map((s, idx) => ({
      index: idx,
      eyebrow: s.eyebrow,
      title: getSlideOverviewLabel(s),
    })),
  });

  const script = `(function(){
  const meta = JSON.parse(document.getElementById('deck-meta').textContent);
  const slides = Array.from(document.querySelectorAll('.slide'));
  const prevBtn = document.getElementById('btn-prev');
  const nextBtn = document.getElementById('btn-next');
  const counterEl = document.getElementById('slide-counter');
  const progressEl = document.getElementById('progress-fill');
  const overviewEl = document.getElementById('overview-overlay');
  const overviewGrid = document.getElementById('overview-grid');
  const overviewBtn = document.getElementById('btn-overview');
  const closeOverviewBtn = document.getElementById('btn-overview-close');
  const fullBtn = document.getElementById('btn-fullscreen');
  const printBtn = document.getElementById('btn-print');
  let current = 0;

  function renderOverview() {
    overviewGrid.innerHTML = '';
    meta.slides.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'overview-tile' + (item.index === current ? ' current' : '');
      const sm = document.createElement('small');
      sm.textContent = (item.index + 1) + ' / ' + meta.total + ' · ' + item.eyebrow;
      const st = document.createElement('strong');
      st.textContent = item.title;
      btn.appendChild(sm);
      btn.appendChild(st);
      btn.addEventListener('click', () => {
        showSlide(item.index, true);
        overviewEl.classList.remove('open');
      });
      overviewGrid.appendChild(btn);
    });
  }

  function showSlide(index, updateHash) {
    const next = Math.max(0, Math.min(slides.length - 1, index));
    current = next;
    slides.forEach((s, i) => s.classList.toggle('active', i === current));
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === slides.length - 1;
    counterEl.textContent = (current + 1) + ' / ' + slides.length;
    progressEl.style.width = ((current + 1) / slides.length * 100).toFixed(2) + '%';
    if (updateHash && history.replaceState) {
      history.replaceState(null, '', '#slide-' + (current + 1));
    }
  }

  function toggleOverview() {
    const willOpen = !overviewEl.classList.contains('open');
    if (willOpen) renderOverview();
    overviewEl.classList.toggle('open', willOpen);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function syncFromHash() {
    const m = /^#slide-(\\d+)$/.exec(location.hash);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      if (Number.isFinite(n) && n >= 1 && n <= slides.length) {
        showSlide(n - 1, false);
        return;
      }
    }
    showSlide(0, false);
  }

  prevBtn.addEventListener('click', () => showSlide(current - 1, true));
  nextBtn.addEventListener('click', () => showSlide(current + 1, true));
  overviewBtn.addEventListener('click', toggleOverview);
  closeOverviewBtn.addEventListener('click', () => overviewEl.classList.remove('open'));
  fullBtn.addEventListener('click', toggleFullscreen);
  printBtn.addEventListener('click', () => window.print());

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && overviewEl.classList.contains('open')) {
      overviewEl.classList.remove('open');
      return;
    }
    if (overviewEl.classList.contains('open')) return;
    if (ev.key === 'ArrowRight' || ev.key === ' ' || ev.key === 'PageDown') {
      ev.preventDefault();
      showSlide(current + 1, true);
    } else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') {
      ev.preventDefault();
      showSlide(current - 1, true);
    } else if (ev.key === 'Home') {
      ev.preventDefault();
      showSlide(0, true);
    } else if (ev.key === 'End') {
      ev.preventDefault();
      showSlide(slides.length - 1, true);
    } else if (ev.key === 'o' || ev.key === 'O' || ev.key === 'g' || ev.key === 'G') {
      toggleOverview();
    } else if (ev.key === 'f' || ev.key === 'F') {
      toggleFullscreen();
    }
  });

  let touchStartX = null;
  document.addEventListener('touchstart', (ev) => {
    touchStartX = ev.changedTouches[0]?.screenX ?? null;
  }, { passive: true });
  document.addEventListener('touchend', (ev) => {
    if (touchStartX === null) return;
    const endX = ev.changedTouches[0]?.screenX ?? touchStartX;
    const dx = endX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 48) {
      showSlide(current + (dx < 0 ? 1 : -1), true);
    }
  }, { passive: true });

  window.addEventListener('hashchange', syncFromHash);
  syncFromHash();
})();`;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(deck.title)}</title>
<style>${css}</style>
</head>
<body data-theme="${escapeHtml(deck.theme)}" data-mode="${escapeHtml(deck.mode)}">
<main class="deck-stage">
${slidesHtml}
</main>
<div class="progress-track"><div class="progress-fill" id="progress-fill"></div></div>
<nav class="toolbar" aria-label="${escapeHtml(locale.slides.navControlsLabel)}">
  <div class="toolbar-group">
    <button type="button" id="btn-prev">${escapeHtml(locale.slides.navPrev)}</button>
    <span id="slide-counter">${escapeHtml(locale.slides.slideCounter(1, total))}</span>
    <button type="button" id="btn-next">${escapeHtml(locale.slides.navNext)}</button>
  </div>
  <span class="toolbar-hint">${escapeHtml(locale.slides.keyboardHint)}</span>
  <div class="toolbar-group">
    <button type="button" id="btn-overview">${escapeHtml(locale.slides.navOverview)}</button>
    <button type="button" id="btn-fullscreen">${escapeHtml(locale.slides.navFullscreen)}</button>
    <button type="button" id="btn-print">${escapeHtml(locale.slides.navPrint)}</button>
  </div>
</nav>
<aside class="overview-overlay" id="overview-overlay" aria-label="${escapeHtml(locale.slides.overviewTitle)}">
  <div class="overview-header">
    <h2>${escapeHtml(locale.slides.overviewTitle)}</h2>
    <button type="button" id="btn-overview-close" class="toolbar-btn">${escapeHtml(locale.slides.navClose)}</button>
  </div>
  <div class="overview-grid" id="overview-grid"></div>
</aside>
<script type="application/json" id="deck-meta">${metaJson}</script>
<script>${script}</script>
</body>
</html>
`;
}
