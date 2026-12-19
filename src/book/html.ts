import { getLocale, LocaleStrings } from '../i18n.js';
import { FamilyTreeModel } from '../types.js';
import { buildPersonBiography, PersonBiography } from './biography.js';
import { BookPlan } from './planner.js';

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function linkifyEscaped(escapedText: string): string {
  return escapedText.replace(/https?:\/\/[^\s<>"']+/g, (match) => {
    // Strip common trailing punctuation outside the URL
    const trimmed = match.replace(/[.,;:!?)]+$/, '');
    const trailing = match.slice(trimmed.length);
    return `<a href="${trimmed}" target="_blank" rel="noopener">${trimmed}</a>${trailing}`;
  });
}

function renderCitations(nums: number[]): string {
  if (nums.length === 0) return '';
  return `<sup class="cites">${nums.map((n) => `<a href="#source-${n}">[${n}]</a>`).join('')}</sup>`;
}

function renderPersonCard(
  bio: PersonBiography,
  includedIds: Set<string>,
  locale: LocaleStrings,
  relationLabel?: string
): string {
  const personLink = (id: string, name: string): string =>
    includedIds.has(id)
      ? `<a href="#person-${escapeHtml(id)}">${escapeHtml(name)}</a>`
      : escapeHtml(name);

  const portraitHtml = bio.portraitSrc
    ? `<div class="portrait"><img src="${escapeHtml(bio.portraitSrc)}" alt="${escapeHtml(bio.displayName)}" loading="lazy" onerror="this.parentElement.style.display='none'" /></div>`
    : '';

  const altHtml =
    bio.alternateNames.length > 0
      ? `<div class="alt-names">${bio.alternateNames.map(escapeHtml).join(' · ')}</div>`
      : '';

  const parentsHtml = `<p class="parents"><strong>${escapeHtml(locale.book.parents)}:</strong> ${bio.parents
    .map((p) => `${escapeHtml(p.role)}: ${p.id ? personLink(p.id, p.name) : escapeHtml(p.name)}`)
    .join(' · ')}</p>`;

  const factsHtml =
    bio.facts.length > 0
      ? `<ul class="facts">${bio.facts
          .map(
            (f) =>
              `<li><strong>${escapeHtml(f.label)}:</strong> ${linkifyEscaped(escapeHtml(f.text))}${renderCitations(f.citations)}</li>`
          )
          .join('')}</ul>`
      : '';

  const familiesHtml =
    bio.families.length > 0
      ? `<div class="families">${bio.families
          .map((fam) => {
            const spousePart = fam.spouseName
              ? fam.spouseId
                ? personLink(fam.spouseId, fam.spouseName)
                : escapeHtml(fam.spouseName)
              : escapeHtml(locale.bio.unknown);
            const marrPart = fam.marriageText ? ` (${linkifyEscaped(escapeHtml(fam.marriageText))})` : '';
            const otherFamEventsPart =
              fam.otherEvents.length > 0
                ? fam.otherEvents
                    .map(
                      (fe) =>
                        `<div class="children"><strong>${escapeHtml(fe.label)}:</strong> ${linkifyEscaped(escapeHtml(fe.text))}</div>`
                    )
                    .join('')
                : '';
            const kidsPart =
              fam.children.length > 0
                ? `<div class="children"><strong>${escapeHtml(locale.book.children)}:</strong> ${fam.children
                    .map((c) => {
                      const yr = c.birthYear ? ` (${c.birthYear})` : '';
                      return `${personLink(c.id, c.name)}${yr}`;
                    })
                    .join(', ')}</div>`
                : '';
            return `<div class="family-link"><strong>${escapeHtml(fam.relationshipLabel)}:</strong> ${spousePart}${marrPart}${renderCitations(fam.citations)}${otherFamEventsPart}${kidsPart}</div>`;
          })
          .join('')}</div>`
      : '';

  const notesHtml =
    bio.notes.length > 0
      ? `<div class="notes">${bio.notes
          .map((n) => `<p>${linkifyEscaped(escapeHtml(n)).replace(/\n/g, '<br />')}</p>`)
          .join('')}</div>`
      : '';

  const badge = relationLabel
    ? `<span class="badge">${escapeHtml(relationLabel)}</span>`
    : '';

  const familySectionHtml =
    parentsHtml || familiesHtml
      ? `<section class="family-section">${parentsHtml}${familiesHtml}</section>`
      : '';

  return `<article class="person-card" id="person-${escapeHtml(bio.id)}">
  <div class="person-header">
    <div>
      <h3>${badge}${escapeHtml(bio.displayName)}${renderCitations(bio.citations)}</h3>
      ${bio.lifespan ? `<div class="lifespan">${escapeHtml(bio.lifespan)} · <span class="rec-id">${escapeHtml(bio.id)}</span></div>` : `<div class="lifespan"><span class="rec-id">${escapeHtml(bio.id)}</span></div>`}
      ${altHtml}
    </div>
    ${portraitHtml}
  </div>
  ${familySectionHtml}
  ${factsHtml}
  ${notesHtml}
</article>`;
}

/**
 * Render a self-contained, print-ready HTML family book.
 */
export function renderBookHtml(model: FamilyTreeModel, plan: BookPlan): string {
  const locale = getLocale(plan.lang);
  const includedIds = new Set<string>();
  for (const ch of plan.chapters) {
    for (const e of ch.entries) {
      includedIds.add(e.individual.id);
    }
  }

  const tocHtml = plan.chapters
    .map(
      (ch) =>
        `<li><a href="#${escapeHtml(ch.id)}">${escapeHtml(ch.title)}</a> <span class="toc-meta">(${escapeHtml(ch.subtitle ?? '')})</span></li>`
    )
    .join('');

  const chaptersHtml = plan.chapters
    .map((ch) => {
      const cards = ch.entries
        .map((entry) => {
          const bio = buildPersonBiography(entry.individual, model, plan.sourceNumberById, locale);
          return renderPersonCard(bio, includedIds, locale, entry.relationLabel);
        })
        .join('\n');

      return `<section class="chapter" id="${escapeHtml(ch.id)}">
  <header class="chapter-header">
    <h2>${escapeHtml(ch.title)}</h2>
    ${ch.subtitle ? `<p class="chapter-subtitle">${escapeHtml(ch.subtitle)}</p>` : ''}
  </header>
  ${cards}
</section>`;
    })
    .join('\n');

  const sourcesHtml =
    plan.sources.length > 0
      ? `<section class="chapter" id="chapter-sources">
  <header class="chapter-header">
    <h2>${escapeHtml(locale.book.sourcesTitle)}</h2>
    <p class="chapter-subtitle">${plan.sources.length} ${escapeHtml(locale.book.citedSources)}</p>
  </header>
  <ol class="sources-list">
    ${plan.sources
      .map((s) => {
        const parts = [s.source.title, s.source.author, s.source.publication, s.source.repository].filter(Boolean);
        const text = parts.length > 0 ? parts.join(' — ') : s.id;
        return `<li id="source-${s.number}">${escapeHtml(text)} <span class="rec-id">(${escapeHtml(s.id)})</span></li>`;
      })
      .join('\n    ')}
  </ol>
</section>`
      : '';

  const indexHtml =
    plan.index.length > 0
      ? `<section class="chapter" id="chapter-index">
  <header class="chapter-header">
    <h2>${escapeHtml(locale.book.indexTitle)}</h2>
    <p class="chapter-subtitle">${plan.index.length} ${escapeHtml(locale.book.namedIndividuals)}</p>
  </header>
  <ul class="index-list">
    ${plan.index
      .map(
        (item) =>
          `<li><a href="#person-${escapeHtml(item.individualId)}">${escapeHtml(item.name)}</a>${item.years ? ` <span class="idx-years">(${escapeHtml(item.years)})</span>` : ''}${item.ref ? ` <span class="idx-ref">${escapeHtml(item.ref)}</span>` : ''}</li>`
      )
      .join('\n    ')}
  </ul>
</section>`
      : '';

  const colophonHtml = `<section class="chapter colophon" id="chapter-colophon">
  <header class="chapter-header">
    <h2>${escapeHtml(locale.book.colophonTitle)}</h2>
  </header>
  <dl class="colophon-list">
    <dt>${escapeHtml(locale.book.mode)}</dt>
    <dd>${escapeHtml(locale.book.modes[plan.mode])}</dd>
    <dt>${escapeHtml(locale.book.source)}</dt>
    <dd>${escapeHtml(plan.sourceFile ?? locale.book.unknownGedcom)}</dd>
    <dt>${escapeHtml(locale.book.privacy)}</dt>
    <dd>${escapeHtml(locale.book.privacyModes[model.meta.privacyMode])}</dd>
    <dt>${escapeHtml(locale.book.generated)}</dt>
    <dd>${escapeHtml(plan.generatedAt)}</dd>
    <dt>${escapeHtml(locale.book.individuals)}</dt>
    <dd>${plan.totalPeople}</dd>
    <dt>${escapeHtml(locale.book.chapters)}</dt>
    <dd>${plan.chapters.length}</dd>
  </dl>
</section>`;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(plan.title)}</title>
  <style>
    @page {
      size: A4;
      margin: 20mm 18mm 22mm 18mm;
      @bottom-center {
        content: counter(page);
        font-family: Georgia, "Times New Roman", serif;
        font-size: 9pt;
        color: #5a6572;
      }
    }
    @page :first {
      @bottom-center {
        content: none;
      }
    }
    :root {
      --ink: #1e242b;
      --muted: #5a6572;
      --border: #d8dee6;
      --bg-soft: #f7f9fb;
      --accent: #2c4a6e;
      --font-book: Georgia, "Times New Roman", serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: var(--ink);
      background: #eef1f5;
      font-family: var(--font-book);
      font-variant-numeric: lining-nums;
      font-size: 10.5pt;
      line-height: 1.5;
    }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 20px;
      background: #1e242b;
      color: #fff;
      font-family: "Segoe UI", system-ui, sans-serif;
      font-size: 13px;
    }
    .toolbar button {
      background: #3b6ea5;
      color: #fff;
      border: 0;
      border-radius: 4px;
      padding: 7px 14px;
      font-size: 13px;
      cursor: pointer;
    }
    .toolbar button:hover { background: #2f5a87; }
    .book {
      max-width: 210mm;
      margin: 24px auto;
      background: #fff;
      padding: 22mm 20mm;
      box-shadow: 0 4px 24px rgba(0,0,0,0.08);
    }
    .title-page {
      text-align: center;
      padding: 80mm 12mm 60mm 12mm;
      margin-bottom: 0;
    }
    .title-page h1 {
      font-size: 28pt;
      margin: 0 0 12px 0;
      color: var(--accent);
    }
    .title-subtitle {
      color: var(--muted);
      font-size: 11pt;
      margin-top: 8px;
    }
    .toc {
      break-before: page;
      margin-top: 0;
      margin-bottom: 14mm;
    }
    .toc h2 {
      color: var(--accent);
      border-bottom: 2px solid var(--accent);
      padding-bottom: 4px;
    }
    .toc ul { columns: 2; column-gap: 24px; padding-left: 18px; }
    .toc li { margin-bottom: 4px; break-inside: avoid; }
    .toc-meta { color: var(--muted); font-size: 9pt; }
    .colophon-list {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 6px 18px;
      font-size: 10pt;
      max-width: 140mm;
    }
    .colophon-list dt { font-weight: 600; color: var(--muted); text-transform: capitalize; }
    .colophon-list dd { margin: 0; }
    .idx-ref {
      color: var(--accent);
      font-size: 8.5pt;
      font-variant-numeric: tabular-nums;
    }
    .chapter { break-before: page; margin-top: 14mm; }
    .chapter-header {
      border-bottom: 2px solid var(--accent);
      margin-bottom: 10px;
      padding-bottom: 4px;
      break-after: avoid;
      page-break-after: avoid;
    }
    .chapter-header h2 {
      margin: 0;
      font-size: 16pt;
      color: var(--accent);
    }
    .chapter-subtitle {
      margin: 2px 0 0 0;
      color: var(--muted);
      font-size: 9.5pt;
      font-style: italic;
    }
    .person-card {
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 10px 14px;
      margin-bottom: 10px;
      background: #fff;
    }
    .person-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      break-inside: avoid;
      break-after: avoid;
      page-break-after: avoid;
    }
    .person-header h3 {
      margin: 0;
      font-size: 12.5pt;
      color: var(--ink);
    }
    .badge {
      display: inline-block;
      background: var(--bg-soft);
      border: 1px solid var(--border);
      color: var(--accent);
      border-radius: 3px;
      padding: 1px 6px;
      font-size: 8.5pt;
      font-weight: 600;
      margin-right: 6px;
    }
    .lifespan, .alt-names {
      color: var(--muted);
      font-size: 9.2pt;
      margin-top: 2px;
    }
    .rec-id { font-size: 8.5pt; color: var(--muted); }
    .portrait img {
      width: 68px;
      height: 82px;
      object-fit: cover;
      border-radius: 3px;
      border: 1px solid var(--border);
    }
    .parents, .families, .notes { margin: 6px 0 0 0; font-size: 9.8pt; }
    .facts { margin: 6px 0 0 18px; padding: 0; font-size: 9.8pt; }
    .facts li { margin-bottom: 2px; break-inside: avoid; }
    .family-link {
      background: var(--bg-soft);
      padding: 5px 8px;
      border-left: 3px solid var(--accent);
      margin-top: 5px;
      break-inside: avoid;
    }
    .children { margin-top: 2px; }
    .notes {
      border-top: 1px dashed var(--border);
      padding-top: 5px;
      color: #333b44;
      font-style: italic;
    }
    .notes p { break-inside: avoid; }
    .cites { font-size: 7.5pt; margin-left: 2px; }
    .sources-list { padding-left: 34px; font-size: 9.5pt; }
    .sources-list li { margin-bottom: 4px; break-inside: avoid; }
    .index-list {
      columns: 3;
      column-gap: 18px;
      list-style: none;
      padding: 0;
      font-size: 9pt;
    }
    .index-list li { margin-bottom: 3px; break-inside: avoid; }
    .idx-years { color: var(--muted); }

    @media print {
      body { background: #fff; }
      .toolbar { display: none; }
      .book {
        margin: 0;
        padding: 0;
        max-width: none;
        box-shadow: none;
      }
      a { color: inherit; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>${escapeHtml(plan.title)}</strong> · ${plan.totalPeople} ${escapeHtml(locale.book.people)} · ${escapeHtml(locale.book.privacy)}: ${escapeHtml(locale.book.privacyModes[model.meta.privacyMode])}</span>
    <button type="button" onclick="window.print()">${escapeHtml(locale.book.printButton)}</button>
  </div>
  <main class="book">
    <section class="title-page">
      <h1>${escapeHtml(plan.title)}</h1>
      <div class="title-subtitle">
        <div>${plan.totalPeople} ${escapeHtml(locale.book.individuals)} · ${plan.chapters.length} ${escapeHtml(locale.book.chapters)}</div>
        <div>${escapeHtml(plan.generatedAt.slice(0, 10))}</div>
      </div>
    </section>

    <section class="toc">
      <h2>${escapeHtml(locale.book.tableOfContents)}</h2>
      <ul>
        ${tocHtml}
        ${plan.sources.length > 0 ? `<li><a href="#chapter-sources">${escapeHtml(locale.book.sourcesTitle)}</a></li>` : ''}
        ${plan.index.length > 0 ? `<li><a href="#chapter-index">${escapeHtml(locale.book.indexTitle)}</a></li>` : ''}
        <li><a href="#chapter-colophon">${escapeHtml(locale.book.colophonTitle)}</a></li>
      </ul>
    </section>

    ${chaptersHtml}
    ${sourcesHtml}
    ${indexHtml}
    ${colophonHtml}
  </main>
</body>
</html>
`;
}
