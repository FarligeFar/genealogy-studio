import { getLocale } from '../i18n.js';
import { FamilyTreeModel } from '../types.js';
import {
  buildAncestorTree,
  ChartRenderOptions,
  ChartRenderResult,
  flattenAncestorTree,
  formatLocalTimestamp,
  getDisplayName,
  getPrimaryPortrait,
  getYearSpan,
  measureAncestorTree,
  resolveDefaultRootId,
} from './layout.js';
import { escapeXml, getTheme, renderPersonCard, renderSvgDocument } from './theme.js';

export function renderPedigreeChart(
  model: FamilyTreeModel,
  opts: Partial<ChartRenderOptions> = {}
): ChartRenderResult {
  const lang = opts.lang ?? 'en';
  const locale = getLocale(lang);
  const theme = getTheme(opts.theme ?? 'classic');
  const page = opts.page ?? 'auto';
  const maxGenerations = Math.max(1, Math.min(10, Math.floor(opts.maxGenerations ?? 5)));
  const rootId = opts.rootId ?? resolveDefaultRootId(model, 'pedigree');

  const tree = buildAncestorTree(model, rootId, maxGenerations);
  const { peopleCount, maxDepth } = measureAncestorTree(tree);
  const nodes = flattenAncestorTree(tree);

  const leafSlots = Math.pow(2, Math.max(0, maxDepth - 1));
  const cardWidth = opts.includePhotos ? 260 : 230;
  const colGap = 44;
  const cardHeight =
    leafSlots >= 32 ? 34 : leafSlots >= 16 ? 48 : leafSlots >= 8 ? 60 : 66;
  const rowGap = leafSlots >= 32 ? 6 : leafSlots >= 16 ? 10 : 14;

  const padX = 48;
  const headerArea = 108;
  const footerArea = 56;
  const chartHeight = Math.max(260, leafSlots * (cardHeight + rowGap));
  const chartWidth = maxDepth * cardWidth + Math.max(0, maxDepth - 1) * colGap;
  const width = padX * 2 + chartWidth;
  const height = headerArea + chartHeight + footerArea;

  const posByNode = new Map<typeof nodes[number], { x: number; y: number }>();
  for (const node of nodes) {
    const slotsInGen = Math.pow(2, node.gen - 1);
    const x = padX + (node.gen - 1) * (cardWidth + colGap);
    const cy = headerArea + ((node.slot + 0.5) / slotsInGen) * chartHeight;
    posByNode.set(node, { x, y: cy - cardHeight / 2 });
  }

  const colHeaders: string[] = [];
  for (let gen = 1; gen <= maxDepth; gen++) {
    const cx = padX + (gen - 1) * (cardWidth + colGap) + cardWidth / 2;
    colHeaders.push(
      `<text x="${cx.toFixed(1)}" y="${(headerArea - 12).toFixed(1)}" text-anchor="middle" class="chart-section">${escapeXml(locale.chart.generationLabel(gen))}</text>`
    );
  }

  const links: string[] = [];
  for (const node of nodes) {
    const from = posByNode.get(node)!;
    const x1 = from.x + cardWidth;
    const y1 = from.y + cardHeight / 2;
    for (const parent of [node.father, node.mother]) {
      if (!parent) continue;
      const to = posByNode.get(parent)!;
      const x2 = to.x;
      const y2 = to.y + cardHeight / 2;
      const midX = x1 + colGap / 2;
      links.push(
        `<path class="chart-link" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} H ${midX.toFixed(1)} V ${y2.toFixed(1)} H ${x2.toFixed(1)}"/>`
      );
    }
  }

  const defs: string[] = [];
  const cards: string[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const pos = posByNode.get(node)!;
    const portrait = opts.includePhotos ? getPrimaryPortrait(node.individual, model) : undefined;
    const card = renderPersonCard({
      x: pos.x,
      y: pos.y,
      width: cardWidth,
      height: cardHeight,
      individual: node.individual,
      name: getDisplayName(node.individual, locale),
      years: getYearSpan(node.individual, locale),
      theme,
      ahnentafel: node.ahnentafel,
      ...(portrait ? { portrait, clipId: `ped-clip-${i}` } : {}),
    });
    if (card.defs) defs.push(card.defs);
    cards.push(card.svg);
  }

  const rootName = getDisplayName(tree.individual, locale);
  const title = opts.title ?? locale.chart.titlePedigree(rootName);
  const subtitle = `${locale.chart.subtitleGenerations(maxDepth)} · ${locale.chart.peopleCount(peopleCount)}`;
  const sourceLabel = opts.sourceFile ?? model.meta.inputFile ?? model.meta.file ?? 'model.json';
  const footerLeft = `${locale.chart.sourceLabel}: ${sourceLabel} · ${locale.chart.privacyLabel}: ${locale.book.privacyModes[model.meta.privacyMode]}`;
  const footerRight = `${locale.chart.generatedLabel}: ${formatLocalTimestamp()}`;

  const body = [
    `<g class="pedigree-headers">${colHeaders.join('')}</g>`,
    `<g class="pedigree-links">${links.join('')}</g>`,
    `<g class="pedigree-cards">${cards.join('')}</g>`,
  ].join('\n');

  const svg = renderSvgDocument({
    width,
    height,
    title,
    subtitle,
    footerLeft,
    footerRight,
    theme,
    locale,
    page,
    defs,
    body,
  });

  return {
    svg,
    title,
    type: 'pedigree',
    lang,
    width,
    height,
    peopleCount,
    generations: maxDepth,
  };
}
