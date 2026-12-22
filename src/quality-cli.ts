import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { parseLocale } from './i18n.js';
import {
  QualityThemeName,
  renderQualityHtml,
  renderQualityJson,
  renderQualityMarkdown,
} from './quality/report.js';
import { FindingSeverity, runQualityToolbox } from './quality/sniffers.js';
import { FamilyTreeModel } from './types.js';

type OutputFormat = 'md' | 'json' | 'html' | 'all';

const VALID_THEMES: QualityThemeName[] = ['classic', 'modern', 'mono'];
const VALID_FORMATS: OutputFormat[] = ['md', 'json', 'html', 'all'];
const VALID_SEVERITIES: FindingSeverity[] = ['low', 'medium', 'high'];

function printHelp(): void {
  console.log(`Genealogy Studio — Stage 6 Data Quality Toolbox CLI

Usage:
  node dist/src/quality-cli.js [options]

Options:
  -i, --input <path>           Path to model.json (defaults to model.cached.json if present, else redact/model.json)
  -o, --out-dir <dir>          Output directory (default: output/quality)
  -l, --lang <en|da>           Output language: en | da (default: en)
      --theme <name>           HTML theme: classic | modern | mono (default: classic)
      --max-items <n>          Max findings emitted per section / output (default: 500)
      --format <fmt>           Output format: md | json | html | all (default: all)
      --min-severity <level>   Minimum severity: low | medium | high (default: low)
      --fuzzy-distance <1|2>   Max Levenshtein distance for fuzzy place typos (default: 1)
  -h, --help                   Show this help message
`);
}

function defaultInputPath(): string {
  const cached = 'output/models/redact/model.cached.json';
  return existsSync(cached) ? cached : 'output/models/redact/model.json';
}

function main(): void {
  const { values } = parseArgs({
    options: {
      input: { type: 'string', short: 'i' },
      'out-dir': { type: 'string', short: 'o', default: 'output/quality' },
      lang: { type: 'string', short: 'l', default: 'en' },
      theme: { type: 'string', default: 'classic' },
      'max-items': { type: 'string', default: '500' },
      format: { type: 'string', default: 'all' },
      'min-severity': { type: 'string', default: 'low' },
      'fuzzy-distance': { type: 'string', default: '1' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }

  const lang = parseLocale(values.lang);

  const theme = values.theme.trim().toLowerCase() as QualityThemeName;
  if (!VALID_THEMES.includes(theme)) {
    console.error(`Invalid --theme: "${values.theme}". Use: ${VALID_THEMES.join(', ')}.`);
    process.exit(1);
  }

  const format = values.format.trim().toLowerCase() as OutputFormat;
  if (!VALID_FORMATS.includes(format)) {
    console.error(`Invalid --format: "${values.format}". Use: ${VALID_FORMATS.join(', ')}.`);
    process.exit(1);
  }

  const minSeverity = values['min-severity'].trim().toLowerCase() as FindingSeverity;
  if (!VALID_SEVERITIES.includes(minSeverity)) {
    console.error(`Invalid --min-severity: "${values['min-severity']}". Use: ${VALID_SEVERITIES.join(', ')}.`);
    process.exit(1);
  }

  const fuzzyParsed = Number.parseInt(values['fuzzy-distance'], 10);
  if (fuzzyParsed !== 1 && fuzzyParsed !== 2) {
    console.error(`Invalid --fuzzy-distance: "${values['fuzzy-distance']}". Use: 1 or 2.`);
    process.exit(1);
  }
  const fuzzyDistance: 1 | 2 = fuzzyParsed;

  const maxItems = Number.parseInt(values['max-items'], 10);
  if (!Number.isFinite(maxItems) || maxItems <= 0) {
    console.error(`Invalid --max-items: "${values['max-items']}". Must be a positive integer.`);
    process.exit(1);
  }

  const inputPath = resolve(values.input ?? defaultInputPath());
  const raw = readFileSync(inputPath, 'utf8');
  const model = JSON.parse(raw) as FamilyTreeModel;

  const report = runQualityToolbox(model, {
    lang,
    minSeverity,
    maxItems,
    fuzzyDistance,
    cliArgs: process.argv.slice(2),
  });

  const outDir = resolve(values['out-dir']);
  mkdirSync(outDir, { recursive: true });

  const written: string[] = [];
  if (format === 'md' || format === 'all') {
    const mdPath = join(outDir, 'quality-report.md');
    writeFileSync(mdPath, renderQualityMarkdown(report, { lang, maxItems }), 'utf8');
    written.push(mdPath);
  }
  if (format === 'json' || format === 'all') {
    const jsonPath = join(outDir, 'quality-report.json');
    writeFileSync(jsonPath, renderQualityJson(report, { lang, maxItems }), 'utf8');
    written.push(jsonPath);
  }
  if (format === 'html' || format === 'all') {
    const htmlPath = join(outDir, 'quality-report.html');
    writeFileSync(htmlPath, renderQualityHtml(report, { lang, theme, maxItems }), 'utf8');
    written.push(htmlPath);
  }

  console.log(
    `Generated Stage 6 quality report (${lang}, ${theme}, min=${minSeverity}, fuzzy=${fuzzyDistance}): ` +
      `${report.findings.length} finding(s) [high=${report.countsBySeverity.high}, medium=${report.countsBySeverity.medium}, low=${report.countsBySeverity.low}]`
  );
  for (const file of written) {
    console.log(`  - ${file}`);
  }
}

main();
