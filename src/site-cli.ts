import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { ChartThemeName } from './charts/layout.js';
import { parseLocale } from './i18n.js';
import { cacheModelMedia, MediaCacheScope } from './media/cache.js';
import { renderSite } from './site/renderer.js';
import { FamilyTreeModel } from './types.js';
import { validateModelIntegrity } from './validator.js';

const VALID_THEMES: ChartThemeName[] = ['classic', 'modern', 'mono'];
const VALID_SCOPES: MediaCacheScope[] = ['all', 'person', 'ancestors', 'descendants'];

function printHelp(): void {
  console.log(`Genealogy Studio — Stage 4 Interactive Website & Media Cache CLI

Usage:
  node dist/src/site-cli.js [options]

Options:
  -i, --input <path>            Path to Stage 1 model.json (default: output/models/redact/model.json)
  -o, --out <dir>               Output website directory (default: output/site)
  -m, --media-dir <dir>         Local media cache directory (default: output/media)
  -r, --root <id>               Default focal individual ID
      --chart-roots <ids>       Comma-separated extra focal IDs for pre-rendered charts
  -f, --family <id>             Preferred couple family ID for bowtie chart
  -g, --generations <n>         Max generations for charts & scoped media (default: 5)
  -l, --lang <en|da>            Output language: en | da (default: en)
  -t, --title <text>            Custom website title
      --theme <name>            Visual theme: classic | modern | mono (default: classic)
      --photos                  Include portraits in embedded Stage 3 charts (default: true)
      --no-photos               Disable portraits in embedded Stage 3 charts
      --no-charts               Skip generating embedded Stage 3 SVG charts
      --person <ids>            Limit media downloads to specific individual ID(s), comma-separated
      --scope <scope>           Media download scope: all | person | ancestors | descendants
      --include-family-media    Include family-level media when using --person / --scope
      --skip-media              Skip network downloads; still reuse already-cached files
      --force-media             Re-download already-cached media files
      --retry-failed            Retry media URLs previously recorded as failed in manifest.json
      --copy-media              Copy cached media into <out>/media/ for standalone hosting
      --write-model             Write populated localFile paths back into the input model.json
      --model-out <path>        Custom path for cached model JSON (default: <inputDir>/model.cached.json)
      --concurrency <n>         Max parallel media downloads (default: 4)
      --timeout-ms <ms>         Per-file download timeout in ms (default: 15000)
      --max-mb <mb>             Max file size guard in MiB (default: 25)
      --limit <n>               Max new downloads to attempt this run
  -h, --help                    Show this help message
`);
}

function splitIds(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      input: { type: 'string', short: 'i', default: 'output/models/redact/model.json' },
      out: { type: 'string', short: 'o', default: 'output/site' },
      'media-dir': { type: 'string', short: 'm', default: 'output/media' },
      root: { type: 'string', short: 'r' },
      'chart-roots': { type: 'string' },
      family: { type: 'string', short: 'f' },
      generations: { type: 'string', short: 'g', default: '5' },
      lang: { type: 'string', short: 'l', default: 'en' },
      title: { type: 'string', short: 't' },
      theme: { type: 'string', default: 'classic' },
      photos: { type: 'boolean', default: true },
      'no-photos': { type: 'boolean', default: false },
      'no-charts': { type: 'boolean', default: false },
      person: { type: 'string' },
      scope: { type: 'string' },
      'include-family-media': { type: 'boolean', default: false },
      'skip-media': { type: 'boolean', default: false },
      'force-media': { type: 'boolean', default: false },
      'retry-failed': { type: 'boolean', default: false },
      'copy-media': { type: 'boolean', default: false },
      'write-model': { type: 'boolean', default: false },
      'model-out': { type: 'string' },
      concurrency: { type: 'string', default: '4' },
      'timeout-ms': { type: 'string', default: '15000' },
      'max-mb': { type: 'string', default: '25' },
      limit: { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }

  const theme = values.theme.trim().toLowerCase() as ChartThemeName;
  if (!VALID_THEMES.includes(theme)) {
    console.error(`Invalid --theme: "${values.theme}". Use: ${VALID_THEMES.join(', ')}.`);
    process.exit(1);
  }

  const lang = parseLocale(values.lang);
  const generations = Number(values.generations);
  if (!Number.isFinite(generations) || generations <= 0) {
    console.error(`Invalid --generations: "${values.generations}".`);
    process.exit(1);
  }

  const scope = values.scope?.trim().toLowerCase() as MediaCacheScope | undefined;
  if (scope && !VALID_SCOPES.includes(scope)) {
    console.error(`Invalid --scope: "${values.scope}". Use: ${VALID_SCOPES.join(', ')}.`);
    process.exit(1);
  }

  const inputPath = resolve(values.input);
  const outDir = resolve(values.out);
  const mediaDir = resolve(values['media-dir']);
  const personIds = splitIds(values.person);
  const chartRootIds = splitIds(values['chart-roots']);

  const model = JSON.parse(readFileSync(inputPath, 'utf8')) as FamilyTreeModel;
  const validation = validateModelIntegrity(model);
  if (!validation.valid) {
    console.error('Input model failed integrity validation:');
    for (const err of validation.errors.slice(0, 10)) {
      console.error(`  ERROR: ${err}`);
    }
    process.exit(1);
  }

  // Graceful SIGINT handling so interrupted media downloads clean up .part files and flush manifest.json
  const abortController = new AbortController();
  const onSigint = () => {
    console.warn('\nInterrupt received — cancelling active downloads and flushing manifest…');
    abortController.abort();
  };
  process.once('SIGINT', onSigint);

  const concurrency = Math.max(1, Number(values.concurrency) || 4);
  const timeoutMs = Math.max(1000, Number(values['timeout-ms']) || 15000);
  const maxBytes = Math.max(1024, (Number(values['max-mb']) || 25) * 1024 * 1024);
  const limit = values.limit ? Math.max(0, Number(values.limit)) : undefined;

  let cacheResult;
  try {
    cacheResult = await cacheModelMedia(model, {
      mediaDir,
      skipNetwork: values['skip-media'],
      force: values['force-media'],
      retryFailed: values['retry-failed'],
      ...(scope ? { scope } : {}),
      ...(personIds.length > 0 ? { personIds } : {}),
      generations,
      includeFamilyMedia: values['include-family-media'],
      concurrency,
      timeoutMs,
      maxBytes,
      ...(limit !== undefined && Number.isFinite(limit) ? { limit } : {}),
      signal: abortController.signal,
    });
  } finally {
    process.removeListener('SIGINT', onSigint);
  }

  const cachedModelPath = values['write-model']
    ? inputPath
    : values['model-out']
      ? resolve(values['model-out'])
      : join(dirname(inputPath), 'model.cached.json');

  mkdirSync(dirname(cachedModelPath), { recursive: true });
  writeFileSync(cachedModelPath, JSON.stringify(cacheResult.model, null, 2), 'utf8');

  const s = cacheResult.summary;
  console.log(
    `Media cache: ${mediaDir} | total=${s.totalMedia} targeted=${s.targeted} downloaded=${s.downloaded} cached=${s.cached} failed=${s.failed} skippedFailed=${s.skippedFailed}${s.aborted ? ' (aborted)' : ''}`
  );
  console.log(`Cached model written: ${cachedModelPath}`);

  if (s.aborted) {
    process.exit(130);
  }

  const siteResult = renderSite(cacheResult.model, {
    outDir,
    lang,
    theme,
    generations,
    includePhotos: values.photos && !values['no-photos'],
    includeCharts: !values['no-charts'],
    copyMedia: values['copy-media'],
    ...(values.root ? { rootId: values.root } : {}),
    ...(chartRootIds.length > 0 ? { chartRootIds } : {}),
    ...(values.family ? { familyId: values.family } : {}),
    ...(values.title ? { title: values.title } : {}),
  });

  console.log(`Site generated: ${siteResult.indexPath}`);
  console.log(
    `Lang: ${lang} | Theme: ${theme} | People: ${siteResult.peopleCount} | Families: ${siteResult.familiesCount} | Sources: ${siteResult.sourcesCount} | Media: ${siteResult.mediaCount} (${siteResult.cachedMediaCount} cached) | Charts: ${siteResult.chartsCount}`
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
