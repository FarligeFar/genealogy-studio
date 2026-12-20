/**
 * Stage 4 Interactive Static Website Renderer.
 * Emits a self-contained, zero-dependency static site in `output/site/`
 * complete with embedded Stage 3 SVG charts and local media integration.
 */

import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { renderBowtieChart } from '../charts/bowtie.js';
import { renderDescendantsChart } from '../charts/descendants.js';
import { renderFanChart } from '../charts/fan.js';
import { ChartThemeName } from '../charts/layout.js';
import { renderPedigreeChart } from '../charts/pedigree.js';
import { getLocale, LocaleCode } from '../i18n.js';
import { sanitizeFileSegment } from '../media/cache.js';
import { getDisplayName } from '../model-utils.js';
import { escapeHtml } from '../text.js';
import { FamilyTreeModel, MediaObject } from '../types.js';
import { getSiteCss, getSiteJs } from './assets.js';
import { buildSiteData, SiteChartEntry, SiteChartSet } from './data.js';

export interface SiteRenderOptions {
  outDir: string;
  lang?: LocaleCode;
  title?: string;
  theme?: ChartThemeName;
  rootId?: string;
  chartRootIds?: string[];
  familyId?: string;
  generations?: number;
  includePhotos?: boolean;
  includeCharts?: boolean;
  copyMedia?: boolean;
  sourceFile?: string;
}

export interface SiteRenderResult {
  outDir: string;
  indexPath: string;
  peopleCount: number;
  familiesCount: number;
  sourcesCount: number;
  mediaCount: number;
  cachedMediaCount: number;
  chartsCount: number;
  copiedMediaCount: number;
}

function toPosix(p: string): string {
  return p.replace(/\\/g, '/');
}

/** Escape `</` inside embedded JS strings so `</script>` can never break HTML parsing. */
function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Return a shallow-cloned model whose `media[id].localFile` paths are rewritten
 * relative to `siteDir` (used when embedding SVG markup directly inside `index.html`).
 */
function rewriteModelLocalFilesForSite(
  model: FamilyTreeModel,
  siteDir: string,
  copyMedia: boolean
): FamilyTreeModel {
  const media: Record<string, MediaObject> = {};
  for (const [id, m] of Object.entries(model.media)) {
    if (m.localFile) {
      const rel = copyMedia
        ? `media/${basename(m.localFile)}`
        : toPosix(relative(siteDir, m.localFile));
      media[id] = { ...m, localFile: rel };
    } else {
      media[id] = m;
    }
  }
  return { ...model, media };
}

/** Rewrite site-relative `media/...` or `../media/...` hrefs inside standalone `charts/*.svg`. */
function rewriteSvgMediaPathsForChartsDir(svg: string, siteDir: string, chartsDir: string): string {
  return svg.replace(/href="([^"]+)"/g, (full, href: string) => {
    if (/^(https?:|data:|#)/i.test(href)) return full;
    const absTarget = resolve(siteDir, href);
    const relFromCharts = toPosix(relative(chartsDir, absTarget));
    return `href="${relFromCharts}"`;
  });
}

function generateCharts(
  model: FamilyTreeModel,
  opts: SiteRenderOptions,
  siteDir: string
): { chartSets: SiteChartSet[]; chartSvgs: Record<string, string>; totalCharts: number } {
  const includeCharts = opts.includeCharts !== false;
  if (!includeCharts) {
    return { chartSets: [], chartSvgs: {}, totalCharts: 0 };
  }

  const lang = opts.lang ?? 'en';
  const locale = getLocale(lang);
  const theme = opts.theme ?? 'classic';
  const copyMedia = Boolean(opts.copyMedia);
  const includePhotos = opts.includePhotos !== false;
  const maxGenerations = opts.generations ?? 5;
  const chartsDir = join(siteDir, 'charts');
  mkdirSync(chartsDir, { recursive: true });

  const modelForCharts = rewriteModelLocalFilesForSite(model, siteDir, copyMedia);
  const requestedRoots = [
    ...(opts.rootId ? [opts.rootId] : []),
    ...(opts.chartRootIds ?? []),
  ];
  const uniqueRoots: string[] = [];
  for (const rid of requestedRoots) {
    if (model.individuals[rid] && !uniqueRoots.includes(rid)) {
      uniqueRoots.push(rid);
    }
  }
  if (uniqueRoots.length === 0) {
    const firstId = Object.keys(model.individuals)[0];
    if (firstId) uniqueRoots.push(firstId);
  }

  const chartSets: SiteChartSet[] = [];
  const chartSvgs: Record<string, string> = {};
  let totalCharts = 0;

  for (const rootId of uniqueRoots) {
    const rootInd = model.individuals[rootId];
    if (!rootInd) continue;
    const rootName = getDisplayName(rootInd, locale);
    const safeRoot = sanitizeFileSegment(rootId);
    const charts: SiteChartEntry[] = [];

    const specs: Array<{
      type: 'pedigree' | 'fan' | 'descendants' | 'bowtie';
      run: () => ReturnType<typeof renderPedigreeChart>;
    }> = [
      {
        type: 'pedigree',
        run: () =>
          renderPedigreeChart(modelForCharts, {
            type: 'pedigree',
            lang,
            theme,
            rootId,
            maxGenerations,
            includePhotos,
            ...(opts.sourceFile ? { sourceFile: opts.sourceFile } : {}),
          }),
      },
      {
        type: 'fan',
        run: () =>
          renderFanChart(modelForCharts, {
            type: 'fan',
            lang,
            theme,
            rootId,
            maxGenerations,
            includePhotos,
            ...(opts.sourceFile ? { sourceFile: opts.sourceFile } : {}),
          }),
      },
      {
        type: 'descendants',
        run: () =>
          renderDescendantsChart(modelForCharts, {
            type: 'descendants',
            lang,
            theme,
            rootId,
            maxGenerations,
            includePhotos,
            ...(opts.sourceFile ? { sourceFile: opts.sourceFile } : {}),
          }),
      },
      {
        type: 'bowtie',
        run: () =>
          renderBowtieChart(modelForCharts, {
            type: 'bowtie',
            lang,
            theme,
            rootId,
            ...(opts.familyId ? { familyId: opts.familyId } : {}),
            maxGenerations: Math.min(maxGenerations, 4),
            includePhotos,
            ...(opts.sourceFile ? { sourceFile: opts.sourceFile } : {}),
          }),
      },
    ];

    for (const spec of specs) {
      try {
        const res = spec.run();
        const relFile = `charts/${safeRoot}-${spec.type}.svg`;
        const absFile = join(siteDir, relFile);
        const standaloneSvg = rewriteSvgMediaPathsForChartsDir(res.svg, siteDir, chartsDir);
        writeFileSync(absFile, standaloneSvg, 'utf8');

        // Inline version uses siteDir-relative image paths
        chartSvgs[relFile] = res.svg;
        charts.push({
          type: spec.type,
          label: locale.chart.chartTypes[spec.type],
          file: relFile,
          title: res.title,
          width: res.width,
          height: res.height,
          peopleCount: res.peopleCount,
          generations: res.generations,
        });
        totalCharts += 1;
      } catch {
        // e.g. bowtie skipped if person has no qualifying family
      }
    }

    if (charts.length > 0) {
      chartSets.push({ rootId, rootName, charts });
    }
  }

  return { chartSets, chartSvgs, totalCharts };
}

function copyCachedMediaIntoSite(model: FamilyTreeModel, siteDir: string): number {
  const targetDir = join(siteDir, 'media');
  mkdirSync(targetDir, { recursive: true });
  const copied = new Set<string>();

  for (const m of Object.values(model.media)) {
    if (!m.localFile || !existsSync(m.localFile)) continue;
    const name = basename(m.localFile);
    if (copied.has(name)) continue;
    const dest = join(targetDir, name);
    copyFileSync(m.localFile, dest);
    copied.add(name);
  }
  return copied.size;
}

function renderIndexHtml(
  title: string,
  lang: LocaleCode,
  theme: ChartThemeName,
  sourceFile: string,
  generatedAt: string,
  privacyLabel: string
): string {
  const locale = getLocale(lang);
  const s = locale.site;
  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale.htmlLang)}">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="styles.css"/>
</head>
<body data-theme="${escapeHtml(theme)}">
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="#/">${escapeHtml(title)}</a>
      <nav class="nav" aria-label="Main navigation">
        <a href="#/" data-route="overview">${escapeHtml(s.navOverview)}</a>
        <a href="#/people" data-route="people">${escapeHtml(s.navPeople)}</a>
        <a href="#/families" data-route="families">${escapeHtml(s.navFamilies)}</a>
        <a href="#/sources" data-route="sources">${escapeHtml(s.navSources)}</a>
        <a href="#/media" data-route="media">${escapeHtml(s.navMedia)}</a>
        <a href="#/charts" data-route="charts">${escapeHtml(s.navCharts)}</a>
      </nav>
    </div>
  </header>

  <main id="app" class="container"></main>

  <div id="lightbox" class="lightbox hidden" aria-hidden="true"></div>

  <footer class="footer">
    ${escapeHtml(s.sourceLabel)}: ${escapeHtml(sourceFile)} ·
    ${escapeHtml(s.privacyLabel)}: ${escapeHtml(privacyLabel)} ·
    ${escapeHtml(s.generatedLabel)}: ${escapeHtml(generatedAt)} ·
    ${escapeHtml(s.footerNote)}
  </footer>

  <script src="data.js"></script>
  <script src="charts.js"></script>
  <script src="app.js"></script>
</body>
</html>
`;
}

/**
 * Render the complete Stage 4 interactive static website into `opts.outDir`.
 */
export function renderSite(
  model: FamilyTreeModel,
  opts: SiteRenderOptions
): SiteRenderResult {
  const siteDir = resolve(opts.outDir);
  mkdirSync(siteDir, { recursive: true });

  const lang = opts.lang ?? 'en';
  const locale = getLocale(lang);
  const theme = opts.theme ?? 'classic';
  const copyMedia = Boolean(opts.copyMedia);

  const copiedMediaCount = copyMedia ? copyCachedMediaIntoSite(model, siteDir) : 0;
  const { chartSets, chartSvgs, totalCharts } = generateCharts(model, opts, siteDir);

  const payload = buildSiteData(model, {
    lang,
    theme,
    siteDir,
    copyMedia,
    chartSets,
    ...(opts.title ? { title: opts.title } : {}),
    ...(opts.rootId ? { rootId: opts.rootId } : {}),
    ...(opts.sourceFile ? { sourceFile: opts.sourceFile } : {}),
  });

  const indexPath = join(siteDir, 'index.html');
  writeFileSync(join(siteDir, 'styles.css'), getSiteCss(), 'utf8');
  writeFileSync(join(siteDir, 'data.js'), `window.TREE_DATA = ${safeJsonForScript(payload)};\n`, 'utf8');
  writeFileSync(join(siteDir, 'charts.js'), `window.CHART_SVGS = ${safeJsonForScript(chartSvgs)};\n`, 'utf8');
  writeFileSync(join(siteDir, 'app.js'), getSiteJs(), 'utf8');
  writeFileSync(
    indexPath,
    renderIndexHtml(
      payload.meta.title,
      lang,
      theme,
      payload.meta.sourceFile,
      payload.meta.generatedAt,
      locale.book.privacyModes[model.meta.privacyMode]
    ),
    'utf8'
  );

  return {
    outDir: siteDir,
    indexPath,
    peopleCount: payload.stats.individuals,
    familiesCount: payload.stats.families,
    sourcesCount: payload.stats.sources,
    mediaCount: payload.stats.media,
    cachedMediaCount: payload.stats.cachedMedia,
    chartsCount: totalCharts,
    copiedMediaCount,
  };
}
