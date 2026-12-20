import { getLocale } from '../i18n.js';
import { FamilyTreeModel } from '../types.js';
import {
  buildDescendantTree,
  ChartRenderOptions,
  ChartRenderResult,
  DescendantNode,
  formatLocalTimestamp,
  getDisplayName,
  getPrimaryPortrait,
  getYearSpan,
  measureDescendantTree,
  resolveDefaultRootId,
} from './layout.js';
import { escapeXml, getTheme, renderPersonCard, renderSvgDocument } from './theme.js';

interface MeasuredNode {
  node: DescendantNode;
  selfWidth: number;
  subtreeWidth: number;
  unionWidths: number[];
  unionColWidths: number[];
  multiCol: boolean;
  childMeasured: MeasuredNode[][];
}

export function renderDescendantsChart(
  model: FamilyTreeModel,
  opts: Partial<ChartRenderOptions> = {}
): ChartRenderResult {
  const lang = opts.lang ?? 'en';
  const locale = getLocale(lang);
  const theme = getTheme(opts.theme ?? 'classic');
  const page = opts.page ?? 'auto';
  const maxGenerations = Math.max(1, Math.min(8, Math.floor(opts.maxGenerations ?? 5)));
  const rootId = opts.rootId ?? resolveDefaultRootId(model, 'descendants');

  const tree = buildDescendantTree(model, rootId, maxGenerations);
  const { peopleCount, maxDepth } = measureDescendantTree(tree);

  const cardWidth = opts.includePhotos ? 248 : 216;
  const cardHeight = 64;
  const coupleGap = 24;
  const siblingGap = 24;
  const padX = 56;
  const rootPartnerCount = tree.unions.filter((u) => u.partner).length;
  const rootExtraRails = rootPartnerCount >= 3 ? rootPartnerCount - 1 : 0;
  let maxNonRootExtraRails = 0;
  let maxActiveUnions = 1;
  const scanRails = (node: DescendantNode): void => {
    const activeCount = node.unions.filter((u) => u.children.length > 0).length;
    if (activeCount > maxActiveUnions) maxActiveUnions = activeCount;
    if (node.gen > 1) {
      const pCount = node.unions.filter((u) => u.partner).length;
      if (pCount >= 3) {
        maxNonRootExtraRails = Math.max(maxNonRootExtraRails, pCount - 1);
      }
    }
    for (const u of node.unions) {
      for (const c of u.children) scanRails(c);
    }
  };
  scanRails(tree);
  const busStep = 10;
  const busBandHeight = Math.max(0, maxActiveUnions - 1) * busStep;
  const topRailPad = 24;
  const bottomRailPad = 24 + (maxNonRootExtraRails > 1 ? (maxNonRootExtraRails - 1) * 10 : 0);
  const headerArea = 108 + (rootExtraRails > 0 ? rootExtraRails * 10 + 6 : 0);
  const levelHeight = Math.max(122, cardHeight + topRailPad + busBandHeight + bottomRailPad);
  const footerArea = 56;

  const measure = (node: DescendantNode): MeasuredNode => {
    const partnerCount = node.unions.filter((u) => u.partner).length;
    const multiCol = partnerCount >= 3;

    const childMeasured: MeasuredNode[][] = [];
    const unionWidths: number[] = [];
    const unionColWidths: number[] = [];

    for (const union of node.unions) {
      const measuredChildren = union.children.map((c) => measure(c));
      childMeasured.push(measuredChildren);
      const childrenTotal =
        measuredChildren.reduce((sum, cm) => sum + cm.subtreeWidth, 0) +
        Math.max(0, measuredChildren.length - 1) * siblingGap;
      unionWidths.push(childrenTotal);
      unionColWidths.push(Math.max(union.partner ? cardWidth : 0, childrenTotal));
    }

    if (multiCol) {
      let totalColW = cardWidth;
      for (const colW of unionColWidths) {
        if (colW > 0) totalColW += coupleGap + colW;
      }
      return {
        node,
        selfWidth: totalColW,
        subtreeWidth: totalColW,
        unionWidths,
        unionColWidths,
        multiCol: true,
        childMeasured,
      };
    }

    const selfWidth = cardWidth + partnerCount * (cardWidth + coupleGap);
    const totalChildrenWidth =
      unionWidths.reduce((sum, w) => sum + w, 0) +
      Math.max(0, unionWidths.filter((w) => w > 0).length - 1) * siblingGap;

    return {
      node,
      selfWidth,
      subtreeWidth: Math.max(selfWidth, totalChildrenWidth),
      unionWidths,
      unionColWidths,
      multiCol: false,
      childMeasured,
    };
  };

  const measuredRoot = measure(tree);
  const width = Math.max(760, measuredRoot.subtreeWidth + padX * 2);
  const height = headerArea + maxDepth * levelHeight + footerArea;

  const defs: string[] = [];
  const links: string[] = [];
  const cards: string[] = [];
  let clipCounter = 0;

  const drawCard = (ind: DescendantNode['individual'], x: number, y: number) => {
    const portrait = opts.includePhotos ? getPrimaryPortrait(ind, model) : undefined;
    const clipId = portrait ? `desc-clip-${clipCounter++}` : undefined;
    const card = renderPersonCard({
      x,
      y,
      width: cardWidth,
      height: cardHeight,
      individual: ind,
      name: getDisplayName(ind, locale),
      years: getYearSpan(ind, locale),
      theme,
      ...(portrait && clipId ? { portrait, clipId } : {}),
    });
    if (card.defs) defs.push(card.defs);
    cards.push(card.svg);
  };

  const layoutAndDraw = (m: MeasuredNode, leftX: number, y: number): number => {
    const centerX = leftX + m.subtreeWidth / 2;
    const rowStartX = centerX - m.selfWidth / 2;
    const childY = y + levelHeight;
    const barY = y + cardHeight / 2;

    if (m.multiCol) {
      // 3+ partners: blood descendant on the left; each partner column centered directly over her own children
      const indX = leftX;
      const indCenterX = indX + cardWidth / 2;
      drawCard(m.node.individual, indX, y);

      let colLeft = indX + cardWidth + coupleGap;
      let pIdx = 0;

      for (let u = 0; u < m.node.unions.length; u++) {
        const union = m.node.unions[u];
        const colW = m.unionColWidths[u];
        if (colW === 0) continue;

        const colCenter = colLeft + colW / 2;
        const linkClass = union.isDivorced ? 'chart-link chart-link-divorced' : 'chart-link';
        let anchorX = colCenter;
        let anchorY = y + cardHeight;

        if (union.partner) {
          const px = colCenter - cardWidth / 2;
          drawCard(union.partner, px, y);
          if (pIdx === 0 && Math.abs(px - (indX + cardWidth) - coupleGap) < 2) {
            links.push(
              `<line class="${linkClass}" x1="${(indX + cardWidth).toFixed(1)}" y1="${barY.toFixed(1)}" x2="${px.toFixed(1)}" y2="${barY.toFixed(1)}"/>`
            );
          } else {
            const railY = y - 10 - (pIdx - (pIdx === 0 ? 0 : 1)) * 8;
            const attachX = indCenterX + Math.min(cardWidth * 0.35, pIdx * 8);
            links.push(
              `<path class="${linkClass}" d="M ${attachX.toFixed(1)} ${y.toFixed(1)} V ${railY.toFixed(1)} H ${colCenter.toFixed(1)} V ${y.toFixed(1)}"/>`
            );
          }
          pIdx += 1;
        }

        const children = m.childMeasured[u];
        if (children.length > 0) {
          const kidsW = m.unionWidths[u];
          let childCursor = colCenter - kidsW / 2;
          const childCenters: number[] = [];
          for (const cm of children) {
            const childPrimaryCenterX = layoutAndDraw(cm, childCursor, childY);
            childCenters.push(childPrimaryCenterX);
            childCursor += cm.subtreeWidth + siblingGap;
          }
          if (childCenters.length === 1 && Math.abs(anchorX - childCenters[0]) < 2) {
            links.push(
              `<line class="chart-link" x1="${anchorX.toFixed(1)}" y1="${anchorY.toFixed(1)}" x2="${anchorX.toFixed(1)}" y2="${childY.toFixed(1)}"/>`
            );
          } else {
            const busY = y + cardHeight + topRailPad;
            const minX = Math.min(anchorX, ...childCenters);
            const maxX = Math.max(anchorX, ...childCenters);
            links.push(
              `<line class="chart-link" x1="${anchorX.toFixed(1)}" y1="${anchorY.toFixed(1)}" x2="${anchorX.toFixed(1)}" y2="${busY.toFixed(1)}"/>`
            );
            links.push(
              `<line class="chart-link" x1="${minX.toFixed(1)}" y1="${busY.toFixed(1)}" x2="${maxX.toFixed(1)}" y2="${busY.toFixed(1)}"/>`
            );
            for (const ccx of childCenters) {
              links.push(
                `<line class="chart-link" x1="${ccx.toFixed(1)}" y1="${busY.toFixed(1)}" x2="${ccx.toFixed(1)}" y2="${childY.toFixed(1)}"/>`
              );
            }
          }
        }

        colLeft += colW + coupleGap;
      }

      return indCenterX;
    }

    const partnerUnions = m.node.unions.filter((u) => u.partner);
    const hasTwoPartners = partnerUnions.length === 2;

    // Place the primary individual so multiple partners never chain through each other:
    // - 0 or 1 partner: [Individual] (— [Partner])
    // - 2 partners:     [Partner 1] — [Individual] — [Partner 2]
    let indX = rowStartX;
    if (hasTwoPartners) {
      indX = rowStartX + cardWidth + coupleGap;
    }
    const indCenterX = indX + cardWidth / 2;
    drawCard(m.node.individual, indX, y);

    const unionAnchors: Array<{ anchorX: number; anchorY: number }> = [];

    if (hasTwoPartners) {
      const leftPartnerX = rowStartX;
      const rightPartnerX = indX + cardWidth + coupleGap;
      let pIdx = 0;

      for (const union of m.node.unions) {
        if (union.partner) {
          const linkClass = union.isDivorced ? 'chart-link chart-link-divorced' : 'chart-link';
          const px = pIdx === 0 ? leftPartnerX : rightPartnerX;
          drawCard(union.partner, px, y);
          if (pIdx === 0) {
            links.push(
              `<line class="${linkClass}" x1="${(px + cardWidth).toFixed(1)}" y1="${barY.toFixed(1)}" x2="${indX.toFixed(1)}" y2="${barY.toFixed(1)}"/>`
            );
            unionAnchors.push({ anchorX: px + cardWidth + coupleGap / 2, anchorY: barY });
          } else {
            links.push(
              `<line class="${linkClass}" x1="${(indX + cardWidth).toFixed(1)}" y1="${barY.toFixed(1)}" x2="${px.toFixed(1)}" y2="${barY.toFixed(1)}"/>`
            );
            unionAnchors.push({ anchorX: indX + cardWidth + coupleGap / 2, anchorY: barY });
          }
          pIdx += 1;
        } else {
          unionAnchors.push({ anchorX: indCenterX, anchorY: y + cardHeight });
        }
      }
    } else {
      let nextPartnerX = indX + cardWidth + coupleGap;
      let pIdx = 0;

      for (const union of m.node.unions) {
        if (union.partner) {
          const linkClass = union.isDivorced ? 'chart-link chart-link-divorced' : 'chart-link';
          const px = nextPartnerX;
          drawCard(union.partner, px, y);
          if (pIdx === 0) {
            // Direct horizontal bar between Individual and Partner 1
            links.push(
              `<line class="${linkClass}" x1="${(indX + cardWidth).toFixed(1)}" y1="${barY.toFixed(1)}" x2="${px.toFixed(1)}" y2="${barY.toFixed(1)}"/>`
            );
            unionAnchors.push({ anchorX: indX + cardWidth + coupleGap / 2, anchorY: barY });
          } else {
            // Additional partners (3+) connect via a subtle overhead union arc directly to Individual
            const railY = y - 10 - (pIdx - 1) * 8;
            const partnerCenterX = px + cardWidth / 2;
            links.push(
              `<path class="${linkClass}" d="M ${indCenterX.toFixed(1)} ${y.toFixed(1)} V ${railY.toFixed(1)} H ${partnerCenterX.toFixed(1)} V ${y.toFixed(1)}"/>`
            );
            unionAnchors.push({ anchorX: partnerCenterX, anchorY: y + cardHeight });
          }
          nextPartnerX += cardWidth + coupleGap;
          pIdx += 1;
        } else {
          unionAnchors.push({ anchorX: indCenterX, anchorY: y + cardHeight });
        }
      }
    }

    // Children rows
    const activeUnionWidths = m.unionWidths.filter((w) => w > 0);
    const totalChildrenWidth =
      activeUnionWidths.reduce((sum, w) => sum + w, 0) +
      Math.max(0, activeUnionWidths.length - 1) * siblingGap;
    let cursorX = centerX - totalChildrenWidth / 2;

    const activeUnionCount = m.childMeasured.filter((c) => c.length > 0).length;
    const localBusBand = Math.max(0, activeUnionCount - 1) * busStep;
    const busStartY =
      y + cardHeight + Math.max(topRailPad, (levelHeight - cardHeight - localBusBand - (bottomRailPad - 24)) / 2);
    const getPrimaryOffsetX = (cm: MeasuredNode): number => {
      const pCount = cm.node.unions.filter((un) => un.partner).length;
      const rowStartOffset = (cm.subtreeWidth - cm.selfWidth) / 2;
      return pCount === 2
        ? rowStartOffset + cardWidth + coupleGap + cardWidth / 2
        : rowStartOffset + cardWidth / 2;
    };

    let activeIdx = 0;
    let prevRightEdge = -Infinity;

    for (let u = 0; u < m.node.unions.length; u++) {
      const children = m.childMeasured[u];
      if (children.length === 0) continue;

      const anchor = unionAnchors[u];
      const busY = busStartY + activeIdx * busStep;
      activeIdx += 1;
      const childCenters: number[] = [];

      let childCursor = cursorX;
      // Snap a lone child directly beneath its parent union anchor when it's only a small jog away
      if (children.length === 1) {
        const desiredCursor = anchor.anchorX - getPrimaryOffsetX(children[0]);
        if (
          Math.abs(desiredCursor - cursorX) <= 24 &&
          desiredCursor >= prevRightEdge + siblingGap
        ) {
          childCursor = desiredCursor;
        }
      }

      for (const cm of children) {
        const childPrimaryCenterX = layoutAndDraw(cm, childCursor, childY);
        childCenters.push(childPrimaryCenterX);
        prevRightEdge = Math.max(prevRightEdge, childCursor + cm.subtreeWidth);
        childCursor += cm.subtreeWidth + siblingGap;
      }

      // Single straight vertical drop when aligned
      if (
        childCenters.length === 1 &&
        Math.abs(anchor.anchorX - childCenters[0]) < 1
      ) {
        links.push(
          `<line class="chart-link" x1="${anchor.anchorX.toFixed(1)}" y1="${anchor.anchorY.toFixed(1)}" x2="${anchor.anchorX.toFixed(1)}" y2="${childY.toFixed(1)}"/>`
        );
      } else {
        // Drop from union anchor to sibling bus
        links.push(
          `<path class="chart-link" d="M ${anchor.anchorX.toFixed(1)} ${anchor.anchorY.toFixed(1)} V ${busY.toFixed(1)}"/>`
        );
        if (childCenters.length > 0) {
          const minX = Math.min(anchor.anchorX, ...childCenters);
          const maxX = Math.max(anchor.anchorX, ...childCenters);
          links.push(
            `<line class="chart-link" x1="${minX.toFixed(1)}" y1="${busY.toFixed(1)}" x2="${maxX.toFixed(1)}" y2="${busY.toFixed(1)}"/>`
          );
          for (const ccx of childCenters) {
            links.push(
              `<line class="chart-link" x1="${ccx.toFixed(1)}" y1="${busY.toFixed(1)}" x2="${ccx.toFixed(1)}" y2="${childY.toFixed(1)}"/>`
            );
          }
        }
      }

      cursorX += m.unionWidths[u] + siblingGap;
    }

    return indCenterX;
  };

  layoutAndDraw(measuredRoot, padX, headerArea);

  const rootName = getDisplayName(tree.individual, locale);
  const title = opts.title ?? locale.chart.titleDescendants(rootName);
  const subtitle = `${locale.chart.subtitleGenerations(maxDepth)} · ${locale.chart.peopleCount(peopleCount)}`;
  const sourceLabel = opts.sourceFile ?? model.meta.inputFile ?? model.meta.file ?? 'model.json';
  const footerLeft = `${locale.chart.sourceLabel}: ${sourceLabel} · ${locale.chart.privacyLabel}: ${locale.book.privacyModes[model.meta.privacyMode]}`;
  const footerRight = `${locale.chart.generatedLabel}: ${formatLocalTimestamp()}`;

  const body = [
    `<g class="descendants-links">${links.join('')}</g>`,
    `<g class="descendants-cards">${cards.join('')}</g>`,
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
    type: 'descendants',
    lang,
    width,
    height,
    peopleCount,
    generations: maxDepth,
  };
}
