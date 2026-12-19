import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { renderBookHtml } from './book/html.js';
import { BookMode, planBook } from './book/planner.js';
import { parseLocale } from './i18n.js';
import { FamilyTreeModel } from './types.js';
import { validateModelIntegrity } from './validator.js';

function printHelp(): void {
  console.log(`Genealogy Studio — Stage 2 Book CLI

Usage:
  node dist/src/book-cli.js [options]

Options:
  -i, --input <path>        Path to Stage 1 model.json (default: output/models/redact/model.json)
  -o, --out <path>          Output HTML book path (default: output/books/book-<lang>.html)
  -m, --mode <mode>         Book mode: ancestors | descendants | all (default: ancestors if --root, else all)
  -l, --lang <en|da>        Output language: en | da (default: en)
  -r, --root <id>           Starting individual ID (e.g. I500001) for ancestors/descendants
  -g, --generations <n>     Max generations to include (default: 12)
  -t, --title <text>        Custom book title
  -h, --help                Show this help message
`);
}

function main(): void {
  const { values } = parseArgs({
    options: {
      input: { type: 'string', short: 'i', default: 'output/models/redact/model.json' },
      out: { type: 'string', short: 'o' },
      mode: { type: 'string', short: 'm' },
      lang: { type: 'string', short: 'l', default: 'en' },
      root: { type: 'string', short: 'r' },
      generations: { type: 'string', short: 'g', default: '12' },
      title: { type: 'string', short: 't' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }

  const inputPath = resolve(values.input);
  const lang = parseLocale(values.lang);
  const outPath = resolve(values.out ?? `output/books/book-${lang}.html`);
  const maxGenerations = Number(values.generations);
  if (!Number.isFinite(maxGenerations) || maxGenerations <= 0) {
    console.error(`Invalid --generations: "${values.generations}".`);
    process.exit(1);
  }

  if (values.mode && !['ancestors', 'descendants', 'all'].includes(values.mode)) {
    console.error(`Invalid --mode: "${values.mode}". Use ancestors, descendants, or all.`);
    process.exit(1);
  }

  const model = JSON.parse(readFileSync(inputPath, 'utf8')) as FamilyTreeModel;
  const validation = validateModelIntegrity(model);
  if (!validation.valid) {
    console.error(`Input model failed integrity validation:`);
    for (const err of validation.errors.slice(0, 10)) {
      console.error(`  ERROR: ${err}`);
    }
    process.exit(1);
  }

  const plan = planBook(model, {
    ...(values.mode ? { mode: values.mode as BookMode } : {}),
    lang,
    ...(values.root ? { rootId: values.root } : {}),
    maxGenerations,
    ...(values.title ? { title: values.title } : {}),
  });

  const html = renderBookHtml(model, plan);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, html, 'utf8');

  console.log(`Book generated: ${outPath}`);
  console.log(
    `Mode: ${plan.mode} | Lang: ${plan.lang} | Chapters: ${plan.chapters.length} | People: ${plan.totalPeople} | Sources: ${plan.sources.length}`
  );
}

main();
