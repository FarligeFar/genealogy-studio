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
  truncateText,
  wrapTextLines,
} from './layout.js';
import { escapeXml, getTheme, renderSvgDocument } from './theme.js';

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

/**
 * Create an SVG path for an annular wedge from `startDeg` to `endDeg`
 * in standard SVG coordinates (180° = left, 270° = top, 360° = right).
 */
function describeWedgePath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, endDeg);
  const p3 = polarToCartesian(cx, cy, innerR, endDeg);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function describeSemicirclePath(
  cx: number,
  cy: number,
  radius: number
): string {
  const left = polarToCartesian(cx, cy, radius, 180);
  const right = polarToCartesian(cx, cy, radius, 360);
  return [
    `M ${left.x.toFixed(2)} ${left.y.toFixed(2)}`,
    `A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 0 1 ${right.x.toFixed(2)} ${right.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function renderFanChart(
  model: FamilyTreeModel,
  opts: Partial<ChartRenderOptions> = {}
): ChartRenderResult {
  const lang = opts.lang ?? 'en';
  const locale = getLocale(lang);
  const theme = getTheme(opts.theme ?? 'classic');
  const page = opts.page ?? 'auto';
  const maxGenerations = Math.max(1, Math.min(8, Math.floor(opts.maxGenerations ?? 5)));
  const rootId = opts.rootId ?? resolveDefaultRootId(model, 'fan');

  const tree = buildAncestorTree(model, rootId, maxGenerations);
  const { peopleCount, maxDepth } = measureAncestorTree(tree);
  const nodes = flattenAncestorTree(tree);

  const innerRadius = opts.includePhotos ? 128 : 112;
  const ringThickness =
    maxDepth >= 7 ? 104 : maxDepth >= 6 ? 122 : maxDepth >= 5 ? 140 : 124;
  const outerRings = Math.max(0, maxDepth - 1);
  const maxRadius = innerRadius + outerRings * ringThickness;

  const padX = 64;
  const headerArea = 104;
  const bottomPad = 78;
  const width = Math.max(760, maxRadius * 2 + padX * 2);
  const cx = width / 2;
  const cy = headerArea + maxRadius;
  const height = cy + bottomPad;

  const defs: string[] = [];
  const wedges: string[] = [];
  const labels: string[] = [];

  // Map occupied ancestor nodes by (gen, slot)
  const byKey = new Map<string, typeof nodes[number]>();
  for (const node of nodes) {
    byKey.set(`${node.gen}:${node.slot}`, node);
  }

  // Draw background rings (gen 2..maxDepth) so missing ancestors still render as neat placeholders
  for (let gen = 2; gen <= maxDepth; gen++) {
    const slots = Math.pow(2, gen - 1);
    const rIn = innerRadius + (gen - 2) * ringThickness;
    const rOut = rIn + ringThickness;
    const stepDeg = 180 / slots;

    for (let slot = 0; slot < slots; slot++) {
      const startDeg = 180 + slot * stepDeg;
      const endDeg = startDeg + stepDeg;
      const midDeg = (startDeg + endDeg) / 2;
      const midR = (rIn + rOut) / 2;
      const node = byKey.get(`${gen}:${slot}`);

      let fill = theme.fanRings[(gen - 2) % theme.fanRings.length];
      if (node?.branch === 'paternal') {
        fill = theme.fanPaternalTint[(gen - 2) % theme.fanPaternalTint.length];
      } else if (node?.branch === 'maternal') {
        fill = theme.fanMaternalTint[(gen - 2) % theme.fanMaternalTint.length];
      }

      const opacity = node ? '1' : '0.45';
      const pathD = describeWedgePath(cx, cy, rIn, rOut, startDeg, endDeg);
      const wedgeAttrs = node
        ? ` class="fan-wedge" data-person-id="${escapeXml(node.individual.id)}"`
        : '';
      wedges.push(
        `<path d="${pathD}"${wedgeAttrs} fill="${fill}" fill-opacity="${opacity}" stroke="${theme.cardStroke}" stroke-width="1"/>`
      );

      if (!node) continue;

      const labelPos = polarToCartesian(cx, cy, midR, midDeg);
      const isRadial = gen >= 5;
      let rot = 0;
      if (isRadial) {
        // Orient text along the radius, flipped on the left quadrant so it stays readable
        rot = midDeg < 270 ? midDeg - 180 : midDeg;
      } else {
        // Tangential orientation following the curve top-side-up
        rot = midDeg + 90;
      }

      const arcLen = ((stepDeg * Math.PI) / 180) * midR;
      const spanPx = isRadial ? ringThickness - 16 : arcLen - 18;
      const nameSize = gen <= 2 ? 12 : gen === 3 ? 10.5 : gen === 4 ? 9.5 : 8.5;
      const yearSize = gen <= 2 ? 10 : gen === 3 ? 9 : gen === 4 ? 8 : 7.5;
      const maxChars = Math.max(8, Math.floor(spanPx / (nameSize * 0.5)));

      const nameLines = wrapTextLines(getDisplayName(node.individual, locale), maxChars, 2);
      while (nameLines.length < 2) nameLines.push('');
      const years = truncateText(
        getYearSpan(node.individual, locale),
        Math.max(8, Math.floor(spanPx / (yearSize * 0.52)))
      );

      const lineHeight = nameSize * 1.16;
      const blockH = 2 * lineHeight + (years ? yearSize * 1.15 : 0);
      const firstY = -blockH / 2 + nameSize * 0.85;
      const yearY = firstY + lineHeight + yearSize * 1.25;

      const nameMarkup =
        `<text x="0" y="${firstY.toFixed(1)}" text-anchor="middle" class="fan-name" font-size="${nameSize}">` +
        nameLines
          .map((line, idx) =>
            idx === 0
              ? escapeXml(line)
              : `<tspan x="0" dy="${lineHeight.toFixed(1)}">${escapeXml(line)}</tspan>`
          )
          .join('') +
        `</text>`;

      labels.push(
        `<g class="fan-label" data-person-id="${escapeXml(node.individual.id)}" transform="translate(${labelPos.x.toFixed(1)}, ${labelPos.y.toFixed(1)}) rotate(${rot.toFixed(1)})">`,
        nameMarkup,
        years
          ? `<text x="0" y="${yearY.toFixed(1)}" text-anchor="middle" class="fan-years" font-size="${yearSize}">${escapeXml(years)}</text>`
          : '',
        `</g>`
      );
    }
  }

  // Root semicircle medallion
  wedges.push(
    `<path class="fan-wedge" data-person-id="${escapeXml(tree.individual.id)}" d="${describeSemicirclePath(cx, cy, innerRadius)}" fill="${theme.cardFill}" stroke="${theme.headerAccent}" stroke-width="1.8"/>`
  );

  const rootPortrait = opts.includePhotos
    ? getPrimaryPortrait(tree.individual, model)
    : undefined;
  const rootLabelParts: string[] = [];
  if (rootPortrait) {
    const imgSize = 54;
    const pCx = cx;
    const pCy = cy - innerRadius + 38;
    const rad = imgSize / 2;
    defs.push(
      `<clipPath id="fan-root-clip"><circle cx="${pCx.toFixed(1)}" cy="${pCy.toFixed(1)}" r="${rad.toFixed(1)}"/></clipPath>`
    );
    rootLabelParts.push(
      `<circle cx="${pCx.toFixed(1)}" cy="${pCy.toFixed(1)}" r="${(rad + 1.5).toFixed(1)}" fill="${theme.badgeFill}" stroke="${theme.cardStroke}" stroke-width="1.2"/>`,
      `<image href="${escapeXml(rootPortrait.src)}" x="${(pCx - rad).toFixed(1)}" y="${(pCy - rad).toFixed(1)}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid slice" clip-path="url(#fan-root-clip)"/>`
    );
  }

  const rootName = getDisplayName(tree.individual, locale);
  const rootYears = getYearSpan(tree.individual, locale);
  const rootNameLines = wrapTextLines(rootName, 26, 2);
  while (rootNameLines.length < 2) rootNameLines.push('');
  const rootLineHeight = 14.5;
  const rootTextY = rootPortrait ? cy - 38 : cy - innerRadius * 0.44;
  const rootYearY = rootTextY + rootLineHeight + 14;
  const rootNameMarkup =
    `<text x="${cx.toFixed(1)}" y="${rootTextY.toFixed(1)}" text-anchor="middle" class="fan-name" font-size="12.5">` +
    rootNameLines
      .map((line, idx) =>
        idx === 0
          ? escapeXml(line)
          : `<tspan x="${cx.toFixed(1)}" dy="${rootLineHeight.toFixed(1)}">${escapeXml(line)}</tspan>`
      )
      .join('') +
    `</text>`;
  rootLabelParts.push(
    rootNameMarkup,
    rootYears
      ? `<text x="${cx.toFixed(1)}" y="${rootYearY.toFixed(1)}" text-anchor="middle" class="fan-years" font-size="10.5">${escapeXml(rootYears)}</text>`
      : ''
  );
  labels.push(
    `<g class="fan-label" data-person-id="${escapeXml(tree.individual.id)}">${rootLabelParts.join('')}</g>`
  );

  // Subtle baseline rule under the fan
  wedges.push(
    `<line x1="${(cx - maxRadius).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(cx + maxRadius).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${theme.headerAccent}" stroke-width="1.5"/>`
  );

  const title = opts.title ?? locale.chart.titleFan(rootName);
  const subtitle = `${locale.chart.subtitleGenerations(maxDepth)} · ${locale.chart.peopleCount(peopleCount)}`;
  const sourceLabel = opts.sourceFile ?? model.meta.inputFile ?? model.meta.file ?? 'model.json';
  const footerLeft = `${locale.chart.sourceLabel}: ${sourceLabel} · ${locale.chart.privacyLabel}: ${locale.book.privacyModes[model.meta.privacyMode]}`;
  const footerRight = `${locale.chart.generatedLabel}: ${formatLocalTimestamp()}`;

  const body = [
    `<g class="fan-wedges">${wedges.join('')}</g>`,
    `<g class="fan-labels">${labels.join('')}</g>`,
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
    type: 'fan',
    lang,
    width,
    height,
    peopleCount,
    generations: maxDepth,
  };
}
