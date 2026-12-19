import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { renderBowtieChart } from './charts/bowtie.js';
import { renderDescendantsChart } from './charts/descendants.js';
import { renderFanChart } from './charts/fan.js';
import {
  ChartRenderOptions,
  ChartRenderResult,
  ChartThemeName,
  ChartType,
  PageSize,
} from './charts/layout.js';
import { renderPedigreeChart } from './charts/pedigree.js';
import { renderPrintWrapperHtml } from './charts/print-wrapper.js';
import { parseLocale } from './i18n.js';
import { FamilyTreeModel } from './types.js';
import { validateModelIntegrity } from './validator.js';

const VALID_TYPES: ChartType[] = ['pedigree', 'fan', 'descendants', 'bowtie'];
const VALID_THEMES: ChartThemeName[] = ['classic', 'modern', 'mono'];
const VALID_PAGES: PageSize[] = ['a4', 'a3', 'a2', 'a1', 'auto'];

function printHelp(): void {
  console.log(`Genealogy Studio — Stage 3 Charts & Posters CLI

Usage:
  node dist/src/charts-cli.js [options]

Options:
  -i, --input <path>        Path to Stage 1 model.json (default: output/models/redact/model.json)
  -o, --out <path>          Output SVG path (default: output/charts/<type>-<lang>.svg)
  -c, --type <type>         Chart type: pedigree | fan | descendants | bowtie (default: pedigree)
  -r, --root <id>           Starting individual ID (e.g. I500001)
  -f, --family <id>         Couple family ID (for bowtie charts)
  -g, --generations <n>     Max generations to include (default: 5; bowtie default: 4)
  -l, --lang <en|da>        Output language: en | da (default: en)
  -t, --title <text>        Custom poster title
      --theme <name>        Visual theme: classic | modern | mono (default: classic)
      --page <size>         Page size: a4 | a3 | a2 | a1 | auto (default: auto)
      --photos              Include circular portraits when available (Stage 4-ready: localFile ?? file)
      --no-html             Skip generating the companion printable .html page
  -h, --help                Show this help message
`);
}

function renderChart(
  model: FamilyTreeModel,
  opts: ChartRenderOptions
): ChartRenderResult {
  switch (opts.type) {
    case 'pedigree':
      return renderPedigreeChart(model, opts);
    case 'fan':
      return renderFanChart(model, opts);
    case 'descendants':
      return renderDescendantsChart(model, opts);
    case 'bowtie':
      return renderBowtieChart(model, opts);
  }
}

function main(): void {
  const { values } = parseArgs({
    options: {
      input: { type: 'string', short: 'i', default: 'output/models/redact/model.json' },
      out: { type: 'string', short: 'o' },
      type: { type: 'string', short: 'c', default: 'pedigree' },
      root: { type: 'string', short: 'r' },
      family: { type: 'string', short: 'f' },
      generations: { type: 'string', short: 'g' },
      lang: { type: 'string', short: 'l', default: 'en' },
      title: { type: 'string', short: 't' },
      theme: { type: 'string', default: 'classic' },
      page: { type: 'string', default: 'auto' },
      photos: { type: 'boolean', default: false },
      'no-html': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }

  const chartType = values.type.trim().toLowerCase() as ChartType;
  if (!VALID_TYPES.includes(chartType)) {
    console.error(`Invalid --type: "${values.type}". Use: ${VALID_TYPES.join(', ')}.`);
    process.exit(1);
  }

  const theme = values.theme.trim().toLowerCase() as ChartThemeName;
  if (!VALID_THEMES.includes(theme)) {
    console.error(`Invalid --theme: "${values.theme}". Use: ${VALID_THEMES.join(', ')}.`);
    process.exit(1);
  }

  const page = values.page.trim().toLowerCase() as PageSize;
  if (!VALID_PAGES.includes(page)) {
    console.error(`Invalid --page: "${values.page}". Use: ${VALID_PAGES.join(', ')}.`);
    process.exit(1);
  }

  const lang = parseLocale(values.lang);
  const defaultGen = chartType === 'bowtie' ? 4 : 5;
  const maxGenerations = values.generations ? Number(values.generations) : defaultGen;
  if (!Number.isFinite(maxGenerations) || maxGenerations <= 0) {
    console.error(`Invalid --generations: "${values.generations}".`);
    process.exit(1);
  }

  const inputPath = resolve(values.input);
  const outSvgPath = resolve(values.out ?? `output/charts/${chartType}-${lang}.svg`);
  const outHtmlPath = outSvgPath.replace(/\.svg$/i, '') + '.html';

  const model = JSON.parse(readFileSync(inputPath, 'utf8')) as FamilyTreeModel;
  const validation = validateModelIntegrity(model);
  if (!validation.valid) {
    console.error('Input model failed integrity validation:');
    for (const err of validation.errors.slice(0, 10)) {
      console.error(`  ERROR: ${err}`);
    }
    process.exit(1);
  }

  const result = renderChart(model, {
    type: chartType,
    lang,
    maxGenerations,
    theme,
    page,
    includePhotos: values.photos,
    ...(values.root ? { rootId: values.root } : {}),
    ...(values.family ? { familyId: values.family } : {}),
    ...(values.title ? { title: values.title } : {}),
  });

  mkdirSync(dirname(outSvgPath), { recursive: true });
  writeFileSync(outSvgPath, result.svg, 'utf8');
  console.log(`Chart SVG generated:  ${outSvgPath}`);

  if (!values['no-html']) {
    const html = renderPrintWrapperHtml(result, { page, theme });
    writeFileSync(outHtmlPath, html, 'utf8');
    console.log(`Chart HTML generated: ${outHtmlPath}`);
  }

  console.log(
    `Type: ${result.type} | Lang: ${result.lang} | Theme: ${theme} | Page: ${page} | People: ${result.peopleCount} | Generations: ${result.generations} | Photos: ${values.photos ? 'on' : 'off'}`
  );
}

main();
