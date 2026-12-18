import { QualityReportData } from './quality.js';
import { FamilyTreeModel } from './types.js';

const MAX_ITEMS_PER_SECTION = 50;

export interface ReportRenderOptions {
  /** When true, include all items in every quality section instead of truncating at 50. */
  fullReport?: boolean;
}

/**
 * Render a Markdown data quality and tree statistics report.
 */
export function renderQualityReport(
  model: FamilyTreeModel,
  report: QualityReportData,
  options: ReportRenderOptions = {}
): string {
  const limit = options.fullReport ? Infinity : MAX_ITEMS_PER_SECTION;
  const { stats } = report;
  const lines: string[] = [];

  lines.push('# Genealogy Studio — Stage 1 Data Quality Report');
  lines.push('');
  lines.push(`- **Source:** ${model.meta.sourceName ?? model.meta.source ?? 'Unknown'}`);
  lines.push(`- **GEDCOM Version:** ${model.meta.version ?? 'Unknown'}`);
  lines.push(`- **Encoding:** ${model.meta.encoding ?? 'Unknown'}`);
  lines.push(`- **Exported:** ${model.meta.exportedAt ?? 'Unknown'}`);
  lines.push(`- **Privacy Mode:** \`${model.meta.privacyMode}\``);
  lines.push('');

  lines.push('## Tree Statistics');
  lines.push('');
  lines.push('| Metric | Count |');
  lines.push('| --- | ---: |');
  lines.push(`| Individuals | ${stats.individualsCount} |`);
  lines.push(`| Families | ${stats.familiesCount} |`);
  lines.push(`| Sources | ${stats.sourcesCount} |`);
  lines.push(`| Media Objects | ${stats.mediaCount} |`);
  lines.push(`| Top-level Notes | ${stats.notesCount} |`);
  lines.push(`| Living (estimated) | ${stats.livingCount} |`);
  lines.push(`| Deceased | ${stats.deceasedCount} |`);
  lines.push(
    `| Sex (M / F / X / U) | ${stats.sexBreakdown.M} / ${stats.sexBreakdown.F} / ${stats.sexBreakdown.X} / ${stats.sexBreakdown.U} |`
  );
  if (stats.earliestYear !== undefined && stats.latestYear !== undefined) {
    lines.push(`| Date Span | ${stats.earliestYear} – ${stats.latestYear} |`);
  }
  lines.push('');

  if (stats.topSurnames.length > 0) {
    lines.push('### Top Surnames');
    lines.push('');
    lines.push('| Surname | Count |');
    lines.push('| --- | ---: |');
    for (const s of stats.topSurnames) {
      lines.push(`| ${s.surname} | ${s.count} |`);
    }
    lines.push('');
  }

  if (stats.topPlaces.length > 0) {
    lines.push('### Top Places');
    lines.push('');
    lines.push('| Place | Occurrences |');
    lines.push('| --- | ---: |');
    for (const p of stats.topPlaces) {
      lines.push(`| ${p.place} | ${p.count} |`);
    }
    lines.push('');
  }

  lines.push('## Data Quality Checks');
  lines.push('');

  // 1. Unlinked individuals
  lines.push(`### Unlinked Individuals (${report.unlinkedIndividuals.length})`);
  lines.push('');
  if (report.unlinkedIndividuals.length === 0) {
    lines.push('None found.');
  } else {
    for (const u of report.unlinkedIndividuals.slice(0, limit)) {
      lines.push(`- \`${u.id}\` — ${u.name}`);
    }
    if (report.unlinkedIndividuals.length > limit) {
      lines.push(
        `- *...and ${report.unlinkedIndividuals.length - limit} more.*`
      );
    }
  }
  lines.push('');

  // 2. Impossible / suspicious dates
  lines.push(`### Impossible or Suspicious Dates (${report.dateIssues.length})`);
  lines.push('');
  if (report.dateIssues.length === 0) {
    lines.push('None found.');
  } else {
    for (const issue of report.dateIssues.slice(0, limit)) {
      lines.push(`- **${issue.kind}** — ${issue.label}: ${issue.detail}`);
    }
    if (report.dateIssues.length > limit) {
      lines.push(`- *...and ${report.dateIssues.length - limit} more.*`);
    }
  }
  lines.push('');

  // 3. Potential duplicates
  lines.push(`### Potential Duplicates (${report.potentialDuplicates.length})`);
  lines.push('');
  if (report.potentialDuplicates.length === 0) {
    lines.push('None found.');
  } else {
    for (const dup of report.potentialDuplicates.slice(0, limit)) {
      const ids = dup.individuals
        .map((i) => `\`${i.id}\` (${i.name}${i.birth ? `, b. ${i.birth}` : ''})`)
        .join(', ');
      lines.push(`- **${dup.normalizedName}** (${dup.birthYear ?? '?'}): ${ids}`);
    }
    if (report.potentialDuplicates.length > limit) {
      lines.push(
        `- *...and ${report.potentialDuplicates.length - limit} more.*`
      );
    }
  }
  lines.push('');

  // 4. Place name variations
  lines.push(`### Place Name Variations (${report.placeVariations.length})`);
  lines.push('');
  if (report.placeVariations.length === 0) {
    lines.push('None found.');
  } else {
    for (const group of report.placeVariations.slice(0, limit)) {
      const variants = group.variants.map((v) => `"${v.place}" (${v.count})`).join(', ');
      lines.push(`- \`${group.canonical}\`: ${variants}`);
    }
    if (report.placeVariations.length > limit) {
      lines.push(
        `- *...and ${report.placeVariations.length - limit} more.*`
      );
    }
  }
  lines.push('');

  return lines.join('\n');
}
