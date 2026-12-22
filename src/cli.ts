import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { decodeGedcomBuffer } from './encoding.js';
import { normalizeGedcom } from './normalizer.js';
import { parseGedcom } from './parser.js';
import { applyPrivacyFilter } from './privacy.js';
import { analyzeTreeQuality } from './quality.js';
import { renderQualityReport } from './report.js';
import { PrivacyMode } from './types.js';

function printHelp(): void {
  console.log(`Genealogy Studio — Stage 1 CLI

Usage:
  node dist/src/cli.js [options]

Options:
  -i, --input <path>     Path to input .ged file (default: data/18-12-2026.ged)
  -o, --out-dir <path>   Output directory (default: output/models/<privacy>)
  -p, --privacy <mode>   Privacy mode: full | redact | exclude (default: redact)
      --max-age <years>  Max age before assuming deceased (default: 110)
      --ref-year <year>  Reference year for age/date checks (default: current year)
      --full-report      Include all quality check items in report.md (default: top 50)
  -h, --help             Show this help message
`);
}

function main(): void {
  const { values } = parseArgs({
    options: {
      input: { type: 'string', short: 'i', default: 'data/18-12-2026.ged' },
      'out-dir': { type: 'string', short: 'o' },
      privacy: { type: 'string', short: 'p', default: 'redact' },
      'max-age': { type: 'string', default: '110' },
      'ref-year': { type: 'string' },
      'full-report': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }

  const privacyMode = values.privacy as PrivacyMode;
  if (!['full', 'redact', 'exclude'].includes(privacyMode)) {
    console.error(`Invalid privacy mode: "${values.privacy}". Use full, redact, or exclude.`);
    process.exit(1);
  }

  const maxLivingAge = Number(values['max-age']);
  if (!Number.isFinite(maxLivingAge) || maxLivingAge <= 0) {
    console.error(`Invalid --max-age: "${values['max-age']}".`);
    process.exit(1);
  }

  const referenceYear = values['ref-year']
    ? Number(values['ref-year'])
    : new Date().getFullYear();
  if (!Number.isFinite(referenceYear)) {
    console.error(`Invalid --ref-year: "${values['ref-year']}".`);
    process.exit(1);
  }

  const inputPath = resolve(values.input);
  const outDir = resolve(values['out-dir'] ?? `output/models/${privacyMode}`);

  const rawBytes = readFileSync(inputPath);
  const { text: rawGedcom, detectedEncoding } = decodeGedcomBuffer(rawBytes);
  const ast = parseGedcom(rawGedcom);
  const rawModel = normalizeGedcom(ast);
  const filteredModel = applyPrivacyFilter(rawModel, {
    mode: privacyMode,
    referenceYear,
    maxLivingAge,
  });
  filteredModel.meta.inputFile = basename(inputPath);
  filteredModel.meta.inputSha256 = createHash('sha256').update(rawBytes).digest('hex');

  const quality = analyzeTreeQuality(filteredModel, referenceYear);
  const reportMd = renderQualityReport(filteredModel, quality, {
    fullReport: values['full-report'],
  });

  mkdirSync(outDir, { recursive: true });
  const modelPath = resolve(outDir, 'model.json');
  const reportPath = resolve(outDir, 'report.md');

  writeFileSync(modelPath, JSON.stringify(filteredModel, null, 2), 'utf8');
  writeFileSync(reportPath, reportMd, 'utf8');

  console.log(`Parsed: ${inputPath} (${detectedEncoding})`);
  console.log(`Privacy mode: ${privacyMode} (ref year ${referenceYear}, max age ${maxLivingAge})`);
  console.log(
    `Records: ${quality.stats.individualsCount} individuals, ${quality.stats.familiesCount} families, ${quality.stats.sourcesCount} sources, ${quality.stats.mediaCount} media`
  );
  console.log(
    `Quality issues: ${quality.unlinkedIndividuals.length} unlinked, ${quality.dateIssues.length} date issues, ${quality.potentialDuplicates.length} duplicate groups, ${quality.placeVariations.length} place variation groups`
  );
  console.log(`Wrote: ${modelPath}`);
  console.log(`Wrote: ${reportPath}`);
}

main();
