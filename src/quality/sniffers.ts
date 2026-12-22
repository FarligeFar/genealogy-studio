/**
 * Stage 6 — Data Quality Toolbox sniffers.
 *
 * Pure TypeScript, zero runtime dependencies, strictly read-only and GED-agnostic.
 * Reuses Stage 1's analyzeTreeQuality(), validateModelIntegrity(), normalizePlaceKey(),
 * and getDisplayName().
 */

import { isDateStrictlyBefore, parseGedcomDate } from '../dates.js';
import { getLocale, LocaleCode } from '../i18n.js';
import { getDisplayName } from '../model-utils.js';
import { analyzeTreeQuality, QualityReportData } from '../quality.js';
import { normalizePlaceKey } from '../text.js';
import { EventRecord, FamilyTreeModel, Individual } from '../types.js';
import { validateModelIntegrity, ValidationResult } from '../validator.js';
import { localizeFinding } from './localize.js';

export type FindingSeverity = 'high' | 'medium' | 'low';

export type FindingCategory =
  | 'dirty-notes'
  | 'name-tag-anomalies'
  | 'duplicate-facts'
  | 'fuzzy-places'
  | 'privacy-risk'
  | 'completeness'
  | 'consistency'
  | 'baseline'
  | 'integrity';

export type FindingRecordType = 'INDI' | 'FAM' | 'SOUR' | 'OBJE' | 'NOTE' | 'MODEL';

export interface QualityFinding {
  id: string;
  category: FindingCategory;
  code: string;
  severity: FindingSeverity;
  recordType: FindingRecordType;
  recordId: string;
  label: string;
  detail: string;
  evidence?: string;
  refs?: string[];
  suggestion?: string;
}

export interface QualityToolboxOptions {
  fuzzyDistance?: 1 | 2;
  minSeverity?: FindingSeverity;
  maxItems?: number;
  referenceYear?: number;
  lang?: LocaleCode;
  cliArgs?: string[];
}

export interface QualityCompletenessSummary {
  disconnectedComponents: number;
  disconnectedIndividuals: number;
  unparseableDates: number;
  deceasedWithoutVitalDates: number;
  deceasedWithoutSources: number;
  eventsWithoutSource: number;
  familiesWithoutSource: number;
  citationsWithoutLocator: number;
}

export interface QualityToolboxReport {
  meta: {
    source: string;
    version: string;
    encoding: string;
    privacyMode: string;
    generatedAt: string;
    referenceYear: number;
    fuzzyDistance: 1 | 2;
    minSeverity: FindingSeverity;
    maxItems: number;
    inputSha256?: string;
    cliArgs?: string[];
  };
  baseline: QualityReportData;
  validation: ValidationResult;
  completeness: QualityCompletenessSummary;
  countsBySeverity: Record<FindingSeverity, number>;
  countsByCategory: Record<FindingCategory, number>;
  totalFindingsBeforeFilter: number;
  findings: QualityFinding[];
}

const SEVERITY_RANK: Record<FindingSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

const ALL_CATEGORIES: FindingCategory[] = [
  'dirty-notes',
  'name-tag-anomalies',
  'duplicate-facts',
  'fuzzy-places',
  'privacy-risk',
  'completeness',
  'consistency',
  'baseline',
  'integrity',
];

function snippet(text: string, maxLen = 140): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

function snippetAround(text: string, index: number, matchLen = 1, radius = 50): string {
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + matchLen + radius);
  const body = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return `${start > 0 ? '…' : ''}${body}${end < text.length ? '…' : ''}`;
}

function formatFamilyLabel(
  model: FamilyTreeModel,
  famId: string,
  locale = getLocale('en')
): string {
  const fam = model.families[famId];
  if (!fam) return `Family ${famId}`;
  const husband = fam.husbandId ? model.individuals[fam.husbandId] : undefined;
  const wife = fam.wifeId ? model.individuals[fam.wifeId] : undefined;
  const parts: string[] = [];
  if (husband) parts.push(getDisplayName(husband, locale));
  if (wife) parts.push(getDisplayName(wife, locale));
  if (parts.length === 0) return `Family ${famId}`;
  return `${parts.join(' & ')} (${famId})`;
}

function formatEventLabel(
  tag: string,
  locale: ReturnType<typeof getLocale>,
  type?: string
): string {
  const upperTag = tag.trim().toUpperCase();
  const upperType = type?.trim().toUpperCase();
  if (upperType && locale.relLabels[upperType]) {
    return locale.relLabels[upperType];
  }
  if (locale.eventLabels[upperTag]) {
    return locale.eventLabels[upperTag];
  }
  return type?.trim() || tag;
}

function formatOwnerTag(
  owner: string,
  tag: string,
  locale: ReturnType<typeof getLocale>,
  type?: string
): string {
  return `${owner} — ${formatEventLabel(tag, locale, type)}`;
}

function buildSourceAndMediaOwnerIndices(
  model: FamilyTreeModel,
  locale: ReturnType<typeof getLocale>
): { sourceOwners: Map<string, string[]>; mediaOwners: Map<string, string[]> } {
  const sourceOwners = new Map<string, string[]>();
  const mediaOwners = new Map<string, string[]>();
  const add = (map: Map<string, string[]>, key: string, label: string) => {
    const list = map.get(key) ?? [];
    if (!list.includes(label)) list.push(label);
    map.set(key, list);
  };
  const scanEv = (ev: EventRecord | undefined, label: string) => {
    if (!ev) return;
    for (const s of ev.sources ?? []) if (s.sourceId) add(sourceOwners, s.sourceId, label);
    for (const mid of ev.mediaIds ?? []) add(mediaOwners, mid, label);
  };

  for (const ind of Object.values(model.individuals)) {
    const label = `${getDisplayName(ind, locale)} (${ind.id})`;
    for (const s of ind.sources ?? []) if (s.sourceId) add(sourceOwners, s.sourceId, label);
    for (const mid of ind.mediaIds ?? []) add(mediaOwners, mid, label);
    scanEv(ind.birth, label);
    scanEv(ind.death, label);
    scanEv(ind.burial, label);
    for (const ev of ind.events) scanEv(ev, label);
    for (const attr of ind.attributes) scanEv(attr, label);
  }
  for (const fam of Object.values(model.families)) {
    const label = formatFamilyLabel(model, fam.id, locale);
    for (const s of fam.sources ?? []) if (s.sourceId) add(sourceOwners, s.sourceId, label);
    for (const mid of fam.mediaIds ?? []) add(mediaOwners, mid, label);
    for (const ev of fam.events) scanEv(ev, label);
  }
  return { sourceOwners, mediaOwners };
}

function buildPlaceOwnerIndex(
  model: FamilyTreeModel,
  locale: ReturnType<typeof getLocale>
): Map<string, string[]> {
  const byNorm = new Map<string, string[]>();
  const add = (place: string | undefined, ownerLabel: string) => {
    const raw = place?.trim();
    if (!raw) return;
    const norm = normalizePlaceKey(raw);
    if (!norm) return;
    const list = byNorm.get(norm) ?? [];
    if (!list.includes(ownerLabel)) list.push(ownerLabel);
    byNorm.set(norm, list);
  };

  for (const ind of Object.values(model.individuals)) {
    const name = `${getDisplayName(ind, locale)} (${ind.id})`;
    add(ind.birth?.place, formatOwnerTag(name, 'BIRT', locale));
    add(ind.death?.place, formatOwnerTag(name, 'DEAT', locale));
    add(ind.burial?.place, formatOwnerTag(name, 'BURI', locale));
    for (const ev of ind.events) add(ev.place, formatOwnerTag(name, ev.tag, locale, ev.type));
    for (const attr of ind.attributes) add(attr.place, formatOwnerTag(name, attr.tag, locale, attr.type));
  }
  for (const fam of Object.values(model.families)) {
    const name = formatFamilyLabel(model, fam.id, locale);
    for (const ev of fam.events) add(ev.place, formatOwnerTag(name, ev.tag, locale, ev.type));
  }
  return byNorm;
}

function capRefs(refs: string[], max = 6): string[] {
  if (refs.length <= max) return refs;
  return [...refs.slice(0, max), `+${refs.length - max} more`];
}

function buildNoteOwnerIndex(model: FamilyTreeModel, locale = getLocale('en')): Map<string, string[]> {
  const owners = new Map<string, string[]>();
  const add = (noteId: string, label: string) => {
    const list = owners.get(noteId) ?? [];
    if (!list.includes(label)) list.push(label);
    owners.set(noteId, list);
  };
  for (const ind of Object.values(model.individuals)) {
    const label = `${getDisplayName(ind, locale)} (${ind.id})`;
    for (const nid of ind.noteIds ?? []) add(nid, label);
  }
  for (const fam of Object.values(model.families)) {
    const label = formatFamilyLabel(model, fam.id, locale);
    for (const nid of fam.noteIds ?? []) add(nid, label);
  }
  for (const sour of Object.values(model.sources)) {
    const label = `${sour.title ? snippet(sour.title, 40) : 'Source'} (${sour.id})`;
    for (const nid of sour.noteIds ?? []) add(nid, label);
  }
  return owners;
}

// ---------------------------------------------------------------------------
// 1. Dirty Notes Sniffer
// ---------------------------------------------------------------------------

const HTML_TAG_RE = /<\/?(?:p|div|br|span|font|b|strong|i|em|u|a|ul|ol|li|table|tr|td|th|h[1-6]|img|script|style|dscr|description)(?:\s[^>]*)?>/i;
const DOUBLE_ENTITY_RE = /&amp;(?:#x?[0-9a-f]+|[a-z]+);/i;
const HTML_ENTITY_RE = /&(?:#x?[0-9a-f]{2,6}|amp|lt|gt|quot|apos|nbsp|oslash|Oslash|aring|Aring|aelig|AElig|auml|Auml|ouml|Ouml|uuml|Uuml|szlig|eacute|Eacute|egrave|ecirc|ccedil|ntilde|ndash|mdash|lsquo|rsquo|ldquo|rdquo|hellip|copy|reg|deg|sect);/;
const INLINE_CSS_RE =
  /(?:font-family|font-size|font-variant-|box-sizing|letter-spacing|word-spacing|background-color|text-decoration-|text-transform|text-indent|-webkit-text-stroke|margin-(?:left|right|top|bottom)|padding-(?:left|right|top|bottom))\s*:|!important|\bdata-[a-z0-9-]+\s*=/i;

function scanTextForDirt(
  findings: QualityFinding[],
  push: (f: Omit<QualityFinding, 'id'>) => void,
  text: string | undefined,
  recordType: FindingRecordType,
  recordId: string,
  label: string
): void {
  if (!text || !text.trim()) return;

  if (text.includes('\uFFFD')) {
    const idx = text.indexOf('\uFFFD');
    push({
      category: 'dirty-notes',
      code: 'replacement_char',
      severity: 'high',
      recordType,
      recordId,
      label,
      detail: 'Contains Unicode replacement character (U+FFFD), indicating an encoding error.',
      evidence: snippetAround(text, idx, 1, 50),
      suggestion: 'Re-export GEDCOM using UTF-8 or verify source file encoding.',
    });
  }

  if (HTML_TAG_RE.test(text)) {
    const match = text.match(HTML_TAG_RE)?.[0] ?? '';
    push({
      category: 'dirty-notes',
      code: 'embedded_html',
      severity: 'medium',
      recordType,
      recordId,
      label,
      detail: 'Contains embedded HTML markup tags.',
      evidence: snippet(match || text),
      suggestion: 'Strip HTML tags in the source genealogy program or review note formatting.',
    });
  }

  if (DOUBLE_ENTITY_RE.test(text)) {
    const match = text.match(DOUBLE_ENTITY_RE)?.[0] ?? '';
    push({
      category: 'dirty-notes',
      code: 'double_encoded_entity',
      severity: 'medium',
      recordType,
      recordId,
      label,
      detail: 'Contains double-encoded HTML entity (e.g., &amp;nbsp;).',
      evidence: snippet(match || text),
      suggestion: 'Decode double-encoded entities in the original note text.',
    });
  } else if (HTML_ENTITY_RE.test(text)) {
    const match = text.match(HTML_ENTITY_RE)?.[0] ?? '';
    push({
      category: 'dirty-notes',
      code: 'html_entity',
      severity: 'medium',
      recordType,
      recordId,
      label,
      detail: 'Contains raw HTML entity sequence.',
      evidence: snippet(match || text),
      suggestion: 'Replace HTML entity with its plain UTF-8 character.',
    });
  }

  if (INLINE_CSS_RE.test(text)) {
    const cssMatch = text.match(INLINE_CSS_RE);
    const match = cssMatch?.[0] ?? '';
    push({
      category: 'dirty-notes',
      code: 'leaked_css_or_data_attr',
      severity: 'medium',
      recordType,
      recordId,
      label,
      detail: 'Contains leaked inline CSS or data-* HTML attribute fragment.',
      evidence: cssMatch?.index !== undefined ? snippetAround(text, cssMatch.index, match.length, 45) : snippet(text),
      suggestion: `Remove pasted rich-text styling fragment (${match}).`,
    });
  }

  const longLine = text.split(/\r?\n/).find((line) => line.length >= 450);
  if (longLine) {
    push({
      category: 'dirty-notes',
      code: 'long_unformatted_line',
      severity: 'low',
      recordType,
      recordId,
      label,
      detail: `Contains a very long unformatted single line (${longLine.length} characters).`,
      evidence: snippet(longLine, 120),
      suggestion: 'Add paragraph breaks to improve readability in books and web pages.',
    });
  }
}

export function sniffDirtyNotes(
  model: FamilyTreeModel,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale> = getLocale('en')
): void {
  const dummy: QualityFinding[] = [];
  const noteOwners = buildNoteOwnerIndex(model, locale);

  for (const note of Object.values(model.notes)) {
    const owners = noteOwners.get(note.id);
    const label = owners?.length ? `${owners.slice(0, 2).join(', ')} (${note.id})` : `Note ${note.id}`;
    scanTextForDirt(dummy, push, note.text, 'NOTE', note.id, label);
  }

  for (const ind of Object.values(model.individuals)) {
    const name = getDisplayName(ind, locale);
    const label = `${name} (${ind.id})`;
    for (const n of ind.inlineNotes) {
      scanTextForDirt(dummy, push, n, 'INDI', ind.id, `${label} — Note`);
    }
    const events: EventRecord[] = [
      ...(ind.birth ? [ind.birth] : []),
      ...(ind.death ? [ind.death] : []),
      ...(ind.burial ? [ind.burial] : []),
      ...ind.events,
      ...ind.attributes,
    ];
    for (const ev of events) {
      const evLabel = formatOwnerTag(label, ev.tag, locale, ev.type);
      scanTextForDirt(dummy, push, ev.description, 'INDI', ind.id, evLabel);
      for (const n of ev.notes) {
        scanTextForDirt(dummy, push, n, 'INDI', ind.id, `${evLabel} (note)`);
      }
    }
  }

  for (const fam of Object.values(model.families)) {
    const label = formatFamilyLabel(model, fam.id, locale);
    for (const n of fam.inlineNotes) {
      scanTextForDirt(dummy, push, n, 'FAM', fam.id, `${label} — Note`);
    }
    for (const ev of fam.events) {
      const evLabel = formatOwnerTag(label, ev.tag, locale, ev.type);
      scanTextForDirt(dummy, push, ev.description, 'FAM', fam.id, evLabel);
      for (const n of ev.notes) {
        scanTextForDirt(dummy, push, n, 'FAM', fam.id, `${evLabel} (note)`);
      }
    }
  }

  const { sourceOwners, mediaOwners } = buildSourceAndMediaOwnerIndices(model, locale);

  for (const sour of Object.values(model.sources)) {
    const owners = sourceOwners.get(sour.id) ?? [];
    const ownerPrefix = owners.length > 0 ? `${owners.slice(0, 2).join(', ')} · ` : '';
    const label = `${ownerPrefix}${sour.title ? snippet(sour.title, 40) : 'Source'} (${sour.id})`;
    scanTextForDirt(dummy, push, sour.title, 'SOUR', sour.id, `${label}`);
    scanTextForDirt(dummy, push, sour.text, 'SOUR', sour.id, label);
    for (const n of sour.inlineNotes) {
      scanTextForDirt(dummy, push, n, 'SOUR', sour.id, `${label} NOTE`);
    }
  }

  for (const media of Object.values(model.media)) {
    const owners = mediaOwners.get(media.id) ?? [];
    const ownerPrefix = owners.length > 0 ? `${owners.slice(0, 2).join(', ')} · ` : '';
    const label = `${ownerPrefix}${media.title ? snippet(media.title, 40) : 'Media'} (${media.id})`;
    for (const n of media.notes) {
      scanTextForDirt(dummy, push, n, 'OBJE', media.id, `${label} NOTE`);
    }
  }
}

// ---------------------------------------------------------------------------
// 2. Name & Tag Anomalies Sniffer
// ---------------------------------------------------------------------------

const PLACEHOLDER_NAMES = new Set([
  'unknown',
  'ukendt',
  'unnamed',
  'uden navn',
  'n.n.',
  'nn',
  'n/n',
  'n.n',
  'tbd',
  'xxx',
  '?',
  '??',
  '???',
  '-',
  '--',
  '...',
]);

const KNOWN_EVEN_TYPES = new Set([
  'MARR',
  'MARRIAGE',
  'DIV',
  'MOVE',
  'FUNERAL',
  'DEGREE',
  'ILLNESS',
  'COMMENT',
  'DEED',
  'DEATH OF SPOUSE',
  'ALTERNATE CHRISTENING',
  'FOLKETÆLLING',
  'DØBT',
  'DÅB',
  'SKIFTE',
  'BEGRAVELSE',
  'VIET',
  'GIFTERMÅL',
  'BOPÆL',
  'BOSIDDENDE',
  'BOR',
  'ADRESSE',
  'TROLOVET',
  'TROLOVELSE',
  'GÅRDFÆSTER',
  'EJENDOM',
  'SEPARATION',
]);

function hasUnbalancedDelimiter(text: string, open: string, close: string): boolean {
  let depth = 0;
  for (const ch of text) {
    if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth < 0) return true;
    }
  }
  return depth !== 0;
}

export function sniffNameAndTagAnomalies(
  model: FamilyTreeModel,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale> = getLocale('en')
): void {
  const customTagCounts = new Map<string, { count: number; sampleIds: string[] }>();
  const unusualEvenTypes = new Map<string, { count: number; sampleIds: string[] }>();

  const trackMap = (
    map: Map<string, { count: number; sampleIds: string[] }>,
    key: string,
    id: string
  ) => {
    const entry = map.get(key) ?? { count: 0, sampleIds: [] };
    entry.count += 1;
    if (entry.sampleIds.length < 3 && !entry.sampleIds.includes(id)) {
      entry.sampleIds.push(id);
    }
    map.set(key, entry);
  };

  for (const ind of Object.values(model.individuals)) {
    const primary = ind.names[0];
    const rawName = primary?.full?.trim() ?? '';
    const isRedactedLiving = ind.isLiving && rawName === 'Living';

    if (!isRedactedLiving) {
      const label = `${rawName || '(empty)'} (${ind.id})`;
      if (!rawName) {
        push({
          category: 'name-tag-anomalies',
          code: 'empty_name',
          severity: 'medium',
          recordType: 'INDI',
          recordId: ind.id,
          label,
          detail: 'Individual has an empty primary name.',
          suggestion: 'Add a known name or document why the name is missing.',
        });
      } else {
        const lower = rawName.toLowerCase();
        if (PLACEHOLDER_NAMES.has(lower)) {
          push({
            category: 'name-tag-anomalies',
            code: 'placeholder_name',
            severity: 'medium',
            recordType: 'INDI',
            recordId: ind.id,
            label,
            detail: `Primary name "${rawName}" appears to be a placeholder.`,
            evidence: rawName,
            suggestion: 'Replace placeholder with a verified name or mark as unknown.',
          });
        } else if (/^\d[\d\s.,/-]*$/.test(rawName) || /\d{3,}/.test(rawName)) {
          push({
            category: 'name-tag-anomalies',
            code: 'numeric_name',
            severity: 'medium',
            recordType: 'INDI',
            recordId: ind.id,
            label,
            detail: `Primary name "${rawName}" contains unexpected numeric characters.`,
            evidence: rawName,
            suggestion: 'Remove numeric IDs or mis-entered years from the NAME field.',
          });
        }

        if (
          hasUnbalancedDelimiter(rawName, '(', ')') ||
          hasUnbalancedDelimiter(rawName, '[', ']') ||
          (rawName.match(/"/g)?.length ?? 0) % 2 === 1
        ) {
          push({
            category: 'name-tag-anomalies',
            code: 'unbalanced_punctuation',
            severity: 'medium',
            recordType: 'INDI',
            recordId: ind.id,
            label,
            detail: `Primary name "${rawName}" has unbalanced parentheses, brackets, or quotes.`,
            evidence: rawName,
            suggestion: 'Balance or remove stray punctuation in the NAME field.',
          });
        }

        if (/\s{2,}/.test(primary?.full ?? '')) {
          push({
            category: 'name-tag-anomalies',
            code: 'duplicate_whitespace',
            severity: 'low',
            recordType: 'INDI',
            recordId: ind.id,
            label,
            detail: 'Primary name contains consecutive spaces.',
            evidence: primary?.full ?? rawName,
            suggestion: 'Collapse multiple spaces to a single space.',
          });
        }

        if (/[,;]{2,}|\.{3,}|^[,;/:]|[,;/:]$/.test(rawName)) {
          push({
            category: 'name-tag-anomalies',
            code: 'stray_punctuation',
            severity: 'low',
            recordType: 'INDI',
            recordId: ind.id,
            label,
            detail: `Primary name "${rawName}" contains stray or repeated punctuation.`,
            evidence: rawName,
            suggestion: 'Clean up stray commas, slashes, or trailing punctuation.',
          });
        }
      }
    }

    // Alternate names (ind.names[1+]) formatting/anomaly checks
    for (const alt of ind.names.slice(1)) {
      const altFull = alt.full?.trim() ?? '';
      if (!altFull || (ind.isLiving && altFull === 'Living')) continue;
      const hasAnomaly =
        /^\d[\d\s.,/-]*$/.test(altFull) ||
        hasUnbalancedDelimiter(altFull, '(', ')') ||
        hasUnbalancedDelimiter(altFull, '[', ']') ||
        (altFull.match(/"/g)?.length ?? 0) % 2 === 1 ||
        /\s{2,}/.test(alt.full ?? '') ||
        /[,;]{2,}|\.{3,}|^[,;/:]|[,;/:]$/.test(altFull);
      if (hasAnomaly) {
        push({
          category: 'name-tag-anomalies',
          code: 'alt_name_anomaly',
          severity: 'low',
          recordType: 'INDI',
          recordId: ind.id,
          label: `${primary?.full?.trim() || ind.id} (${ind.id})`,
          detail: `Alternate name "${altFull}" has formatting or punctuation anomalies.`,
          evidence: altFull,
          suggestion: 'Review the alternate name entry for stray formatting or misplaced text.',
        });
      }
    }

    for (const tag of Object.keys(ind.customFields ?? {})) {
      trackMap(customTagCounts, `INDI.${tag}`, ind.id);
    }
    for (const ev of [...ind.events, ...ind.attributes]) {
      if (ev.tag.toUpperCase() === 'EVEN' && ev.type?.trim()) {
        const t = ev.type.trim().toUpperCase();
        if (!KNOWN_EVEN_TYPES.has(t) && !t.startsWith('MYHERITAGE:')) {
          trackMap(unusualEvenTypes, t, ind.id);
        }
      }
      for (const tag of Object.keys(ev.customFields ?? {})) {
        trackMap(customTagCounts, `${ev.tag}.${tag}`, ind.id);
      }
    }
  }

  for (const fam of Object.values(model.families)) {
    for (const tag of Object.keys(fam.customFields ?? {})) {
      trackMap(customTagCounts, `FAM.${tag}`, fam.id);
    }
    for (const ev of fam.events) {
      if (ev.tag.toUpperCase() === 'EVEN' && ev.type?.trim()) {
        const t = ev.type.trim().toUpperCase();
        if (!KNOWN_EVEN_TYPES.has(t) && !t.startsWith('MYHERITAGE:')) {
          trackMap(unusualEvenTypes, t, fam.id);
        }
      }
      for (const tag of Object.keys(ev.customFields ?? {})) {
        trackMap(customTagCounts, `FAM.${ev.tag}.${tag}`, fam.id);
      }
    }
  }

  const formatOwnerRef = (id: string) => {
    const ind = model.individuals[id];
    if (ind) return `${getDisplayName(ind, locale)} (${id})`;
    if (model.families[id]) return formatFamilyLabel(model, id, locale);
    return id;
  };

  for (const [typeName, info] of [...unusualEvenTypes.entries()].sort((a, b) => b[1].count - a[1].count)) {
    const refs = info.sampleIds.map(formatOwnerRef);
    push({
      category: 'name-tag-anomalies',
      code: 'unusual_even_type',
      severity: 'low',
      recordType: 'MODEL',
      recordId: info.sampleIds[0] ?? 'MODEL',
      label: `EVEN.TYPE "${typeName}"`,
      detail: `Unusual custom EVEN.TYPE used ${info.count} time(s).`,
      evidence: `Sample: ${refs.join(', ')}`,
      refs,
      suggestion: 'Verify whether this type should map to a standard GEDCOM event or i18n label.',
    });
  }

  for (const [tagName, info] of [...customTagCounts.entries()].sort((a, b) => b[1].count - a[1].count)) {
    if (!tagName.includes('_')) continue;
    const refs = info.sampleIds.map(formatOwnerRef);
    push({
      category: 'name-tag-anomalies',
      code: 'vendor_custom_tag',
      severity: 'low',
      recordType: 'MODEL',
      recordId: info.sampleIds[0] ?? 'MODEL',
      label: `Vendor tag ${tagName}`,
      detail: `Vendor-specific custom tag observed ${info.count} time(s).`,
      evidence: `Sample: ${refs.join(', ')}`,
      refs,
      suggestion: 'Confirm no critical facts are trapped inside vendor-specific tags.',
    });
  }
}

// ---------------------------------------------------------------------------
// 3. Duplicate Facts Sniffer
// ---------------------------------------------------------------------------

function makeFactKey(ev: EventRecord): string {
  const tag = ev.tag.trim().toUpperCase();
  const type = (ev.type ?? '').trim().toUpperCase();
  const dateKey = ev.date?.raw ? ev.date.raw.trim().toLowerCase().replace(/\s+/g, ' ') : '';
  const placeKey = ev.place ? normalizePlaceKey(ev.place) : '';
  const descKey = (ev.description ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  return `${tag}|${type}|${dateKey}|${placeKey}|${descKey}`;
}

function checkEventDuplicates(
  events: EventRecord[],
  recordType: FindingRecordType,
  recordId: string,
  label: string,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale>
): void {
  const seen = new Map<string, { count: number; ev: EventRecord }>();
  for (const ev of events) {
    // Require at least a date, place, or description so empty marker events aren't noisy
    if (!ev.date?.raw && !ev.place?.trim() && !ev.description?.trim()) continue;
    const key = makeFactKey(ev);
    const existing = seen.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      seen.set(key, { count: 1, ev });
    }
  }

  for (const { count, ev } of seen.values()) {
    if (count < 2) continue;
    const parts = [
      formatEventLabel(ev.tag, locale, ev.type),
      ev.date?.raw ?? '',
      ev.place ?? '',
      ev.description ? snippet(ev.description, 40) : '',
    ].filter(Boolean);
    push({
      category: 'duplicate-facts',
      code: 'duplicate_event',
      severity: 'medium',
      recordType,
      recordId,
      label,
      detail: `${formatEventLabel(ev.tag, locale, ev.type)} appears ${count} times with matching normalized details (bilingual place-aware).`,
      evidence: parts.join(' · '),
      suggestion: 'Merge duplicate facts and preserve any unique source citations.',
    });
  }
}

export function sniffDuplicateFacts(
  model: FamilyTreeModel,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale> = getLocale('en')
): void {
  for (const ind of Object.values(model.individuals)) {
    const label = `${getDisplayName(ind, locale)} (${ind.id})`;
    const allEvents: EventRecord[] = [
      ...(ind.birth ? [ind.birth] : []),
      ...(ind.death ? [ind.death] : []),
      ...(ind.burial ? [ind.burial] : []),
      ...ind.events,
      ...ind.attributes,
    ];
    checkEventDuplicates(allEvents, 'INDI', ind.id, label, push, locale);
  }

  for (const fam of Object.values(model.families)) {
    checkEventDuplicates(fam.events, 'FAM', fam.id, formatFamilyLabel(model, fam.id, locale), push, locale);
  }
}

// ---------------------------------------------------------------------------
// 4. Fuzzy Place Typos Sniffer (pure-TS bounded Levenshtein)
// ---------------------------------------------------------------------------

/**
 * Pure TypeScript Levenshtein edit distance with early exit when distance > maxDistance.
 */
export function levenshteinBounded(a: string, b: string, maxDistance: number): number {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDistance) return maxDistance + 1;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  let prev = new Array<number>(lenB + 1);
  let curr = new Array<number>(lenB + 1);
  for (let j = 0; j <= lenB; j += 1) prev[j] = j;

  for (let i = 1; i <= lenA; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lenB; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDistance) return maxDistance + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[lenB];
}

export function sniffFuzzyPlaces(
  model: FamilyTreeModel,
  maxDistance: 1 | 2,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale> = getLocale('en')
): void {
  const countsByNormalized = new Map<string, { display: string; count: number; owners: string[] }>();

  const recordPlace = (place: string | undefined, ownerLabel: string) => {
    const raw = place?.trim();
    if (!raw) return;
    const norm = normalizePlaceKey(raw);
    if (!norm || norm.length < 4) return;
    const existing = countsByNormalized.get(norm);
    if (existing) {
      existing.count += 1;
      if (!existing.owners.includes(ownerLabel)) existing.owners.push(ownerLabel);
    } else {
      countsByNormalized.set(norm, { display: raw, count: 1, owners: [ownerLabel] });
    }
  };

  for (const ind of Object.values(model.individuals)) {
    const name = `${getDisplayName(ind, locale)} (${ind.id})`;
    recordPlace(ind.birth?.place, formatOwnerTag(name, 'BIRT', locale));
    recordPlace(ind.death?.place, formatOwnerTag(name, 'DEAT', locale));
    recordPlace(ind.burial?.place, formatOwnerTag(name, 'BURI', locale));
    for (const ev of ind.events) recordPlace(ev.place, formatOwnerTag(name, ev.tag, locale, ev.type));
    for (const attr of ind.attributes) recordPlace(attr.place, formatOwnerTag(name, attr.tag, locale, attr.type));
  }
  for (const fam of Object.values(model.families)) {
    const name = formatFamilyLabel(model, fam.id, locale);
    for (const ev of fam.events) recordPlace(ev.place, formatOwnerTag(name, ev.tag, locale, ev.type));
  }
  const { mediaOwners } = buildSourceAndMediaOwnerIndices(model, locale);
  for (const media of Object.values(model.media)) {
    if (!media.place) continue;
    const owners = mediaOwners.get(media.id) ?? [];
    const ownerLabel = owners.length > 0 ? `${owners[0]} [${media.id}]` : `${media.title ?? 'Media'} (${media.id})`;
    recordPlace(media.place, ownerLabel);
  }

  // Bucket by country/suffix + first character for O(n) average performance
  const buckets = new Map<string, Array<{ norm: string; display: string; count: number; owners: string[] }>>();
  for (const [norm, info] of countsByNormalized.entries()) {
    const parts = norm.split(', ');
    const suffix = parts.length > 1 ? parts[parts.length - 1] : '';
    const first = norm[0] ?? '';
    const bucketKey = `${suffix}::${first}`;
    const arr = buckets.get(bucketKey) ?? [];
    arr.push({ norm, display: info.display, count: info.count, owners: info.owners });
    buckets.set(bucketKey, arr);
  }

  const emitted = new Set<string>();
  for (const items of buckets.values()) {
    if (items.length < 2) continue;
    // Sort longest/most frequent first for stable typo attribution
    items.sort((a, b) => b.count - a.count || a.norm.localeCompare(b.norm));

    for (let i = 0; i < items.length; i += 1) {
      const a = items[i];
      for (let j = i + 1; j < items.length; j += 1) {
        const b = items[j];
        // Short strings produce too many false positives at edit distance 2
        const minLen = Math.min(a.norm.length, b.norm.length);
        const effectiveMax = minLen < 7 ? 1 : maxDistance;
        if (Math.abs(a.norm.length - b.norm.length) > effectiveMax) continue;

        const dist = levenshteinBounded(a.norm, b.norm, effectiveMax);
        if (dist >= 1 && dist <= effectiveMax) {
          const pairKey = a.norm < b.norm ? `${a.norm}::${b.norm}` : `${b.norm}::${a.norm}`;
          if (emitted.has(pairKey)) continue;
          emitted.add(pairKey);

          const [common, rare] = a.count >= b.count ? [a, b] : [b, a];
          const refs = capRefs(rare.owners, 6);
          push({
            category: 'fuzzy-places',
            code: dist === 1 ? 'fuzzy_place_typo_d1' : 'fuzzy_place_typo_d2',
            severity: dist === 1 ? 'medium' : 'low',
            recordType: 'MODEL',
            recordId: rare.display,
            label: `"${rare.display}" ≈ "${common.display}"`,
            detail: `Edit distance ${dist} between "${rare.display}" (${rare.count}×) and "${common.display}" (${common.count}×).`,
            evidence: `rare="${rare.display}" (${rare.count}) vs common="${common.display}" (${common.count})`,
            refs,
            suggestion: `Check whether "${rare.display}" is a typo for "${common.display}".`,
          });
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 5. Free-Text Privacy Risk Scanner (manual review only — never auto-redacts)
// ---------------------------------------------------------------------------

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?(?:\d[\s.-]?){8,12}\d/;
const ID_LIKE_RE = /\b(?:\d{6}-\d{4}|\d{3}-\d{2}-\d{4})\b/;
const STREET_ADDR_RE =
  /\b[A-ZÆØÅa-zæøå]{3,}(?:gade|vej|all[eé]|stræde|plads|torv|boulevard|street|st\.|road|rd\.|avenue|ave\.|lane|drive)\s+\d{1,4}[A-Za-z]?\b/;

export function sniffPrivacyRisks(
  model: FamilyTreeModel,
  referenceYear: number,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale> = getLocale('en')
): void {

  // Collect real full names of living individuals (only populated in `full` mode)
  const livingNames: Array<{ id: string; name: string; lower: string }> = [];
  for (const ind of Object.values(model.individuals)) {
    if (!ind.isLiving) continue;
    const raw = ind.names[0]?.full?.trim();
    if (!raw || raw === 'Living') continue;
    if (raw.length >= 6 && raw.includes(' ')) {
      livingNames.push({ id: ind.id, name: raw, lower: raw.toLowerCase() });
    }
  }

  const scanText = (text: string | undefined, recordType: FindingRecordType, recordId: string, label: string) => {
    if (!text || !text.trim()) return;

    const emailMatch = text.match(EMAIL_RE);
    if (emailMatch) {
      push({
        category: 'privacy-risk',
        code: 'email_in_text',
        severity: 'high',
        recordType,
        recordId,
        label,
        detail: 'Free text contains what appears to be an email address.',
        evidence: snippet(emailMatch[0], 80),
        suggestion: 'Review before publishing publicly; redact contact details manually if needed.',
      });
    }

    const idMatch = text.match(ID_LIKE_RE);
    if (idMatch) {
      push({
        category: 'privacy-risk',
        code: 'id_number_in_text',
        severity: 'high',
        recordType,
        recordId,
        label,
        detail: 'Free text contains a pattern resembling a personal ID number (e.g., CPR/SSN).',
        evidence: '[redacted pattern match]',
        suggestion: 'Urgently review and remove personal ID numbers before sharing.',
      });
    } else {
      const phoneMatch = text.match(PHONE_RE);
      if (phoneMatch && !/\b(?:1[6-9]\d{2}|20\d{2})\s*[-–]\s*(?:1[6-9]\d{2}|20\d{2})\b/.test(phoneMatch[0])) {
        push({
          category: 'privacy-risk',
          code: 'phone_in_text',
          severity: 'high',
          recordType,
          recordId,
          label,
          detail: 'Free text contains what appears to be a phone number.',
          evidence: snippet(phoneMatch[0], 60),
          suggestion: 'Review before publishing publicly; remove living contact info manually if needed.',
        });
      }
    }

    const addrMatch = text.match(STREET_ADDR_RE);
    if (addrMatch) {
      push({
        category: 'privacy-risk',
        code: 'street_address_in_text',
        severity: 'medium',
        recordType,
        recordId,
        label,
        detail: 'Free text contains a potential street address.',
        evidence: snippet(addrMatch[0], 80),
        suggestion: 'Confirm whether this is a historical address or belongs to a living person.',
      });
    }

    const years = [...text.matchAll(/\b(19[7-9]\d|20\d{2})\b/g)].map((m) => Number(m[1]));
    const recentYears = years.filter((y) => y >= referenceYear - 30 && y <= referenceYear);
    if (recentYears.length > 0) {
      const newest = Math.max(...recentYears);
      const yrIdx = text.indexOf(String(newest));
      push({
        category: 'privacy-risk',
        code: 'recent_year_in_text',
        severity: newest >= referenceYear - 20 ? 'medium' : 'low',
        recordType,
        recordId,
        label,
        detail: `Deceased person's note mentions a recent year (${newest}).`,
        evidence: yrIdx >= 0 ? snippetAround(text, yrIdx, 4, 45) : snippet(text, 120),
        suggestion: 'Check whether the text reveals details about living relatives.',
      });
    }

    if (livingNames.length > 0) {
      const lowerText = text.toLowerCase();
      for (const living of livingNames) {
        const nameIdx = lowerText.indexOf(living.lower);
        if (nameIdx >= 0) {
          push({
            category: 'privacy-risk',
            code: 'living_name_in_deceased_note',
            severity: 'high',
            recordType,
            recordId,
            label,
            detail: `Free text mentions living individual (${living.id}) by full name.`,
            evidence: snippetAround(text, nameIdx, living.name.length, 45),
            suggestion: 'Manually review before publishing in redact/exclude mode.',
          });
          break; // Report once per note field to avoid noisy duplicates
        }
      }
    }
  };

  for (const ind of Object.values(model.individuals)) {
    if (ind.isLiving) continue;
    const label = `${getDisplayName(ind, locale)} (${ind.id})`;
    for (const n of ind.inlineNotes) scanText(n, 'INDI', ind.id, `${label} — Note`);
    for (const nid of ind.noteIds) {
      const note = model.notes[nid];
      if (note?.text) scanText(note.text, 'NOTE', nid, `${label} (${nid})`);
    }
    const events: EventRecord[] = [
      ...(ind.birth ? [ind.birth] : []),
      ...(ind.death ? [ind.death] : []),
      ...(ind.burial ? [ind.burial] : []),
      ...ind.events,
      ...ind.attributes,
    ];
    for (const ev of events) {
      const evLabel = formatOwnerTag(label, ev.tag, locale, ev.type);
      scanText(ev.description, 'INDI', ind.id, evLabel);
      for (const n of ev.notes) scanText(n, 'INDI', ind.id, `${evLabel} (note)`);
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Completeness & Evidence Gaps Sniffer (audit_tree / project_evidence inspired)
// ---------------------------------------------------------------------------

function findDisconnectedComponents(model: FamilyTreeModel): Array<string[]> {
  const indiIds = Object.keys(model.individuals);
  const visited = new Set<string>();
  const components: string[][] = [];

  for (const startId of indiIds) {
    if (visited.has(startId)) continue;
    const comp: string[] = [];
    const queue: string[] = [startId];
    visited.add(startId);

    while (queue.length > 0) {
      const currId = queue.shift()!;
      comp.push(currId);
      const ind = model.individuals[currId];
      if (!ind) continue;
      for (const famId of [...ind.familyIdsAsChild, ...ind.familyIdsAsSpouse]) {
        const fam = model.families[famId];
        if (!fam) continue;
        const neighbors = [fam.husbandId, fam.wifeId, ...fam.childrenIds];
        for (const nid of neighbors) {
          if (nid && model.individuals[nid] && !visited.has(nid)) {
            visited.add(nid);
            queue.push(nid);
          }
        }
      }
    }
    components.push(comp);
  }

  components.sort((a, b) => b.length - a.length);
  return components;
}

export function sniffCompletenessAndEvidence(
  model: FamilyTreeModel,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale> = getLocale('en')
): QualityCompletenessSummary {
  let unparseableDates = 0;
  let deceasedWithoutVitalDates = 0;
  let deceasedWithoutSources = 0;
  let eventsWithoutSource = 0;
  let familiesWithoutSource = 0;
  let citationsWithoutLocator = 0;
  let emittedLocatorFindings = 0;
  const MAX_LOCATOR_SAMPLES = 25;

  const inspectCitations = (
    citations: Array<{ sourceId?: string; page?: string }>,
    ownerType: FindingRecordType,
    ownerId: string,
    ownerLabel: string
  ) => {
    for (const c of citations) {
      if (!c.sourceId) continue;
      if (!c.page?.trim()) {
        citationsWithoutLocator += 1;
        if (emittedLocatorFindings < MAX_LOCATOR_SAMPLES) {
          emittedLocatorFindings += 1;
          push({
            category: 'completeness',
            code: 'citation_missing_locator',
            severity: 'low',
            recordType: ownerType,
            recordId: ownerId,
            label: ownerLabel,
            detail: `Source citation (${c.sourceId}) lacks a page/folio locator.`,
            suggestion: 'Add a page, folio, film, or image locator so the citation can be independently verified.',
          });
        }
      }
    }
  };

  // Disconnected components (small islands with >= 2 people; singletons are covered by Stage 1 unlinkedIndividuals)
  const components = findDisconnectedComponents(model);
  const secondaryIslands = components.slice(1).filter((c) => c.length >= 2);
  let disconnectedIndividuals = 0;
  for (const island of secondaryIslands) {
    disconnectedIndividuals += island.length;
    const sample = island.slice(0, 3).map((id) => {
      const ind = model.individuals[id];
      return ind ? `${getDisplayName(ind, locale)} (${id})` : id;
    });
    push({
      category: 'completeness',
      code: 'disconnected_island',
      severity: 'low',
      recordType: 'MODEL',
      recordId: island[0] ?? 'MODEL',
      label: `Disconnected group (${island.length} people)`,
      detail: `Family group of ${island.length} individuals is not connected to the main tree component.`,
      evidence: sample.join(', '),
      suggestion: 'Verify whether this branch should be linked to a parent or spouse in the main tree.',
    });
  }

  for (const ind of Object.values(model.individuals)) {
    const label = `${getDisplayName(ind, locale)} (${ind.id})`;
    const events: EventRecord[] = [
      ...(ind.birth ? [ind.birth] : []),
      ...(ind.death ? [ind.death] : []),
      ...(ind.burial ? [ind.burial] : []),
      ...ind.events,
      ...ind.attributes,
    ];

    for (const ev of events) {
      if (ev.date?.raw?.trim() && ev.date.year === undefined && ev.date.kind === 'unknown') {
        unparseableDates += 1;
        push({
          category: 'completeness',
          code: 'unparseable_date',
          severity: 'medium',
          recordType: 'INDI',
          recordId: ind.id,
          label: `${label} ${ev.tag}`,
          detail: `Date value "${ev.date.raw}" could not be parsed into a structured date.`,
          evidence: ev.date.raw,
          suggestion: 'Standardize the date to GEDCOM 5.5.1 format (e.g., "14 MAY 1882" or "ABT 1882").',
        });
      }
      if ((ev.sources ?? []).length === 0) {
        eventsWithoutSource += 1;
      } else {
        inspectCitations(ev.sources, 'INDI', ind.id, formatOwnerTag(label, ev.tag, locale, ev.type));
      }
    }

    if (ind.isLiving) continue;

    inspectCitations(ind.sources ?? [], 'INDI', ind.id, label);

    const hasVitalDate = Boolean(
      ind.birth?.date?.raw || ind.death?.date?.raw || ind.burial?.date?.raw
    );
    if (!hasVitalDate) {
      deceasedWithoutVitalDates += 1;
      push({
        category: 'completeness',
        code: 'deceased_no_vital_dates',
        severity: 'low',
        recordType: 'INDI',
        recordId: ind.id,
        label,
        detail: 'Deceased individual has no recorded birth, death, or burial date.',
        suggestion: 'Search parish or civil registers to establish at least one vital date.',
      });
    }

    if ((ind.sources ?? []).length === 0) {
      deceasedWithoutSources += 1;
      push({
        category: 'completeness',
        code: 'deceased_no_sources',
        severity: 'low',
        recordType: 'INDI',
        recordId: ind.id,
        label,
        detail: 'Deceased individual has no person-level source citation.',
        suggestion: 'Attach a primary source citation (birth/baptism, census, or death record).',
      });
    }
  }

  for (const fam of Object.values(model.families)) {
    const famLabel = formatFamilyLabel(model, fam.id, locale);
    const hasFamSource = (fam.sources ?? []).length > 0;
    const hasEventSource = fam.events.some((ev) => (ev.sources ?? []).length > 0);
    if (!hasFamSource && !hasEventSource) {
      familiesWithoutSource += 1;
    }
    for (const ev of fam.events) {
      if (ev.date?.raw?.trim() && ev.date.year === undefined && ev.date.kind === 'unknown') {
        unparseableDates += 1;
        push({
          category: 'completeness',
          code: 'unparseable_date',
          severity: 'medium',
          recordType: 'FAM',
          recordId: fam.id,
          label: formatOwnerTag(famLabel, ev.tag, locale, ev.type),
          detail: `Date value "${ev.date.raw}" could not be parsed into a structured date.`,
          evidence: ev.date.raw,
          suggestion: 'Standardize the date to GEDCOM 5.5.1 format.',
        });
      }
      if ((ev.sources ?? []).length === 0) {
        eventsWithoutSource += 1;
      }
    }
  }

  return {
    disconnectedComponents: secondaryIslands.length,
    disconnectedIndividuals,
    unparseableDates,
    deceasedWithoutVitalDates,
    deceasedWithoutSources,
    eventsWithoutSource,
    familiesWithoutSource,
    citationsWithoutLocator,
  };
}

// ---------------------------------------------------------------------------
// 7. Tree Consistency Checker (standard genealogical consistency rules)
// ---------------------------------------------------------------------------

const SUFFIX_IN_GIVEN_RE = /(?:^|\s)(?:Jr\.?|Sr\.?|II|III|IV|V|VI|d\.?\s*[æy]\.?)$/i;
const PREFIX_IN_GIVEN_RE = /^(?:Mrs\.?|Mr\.?|Ms\.?|Dr\.?|Prof\.?|Rev\.?|Sir|Lady|Fru|Hr\.?|Frk\.?)\s+/i;
const TWIN_MARKER_RE = /\b(?:twin|triplet|twins|triplets|tvilling|trilling)\b/i;
const PLACE_LOOKS_LIKE_DATE_RE =
  /^\s*(?:(?:abt|about|est|cal|bef|aft|ca|cirka|før|efter)\.?\s+)?(?:\d{1,2}[./\-\s]+)?(?:(?:jan|feb|mar|apr|may|maj|jun|jul|aug|sep|oct|okt|nov|dec)[a-z.]*[\s./\-]+)?(?:1[4-9]\d{2}|20\d{2})\s*$/i;
const POSTHUMOUS_SAFE_TAGS = new Set(['BURI', 'CREM', 'PROB', 'WILL', 'FUNERAL']);
const NON_POSTHUMOUS_EVEN_RE =
  /^(?:marriage|marr|ægteskab|gift|vielse|trolovelse|trolovet|dåb|døbt|hjemmedøbt|hjemmedåb|barnedåb|fremstillet|konfirmation|komfirmation|komfimeret|folketælling|folketelling|ft[\s-]?\d{4}|bopæl|bosted|adresse|bosat|bor|erhverv|beskæftigelse)/i;
const ALT_BIRTH_EVEN_RE = /^alternate birth$/i;
const ALT_DEATH_EVEN_RE = /^alternate death$/i;

function isPosthumousSafeEvent(ev: EventRecord): boolean {
  const tag = ev.tag.toUpperCase();
  if (POSTHUMOUS_SAFE_TAGS.has(tag)) return true;
  if (tag === 'EVEN') {
    const t = ev.type?.trim() ?? '';
    return !NON_POSTHUMOUS_EVEN_RE.test(t);
  }
  return false;
}

function exactDateToEpochDays(date?: { year?: number; month?: number; day?: number }): number | undefined {
  if (!date?.year || !date.month || !date.day) return undefined;
  if (date.month < 1 || date.month > 12 || date.day < 1 || date.day > 31) return undefined;
  const ms = Date.UTC(date.year, date.month - 1, date.day);
  return Math.floor(ms / 86_400_000);
}

function firstGivenToken(ind: Individual): string | undefined {
  const given = ind.names[0]?.given?.trim() || ind.names[0]?.full?.trim() || '';
  if (!given || given === 'Living') return undefined;
  const token = given.split(/\s+/)[0]?.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  if (!token || token.length < 2) return undefined;
  if (['ukendt', 'unknown', 'dødfødt', 'stillborn', 'baby', 'boy', 'girl', 'dreng', 'pige'].includes(token)) {
    return undefined;
  }
  return token;
}

export function sniffTreeConsistency(
  model: FamilyTreeModel,
  referenceYear: number,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale> = getLocale('en')
): void {

  // Individual-level consistency checks
  for (const ind of Object.values(model.individuals)) {
    const primary = ind.names[0];
    const isRedactedLiving = ind.isLiving && primary?.full === 'Living';
    const label = `${getDisplayName(ind, locale)} (${ind.id})`;
    const allIndEvents: EventRecord[] = [
      ...(ind.birth ? [ind.birth] : []),
      ...(ind.death ? [ind.death] : []),
      ...(ind.burial ? [ind.burial] : []),
      ...ind.events,
      ...ind.attributes,
    ];

    // Living, but too old (>= 110 years old)
    if (
      ind.isLiving &&
      ind.birth?.date?.year !== undefined &&
      referenceYear - ind.birth.date.year >= 110
    ) {
      const age = referenceYear - ind.birth.date.year;
      push({
        category: 'consistency',
        code: 'living_but_too_old',
        severity: 'high',
        recordType: 'INDI',
        recordId: ind.id,
        label,
        detail: `Marked as living, but birth year (${ind.birth.date.raw}) indicates age ~${age}.`,
        suggestion: 'Mark individual as deceased or correct the birth date.',
      });
    }

    // Fact occurs before birth (excluding birth itself)
    if (ind.birth?.date) {
      for (const ev of allIndEvents) {
        if (ev.tag === 'BIRT' || !ev.date) continue;
        if (isDateStrictlyBefore(ev.date, ind.birth.date)) {
          const evName = formatEventLabel(ev.tag, locale, ev.type);
          push({
            category: 'consistency',
            code: 'fact_before_birth',
            severity: 'high',
            recordType: 'INDI',
            recordId: ind.id,
            label: `${label} — ${evName}`,
            detail: `${evName} (${ev.date.raw}) is before ${formatEventLabel('BIRT', locale).toLowerCase()} (${ind.birth.date.raw}).`,
            suggestion: 'Correct either the event date or the birth date.',
          });
        }
      }
    }

    // Fact occurs after death (excluding burial/cremation/probate/will/funeral & posthumous EVEN)
    if (ind.death?.date) {
      for (const ev of allIndEvents) {
        if (ev.tag === 'DEAT' || isPosthumousSafeEvent(ev) || !ev.date) continue;
        if (isDateStrictlyBefore(ind.death.date, ev.date)) {
          const evName = formatEventLabel(ev.tag, locale, ev.type);
          push({
            category: 'consistency',
            code: 'fact_after_death',
            severity: 'medium',
            recordType: 'INDI',
            recordId: ind.id,
            label: `${label} — ${evName}`,
            detail: `${evName} (${ev.date.raw}) is after ${formatEventLabel('DEAT', locale).toLowerCase()} (${ind.death.date.raw}).`,
            suggestion: 'Verify the event date and death date.',
          });
        }
      }
    }

    // Multiple / conflicting birth and death assertions (including Alternate Birth/Death EVEN)
    const checkVitalAssertions = (
      kind: 'BIRT' | 'DEAT',
      primaryEv: EventRecord | undefined,
      altRe: RegExp,
      dupCode: 'multiple_birth_facts' | 'multiple_death_facts'
    ) => {
      const matching: EventRecord[] = [
        ...(primaryEv ? [primaryEv] : []),
        ...ind.events.filter(
          (e) =>
            e.tag.toUpperCase() === kind ||
            (e.tag.toUpperCase() === 'EVEN' && altRe.test(e.type?.trim() ?? ''))
        ),
      ];
      if (matching.length <= 1) return;

      const signatures = new Set(
        matching.map((e) => `${(e.date?.raw ?? '').trim().toLowerCase()}|${normalizePlaceKey(e.place ?? '')}`)
      );
      if (signatures.size > 1) {
        const summary = matching
          .map((e) => [e.date?.raw, e.place].filter(Boolean).join(', ') || formatEventLabel(e.tag, locale, e.type))
          .join(' vs. ');
        push({
          category: 'consistency',
          code: 'conflicting_vital_dates',
          severity: 'medium',
          recordType: 'INDI',
          recordId: ind.id,
          label,
          detail: `Individual has ${matching.length} conflicting ${formatEventLabel(kind, locale).toLowerCase()} assertions (${summary}).`,
          suggestion:
            'Preserve both conflicting assertions with their source citations and document a proof conclusion rather than deleting dissent.',
        });
      } else {
        push({
          category: 'consistency',
          code: dupCode,
          severity: 'medium',
          recordType: 'INDI',
          recordId: ind.id,
          label,
          detail: `Individual has ${matching.length} ${kind} facts recorded.`,
          suggestion:
            kind === 'BIRT'
              ? 'Merge duplicate birth facts and keep the best-sourced one.'
              : 'Merge duplicate death facts and keep the best-sourced one.',
        });
      }
    };

    checkVitalAssertions('BIRT', ind.birth, ALT_BIRTH_EVEN_RE, 'multiple_birth_facts');
    checkVitalAssertions('DEAT', ind.death, ALT_DEATH_EVEN_RE, 'multiple_death_facts');

    // Suffix embedded in given name
    if (!isRedactedLiving && primary?.given && SUFFIX_IN_GIVEN_RE.test(primary.given.trim())) {
      const m = primary.given.trim().match(SUFFIX_IN_GIVEN_RE)?.[0]?.trim() ?? '';
      push({
        category: 'consistency',
        code: 'suffix_in_given_name',
        severity: 'low',
        recordType: 'INDI',
        recordId: ind.id,
        label,
        detail: `Given name "${primary.given}" ends with suffix "${m}".`,
        evidence: primary.given,
        suggestion: `Move "${m}" to the dedicated NSFX (suffix) field.`,
      });
    }

    // Prefix / honorific embedded in given name
    if (!isRedactedLiving && primary?.given && PREFIX_IN_GIVEN_RE.test(primary.given.trim())) {
      const m = primary.given.trim().match(PREFIX_IN_GIVEN_RE)?.[0]?.trim() ?? '';
      push({
        category: 'consistency',
        code: 'prefix_in_given_name',
        severity: 'low',
        recordType: 'INDI',
        recordId: ind.id,
        label,
        detail: `Given name "${primary.given}" starts with honorific/prefix "${m}".`,
        evidence: primary.given,
        suggestion: `Move "${m}" to the dedicated NPFX (prefix) field.`,
      });
    }

    // Multiple biological parent families (FAMC > 1 without adoption event)
    if (ind.familyIdsAsChild.length > 1) {
      const hasAdop = ind.events.some((e) => e.tag.toUpperCase() === 'ADOP');
      if (!hasAdop) {
        push({
          category: 'consistency',
          code: 'multiple_biological_families',
          severity: 'medium',
          recordType: 'INDI',
          recordId: ind.id,
          label,
          detail: `Individual is linked as a child in ${ind.familyIdsAsChild.length} families (${ind.familyIdsAsChild.join(', ')}) with no ADOP event.`,
          suggestion: 'Confirm whether one link is adoptive/foster or a duplicate family merge.',
        });
      }
    }

    // Baptism / christening > 1 year after birth
    if (ind.birth?.date?.year !== undefined) {
      for (const ev of allIndEvents) {
        const tag = ev.tag.toUpperCase();
        if (tag !== 'CHR' && tag !== 'BAPM') continue;
        if (ev.date?.year !== undefined && ev.date.year - ind.birth.date.year > 1) {
          push({
            category: 'consistency',
            code: 'baptism_far_from_birth',
            severity: 'low',
            recordType: 'INDI',
            recordId: ind.id,
            label: `${label} ${tag}`,
            detail: `${tag} (${ev.date.raw}) is ~${ev.date.year - ind.birth.date.year} years after birth (${ind.birth.date.raw}).`,
            suggestion: 'Verify whether this is an adult baptism or a transcription typo in birth/baptism year.',
          });
        }
      }
    }

    // Overlapping marriages (second MARR before prior DIV or spouse death)
    if (ind.familyIdsAsSpouse.length > 1) {
      const spouseFams = ind.familyIdsAsSpouse
        .map((fid) => model.families[fid])
        .filter((f): f is NonNullable<typeof f> => Boolean(f))
        .map((f) => {
          const marr = f.events.find((e) => e.tag.toUpperCase() === 'MARR');
          const div = f.events.find((e) => e.tag.toUpperCase() === 'DIV');
          const spouseId = f.husbandId === ind.id ? f.wifeId : f.husbandId;
          const spouseDeath = spouseId ? model.individuals[spouseId]?.death?.date : undefined;
          return { famId: f.id, marrDate: marr?.date, divDate: div?.date, spouseDeath };
        })
        .filter((x) => x.marrDate?.year !== undefined)
        .sort((a, b) => (a.marrDate!.year ?? 0) - (b.marrDate!.year ?? 0));

      for (let i = 0; i < spouseFams.length - 1; i += 1) {
        const first = spouseFams[i];
        const second = spouseFams[i + 1];
        if (!first.marrDate || !second.marrDate) continue;
        const validDivDate =
          first.divDate && !isDateStrictlyBefore(first.divDate, first.marrDate)
            ? first.divDate
            : undefined;
        const endDate = validDivDate ?? first.spouseDeath;
        if (endDate && isDateStrictlyBefore(second.marrDate, endDate)) {
          push({
            category: 'consistency',
            code: 'overlapping_marriages',
            severity: 'high',
            recordType: 'INDI',
            recordId: ind.id,
            label,
            detail: `Marriage in ${second.famId} (${second.marrDate.raw}) occurs before end of ${first.famId} (${endDate.raw}).`,
            suggestion: 'Verify marriage, divorce, or prior spouse death dates.',
          });
        }
      }
    }

    // Inconsistent name casing (e.g., lowercase start on name, or internal uppercase after '=')
    if (!isRedactedLiving && primary?.full) {
      const full = primary.full.trim();
      const hasWeirdEqCase = /=[A-ZÆØÅ]/.test(full);
      const startsLower = /^[a-zæøå]/.test(full) && !/^(?:dødfødt|stillborn|von|van|de|af|zu)\b/i.test(full);
      if (hasWeirdEqCase || startsLower) {
        push({
          category: 'consistency',
          code: 'inconsistent_name_casing',
          severity: 'low',
          recordType: 'INDI',
          recordId: ind.id,
          label,
          detail: `Name "${full}" may have inconsistent capitalization.`,
          evidence: full,
          suggestion: 'Review capitalization in the NAME field.',
        });
      }
    }

    // Place looks like a date
    for (const ev of allIndEvents) {
      const place = ev.place?.trim();
      if (!place) continue;
      if (PLACE_LOOKS_LIKE_DATE_RE.test(place)) {
        const parsed = parseGedcomDate(place);
        if (parsed.year !== undefined) {
          push({
            category: 'consistency',
            code: 'place_looks_like_date',
            severity: 'medium',
            recordType: 'INDI',
            recordId: ind.id,
            label: `${label} ${ev.tag}`,
            detail: `Place value "${place}" looks like a date.`,
            evidence: place,
            suggestion: `Move "${place}" from PLAC to the DATE field.`,
          });
        }
      }
    }

    // Tagged in photo dated before birth
    if (ind.birth?.date) {
      for (const mid of ind.mediaIds) {
        const media = model.media[mid];
        if (!media?.date) continue;
        if (isDateStrictlyBefore(media.date, ind.birth.date)) {
          push({
            category: 'consistency',
            code: 'tagged_in_photo_before_birth',
            severity: 'medium',
            recordType: 'OBJE',
            recordId: mid,
            label: `${label} in ${media.title ?? mid}`,
            detail: `Tagged in photo "${media.title ?? mid}" dated ${media.date.raw}, before birth (${ind.birth.date.raw}).`,
            suggestion: 'Verify the photo date, birth date, or person tag.',
          });
        }
      }
    }
  }

  // Family-level consistency checks
  for (const fam of Object.values(model.families)) {
    const husband = fam.husbandId ? model.individuals[fam.husbandId] : undefined;
    const wife = fam.wifeId ? model.individuals[fam.wifeId] : undefined;
    const famLabel = formatFamilyLabel(model, fam.id, locale);

    // Multiple marriages for the same couple
    const marrEvents = fam.events.filter((ev) => ev.tag.toUpperCase() === 'MARR');
    if (marrEvents.length > 1) {
      push({
        category: 'consistency',
        code: 'multiple_marriages_same_couple',
        severity: 'medium',
        recordType: 'FAM',
        recordId: fam.id,
        label: famLabel,
        detail: `Couple has ${marrEvents.length} MARR facts recorded in ${fam.id}.`,
        evidence: marrEvents.map((e) => e.date?.raw ?? e.place ?? 'MARR').join(' | '),
        suggestion: 'Remove redundant marriage facts or document why multiple exist.',
      });
    }

    // Place looks like a date on family events + divorce before marriage + family event after spouse death
    const firstMarr = fam.events.find((ev) => ev.tag.toUpperCase() === 'MARR');
    for (const ev of fam.events) {
      const evTag = ev.tag.toUpperCase();
      const place = ev.place?.trim();
      if (place && PLACE_LOOKS_LIKE_DATE_RE.test(place) && parseGedcomDate(place).year !== undefined) {
        push({
          category: 'consistency',
          code: 'place_looks_like_date',
          severity: 'medium',
          recordType: 'FAM',
          recordId: fam.id,
          label: formatOwnerTag(famLabel, ev.tag, locale, ev.type),
          detail: `Place value "${place}" looks like a date.`,
          evidence: place,
          suggestion: `Move "${place}" from PLAC to the DATE field.`,
        });
      }

      if (evTag === 'DIV' && firstMarr?.date && ev.date && isDateStrictlyBefore(ev.date, firstMarr.date)) {
        push({
          category: 'consistency',
          code: 'divorce_before_marriage',
          severity: 'high',
          recordType: 'FAM',
          recordId: fam.id,
          label: `${famLabel} DIV`,
          detail: `Divorce (${ev.date.raw}) occurs before marriage (${firstMarr.date.raw}).`,
          suggestion: 'Correct either the divorce date or the marriage date.',
        });
      }

      if (ev.date && evTag !== 'MARR' && !isPosthumousSafeEvent(ev)) {
        for (const spouse of [husband, wife]) {
          if (!spouse?.death?.date) continue;
          if (isDateStrictlyBefore(spouse.death.date, ev.date)) {
            push({
              category: 'consistency',
              code: 'family_event_after_spouse_death',
              severity: 'medium',
              recordType: 'FAM',
              recordId: fam.id,
              label: formatOwnerTag(famLabel, ev.tag, locale, ev.type),
              detail: `Family ${evTag} (${ev.date.raw}) occurs after ${getDisplayName(spouse, locale)}'s death (${spouse.death.date.raw}).`,
              suggestion: 'Verify the family event date and spouse death date.',
            });
          }
        }
      }
    }

    // Large age gap between spouses (>= 35 years)
    if (husband?.birth?.date?.year !== undefined && wife?.birth?.date?.year !== undefined) {
      const gap = Math.abs(husband.birth.date.year - wife.birth.date.year);
      if (gap >= 35) {
        push({
          category: 'consistency',
          code: 'large_spouse_age_gap',
          severity: 'low',
          recordType: 'FAM',
          recordId: fam.id,
          label: `${getDisplayName(husband, locale)} & ${getDisplayName(wife, locale)} (${fam.id})`,
          detail: `Age difference between spouses is ~${gap} years (${husband.birth.date.raw} vs ${wife.birth.date.raw}).`,
          suggestion: 'Verify birth dates for both spouses.',
        });
      }
    }

    // Married name entered as maiden name (wife's birth surname === husband's surname)
    if (husband && wife && !(wife.isLiving && wife.names[0]?.full === 'Living')) {
      const hSurname = husband.names[0]?.surname?.trim().toLowerCase();
      const wSurname = wife.names[0]?.surname?.trim().toLowerCase();
      if (hSurname && wSurname && hSurname === wSurname && !wife.names[0]?.marriedName) {
        push({
          category: 'consistency',
          code: 'married_name_as_maiden_name',
          severity: 'low',
          recordType: 'INDI',
          recordId: wife.id,
          label: `${getDisplayName(wife, locale)} (${wife.id})`,
          detail: `Maiden surname "${wife.names[0]?.surname}" matches husband's surname "${husband.names[0]?.surname}".`,
          suggestion: 'Move married name to _MARNM if different from birth surname.',
        });
      }
    }

    // Advisory parent-age thresholds (12-15 young, father 65-85 / mother 60-65 old)
    const children = fam.childrenIds
      .map((cid) => model.individuals[cid])
      .filter((c): c is Individual => Boolean(c));

    for (const child of children) {
      const cYear = child.birth?.date?.year;
      if (cYear === undefined) continue;
      for (const [parent, role] of [[husband, 'father'], [wife, 'mother']] as const) {
        const pYear = parent?.birth?.date?.year;
        if (!parent || pYear === undefined) continue;
        const age = cYear - pYear;
        if (age >= 12 && age <= 15) {
          push({
            category: 'consistency',
            code: 'parent_age_young_review',
            severity: 'low',
            recordType: 'INDI',
            recordId: child.id,
            label: `${getDisplayName(child, locale)} (${child.id})`,
            detail: `${role} ${getDisplayName(parent, locale)} was ~${age} at child's birth (${child.birth?.date?.raw}).`,
            suggestion: 'Double-check birth dates for parent and child.',
          });
        } else if ((role === 'father' && age >= 65 && age <= 85) || (role === 'mother' && age >= 60 && age <= 65)) {
          push({
            category: 'consistency',
            code: 'parent_age_old_review',
            severity: 'low',
            recordType: 'INDI',
            recordId: child.id,
            label: `${getDisplayName(child, locale)} (${child.id})`,
            detail: `${role} ${getDisplayName(parent, locale)} was ~${age} at child's birth (${child.birth?.date?.raw}).`,
            suggestion: 'Double-check birth dates for parent and child.',
          });
        }
      }
    }

    // Siblings born too close together (2..289 days apart — excludes twins on days 0-1 and Twin/Triplet markers)
    const datedChildren = children
      .map((c) => ({ ind: c, days: exactDateToEpochDays(c.birth?.date) }))
      .filter((x): x is { ind: Individual; days: number } => x.days !== undefined)
      .sort((a, b) => a.days - b.days);

    for (let i = 0; i < datedChildren.length - 1; i += 1) {
      const a = datedChildren[i];
      const b = datedChildren[i + 1];
      const diff = b.days - a.days;
      const aName = getDisplayName(a.ind, locale);
      const bName = getDisplayName(b.ind, locale);
      if (TWIN_MARKER_RE.test(aName) || TWIN_MARKER_RE.test(bName)) continue;
      if (diff >= 2 && diff < 290) {
        push({
          category: 'consistency',
          code: 'siblings_too_close',
          severity: 'high',
          recordType: 'FAM',
          recordId: fam.id,
          label: `${aName} & ${bName}`,
          detail: `Siblings born ${diff} day(s) apart (${a.ind.birth?.date?.raw} vs ${b.ind.birth?.date?.raw}).`,
          suggestion: 'Verify birth dates or check whether one sibling belongs to a different mother.',
        });
      }
    }

    // Siblings with the same first given name (grouped per family+name, with necronym hint)
    const byFirstName = new Map<string, Individual[]>();
    for (const c of children) {
      const fn = firstGivenToken(c);
      if (!fn) continue;
      const list = byFirstName.get(fn) ?? [];
      list.push(c);
      byFirstName.set(fn, list);
    }
    for (const [fn, sibs] of byFirstName.entries()) {
      if (sibs.length < 2) continue;
      const sorted = [...sibs].sort(
        (a, b) => (a.birth?.date?.year ?? 9999) - (b.birth?.date?.year ?? 9999)
      );
      let hasNecronymPattern = false;
      for (let i = 0; i < sorted.length - 1; i += 1) {
        const earlierDeath = sorted[i].death?.date;
        const laterBirth = sorted[i + 1].birth?.date;
        if (earlierDeath && laterBirth && isDateStrictlyBefore(earlierDeath, laterBirth)) {
          hasNecronymPattern = true;
          break;
        }
      }
      const evidence = sorted
        .map((s) => `${getDisplayName(s, locale)} (${s.id}, b. ${s.birth?.date?.raw ?? '?'})`)
        .join('; ');
      push({
        category: 'consistency',
        code: 'siblings_same_first_name',
        severity: 'low',
        recordType: 'FAM',
        recordId: fam.id,
        label: `${famLabel} — "${fn}" (${sorted.length} siblings)`,
        detail: hasNecronymPattern
          ? `${sorted.length} siblings in ${fam.id} share first given name "${fn}" (likely necronym: earlier sibling died before later birth).`
          : `${sorted.length} siblings in ${fam.id} share first given name "${fn}".`,
        evidence,
        suggestion: hasNecronymPattern
          ? 'Confirm historical reuse of a deceased sibling\'s name.'
          : 'Check for duplicate sibling records or missing infant death dates.',
      });
    }
  }

  // Ancestor cycles (individual reachable as their own ancestor)
  for (const startId of Object.keys(model.individuals)) {
    const stack: Array<{ id: string; path: Set<string> }> = [];
    const startInd = model.individuals[startId];
    if (!startInd) continue;
    for (const famId of startInd.familyIdsAsChild) {
      const fam = model.families[famId];
      if (!fam) continue;
      for (const pid of [fam.husbandId, fam.wifeId]) {
        if (pid) stack.push({ id: pid, path: new Set([startId]) });
      }
    }
    const seen = new Set<string>();
    while (stack.length > 0) {
      const { id, path } = stack.pop()!;
      if (id === startId) {
        push({
          category: 'consistency',
          code: 'ancestor_cycle',
          severity: 'high',
          recordType: 'INDI',
          recordId: startId,
          label: `${getDisplayName(startInd, locale)} (${startId})`,
          detail: 'Individual appears as their own ancestor (circular parent-child link).',
          suggestion: 'Inspect FAMC/FAMS links to break the cycle.',
        });
        break;
      }
      if (seen.has(id) || path.has(id)) continue;
      seen.add(id);
      const curr = model.individuals[id];
      if (!curr) continue;
      const nextPath = new Set(path);
      nextPath.add(id);
      for (const famId of curr.familyIdsAsChild) {
        const fam = model.families[famId];
        if (!fam) continue;
        for (const pid of [fam.husbandId, fam.wifeId]) {
          if (pid) stack.push({ id: pid, path: nextPath });
        }
      }
    }
  }

  // Orphaned top-level records (sources, media, notes) and duplicate media URLs
  const referencedSources = new Set<string>();
  const referencedMedia = new Set<string>();
  const referencedNotes = new Set<string>();

  const collectEventRefs = (ev?: EventRecord) => {
    if (!ev) return;
    for (const s of ev.sources ?? []) if (s.sourceId) referencedSources.add(s.sourceId);
    for (const mid of ev.mediaIds ?? []) referencedMedia.add(mid);
  };

  for (const ind of Object.values(model.individuals)) {
    for (const s of ind.sources ?? []) if (s.sourceId) referencedSources.add(s.sourceId);
    for (const mid of ind.mediaIds ?? []) referencedMedia.add(mid);
    for (const nid of ind.noteIds ?? []) referencedNotes.add(nid);
    collectEventRefs(ind.birth);
    collectEventRefs(ind.death);
    collectEventRefs(ind.burial);
    for (const ev of ind.events) collectEventRefs(ev);
    for (const attr of ind.attributes) collectEventRefs(attr);
  }
  for (const fam of Object.values(model.families)) {
    for (const s of fam.sources ?? []) if (s.sourceId) referencedSources.add(s.sourceId);
    for (const mid of fam.mediaIds ?? []) referencedMedia.add(mid);
    for (const nid of fam.noteIds ?? []) referencedNotes.add(nid);
    for (const ev of fam.events) collectEventRefs(ev);
  }
  for (const sour of Object.values(model.sources)) {
    for (const mid of sour.mediaIds ?? []) referencedMedia.add(mid);
    for (const nid of sour.noteIds ?? []) referencedNotes.add(nid);
  }

  for (const sour of Object.values(model.sources)) {
    if (!referencedSources.has(sour.id)) {
      push({
        category: 'consistency',
        code: 'orphaned_source',
        severity: 'low',
        recordType: 'SOUR',
        recordId: sour.id,
        label: `${sour.title ? snippet(sour.title, 40) : 'Source'} (${sour.id})`,
        detail: 'Top-level source record is not cited by any individual or family.',
        suggestion: 'Attach this source to relevant facts or remove unused records.',
      });
    }
  }
  for (const note of Object.values(model.notes)) {
    if (!referencedNotes.has(note.id)) {
      push({
        category: 'consistency',
        code: 'orphaned_note',
        severity: 'low',
        recordType: 'NOTE',
        recordId: note.id,
        label: `Note ${note.id}`,
        detail: 'Top-level note record is not linked to any individual, family, or source.',
        suggestion: 'Re-link or remove orphaned note records.',
      });
    }
  }

  const mediaByUrl = new Map<string, string[]>();
  for (const media of Object.values(model.media)) {
    if (!referencedMedia.has(media.id)) {
      push({
        category: 'consistency',
        code: 'orphaned_media',
        severity: 'low',
        recordType: 'OBJE',
        recordId: media.id,
        label: `${media.title ? snippet(media.title, 40) : 'Media'} (${media.id})`,
        detail: 'Media object is not attached to any individual, family, or source.',
        suggestion: 'Link to the relevant person/event or prune unused media.',
      });
    }
    const url = media.file?.trim();
    if (url) {
      const ids = mediaByUrl.get(url) ?? [];
      ids.push(media.id);
      mediaByUrl.set(url, ids);
    }
  }
  const { mediaOwners } = buildSourceAndMediaOwnerIndices(model, locale);
  for (const [url, ids] of mediaByUrl.entries()) {
    if (ids.length > 1) {
      const ownerRefs: string[] = [];
      for (const mid of ids) {
        const owners = mediaOwners.get(mid) ?? [];
        if (owners.length > 0) {
          ownerRefs.push(`${owners[0]} [${mid}]`);
        } else {
          ownerRefs.push(mid);
        }
      }
      push({
        category: 'consistency',
        code: 'duplicate_media_url',
        severity: 'low',
        recordType: 'OBJE',
        recordId: ids[0],
        label: `Duplicate media file (${ids.length} records)`,
        detail: `Same media file/URL is referenced under ${ids.length} distinct OBJE records.`,
        evidence: `${ids.slice(0, 5).join(', ')} → ${snippet(url, 80)}`,
        refs: capRefs(ownerRefs, 6),
        suggestion: 'Deduplicate media records if they refer to the same asset.',
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Orchestrator
// ---------------------------------------------------------------------------

function mapBaselineFindings(
  model: FamilyTreeModel,
  baseline: QualityReportData,
  push: (f: Omit<QualityFinding, 'id'>) => void,
  locale: ReturnType<typeof getLocale>
): void {
  const placeOwners = buildPlaceOwnerIndex(model, locale);
  for (const u of baseline.unlinkedIndividuals) {
    push({
      category: 'baseline',
      code: 'unlinked_individual',
      severity: 'low',
      recordType: 'INDI',
      recordId: u.id,
      label: `${u.name} (${u.id})`,
      detail: 'Individual is not linked to any family (no FAMC or FAMS reference).',
      suggestion: 'Connect to parents or spouse, or confirm record is intentionally standalone.',
    });
  }

  for (const issue of baseline.dateIssues) {
    const severe =
      issue.kind === 'death_before_birth' ||
      issue.kind === 'burial_before_birth' ||
      issue.kind === 'child_before_parent_birth' ||
      issue.kind === 'marriage_before_birth' ||
      issue.kind === 'future_date';
    push({
      category: 'baseline',
      code: issue.kind,
      severity: severe ? 'high' : 'medium',
      recordType: issue.recordId.startsWith('F') ? 'FAM' : 'INDI',
      recordId: issue.recordId,
      label: issue.label,
      detail: issue.detail,
      suggestion: 'Verify dates against primary records.',
    });
  }

  for (const dup of baseline.potentialDuplicates) {
    const refs = dup.individuals.map((i) => `${i.name} (${i.id})`);
    push({
      category: 'baseline',
      code: 'potential_duplicate',
      severity: 'medium',
      recordType: 'MODEL',
      recordId: dup.individuals[0]?.id ?? 'MODEL',
      label: `${dup.normalizedName} (${dup.birthYear ?? '?'})`,
      detail: `Potential duplicate individuals share normalized name and birth year.`,
      evidence: refs.join(', '),
      refs,
      suggestion: 'Compare parents, spouses, and places before merging in your source software.',
    });
  }

  for (const pv of baseline.placeVariations) {
    const variants = pv.variants.map((v) => `"${v.place}" (${v.count})`).join(', ');
    const owners = placeOwners.get(pv.canonical) ?? [];
    push({
      category: 'baseline',
      code: 'place_variation',
      severity: 'low',
      recordType: 'MODEL',
      recordId: pv.canonical,
      label: pv.canonical,
      detail: `Place appears in ${pv.variants.length} spelling/case variants.`,
      evidence: variants,
      ...(owners.length > 0 ? { refs: capRefs(owners, 6) } : {}),
      suggestion: 'Standardize place formatting across events.',
    });
  }
}

function mapValidationFindings(
  validation: ValidationResult,
  push: (f: Omit<QualityFinding, 'id'>) => void
): void {
  for (const err of validation.errors) {
    push({
      category: 'integrity',
      code: 'integrity_error',
      severity: 'high',
      recordType: 'MODEL',
      recordId: 'MODEL',
      label: 'Integrity error',
      detail: err,
    });
  }
  for (const warn of validation.warnings) {
    push({
      category: 'integrity',
      code: 'integrity_warning',
      severity: 'low',
      recordType: 'MODEL',
      recordId: 'MODEL',
      label: 'Integrity warning',
      detail: warn,
    });
  }
}

export function runQualityToolbox(
  model: FamilyTreeModel,
  options: QualityToolboxOptions = {}
): QualityToolboxReport {
  const fuzzyDistance: 1 | 2 = options.fuzzyDistance === 2 ? 2 : 1;
  const minSeverity: FindingSeverity = options.minSeverity ?? 'low';
  const maxItems =
    options.maxItems !== undefined && Number.isFinite(options.maxItems) && options.maxItems > 0
      ? Math.floor(options.maxItems)
      : 500;
  const referenceYear = options.referenceYear ?? new Date().getFullYear();

  const allFindings: QualityFinding[] = [];
  let seq = 1;
  const push = (f: Omit<QualityFinding, 'id'>) => {
    allFindings.push({ id: `Q-${String(seq).padStart(4, '0')}`, ...f });
    seq += 1;
  };

  const locale = getLocale(options.lang ?? 'en');
  const baseline = analyzeTreeQuality(model, referenceYear);
  const validation = validateModelIntegrity(model);

  sniffDirtyNotes(model, push, locale);
  sniffNameAndTagAnomalies(model, push, locale);
  sniffDuplicateFacts(model, push, locale);
  sniffFuzzyPlaces(model, fuzzyDistance, push, locale);
  sniffPrivacyRisks(model, referenceYear, push, locale);
  const completeness = sniffCompletenessAndEvidence(model, push, locale);
  sniffTreeConsistency(model, referenceYear, push, locale);
  mapBaselineFindings(model, baseline, push, locale);
  mapValidationFindings(validation, push);

  const minRank = SEVERITY_RANK[minSeverity];
  const filtered = allFindings
    .filter((f) => SEVERITY_RANK[f.severity] >= minRank)
    .map((f) => localizeFinding(f, locale));
  filtered.sort(
    (a, b) =>
      SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
      a.category.localeCompare(b.category) ||
      a.code.localeCompare(b.code) ||
      a.recordId.localeCompare(b.recordId)
  );

  const countsBySeverity: Record<FindingSeverity, number> = { high: 0, medium: 0, low: 0 };
  const countsByCategory = Object.fromEntries(
    ALL_CATEGORIES.map((c) => [c, 0])
  ) as Record<FindingCategory, number>;

  for (const f of filtered) {
    countsBySeverity[f.severity] += 1;
    countsByCategory[f.category] += 1;
  }

  return {
    meta: {
      source: model.meta.sourceName ?? model.meta.source ?? 'Unknown',
      version: model.meta.version ?? 'Unknown',
      encoding: model.meta.encoding ?? 'Unknown',
      privacyMode: model.meta.privacyMode,
      generatedAt: new Date().toISOString(),
      referenceYear,
      fuzzyDistance,
      minSeverity,
      maxItems,
      ...(model.meta.inputSha256 ? { inputSha256: model.meta.inputSha256 } : {}),
      ...(options.cliArgs && options.cliArgs.length > 0 ? { cliArgs: options.cliArgs } : {}),
    },
    baseline,
    validation,
    completeness,
    countsBySeverity,
    countsByCategory,
    totalFindingsBeforeFilter: allFindings.length,
    findings: filtered,
  };
}
