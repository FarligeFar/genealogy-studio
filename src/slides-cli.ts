import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { ChartThemeName, ChartType } from './charts/layout.js';
import { parseLocale } from './i18n.js';
import { buildSlideDeck, SlideDeckMode } from './slides/planner.js';
import { renderSlideDeckHtml } from './slides/renderer.js';
import { FamilyTreeModel } from './types.js';
import { validateModelIntegrity } from './validator.js';

const VALID_MODES: SlideDeckMode[] = ['branch', 'couple', 'highlights'];
const VALID_THEMES: ChartThemeName[] = ['classic', 'modern', 'mono'];
const VALID_CHARTS: ChartType[] = ['pedigree', 'fan', 'descendants', 'bowtie'];

function printHelp(): void {
  console.log(`Genealogy Studio — Stage 5 Slide Decks & Branch Stories CLI

Usage:
  node dist/src/slides-cli.js [options]

Options:
  -i, --input <path>        Path to model.json (defaults to model.cached.json if present, else redact/model.json)
  -o, --out <path>          Output HTML path (default: output/slides/<mode>-<lang>.html)
  -m, --mode <mode>         Deck mode: branch | couple | highlights (inferred from --family/--root if omitted)
  -r, --root <id>           Focal individual ID (for branch story or highlights chart)
  -f, --family <id>         Couple family ID (for couple story)
  -g, --generations <n>     Max generations to include (default: 4)
      --max-photos <n>      Max photos in gallery slides (default: 12)
      --max-stories <n>     Max featured story slides in highlights mode (default: 6)
  -l, --lang <en|da>        Output language: en | da (default: en)
  -t, --title <text>        Custom deck title
      --theme <name>        Visual theme: classic | modern | mono (default: classic)
      --chart <type>        Embedded chart override: pedigree | fan | descendants | bowtie
      --no-photos           Omit portraits and photo gallery slides
  -h, --help                Show this help message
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
      out: { type: 'string', short: 'o' },
      mode: { type: 'string', short: 'm' },
      root: { type: 'string', short: 'r' },
      family: { type: 'string', short: 'f' },
      generations: { type: 'string', short: 'g' },
      'max-photos': { type: 'string' },
      'max-stories': { type: 'string' },
      lang: { type: 'string', short: 'l', default: 'en' },
      title: { type: 'string', short: 't' },
      theme: { type: 'string', default: 'classic' },
      chart: { type: 'string' },
      'no-photos': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }

  let mode: SlideDeckMode | undefined;
  if (values.mode) {
    const m = values.mode.trim().toLowerCase() as SlideDeckMode;
    if (!VALID_MODES.includes(m)) {
      console.error(`Invalid --mode: "${values.mode}". Use: ${VALID_MODES.join(', ')}.`);
      process.exit(1);
    }
    mode = m;
  }

  const theme = values.theme.trim().toLowerCase() as ChartThemeName;
  if (!VALID_THEMES.includes(theme)) {
    console.error(`Invalid --theme: "${values.theme}". Use: ${VALID_THEMES.join(', ')}.`);
    process.exit(1);
  }

  let chartType: ChartType | undefined;
  if (values.chart) {
    const c = values.chart.trim().toLowerCase() as ChartType;
    if (!VALID_CHARTS.includes(c)) {
      console.error(`Invalid --chart: "${values.chart}". Use: ${VALID_CHARTS.join(', ')}.`);
      process.exit(1);
    }
    chartType = c;
  }

  const lang = parseLocale(values.lang);
  const inputPath = resolve(values.input ?? defaultInputPath());
  const raw = readFileSync(inputPath, 'utf8');
  const model = JSON.parse(raw) as FamilyTreeModel;

  const validation = validateModelIntegrity(model);
  if (!validation.valid) {
    console.error(`Model validation failed (${validation.errors.length} error(s)):`);
    for (const err of validation.errors.slice(0, 10)) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const parsedGens = values.generations ? Number.parseInt(values.generations, 10) : undefined;
  const parsedMaxPhotos = values['max-photos'] ? Number.parseInt(values['max-photos'], 10) : undefined;
  const parsedMaxStories = values['max-stories'] ? Number.parseInt(values['max-stories'], 10) : undefined;

  const deck = buildSlideDeck(model, {
    ...(mode ? { mode } : {}),
    ...(values.root ? { rootId: values.root } : {}),
    ...(values.family ? { familyId: values.family } : {}),
    ...(parsedGens !== undefined && Number.isFinite(parsedGens) ? { generations: parsedGens } : {}),
    ...(parsedMaxPhotos !== undefined && Number.isFinite(parsedMaxPhotos)
      ? { maxPhotos: parsedMaxPhotos }
      : {}),
    ...(parsedMaxStories !== undefined && Number.isFinite(parsedMaxStories)
      ? { maxStories: parsedMaxStories }
      : {}),
    lang,
    theme,
    ...(chartType ? { chartType } : {}),
    ...(values.title ? { title: values.title } : {}),
    includePhotos: !values['no-photos'],
  });

  const outPath = resolve(values.out ?? `output/slides/${deck.mode}-${deck.lang}.html`);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, renderSlideDeckHtml(deck), 'utf8');

  console.log(
    `Generated Stage 5 slide deck: ${outPath} (${deck.mode}, ${deck.lang}, ${deck.theme}, ${deck.slides.length} slides)`
  );
}

main();
