/**
 * Stage 6 — Data Quality Toolbox report renderers (Markdown, JSON, interactive HTML).
 * Zero runtime dependencies; full XSS escaping via escapeHtml().
 */

import { getLocale, LocaleCode } from '../i18n.js';
import { formatLocalTimestamp } from '../model-utils.js';
import { escapeHtml } from '../text.js';
import {
  FindingCategory,
  FindingSeverity,
  QualityFinding,
  QualityToolboxReport,
} from './sniffers.js';

export type QualityThemeName = 'classic' | 'modern' | 'mono';

export interface QualityRenderOptions {
  lang?: LocaleCode;
  theme?: QualityThemeName;
  maxItems?: number;
}

const SEVERITY_ORDER: FindingSeverity[] = ['high', 'medium', 'low'];

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function getEffectiveMaxItems(report: QualityToolboxReport, options: QualityRenderOptions): number {
  const raw = options.maxItems ?? report.meta.maxItems;
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : report.meta.maxItems;
}

/**
 * Render a Markdown report grouped by severity (high | medium | low) and category.
 */
export function renderQualityMarkdown(
  report: QualityToolboxReport,
  options: QualityRenderOptions = {}
): string {
  const locale = getLocale(options.lang ?? 'en');
  const q = locale.quality;
  const maxItems = getEffectiveMaxItems(report, options);
  const generated = formatLocalTimestamp(new Date(report.meta.generatedAt));

  const lines: string[] = [];
  lines.push(`# Genealogy Studio — ${q.reportTitle}`);
  lines.push('');
  lines.push(`> ${q.reportSubtitle}`);
  lines.push('');
  lines.push(`- **${q.sourceLabel}:** ${report.meta.source}`);
  lines.push(`- **${q.versionLabel}:** ${report.meta.version}`);
  lines.push(`- **${q.encodingLabel}:** ${report.meta.encoding}`);
  lines.push(`- **${q.privacyLabel}:** \`${report.meta.privacyMode}\``);
  lines.push(`- **${q.minSeverityLabel}:** \`${report.meta.minSeverity}\``);
  lines.push(`- **${q.fuzzyDistanceLabel}:** \`${report.meta.fuzzyDistance}\``);
  lines.push(`- **${q.generatedLabel}:** ${generated}`);
  lines.push('');

  lines.push(`## ${q.summaryTitle}`);
  lines.push('');
  lines.push('| Metric | Count |');
  lines.push('| --- | ---: |');
  lines.push(`| ${q.kpiTotalFindings} | ${report.findings.length} |`);
  lines.push(`| ${q.kpiHigh} | ${report.countsBySeverity.high} |`);
  lines.push(`| ${q.kpiMedium} | ${report.countsBySeverity.medium} |`);
  lines.push(`| ${q.kpiLow} | ${report.countsBySeverity.low} |`);
  lines.push(`| ${q.kpiIndividuals} | ${report.baseline.stats.individualsCount} |`);
  lines.push(`| ${q.kpiFamilies} | ${report.baseline.stats.familiesCount} |`);
  lines.push(`| ${q.kpiSources} | ${report.baseline.stats.sourcesCount} |`);
  lines.push(`| ${q.kpiEventsWithoutSource} | ${report.completeness.eventsWithoutSource} |`);
  lines.push(`| ${q.kpiFamiliesWithoutSource} | ${report.completeness.familiesWithoutSource} |`);
  lines.push(`| ${q.kpiCitationsWithoutLocator} | ${report.completeness.citationsWithoutLocator} |`);
  lines.push(`| ${q.kpiDisconnectedComponents} | ${report.completeness.disconnectedComponents} |`);
  lines.push('');

  lines.push(`## ${q.validationTitle}`);
  lines.push('');
  if (report.validation.valid) {
    lines.push(`- ${q.validationValid}`);
  } else {
    lines.push(`- **${q.validationInvalid(report.validation.errors.length)}**`);
  }
  if (report.validation.warnings.length > 0) {
    lines.push(`- ${q.validationWarnings(report.validation.warnings.length)}`);
  }
  lines.push('');

  for (const sev of SEVERITY_ORDER) {
    const sevFindings = report.findings.filter((f) => f.severity === sev);
    lines.push(`## ${q.severities[sev]} (${sevFindings.length})`);
    lines.push('');
    if (sevFindings.length === 0) {
      lines.push(q.noFindings);
      lines.push('');
      continue;
    }

    const byCat = new Map<FindingCategory, QualityFinding[]>();
    for (const f of sevFindings) {
      const list = byCat.get(f.category) ?? [];
      list.push(f);
      byCat.set(f.category, list);
    }

    for (const [cat, items] of byCat.entries()) {
      lines.push(`### ${q.categories[cat]} (${items.length})`);
      lines.push('');
      const slice = items.slice(0, maxItems);
      for (const item of slice) {
        const codeLabel = q.codeLabels[item.code] ?? item.code;
        lines.push(`- **${codeLabel}** (\`${item.code}\`) — \`${item.recordId}\` ${item.label}: ${item.detail}`);
        if (item.evidence) {
          lines.push(`  - *${q.evidenceLabel}:* ${item.evidence}`);
        }
        if (item.refs && item.refs.length > 0) {
          lines.push(`  - *${q.refsLabel}:* ${item.refs.join(', ')}`);
        }
        if (item.suggestion) {
          lines.push(`  - *${q.suggestionLabel}:* ${item.suggestion}`);
        }
      }
      if (items.length > maxItems) {
        lines.push(`- *${q.truncatedNote(slice.length, items.length)}*`);
      }
      lines.push('');
    }
  }

  lines.push('---');
  lines.push(`*${q.footerNote}*`);
  lines.push('');

  return lines.join('\n');
}

/**
 * Render structured machine-readable JSON output.
 */
export function renderQualityJson(
  report: QualityToolboxReport,
  options: QualityRenderOptions = {}
): string {
  const maxItems = getEffectiveMaxItems(report, options);
  const payload = {
    meta: report.meta,
    validation: {
      valid: report.validation.valid,
      errorCount: report.validation.errors.length,
      warningCount: report.validation.warnings.length,
      errors: report.validation.errors.slice(0, maxItems),
      warnings: report.validation.warnings.slice(0, maxItems),
    },
    stats: report.baseline.stats,
    completeness: report.completeness,
    countsBySeverity: report.countsBySeverity,
    countsByCategory: report.countsByCategory,
    totalFindingsBeforeFilter: report.totalFindingsBeforeFilter,
    totalFindings: report.findings.length,
    truncated: report.findings.length > maxItems,
    findings: report.findings.slice(0, maxItems),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

interface ThemePalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  high: string;
  highBg: string;
  medium: string;
  mediumBg: string;
  low: string;
  lowBg: string;
  fontBody: string;
  fontHeading: string;
}

const THEMES: Record<QualityThemeName, ThemePalette> = {
  classic: {
    bg: '#faf6ee',
    surface: '#fffdf8',
    surfaceAlt: '#f2e8d5',
    border: '#d3c2a8',
    text: '#2c2219',
    muted: '#6e5c48',
    accent: '#6b4c35',
    high: '#991b1b',
    highBg: '#fee2e2',
    medium: '#92400e',
    mediumBg: '#fef3c7',
    low: '#1e40af',
    lowBg: '#dbeafe',
    fontBody: `'Segoe UI', system-ui, -apple-system, Arial, sans-serif`,
    fontHeading: `Georgia, 'Times New Roman', serif`,
  },
  modern: {
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceAlt: '#f1f5f9',
    border: '#cbd5e1',
    text: '#0f172a',
    muted: '#475569',
    accent: '#1e3a5f',
    high: '#b91c1c',
    highBg: '#fef2f2',
    medium: '#b45309',
    mediumBg: '#fffbeb',
    low: '#1d4ed8',
    lowBg: '#eff6ff',
    fontBody: `'Segoe UI', system-ui, -apple-system, Arial, sans-serif`,
    fontHeading: `'Segoe UI', system-ui, -apple-system, Arial, sans-serif`,
  },
  mono: {
    bg: '#ffffff',
    surface: '#ffffff',
    surfaceAlt: '#f4f4f5',
    border: '#d4d4d8',
    text: '#111827',
    muted: '#52525b',
    accent: '#18181b',
    high: '#111827',
    highBg: '#e4e4e7',
    medium: '#27272a',
    mediumBg: '#f4f4f5',
    low: '#3f3f46',
    lowBg: '#fafafa',
    fontBody: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`,
    fontHeading: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`,
  },
};

/**
 * Render a self-contained interactive HTML dashboard for Stage 6 quality findings.
 */
export function renderQualityHtml(
  report: QualityToolboxReport,
  options: QualityRenderOptions = {}
): string {
  const locale = getLocale(options.lang ?? 'en');
  const q = locale.quality;
  const themeName: QualityThemeName = options.theme ?? 'classic';
  const t = THEMES[themeName];
  const maxItems = getEffectiveMaxItems(report, options);
  const generated = formatLocalTimestamp(new Date(report.meta.generatedAt));
  const cappedFindings = report.findings.slice(0, maxItems);
  const isTruncated = report.findings.length > cappedFindings.length;

  const clientData = {
    findings: cappedFindings,
    labels: {
      severities: q.severities,
      categories: q.categories,
      codeLabels: q.codeLabels,
      evidence: q.evidenceLabel,
      refs: q.refsLabel,
      suggestion: q.suggestionLabel,
      record: q.recordLabel,
      noFindings: q.noFindings,
      showingCount: '__SHOWN__ / __TOTAL__',
    },
  };

  const uniqueCodes = [...new Set(cappedFindings.map((f) => f.code))].sort((a, b) =>
    (q.codeLabels[a] ?? a).localeCompare(q.codeLabels[b] ?? b, locale.collation)
  );
  const codeOptions = uniqueCodes
    .map((code) => `<option value="${escapeHtml(code)}">${escapeHtml(q.codeLabels[code] ?? code)}</option>`)
    .join('\n');

  const categoryButtons = (
    ['consistency', 'dirty-notes', 'name-tag-anomalies', 'duplicate-facts', 'fuzzy-places', 'privacy-risk', 'completeness', 'baseline', 'integrity'] as FindingCategory[]
  )
    .map(
      (cat) =>
        `<button type="button" class="pill" data-category="${escapeHtml(cat)}">${escapeHtml(q.categories[cat])} <span class="pill-count">${report.countsByCategory[cat]}</span></button>`
    )
    .join('\n');

  const kpiCards: Array<{
    label: string;
    value: number;
    tone: string;
    action?: { kind: 'reset' | 'severity' | 'code' | 'recordType'; value: string };
  }> = [
    { label: q.kpiTotalFindings, value: report.findings.length, tone: '', action: { kind: 'reset', value: 'all' } },
    { label: q.kpiHigh, value: report.countsBySeverity.high, tone: 'kpi-high', action: { kind: 'severity', value: 'high' } },
    { label: q.kpiMedium, value: report.countsBySeverity.medium, tone: 'kpi-medium', action: { kind: 'severity', value: 'medium' } },
    { label: q.kpiLow, value: report.countsBySeverity.low, tone: 'kpi-low', action: { kind: 'severity', value: 'low' } },
    { label: q.kpiIndividuals, value: report.baseline.stats.individualsCount, tone: '', action: { kind: 'recordType', value: 'INDI' } },
    { label: q.kpiFamilies, value: report.baseline.stats.familiesCount, tone: '', action: { kind: 'recordType', value: 'FAM' } },
    { label: q.kpiSources, value: report.baseline.stats.sourcesCount, tone: '', action: { kind: 'recordType', value: 'SOUR' } },
    { label: q.kpiDisconnectedComponents, value: report.completeness.disconnectedComponents, tone: '', action: { kind: 'code', value: 'disconnected_island' } },
    { label: q.kpiEventsWithoutSource, value: report.completeness.eventsWithoutSource, tone: 'kpi-static' },
    { label: q.kpiFamiliesWithoutSource, value: report.completeness.familiesWithoutSource, tone: 'kpi-static' },
    { label: q.kpiCitationsWithoutLocator, value: report.completeness.citationsWithoutLocator, tone: '', action: { kind: 'code', value: 'citation_missing_locator' } },
  ];

  const kpiHtml = kpiCards
    .map((card) => {
      if (!card.action) {
        return `<div class="kpi ${card.tone}"><div class="kpi-value">${card.value}</div><div class="kpi-label">${escapeHtml(card.label)}</div></div>`;
      }
      return (
        `<button type="button" class="kpi kpi-btn ${card.tone}" data-kpi-kind="${escapeHtml(card.action.kind)}" data-kpi-value="${escapeHtml(card.action.value)}">` +
        `<div class="kpi-value">${card.value}</div>` +
        `<div class="kpi-label">${escapeHtml(card.label)}</div>` +
        `</button>`
      );
    })
    .join('\n');

  const validationStatus = report.validation.valid
    ? `<span class="badge badge-ok">${escapeHtml(q.validationValid)}</span>`
    : `<span class="badge badge-high">${escapeHtml(q.validationInvalid(report.validation.errors.length))}</span>`;

  const truncatedBanner = isTruncated
    ? `<div class="banner">${escapeHtml(q.truncatedNote(cappedFindings.length, report.findings.length))}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}" data-theme="${escapeHtml(themeName)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(q.reportTitle)} — Genealogy Studio</title>
  <style>
    :root {
      --bg: ${t.bg};
      --surface: ${t.surface};
      --surface-alt: ${t.surfaceAlt};
      --border: ${t.border};
      --text: ${t.text};
      --muted: ${t.muted};
      --accent: ${t.accent};
      --high: ${t.high};
      --high-bg: ${t.highBg};
      --medium: ${t.medium};
      --medium-bg: ${t.mediumBg};
      --low: ${t.low};
      --low-bg: ${t.lowBg};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: ${t.fontBody};
      line-height: 1.5;
    }
    .container {
      max-width: 1180px;
      margin: 0 auto;
      padding: 24px 20px 48px;
    }
    header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 2px solid var(--border);
      padding-bottom: 16px;
      margin-bottom: 20px;
    }
    h1 {
      margin: 0 0 4px;
      font-family: ${t.fontHeading};
      font-size: 1.85rem;
      color: var(--accent);
    }
    .subtitle { margin: 0; color: var(--muted); font-size: 0.95rem; }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      margin-top: 10px;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .btn {
      background: var(--accent);
      color: #fff;
      border: 0;
      border-radius: 6px;
      padding: 8px 14px;
      cursor: pointer;
      font-size: 0.88rem;
      font-weight: 600;
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    .kpi {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px 14px;
      text-align: left;
      font-family: inherit;
    }
    .kpi-btn {
      cursor: pointer;
      transition: transform 0.08s ease, box-shadow 0.12s ease, border-color 0.12s ease;
    }
    .kpi-btn:hover {
      border-color: var(--accent);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      transform: translateY(-1px);
    }
    .kpi-btn.active {
      border-color: var(--accent);
      box-shadow: 0 0 0 2px var(--accent);
    }
    .kpi-static {
      background: var(--surface-alt);
      opacity: 0.9;
    }
    .kpi-value { font-size: 1.45rem; font-weight: 700; color: var(--text); }
    .kpi-label { font-size: 0.8rem; color: var(--muted); margin-top: 2px; }
    .kpi-high { border-left: 4px solid var(--high); }
    .kpi-medium { border-left: 4px solid var(--medium); }
    .kpi-low { border-left: 4px solid var(--low); }
    .controls {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px;
      margin-bottom: 16px;
    }
    .control-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      margin-bottom: 10px;
    }
    input[type="search"], select {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 0.9rem;
    }
    input[type="search"] { flex: 1 1 260px; }
    .pills { display: flex; flex-wrap: wrap; gap: 6px; }
    .pill {
      background: var(--surface-alt);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 0.8rem;
      cursor: pointer;
    }
    .pill.active {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }
    .pill-count { opacity: 0.78; font-weight: 600; margin-left: 2px; }
    .banner {
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 12px;
      margin-bottom: 12px;
      font-size: 0.86rem;
      color: var(--muted);
    }
    .status-line {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
      font-size: 0.88rem;
      color: var(--muted);
    }
    .finding {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 10px;
    }
    .finding-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }
    .badge {
      display: inline-block;
      border-radius: 999px;
      padding: 2px 8px;
      font-size: 0.74rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .badge-high { background: var(--high-bg); color: var(--high); border: 1px solid var(--high); }
    .badge-medium { background: var(--medium-bg); color: var(--medium); border: 1px solid var(--medium); }
    .badge-low { background: var(--low-bg); color: var(--low); border: 1px solid var(--low); }
    .badge-cat { background: var(--surface-alt); color: var(--text); border: 1px solid var(--border); text-transform: none; }
    .badge-ok { background: var(--surface-alt); color: var(--accent); border: 1px solid var(--border); text-transform: none; }
    .finding-title { font-weight: 700; }
    .finding-code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.8rem; color: var(--muted); }
    .finding-detail { margin: 4px 0; font-size: 0.92rem; }
    .finding-meta { font-size: 0.84rem; color: var(--muted); margin-top: 4px; }
    .finding-meta strong { color: var(--text); }
    .empty {
      background: var(--surface);
      border: 1px dashed var(--border);
      border-radius: 8px;
      padding: 24px;
      text-align: center;
      color: var(--muted);
    }
    footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 0.82rem;
    }
    @media print {
      .controls, .btn { display: none !important; }
      body { background: #fff; }
      .finding, .kpi { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>${escapeHtml(q.reportTitle)}</h1>
        <p class="subtitle">${escapeHtml(q.reportSubtitle)}</p>
        <div class="meta">
          <span><strong>${escapeHtml(q.sourceLabel)}:</strong> ${escapeHtml(report.meta.source)}</span>
          <span><strong>${escapeHtml(q.versionLabel)}:</strong> ${escapeHtml(report.meta.version)}</span>
          <span><strong>${escapeHtml(q.encodingLabel)}:</strong> ${escapeHtml(report.meta.encoding)}</span>
          <span><strong>${escapeHtml(q.privacyLabel)}:</strong> ${escapeHtml(report.meta.privacyMode)}</span>
          <span><strong>${escapeHtml(q.generatedLabel)}:</strong> ${escapeHtml(generated)}</span>
        </div>
      </div>
      <button type="button" class="btn" id="export-csv-btn">${escapeHtml(q.exportCsvButton)}</button>
      <button type="button" class="btn" onclick="window.print()">${escapeHtml(q.printButton)}</button>
    </header>

    <section class="kpis" id="kpi-grid">
      ${kpiHtml}
    </section>

    <div class="status-line">
      <div>${validationStatus} ${report.validation.warnings.length > 0 ? `<span class="badge badge-cat">${escapeHtml(q.validationWarnings(report.validation.warnings.length))}</span>` : ''}</div>
      <div id="count-label">${escapeHtml(q.showingCount(cappedFindings.length, cappedFindings.length))}</div>
    </div>

    ${truncatedBanner}

    <section class="controls">
      <div class="control-row">
        <input type="search" id="search-input" placeholder="${escapeHtml(q.searchPlaceholder)}" aria-label="${escapeHtml(q.searchPlaceholder)}" />
        <select id="severity-filter" aria-label="${escapeHtml(q.severityLabel)}">
          <option value="all">${escapeHtml(q.allSeverities)}</option>
          <option value="high">${escapeHtml(q.severities.high)}</option>
          <option value="medium">${escapeHtml(q.severities.medium)}</option>
          <option value="low">${escapeHtml(q.severities.low)}</option>
        </select>
        <select id="code-filter" aria-label="${escapeHtml(q.codeLabel)}">
          <option value="all">${escapeHtml(q.allCodes)}</option>
          ${codeOptions}
        </select>
      </div>
      <div class="pills" id="category-pills">
        <button type="button" class="pill active" data-category="all">${escapeHtml(q.allCategories)} <span class="pill-count">${cappedFindings.length}</span></button>
        ${categoryButtons}
      </div>
    </section>

    <main id="findings-list"></main>

    <footer>${escapeHtml(q.footerNote)}</footer>
  </div>

  <script>
    const DATA = ${safeJsonForScript(clientData)};
    let activeCategory = 'all';
    let activeSeverity = 'all';
    let activeCode = 'all';
    let activeRecordType = 'all';
    let query = '';
    let lastFiltered = DATA.findings;

    function esc(s) {
      return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function csvCell(s) {
      return '"' + String(s ?? '').replace(/"/g, '""') + '"';
    }

    function render() {
      const listEl = document.getElementById('findings-list');
      const countEl = document.getElementById('count-label');
      const qLower = query.trim().toLowerCase();

      const filtered = DATA.findings.filter((f) => {
        if (activeCategory !== 'all' && f.category !== activeCategory) return false;
        if (activeSeverity !== 'all' && f.severity !== activeSeverity) return false;
        if (activeCode !== 'all' && f.code !== activeCode) return false;
        if (activeRecordType !== 'all' && f.recordType !== activeRecordType) return false;
        if (!qLower) return true;
        const hay = [f.id, f.code, f.category, f.recordId, f.label, f.detail, f.evidence, (f.refs || []).join(' '), f.suggestion]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(qLower);
      });
      lastFiltered = filtered;

      countEl.textContent = filtered.length + ' / ' + DATA.findings.length;

      if (filtered.length === 0) {
        listEl.innerHTML = '<div class="empty">' + esc(DATA.labels.noFindings) + '</div>';
        return;
      }

      listEl.innerHTML = filtered.map((f) => {
        const sevLabel = DATA.labels.severities[f.severity] || f.severity;
        const catLabel = DATA.labels.categories[f.category] || f.category;
        const codeLabel = (DATA.labels.codeLabels && DATA.labels.codeLabels[f.code]) || f.code;
        const ev = f.evidence ? '<div class="finding-meta"><strong>' + esc(DATA.labels.evidence) + ':</strong> ' + esc(f.evidence) + '</div>' : '';
        const refs = f.refs && f.refs.length ? '<div class="finding-meta"><strong>' + esc(DATA.labels.refs) + ':</strong> ' + esc(f.refs.join(', ')) + '</div>' : '';
        const sug = f.suggestion ? '<div class="finding-meta"><strong>' + esc(DATA.labels.suggestion) + ':</strong> ' + esc(f.suggestion) + '</div>' : '';
        return (
          '<article class="finding">' +
            '<div class="finding-head">' +
              '<span class="badge badge-' + esc(f.severity) + '">' + esc(sevLabel) + '</span>' +
              '<span class="badge badge-cat">' + esc(catLabel) + '</span>' +
              '<span class="finding-title">' + esc(f.label) + '</span>' +
              '<span class="finding-code">' + esc(codeLabel) + ' · ' + esc(f.recordId) + '</span>' +
            '</div>' +
            '<div class="finding-detail">' + esc(f.detail) + '</div>' +
            ev + refs + sug +
          '</article>'
        );
      }).join('');
    }

    function syncCategoryPills() {
      document.querySelectorAll('#category-pills .pill').forEach((p) => {
        p.classList.toggle('active', p.getAttribute('data-category') === activeCategory);
      });
    }

    function clearActiveKpis() {
      document.querySelectorAll('#kpi-grid .kpi-btn').forEach((b) => b.classList.remove('active'));
    }

    document.getElementById('kpi-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-kpi-kind]');
      if (!btn) return;
      const kind = btn.getAttribute('data-kpi-kind');
      const val = btn.getAttribute('data-kpi-value') || 'all';

      activeCategory = 'all';
      activeSeverity = 'all';
      activeCode = 'all';
      activeRecordType = 'all';
      if (kind === 'reset') {
        query = '';
        document.getElementById('search-input').value = '';
      } else if (kind === 'severity') {
        activeSeverity = val;
      } else if (kind === 'code') {
        activeCode = val;
      } else if (kind === 'recordType') {
        activeRecordType = val;
      }

      document.getElementById('severity-filter').value = activeSeverity;
      document.getElementById('code-filter').value = activeCode;
      syncCategoryPills();
      clearActiveKpis();
      btn.classList.add('active');
      render();
      document.getElementById('findings-list').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    document.getElementById('search-input').addEventListener('input', (e) => {
      query = e.target.value || '';
      clearActiveKpis();
      render();
    });
    document.getElementById('severity-filter').addEventListener('change', (e) => {
      activeSeverity = e.target.value || 'all';
      clearActiveKpis();
      render();
    });
    document.getElementById('code-filter').addEventListener('change', (e) => {
      activeCode = e.target.value || 'all';
      clearActiveKpis();
      render();
    });
    document.getElementById('export-csv-btn').addEventListener('click', () => {
      const headers = ['id', 'severity', 'category', 'code', 'recordType', 'recordId', 'label', 'detail', 'evidence', 'refs', 'suggestion'];
      const rows = [headers.join(',')].concat(
        lastFiltered.map((f) => headers.map((h) => csvCell(h === 'refs' ? (f.refs || []).join('; ') : f[h])).join(','))
      );
      const blob = new Blob([rows.join('\\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'quality-findings.csv';
      a.click();
      URL.revokeObjectURL(url);
    });
    document.getElementById('category-pills').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-category]');
      if (!btn) return;
      activeCategory = btn.getAttribute('data-category') || 'all';
      activeRecordType = 'all';
      syncCategoryPills();
      clearActiveKpis();
      render();
    });

    render();
  </script>
</body>
</html>
`;
}
