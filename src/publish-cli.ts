/**
 * Standalone WWW Publish Packager (Stage 4).
 * Builds a completely self-contained folder under `output/publish/<name>/`
 * with all cached media copied into `media/`, zero `../` escaping paths,
 * and pre-upload privacy & portability checks.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { ChartThemeName } from './charts/layout.js';
import { parseLocale } from './i18n.js';
import { cacheModelMedia } from './media/cache.js';
import { renderSite } from './site/renderer.js';
import { FamilyTreeModel } from './types.js';
import { validateModelIntegrity } from './validator.js';

const VALID_THEMES: ChartThemeName[] = ['classic', 'modern', 'mono'];

function printHelp(): void {
  console.log(`Genealogy Studio — WWW Publish Packager

Builds a standalone folder ready to upload directly to a web host root.

Usage:
  node dist/src/publish-cli.js [options]

Options:
  -i, --input <path>        Path to Stage 1 model.json (default: output/models/redact/model.json)
  -o, --out <dir>           Publish output directory (default: output/publish/site)
  -m, --media-dir <dir>     Local media cache directory (default: output/media)
  -r, --root <id>           Default focal individual ID
  -f, --family <id>         Preferred couple family ID for bowtie chart
  -g, --generations <n>     Max chart generations (default: 5)
  -l, --lang <en|da>        Output language: en | da (default: en)
  -t, --title <text>        Custom website title
      --theme <name>        Visual theme: classic | modern | mono (default: classic)
      --download-media      Download missing remote media before packaging (default: offline reuse)
      --no-charts           Skip pre-rendered Stage 3 print poster SVGs
      --no-photos           Disable portraits in pre-rendered Stage 3 charts
  -h, --help                Show this help message
`);
}

function getDirStats(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  if (!existsSync(dir)) return { files, bytes };
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = getDirStats(full);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(full).size;
    }
  }
  return { files, bytes };
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function verifyNoEscapingPaths(outDir: string): { escapingRefs: number; remoteRefs: number } {
  let escapingRefs = 0;
  let remoteRefs = 0;

  const dataJsPath = join(outDir, 'data.js');
  if (existsSync(dataJsPath)) {
    const raw = readFileSync(dataJsPath, 'utf8');
    const jsonStr = raw.replace(/^window\.TREE_DATA = /, '').replace(/;\s*$/, '');
    const payload = JSON.parse(jsonStr) as {
      media?: Record<string, { src?: string; isLocal?: boolean }>;
    };
    for (const m of Object.values(payload.media ?? {})) {
      if (!m.src) continue;
      if (m.src.includes('../')) escapingRefs += 1;
      if (!m.isLocal && /^https?:\/\//i.test(m.src)) remoteRefs += 1;
    }
  }

  return { escapingRefs, remoteRefs };
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      input: { type: 'string', short: 'i', default: 'output/models/redact/model.json' },
      out: { type: 'string', short: 'o', default: 'output/publish/site' },
      'media-dir': { type: 'string', short: 'm', default: 'output/media' },
      root: { type: 'string', short: 'r' },
      family: { type: 'string', short: 'f' },
      generations: { type: 'string', short: 'g', default: '5' },
      lang: { type: 'string', short: 'l', default: 'en' },
      title: { type: 'string', short: 't' },
      theme: { type: 'string', default: 'classic' },
      'download-media': { type: 'boolean', default: false },
      'no-charts': { type: 'boolean', default: false },
      'no-photos': { type: 'boolean', default: false },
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

  const inputPath = resolve(values.input);
  const outDir = resolve(values.out);
  const mediaDir = resolve(values['media-dir']);

  const model = JSON.parse(readFileSync(inputPath, 'utf8')) as FamilyTreeModel;
  const validation = validateModelIntegrity(model);
  if (!validation.valid) {
    console.error('Input model failed integrity validation:');
    for (const err of validation.errors.slice(0, 10)) {
      console.error(`  ERROR: ${err}`);
    }
    process.exit(1);
  }

  const cacheResult = await cacheModelMedia(model, {
    mediaDir,
    skipNetwork: !values['download-media'],
  });

  const siteResult = renderSite(cacheResult.model, {
    outDir,
    lang,
    theme,
    generations,
    copyMedia: true,
    includeCharts: !values['no-charts'],
    includePhotos: !values['no-photos'],
    ...(values.root ? { rootId: values.root } : {}),
    ...(values.family ? { familyId: values.family } : {}),
    ...(values.title ? { title: values.title } : {}),
  });

  const { escapingRefs, remoteRefs } = verifyNoEscapingPaths(outDir);
  const { files, bytes } = getDirStats(outDir);

  console.log(`Publish package ready: ${outDir}`);
  console.log(
    `Files: ${files} | Size: ${formatMb(bytes)} | People: ${siteResult.peopleCount} | Media copied: ${siteResult.copiedMediaCount} | Charts: ${siteResult.chartsCount}`
  );
  console.log(
    `Portability check: escapingRefs=${escapingRefs} | remoteUnCachedRefs=${remoteRefs}`
  );

  if (escapingRefs > 0) {
    console.error(`WARNING: Found ${escapingRefs} media reference(s) escaping the publish folder!`);
    process.exitCode = 1;
  }
  if (remoteRefs > 0) {
    console.warn(
      `WARNING: ${remoteRefs} media item(s) still point to remote URLs. Re-run with --download-media to make the package 100% offline/self-contained.`
    );
  }
  if (model.meta.privacyMode === 'full') {
    console.warn(
      `PRIVACY WARNING: privacyMode is "full" (includes living individuals). Protect this folder with authentication on your web host, or rebuild from output/models/redact/model.json.`
    );
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
