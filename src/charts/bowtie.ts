import { getLocale } from '../i18n.js';
import { FamilyTreeModel } from '../types.js';
import {
  AncestorNode,
  buildBowtieData,
  ChartRenderOptions,
  ChartRenderResult,
  flattenAncestorTree,
  formatLocalTimestamp,
  getDisplayName,
  getPrimaryPortrait,
  getYearSpan,
  isFamilyDivorced,
  measureAncestorTree,
} from './layout.js';
import { escapeXml, getTheme, renderPersonCard, renderSvgDocument } from './theme.js';

/**
 * Render a Bowtie Chart:
 *   Left side:  Partner 1's ancestors fanning left
 *   Center:     The couple joined by a union bar
 *   Right side: Partner 2's ancestors fanning right
 *   Below:      Their shared children
 */
export function renderBowtieChart(
  model: FamilyTreeModel,
  opts: Partial<ChartRenderOptions> = {}
): ChartRenderResult {
  const lang = opts.lang ?? 'en';
  const locale = getLocale(lang);
  const theme = getTheme(opts.theme ?? 'classic');
  const page = opts.page ?? 'auto';
  const maxGenerations = Math.max(1, Math.min(7, Math.floor(opts.maxGenerations ?? 4)));

  const data = buildBowtieData(model, {
    ...(opts.familyId ? { familyId: opts.familyId } : {}),
    ...(opts.rootId ? { rootId: opts.rootId } : {}),
    maxGenerations,
  });

  const leftMeasure = data.leftAncestors
    ? measureAncestorTree(data.leftAncestors)
    : { peopleCount: 0, maxDepth: 0 };
  const rightMeasure = data.rightAncestors
    ? measureAncestorTree(data.rightAncestors)
    : { peopleCount: 0, maxDepth: 0 };

  const sideDepth = Math.max(1, leftMeasure.maxDepth, rightMeasure.maxDepth);
  const outerCols = Math.max(0, sideDepth - 1);
  const leafSlots = Math.pow(2, Math.max(0, sideDepth - 1));

  const cardWidth = opts.includePhotos ? 260 : 230;
  const colGap = 34;
  const coupleGap = 40;
  const cardHeight =
    leafSlots >= 16 ? 42 : leafSlots >= 8 ? 58 : 66;
  const rowGap = leafSlots >= 16 ? 8 : 12;

  const sideWidth = outerCols * (cardWidth + colGap);
  const padX = 48;
  const headerArea = 114;
  const childrenArea = data.children.length > 0 ? 116 : 20;
  const footerArea = 56;

  const minChildrenWidth =
    data.children.length * cardWidth + Math.max(0, data.children.length - 1) * 20;
  const ancestorAreaHeight = Math.max(200, leafSlots * (cardHeight + rowGap));
  const coreWidth = cardWidth * 2 + coupleGap + sideWidth * 2;
  const width = Math.max(960, padX * 2 + Math.max(coreWidth, minChildrenWidth));
  const height = headerArea + ancestorAreaHeight + childrenArea + footerArea;

  const centerX = width / 2;
  const leftRootX = centerX - coupleGap / 2 - cardWidth;
  const rightRootX = centerX + coupleGap / 2;
  const coupleCenterY = headerArea + ancestorAreaHeight / 2;

  const defs: string[] = [];
  const links: string[] = [];
  const cards: string[] = [];
  const headers: string[] = [];
  let clipCounter = 0;

  const renderWing = (
    root: AncestorNode,
    direction: 'left' | 'right',
    rootX: number
  ) => {
    const nodes = flattenAncestorTree(root);
    const posByNode = new Map<AncestorNode, { x: number; y: number }>();

    for (const node of nodes) {
      const slotsInGen = Math.pow(2, node.gen - 1);
      const x =
        node.gen === 1
          ? rootX
          : direction === 'left'
            ? rootX - (node.gen - 1) * (cardWidth + colGap)
            : rootX + (node.gen - 1) * (cardWidth + colGap);
      const cy = headerArea + ((node.slot + 0.5) / slotsInGen) * ancestorAreaHeight;
      posByNode.set(node, { x, y: cy - cardHeight / 2 });
    }

    for (const node of nodes) {
      const from = posByNode.get(node)!;
      const fromY = from.y + cardHeight / 2;
      for (const parent of [node.father, node.mother]) {
        if (!parent) continue;
        const to = posByNode.get(parent)!;
        const toY = to.y + cardHeight / 2;
        if (direction === 'left') {
          const x1 = from.x;
          const x2 = to.x + cardWidth;
          const midX = x1 - colGap / 2;
          links.push(
            `<path class="chart-link" d="M ${x1.toFixed(1)} ${fromY.toFixed(1)} H ${midX.toFixed(1)} V ${toY.toFixed(1)} H ${x2.toFixed(1)}"/>`
          );
        } else {
          const x1 = from.x + cardWidth;
          const x2 = to.x;
          const midX = x1 + colGap / 2;
          links.push(
            `<path class="chart-link" d="M ${x1.toFixed(1)} ${fromY.toFixed(1)} H ${midX.toFixed(1)} V ${toY.toFixed(1)} H ${x2.toFixed(1)}"/>`
          );
        }
      }
    }

    for (const node of nodes) {
      const pos = posByNode.get(node)!;
      const portrait = opts.includePhotos
        ? getPrimaryPortrait(node.individual, model)
        : undefined;
      const clipId = portrait ? `bt-clip-${clipCounter++}` : undefined;
      const card = renderPersonCard({
        x: pos.x,
        y: pos.y,
        width: cardWidth,
        height: cardHeight,
        individual: node.individual,
        name: getDisplayName(node.individual, locale),
        years: getYearSpan(node.individual, locale),
        theme,
        ...(node.gen > 1 ? { ahnentafel: node.ahnentafel } : {}),
        ...(portrait && clipId ? { portrait, clipId } : {}),
      });
      if (card.defs) defs.push(card.defs);
      cards.push(card.svg);
    }
  };

  if (data.leftAncestors) {
    renderWing(data.leftAncestors, 'left', leftRootX);
    const labelX = leftRootX - sideWidth / 2 + cardWidth / 2;
    headers.push(
      `<text x="${labelX.toFixed(1)}" y="${(headerArea - 16).toFixed(1)}" text-anchor="middle" class="chart-section">${escapeXml(locale.chart.leftBranchLabel(getDisplayName(data.leftAncestors.individual, locale)))}</text>`
    );
  }
  if (data.rightAncestors) {
    renderWing(data.rightAncestors, 'right', rightRootX);
    const labelX = rightRootX + sideWidth / 2 + cardWidth / 2;
    headers.push(
      `<text x="${labelX.toFixed(1)}" y="${(headerArea - 16).toFixed(1)}" text-anchor="middle" class="chart-section">${escapeXml(locale.chart.rightBranchLabel(getDisplayName(data.rightAncestors.individual, locale)))}</text>`
    );
  }

  // Couple union bar
  if (data.left && data.right) {
    const coupleClass = isFamilyDivorced(data.family)
      ? 'chart-link chart-link-divorced'
      : 'chart-link';
    links.push(
      `<line class="${coupleClass}" stroke-width="2" x1="${(leftRootX + cardWidth).toFixed(1)}" y1="${coupleCenterY.toFixed(1)}" x2="${rightRootX.toFixed(1)}" y2="${coupleCenterY.toFixed(1)}"/>`
    );
  }

  // Shared children below the couple
  if (data.children.length > 0) {
    const childGap = 20;
    const childY = headerArea + ancestorAreaHeight + 36;
    const totalChildW =
      data.children.length * cardWidth + (data.children.length - 1) * childGap;
    const startX = centerX - totalChildW / 2;
    const busY = childY - 18;

    headers.push(
      `<text x="${centerX.toFixed(1)}" y="${(childY - 26).toFixed(1)}" text-anchor="middle" class="chart-section">${escapeXml(locale.chart.childrenLabel)}</text>`
    );

    const anchorX =
      data.left && data.right
        ? centerX
        : data.left
          ? leftRootX + cardWidth / 2
          : rightRootX + cardWidth / 2;

    links.push(
      `<line class="chart-link" x1="${anchorX.toFixed(1)}" y1="${coupleCenterY.toFixed(1)}" x2="${anchorX.toFixed(1)}" y2="${busY.toFixed(1)}"/>`
    );

    const centers: number[] = [];
    for (let i = 0; i < data.children.length; i++) {
      const child = data.children[i];
      const cxCard = startX + i * (cardWidth + childGap);
      centers.push(cxCard + cardWidth / 2);
      const portrait = opts.includePhotos ? getPrimaryPortrait(child, model) : undefined;
      const clipId = portrait ? `bt-clip-${clipCounter++}` : undefined;
      const card = renderPersonCard({
        x: cxCard,
        y: childY,
        width: cardWidth,
        height: Math.max(48, cardHeight),
        individual: child,
        name: getDisplayName(child, locale),
        years: getYearSpan(child, locale),
        theme,
        ...(portrait && clipId ? { portrait, clipId } : {}),
      });
      if (card.defs) defs.push(card.defs);
      cards.push(card.svg);
    }

    const minX = Math.min(anchorX, ...centers);
    const maxX = Math.max(anchorX, ...centers);
    links.push(
      `<line class="chart-link" x1="${minX.toFixed(1)}" y1="${busY.toFixed(1)}" x2="${maxX.toFixed(1)}" y2="${busY.toFixed(1)}"/>`
    );
    for (const c of centers) {
      links.push(
        `<line class="chart-link" x1="${c.toFixed(1)}" y1="${busY.toFixed(1)}" x2="${c.toFixed(1)}" y2="${childY.toFixed(1)}"/>`
      );
    }
  }

  const leftName = data.left ? getDisplayName(data.left, locale) : locale.chart.emptyPlaceholder;
  const rightName = data.right ? getDisplayName(data.right, locale) : locale.chart.emptyPlaceholder;
  const title = opts.title ?? locale.chart.titleBowtie(leftName, rightName);
  const totalGenerations = sideDepth + (data.children.length > 0 ? 1 : 0);
  const subtitle = `${locale.chart.subtitleGenerations(totalGenerations)} · ${locale.chart.peopleCount(data.totalPeople)}`;
  const sourceLabel = opts.sourceFile ?? model.meta.inputFile ?? model.meta.file ?? 'model.json';
  const footerLeft = `${locale.chart.sourceLabel}: ${sourceLabel} · ${locale.chart.privacyLabel}: ${locale.book.privacyModes[model.meta.privacyMode]}`;
  const footerRight = `${locale.chart.generatedLabel}: ${formatLocalTimestamp()}`;

  const body = [
    `<g class="bowtie-headers">${headers.join('')}</g>`,
    `<g class="bowtie-links">${links.join('')}</g>`,
    `<g class="bowtie-cards">${cards.join('')}</g>`,
  ].join('\n');

  const svg = renderSvgDocument({
    width,
    height,
    title,
    subtitle,
    footerLeft,
    footerRight,
    footerLegend: {
      unionLabel: locale.chart.legendUnion,
      divorcedLabel: locale.chart.legendDivorced,
    },
    theme,
    locale,
    page,
    defs,
    body,
  });

  return {
    svg,
    title,
    type: 'bowtie',
    lang,
    width,
    height,
    peopleCount: data.totalPeople,
    generations: totalGenerations,
  };
}
