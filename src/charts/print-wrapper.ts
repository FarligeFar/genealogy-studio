import { getLocale } from '../i18n.js';
import { ChartRenderResult, ChartThemeName, PageSize } from './layout.js';
import { escapeXml, getTheme, resolvePageSizeMm } from './theme.js';

export interface PrintWrapperOptions {
  page?: PageSize;
  theme?: ChartThemeName;
}

/**
 * Wrap a generated SVG chart in a self-contained HTML page with `@page` sizing
 * and a Print / Save as PDF button (zero-dependency browser PDF export).
 */
export function renderPrintWrapperHtml(
  result: ChartRenderResult,
  opts: PrintWrapperOptions = {}
): string {
  const locale = getLocale(result.lang);
  const theme = getTheme(opts.theme ?? 'classic');
  const page = opts.page ?? 'auto';
  const sizeMm = resolvePageSizeMm(page, result.width, result.height);

  const pageCssRule = sizeMm
    ? `@page { size: ${sizeMm.widthMm}mm ${sizeMm.heightMm}mm; margin: 0; }`
    : `@page { size: ${result.width >= result.height ? 'landscape' : 'portrait'}; margin: 8mm; }`;

  // Strip the XML declaration before embedding inline in HTML5
  const inlineSvg = result.svg.replace(/^<\?xml[^>]*\?>\s*/i, '');

  return `<!DOCTYPE html>
<html lang="${escapeXml(locale.htmlLang)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeXml(result.title)}</title>
  <style>
    ${pageCssRule}
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: #e9e6df;
      font-family: ${theme.fontFamily};
      color: ${theme.textPrimary};
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.65rem 1.25rem;
      background: #1e293b;
      color: #f8fafc;
      font-size: 0.9rem;
    }
    .toolbar-meta {
      opacity: 0.82;
      font-size: 0.82rem;
    }
    .print-btn {
      appearance: none;
      border: 0;
      border-radius: 6px;
      background: #3b82f6;
      color: #fff;
      padding: 0.45rem 0.95rem;
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
    }
    .print-btn:hover { background: #2563eb; }
    .canvas {
      display: flex;
      justify-content: center;
      padding: 1.5rem;
    }
    .sheet {
      background: ${theme.background};
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.14);
      max-width: 100%;
    }
    .sheet svg {
      display: block;
      width: 100%;
      height: auto;
      max-width: ${Math.round(result.width)}px;
    }
    @media print {
      body { background: ${theme.background}; }
      .toolbar { display: none; }
      .canvas { padding: 0; }
      .sheet {
        box-shadow: none;
        width: 100%;
      }
      .sheet svg {
        width: 100%;
        height: 100%;
        max-width: none;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>${escapeXml(result.title)}</strong>
      <span class="toolbar-meta"> · ${escapeXml(locale.chart.peopleCount(result.peopleCount))} · ${escapeXml(locale.chart.subtitleGenerations(result.generations))}</span>
    </div>
    <button class="print-btn" type="button" onclick="window.print()">${escapeXml(locale.chart.printButton)}</button>
  </div>
  <main class="canvas">
    <div class="sheet">
      ${inlineSvg}
    </div>
  </main>
</body>
</html>
`;
}
