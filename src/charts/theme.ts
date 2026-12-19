import { LocaleStrings } from '../i18n.js';
import { escapeXml } from '../text.js';
import { Individual } from '../types.js';
import {
  ChartThemeName,
  PageSize,
  PortraitInfo,
  truncateText,
  wrapTextLines,
} from './layout.js';

export { escapeXml };

export interface ChartTheme {
  name: ChartThemeName;
  background: string;
  cardFill: string;
  cardStroke: string;
  cardShadow: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  lineStroke: string;
  headerAccent: string;
  maleAccent: string;
  femaleAccent: string;
  unknownAccent: string;
  badgeFill: string;
  badgeText: string;
  fanRings: readonly string[];
  fanPaternalTint: readonly string[];
  fanMaternalTint: readonly string[];
  fontFamily: string;
  serifFamily: string;
}

export const CHART_THEMES: Record<ChartThemeName, ChartTheme> = {
  classic: {
    name: 'classic',
    background: '#faf6ee',
    cardFill: '#fffdf8',
    cardStroke: '#c9b79c',
    cardShadow: 'rgba(60, 42, 24, 0.08)',
    textPrimary: '#2c2219',
    textSecondary: '#5c4b3a',
    textMuted: '#8a7661',
    lineStroke: '#8d7357',
    headerAccent: '#6b4c35',
    maleAccent: '#4a6b82',
    femaleAccent: '#9b5a5a',
    unknownAccent: '#8a7661',
    badgeFill: '#ede3d1',
    badgeText: '#5c4631',
    fanRings: ['#f2e8d5', '#e9dcc3', '#f5efe2', '#e4d6ba', '#efe6d5', '#dfd0b2'],
    fanPaternalTint: ['#dce6ec', '#c9d9e2', '#e4ecf0', '#bfd1dc', '#d4e1e8', '#b5cad7'],
    fanMaternalTint: ['#eedcdc', '#e5caca', '#f3e6e6', '#dec0c0', '#ead8d8', '#d7b5b5'],
    fontFamily: `'Segoe UI', system-ui, -apple-system, Arial, sans-serif`,
    serifFamily: `Georgia, 'Times New Roman', serif`,
  },
  modern: {
    name: 'modern',
    background: '#f8fafc',
    cardFill: '#ffffff',
    cardStroke: '#cbd5e1',
    cardShadow: 'rgba(15, 23, 42, 0.07)',
    textPrimary: '#0f172a',
    textSecondary: '#334155',
    textMuted: '#64748b',
    lineStroke: '#64748b',
    headerAccent: '#1e3a5f',
    maleAccent: '#2563eb',
    femaleAccent: '#be185d',
    unknownAccent: '#64748b',
    badgeFill: '#e2e8f0',
    badgeText: '#1e293b',
    fanRings: ['#e2e8f0', '#f1f5f9', '#cbd5e1', '#e2e8f0', '#f1f5f9', '#cbd5e1'],
    fanPaternalTint: ['#dbeafe', '#bfdbfe', '#eff6ff', '#93c5fd', '#dbeafe', '#bfdbfe'],
    fanMaternalTint: ['#fce7f3', '#fbcfe8', '#fdf2f8', '#f9a8d4', '#fce7f3', '#fbcfe8'],
    fontFamily: `'Segoe UI', system-ui, -apple-system, Arial, sans-serif`,
    serifFamily: `'Segoe UI', system-ui, -apple-system, Arial, sans-serif`,
  },
  mono: {
    name: 'mono',
    background: '#ffffff',
    cardFill: '#ffffff',
    cardStroke: '#222222',
    cardShadow: 'rgba(0, 0, 0, 0)',
    textPrimary: '#111111',
    textSecondary: '#333333',
    textMuted: '#555555',
    lineStroke: '#333333',
    headerAccent: '#111111',
    maleAccent: '#222222',
    femaleAccent: '#666666',
    unknownAccent: '#999999',
    badgeFill: '#f0f0f0',
    badgeText: '#111111',
    fanRings: ['#ffffff', '#f2f2f2', '#e6e6e6', '#ffffff', '#f2f2f2', '#e6e6e6'],
    fanPaternalTint: ['#f5f5f5', '#e8e8e8', '#fafafa', '#dedede', '#f0f0f0', '#d4d4d4'],
    fanMaternalTint: ['#ffffff', '#efefef', '#f7f7f7', '#e5e5e5', '#f3f3f3', '#dcdcdc'],
    fontFamily: `'Segoe UI', system-ui, -apple-system, Arial, sans-serif`,
    serifFamily: `Georgia, 'Times New Roman', serif`,
  },
};

export function getTheme(name: ChartThemeName = 'classic'): ChartTheme {
  return CHART_THEMES[name] ?? CHART_THEMES.classic;
}

export function getSexAccent(ind: Individual, theme: ChartTheme): string {
  if (ind.sex === 'M') return theme.maleAccent;
  if (ind.sex === 'F') return theme.femaleAccent;
  return theme.unknownAccent;
}

const PAGE_SIZES_MM: Record<Exclude<PageSize, 'auto'>, [number, number]> = {
  a4: [210, 297],
  a3: [297, 420],
  a2: [420, 594],
  a1: [594, 841],
};

export function resolvePageSizeMm(
  page: PageSize,
  svgWidth: number,
  svgHeight: number
): { widthMm: number; heightMm: number; orientation: 'landscape' | 'portrait' } | undefined {
  if (page === 'auto') return undefined;
  const [shortSide, longSide] = PAGE_SIZES_MM[page];
  const isLandscape = svgWidth >= svgHeight;
  return {
    widthMm: isLandscape ? longSide : shortSide,
    heightMm: isLandscape ? shortSide : longSide,
    orientation: isLandscape ? 'landscape' : 'portrait',
  };
}

export interface PersonCardParams {
  x: number;
  y: number;
  width: number;
  height: number;
  individual: Individual;
  name: string;
  years: string;
  theme: ChartTheme;
  ahnentafel?: number;
  portrait?: PortraitInfo;
  clipId?: string;
}

/**
 * Render a reusable SVG person card with optional circular portrait (`clipPath`)
 * and Ahnentafel badge.
 */
export function renderPersonCard(params: PersonCardParams): {
  svg: string;
  defs: string;
} {
  const {
    x,
    y,
    width,
    height,
    individual,
    name,
    years,
    theme,
    ahnentafel,
    portrait,
    clipId,
  } = params;

  const r = Math.min(8, height * 0.14);
  const accent = getSexAccent(individual, theme);
  const showPortrait = Boolean(portrait && clipId && height >= 40 && width >= 110);

  let defs = '';
  let portraitMarkup = '';
  let textStartX = x + 12;

  if (showPortrait && portrait && clipId) {
    const imgSize = Math.min(height - 12, 40);
    const cx = x + 10 + imgSize / 2;
    const cy = y + height / 2;
    const rad = imgSize / 2;
    defs = `<clipPath id="${escapeXml(clipId)}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}"/></clipPath>`;
    portraitMarkup = [
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(rad + 1).toFixed(1)}" fill="${theme.badgeFill}" stroke="${theme.cardStroke}" stroke-width="1"/>`,
      `<image href="${escapeXml(portrait.src)}" x="${(cx - rad).toFixed(1)}" y="${(cy - rad).toFixed(1)}" width="${imgSize.toFixed(1)}" height="${imgSize.toFixed(1)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${escapeXml(clipId)})"/>`,
    ].join('');
    textStartX = x + 10 + imgSize + 8;
  }

  const badgeWidth = ahnentafel !== undefined ? Math.max(20, String(ahnentafel).length * 7 + 8) : 0;
  const availWidth = Math.max(30, x + width - textStartX - (badgeWidth ? badgeWidth + 10 : 10));
  const canWrapTwoLines = height >= 46;
  const nameFontSize = height >= 58 ? 12 : height >= 46 ? 10.5 : 9.5;
  const yearFontSize = height >= 58 ? 10 : height >= 46 ? 9 : 8.5;
  const maxChars = Math.max(10, Math.floor(availWidth / (nameFontSize * 0.5)));
  const nameLines = wrapTextLines(name, maxChars, canWrapTwoLines ? 2 : 1);
  const displayYears = truncateText(
    years,
    Math.max(10, Math.floor(availWidth / (yearFontSize * 0.52)))
  );

  const reservedLines = canWrapTwoLines ? 2 : 1;
  const lineHeight = nameFontSize * 1.18;
  const totalBlockHeight =
    reservedLines * lineHeight + (displayYears ? yearFontSize * 1.15 : 0);
  const firstLineY =
    y + (height - totalBlockHeight) / 2 + nameFontSize * 0.85;
  const yearY = firstLineY + (reservedLines - 1) * lineHeight + yearFontSize * 1.25;

  const badgeMarkup =
    ahnentafel !== undefined
      ? `<rect x="${(x + width - badgeWidth - 6).toFixed(1)}" y="${(y + 6).toFixed(1)}" width="${badgeWidth}" height="15" rx="4" fill="${theme.badgeFill}"/>` +
        `<text x="${(x + width - badgeWidth / 2 - 6).toFixed(1)}" y="${(y + 16.5).toFixed(1)}" text-anchor="middle" class="chart-badge">${ahnentafel}</text>`
      : '';

  const paddedLines = [...nameLines];
  while (paddedLines.length < reservedLines) {
    paddedLines.push('');
  }

  const nameTextMarkup =
    `<text x="${textStartX.toFixed(1)}" y="${firstLineY.toFixed(1)}" class="card-name" font-size="${nameFontSize}">` +
    paddedLines
      .map((line, idx) =>
        idx === 0
          ? escapeXml(line)
          : `<tspan x="${textStartX.toFixed(1)}" dy="${lineHeight.toFixed(1)}">${escapeXml(line)}</tspan>`
      )
      .join('') +
    `</text>`;

  const svg = [
    `<g class="person-card" data-id="${escapeXml(individual.id)}">`,
    `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" rx="${r.toFixed(1)}" fill="${theme.cardFill}" stroke="${theme.cardStroke}" stroke-width="1.2"/>`,
    `<rect x="${x.toFixed(1)}" y="${(y + r).toFixed(1)}" width="4" height="${Math.max(4, height - r * 2).toFixed(1)}" rx="2" fill="${accent}"/>`,
    portraitMarkup,
    nameTextMarkup,
    displayYears
      ? `<text x="${textStartX.toFixed(1)}" y="${yearY.toFixed(1)}" class="card-years" font-size="${yearFontSize}">${escapeXml(displayYears)}</text>`
      : '',
    badgeMarkup,
    `</g>`,
  ].join('');

  return { svg, defs };
}

export interface SvgDocumentParams {
  width: number;
  height: number;
  title: string;
  subtitle: string;
  footerLeft: string;
  footerRight: string;
  footerLegend?: { unionLabel: string; divorcedLabel: string };
  theme: ChartTheme;
  locale: LocaleStrings;
  page: PageSize;
  defs: string[];
  body: string;
}

export function renderSvgDocument(params: SvgDocumentParams): string {
  const {
    width,
    height,
    title,
    subtitle,
    footerLeft,
    footerRight,
    footerLegend,
    theme,
    locale,
    page,
    defs,
    body,
  } = params;

  const sizeMm = resolvePageSizeMm(page, width, height);
  const dimAttrs = sizeMm
    ? ` width="${sizeMm.widthMm}mm" height="${sizeMm.heightMm}mm"`
    : ` width="${Math.round(width)}" height="${Math.round(height)}"`;

  const styles = `
    .chart-title { font-family: ${theme.serifFamily}; font-size: 26px; font-weight: 700; fill: ${theme.headerAccent}; }
    .chart-subtitle { font-family: ${theme.fontFamily}; font-size: 13px; fill: ${theme.textMuted}; }
    .chart-section { font-family: ${theme.fontFamily}; font-size: 12px; font-weight: 600; fill: ${theme.textSecondary}; letter-spacing: 0.04em; text-transform: uppercase; }
    .card-name { font-family: ${theme.fontFamily}; font-weight: 600; fill: ${theme.textPrimary}; }
    .card-years { font-family: ${theme.fontFamily}; fill: ${theme.textSecondary}; }
    .chart-badge { font-family: ${theme.fontFamily}; font-size: 9.5px; font-weight: 600; fill: ${theme.badgeText}; }
    .chart-footer { font-family: ${theme.fontFamily}; font-size: 11px; fill: ${theme.textMuted}; }
    .chart-link { fill: none; stroke: ${theme.lineStroke}; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
    .chart-link-divorced { stroke-dasharray: 4 4; }
    .fan-name { font-family: ${theme.fontFamily}; font-weight: 600; fill: ${theme.textPrimary}; }
    .fan-years { font-family: ${theme.fontFamily}; fill: ${theme.textSecondary}; }
  `.trim();

  const headerLineY = 74;
  const footerLineY = height - 38;
  const legendMarkup = footerLegend
    ? (() => {
        const y = height - 18;
        const cx = width / 2;
        const leftLineStart = cx - 175;
        const rightLineStart = cx + 18;
        return [
          `<g class="chart-legend" aria-label="Legend">`,
          `<line class="chart-link" x1="${leftLineStart.toFixed(1)}" y1="${(y - 3.5).toFixed(1)}" x2="${(leftLineStart + 26).toFixed(1)}" y2="${(y - 3.5).toFixed(1)}"/>`,
          `<text x="${(leftLineStart + 33).toFixed(1)}" y="${y.toFixed(1)}" class="chart-footer">${escapeXml(footerLegend.unionLabel)}</text>`,
          `<line class="chart-link chart-link-divorced" x1="${rightLineStart.toFixed(1)}" y1="${(y - 3.5).toFixed(1)}" x2="${(rightLineStart + 26).toFixed(1)}" y2="${(y - 3.5).toFixed(1)}"/>`,
          `<text x="${(rightLineStart + 33).toFixed(1)}" y="${y.toFixed(1)}" class="chart-footer">${escapeXml(footerLegend.divorcedLabel)}</text>`,
          `</g>`,
        ].join('');
      })()
    : '';

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" lang="${escapeXml(locale.htmlLang)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}"${dimAttrs} role="img" aria-label="${escapeXml(title)}">`,
    `<title>${escapeXml(title)}</title>`,
    `<defs>`,
    `<style>${styles}</style>`,
    ...defs,
    `</defs>`,
    `<rect x="0" y="0" width="${Math.round(width)}" height="${Math.round(height)}" fill="${theme.background}"/>`,
    `<text x="${(width / 2).toFixed(1)}" y="40" text-anchor="middle" class="chart-title">${escapeXml(title)}</text>`,
    `<text x="${(width / 2).toFixed(1)}" y="61" text-anchor="middle" class="chart-subtitle">${escapeXml(subtitle)}</text>`,
    `<line x1="40" y1="${headerLineY}" x2="${(width - 40).toFixed(1)}" y2="${headerLineY}" stroke="${theme.cardStroke}" stroke-width="1"/>`,
    body,
    `<line x1="40" y1="${footerLineY.toFixed(1)}" x2="${(width - 40).toFixed(1)}" y2="${footerLineY.toFixed(1)}" stroke="${theme.cardStroke}" stroke-width="1"/>`,
    `<text x="40" y="${(height - 18).toFixed(1)}" class="chart-footer">${escapeXml(footerLeft)}</text>`,
    legendMarkup,
    `<text x="${(width - 40).toFixed(1)}" y="${(height - 18).toFixed(1)}" text-anchor="end" class="chart-footer">${escapeXml(footerRight)}</text>`,
    `</svg>`,
  ].join('\n');
}
