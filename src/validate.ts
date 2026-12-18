import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { decodeGedcomBuffer } from './encoding.js';
import { normalizeGedcom } from './normalizer.js';
import { parseGedcom } from './parser.js';
import { applyPrivacyFilter } from './privacy.js';
import { PrivacyMode } from './types.js';
import { validateModelIntegrity } from './validator.js';

function printHelp(): void {
  console.log(`Genealogy Studio — GEDCOM File Validator

Usage:
  node dist/src/validate.js [path/to/file.ged]
  node dist/src/validate.js --input data/18-12-2026.ged

Options:
  -i, --input <path>   Path to .ged file to validate (default: data/18-12-2026.ged)
  -h, --help           Show this help message
`);
}

function main(): void {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      input: { type: 'string', short: 'i' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }

  const target = values.input ?? positionals[0] ?? 'data/18-12-2026.ged';
  const inputPath = resolve(target);

  if (!existsSync(inputPath)) {
    console.error(`File not found: ${inputPath}`);
    process.exit(1);
  }

  const rawBytes = readFileSync(inputPath);
  const { text: raw, detectedEncoding } = decodeGedcomBuffer(rawBytes);
  const ast = parseGedcom(raw);

  const hasHead = ast.some((n) => n.tag === 'HEAD');
  const hasTrlr = ast.some((n) => n.tag === 'TRLR');
  if (!hasHead) {
    console.error(`Validation failed: Missing HEAD record in ${inputPath}`);
    process.exit(1);
  }
  if (!hasTrlr) {
    console.warn(`Warning: Missing TRLR record in ${inputPath}`);
  }

  const rawModel = normalizeGedcom(ast);
  const modes: PrivacyMode[] = ['full', 'redact', 'exclude'];
  let allValid = true;

  console.log(`Validating GEDCOM: ${inputPath} (${detectedEncoding})`);
  console.log(
    `Parsed AST: ${ast.length} top-level records (${Object.keys(rawModel.individuals).length} INDI, ${Object.keys(rawModel.families).length} FAM, ${Object.keys(rawModel.sources).length} SOUR, ${Object.keys(rawModel.media).length} OBJE)`
  );

  for (const mode of modes) {
    const filtered = applyPrivacyFilter(rawModel, { mode });
    const result = validateModelIntegrity(filtered);
    const status = result.valid ? 'PASS' : 'FAIL';
    console.log(
      `  [${status}] privacy=${mode}: ${result.errors.length} errors, ${result.warnings.length} warnings`
    );
    if (!result.valid) {
      allValid = false;
      for (const err of result.errors.slice(0, 20)) {
        console.error(`    ERROR: ${err}`);
      }
      if (result.errors.length > 20) {
        console.error(`    ...and ${result.errors.length - 20} more errors`);
      }
    }
  }

  if (!allValid) {
    process.exit(1);
  }
  console.log('GEDCOM parse and data model integrity validation passed.');
}

main();
