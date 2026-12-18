import { isDateStrictlyBefore } from './dates.js';
import { FamilyTreeModel, GedcomDate, Individual } from './types.js';

export interface DateIssue {
  kind:
    | 'death_before_birth'
    | 'burial_before_death'
    | 'burial_before_birth'
    | 'unrealistic_lifespan'
    | 'future_date'
    | 'child_before_parent_birth'
    | 'parent_too_young'
    | 'parent_too_old'
    | 'child_after_parent_death'
    | 'marriage_before_birth'
    | 'marriage_after_death'
    | 'marriage_too_young';
  recordId: string;
  label: string;
  detail: string;
}

export interface DuplicateCandidate {
  normalizedName: string;
  birthYear?: number;
  individuals: Array<{ id: string; name: string; birth?: string; death?: string }>;
}

export interface PlaceVariationGroup {
  canonical: string;
  variants: Array<{ place: string; count: number }>;
}

export interface TreeStatistics {
  individualsCount: number;
  familiesCount: number;
  sourcesCount: number;
  mediaCount: number;
  notesCount: number;
  livingCount: number;
  deceasedCount: number;
  sexBreakdown: Record<'M' | 'F' | 'X' | 'U', number>;
  earliestYear?: number;
  latestYear?: number;
  topSurnames: Array<{ surname: string; count: number }>;
  topPlaces: Array<{ place: string; count: number }>;
}

export interface QualityReportData {
  stats: TreeStatistics;
  unlinkedIndividuals: Array<{ id: string; name: string }>;
  dateIssues: DateIssue[];
  potentialDuplicates: DuplicateCandidate[];
  placeVariations: PlaceVariationGroup[];
}

function getDisplayName(ind: Individual): string {
  return ind.names[0]?.full || ind.xref;
}

function normalizeNameForDup(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PLACE_ALIASES: Array<[RegExp, string]> = [
  [/\b(danmark|dk)\b/g, 'denmark'],
  [/\bcopenhagen\b/g, 'københavn'],
  [/\bsverige\b/g, 'sweden'],
  [/\bnorge\b/g, 'norway'],
  [/\btyskland\b/g, 'germany'],
];

function normalizePlaceKey(place: string): string {
  let key = place
    .toLowerCase()
    .replace(/\s*,\s*/g, ', ')
    .replace(/[.,;:\-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of PLACE_ALIASES) {
    key = key.replace(pattern, replacement);
  }
  return key;
}

function collectAllDates(model: FamilyTreeModel): Array<{ recordId: string; label: string; date: GedcomDate }> {
  const result: Array<{ recordId: string; label: string; date: GedcomDate }> = [];
  for (const ind of Object.values(model.individuals)) {
    const name = getDisplayName(ind);
    if (ind.birth?.date) result.push({ recordId: ind.id, label: `${name} (${ind.id}) BIRT`, date: ind.birth.date });
    if (ind.death?.date) result.push({ recordId: ind.id, label: `${name} (${ind.id}) DEAT`, date: ind.death.date });
    if (ind.burial?.date) result.push({ recordId: ind.id, label: `${name} (${ind.id}) BURI`, date: ind.burial.date });
    for (const ev of ind.events) {
      if (ev.date) result.push({ recordId: ind.id, label: `${name} (${ind.id}) ${ev.tag}`, date: ev.date });
    }
  }
  for (const fam of Object.values(model.families)) {
    for (const ev of fam.events) {
      if (ev.date) result.push({ recordId: fam.id, label: `Family ${fam.id} ${ev.tag}`, date: ev.date });
    }
  }
  return result;
}

/**
 * Compute tree statistics and data quality checks on a FamilyTreeModel:
 * - Unlinked individuals (no `FAMC`/`FAMS` or family references)
 * - Impossible/suspicious dates (range-aware partial date checks; parent age < 12 or > 65/85; lifespan > 115)
 * - Potential duplicates (same normalized name + birth year, ignoring `"Living"`)
 * - Place name variations (grouped by lowercase, normalized spacing, and trimmed trailing punctuation)
 */
export function analyzeTreeQuality(
  model: FamilyTreeModel,
  referenceYear: number = new Date().getFullYear()
): QualityReportData {
  const individuals = Object.values(model.individuals);
  const families = Object.values(model.families);

  // Statistics
  const sexBreakdown: Record<'M' | 'F' | 'X' | 'U', number> = { M: 0, F: 0, X: 0, U: 0 };
  let livingCount = 0;
  let deceasedCount = 0;
  const surnameCounts = new Map<string, number>();
  const placeCounts = new Map<string, number>();

  const recordPlace = (place?: string) => {
    if (!place || !place.trim()) return;
    const p = place.trim();
    placeCounts.set(p, (placeCounts.get(p) ?? 0) + 1);
  };

  for (const ind of individuals) {
    sexBreakdown[ind.sex] += 1;
    if (ind.isLiving) livingCount += 1;
    else deceasedCount += 1;

    const primaryName = ind.names[0];
    if (primaryName?.surname && primaryName.full !== 'Living') {
      const s = primaryName.surname.trim();
      if (s) surnameCounts.set(s, (surnameCounts.get(s) ?? 0) + 1);
    }

    recordPlace(ind.birth?.place);
    recordPlace(ind.death?.place);
    recordPlace(ind.burial?.place);
    for (const ev of ind.events) recordPlace(ev.place);
    for (const attr of ind.attributes) recordPlace(attr.place);
  }

  for (const fam of families) {
    for (const ev of fam.events) recordPlace(ev.place);
  }

  const allDates = collectAllDates(model);
  let earliestYear: number | undefined;
  let latestYear: number | undefined;
  const dateIssues: DateIssue[] = [];

  for (const item of allDates) {
    const y = item.date.year;
    if (y !== undefined) {
      if (earliestYear === undefined || y < earliestYear) earliestYear = y;
      if (latestYear === undefined || y > latestYear) latestYear = y;
      if (y > referenceYear) {
        dateIssues.push({
          kind: 'future_date',
          recordId: item.recordId,
          label: item.label,
          detail: `Date "${item.date.raw}" is after ${referenceYear}`,
        });
      }
    }
  }

  // Individual-level date sanity checks
  for (const ind of individuals) {
    const label = `${getDisplayName(ind)} (${ind.id})`;

    if (isDateStrictlyBefore(ind.death?.date, ind.birth?.date)) {
      dateIssues.push({
        kind: 'death_before_birth',
        recordId: ind.id,
        label,
        detail: `Death (${ind.death?.date?.raw}) is before birth (${ind.birth?.date?.raw})`,
      });
    }

    if (isDateStrictlyBefore(ind.burial?.date, ind.birth?.date)) {
      dateIssues.push({
        kind: 'burial_before_birth',
        recordId: ind.id,
        label,
        detail: `Burial (${ind.burial?.date?.raw}) is before birth (${ind.birth?.date?.raw})`,
      });
    }

    if (isDateStrictlyBefore(ind.burial?.date, ind.death?.date)) {
      dateIssues.push({
        kind: 'burial_before_death',
        recordId: ind.id,
        label,
        detail: `Burial (${ind.burial?.date?.raw}) is before death (${ind.death?.date?.raw})`,
      });
    }

    if (
      ind.birth?.date?.year !== undefined &&
      ind.death?.date?.year !== undefined &&
      ind.death.date.year - ind.birth.date.year > 115
    ) {
      dateIssues.push({
        kind: 'unrealistic_lifespan',
        recordId: ind.id,
        label,
        detail: `Lifespan of ~${ind.death.date.year - ind.birth.date.year} years (${ind.birth.date.raw} – ${ind.death.date.raw})`,
      });
    }
  }

  // Family-level date sanity checks (parent-child & marriage)
  const linkedIds = new Set<string>();
  for (const fam of families) {
    if (fam.husbandId) linkedIds.add(fam.husbandId);
    if (fam.wifeId) linkedIds.add(fam.wifeId);
    for (const cid of fam.childrenIds) linkedIds.add(cid);

    const husband = fam.husbandId ? model.individuals[fam.husbandId] : undefined;
    const wife = fam.wifeId ? model.individuals[fam.wifeId] : undefined;

    // Marriage date checks
    const marr = fam.events.find((e) => e.tag === 'MARR');
    const marrYear = marr?.date?.year;

    for (const spouse of [husband, wife]) {
      if (!spouse || !marr?.date) continue;
      const sLabel = `${getDisplayName(spouse)} (${spouse.id}) in ${fam.id}`;

      if (isDateStrictlyBefore(marr.date, spouse.birth?.date)) {
        dateIssues.push({
          kind: 'marriage_before_birth',
          recordId: fam.id,
          label: sLabel,
          detail: `Marriage (${marr.date.raw}) before birth (${spouse.birth?.date?.raw})`,
        });
      } else if (
        marrYear !== undefined &&
        spouse.birth?.date?.year !== undefined &&
        marrYear - spouse.birth.date.year < 12
      ) {
        dateIssues.push({
          kind: 'marriage_too_young',
          recordId: fam.id,
          label: sLabel,
          detail: `Age ~${marrYear - spouse.birth.date.year} at marriage (${marr.date.raw})`,
        });
      }

      if (isDateStrictlyBefore(spouse.death?.date, marr.date)) {
        dateIssues.push({
          kind: 'marriage_after_death',
          recordId: fam.id,
          label: sLabel,
          detail: `Marriage (${marr.date.raw}) after death (${spouse.death?.date?.raw})`,
        });
      }
    }

    // Parent-child checks
    for (const childId of fam.childrenIds) {
      const child = model.individuals[childId];
      if (!child?.birth?.date) continue;
      const cYear = child.birth.date.year;
      const cLabel = `${getDisplayName(child)} (${child.id})`;

      const checkParent = (parent: Individual | undefined, role: 'father' | 'mother') => {
        if (!parent) return;
        const pBirthYear = parent.birth?.date?.year;
        const pDeathYear = parent.death?.date?.year;

        if (isDateStrictlyBefore(child.birth?.date, parent.birth?.date)) {
          dateIssues.push({
            kind: 'child_before_parent_birth',
            recordId: child.id,
            label: cLabel,
            detail: `Born (${child.birth?.date?.raw}) before ${role} ${getDisplayName(parent)} (${parent.birth?.date?.raw})`,
          });
        } else if (pBirthYear !== undefined && cYear !== undefined) {
          const age = cYear - pBirthYear;
          if (age < 12) {
            dateIssues.push({
              kind: 'parent_too_young',
              recordId: child.id,
              label: cLabel,
              detail: `${role} ${getDisplayName(parent)} was ~${age} at child's birth (${child.birth?.date?.raw})`,
            });
          } else if ((role === 'mother' && age > 65) || (role === 'father' && age > 85)) {
            dateIssues.push({
              kind: 'parent_too_old',
              recordId: child.id,
              label: cLabel,
              detail: `${role} ${getDisplayName(parent)} was ~${age} at child's birth (${child.birth?.date?.raw})`,
            });
          }
        }

        if (role === 'mother' && isDateStrictlyBefore(parent.death?.date, child.birth?.date)) {
          dateIssues.push({
            kind: 'child_after_parent_death',
            recordId: child.id,
            label: cLabel,
            detail: `Born (${child.birth?.date?.raw}) after mother ${getDisplayName(parent)}'s death (${parent.death?.date?.raw})`,
          });
        } else if (
          role === 'father' &&
          pDeathYear !== undefined &&
          cYear !== undefined &&
          cYear - pDeathYear > 1
        ) {
          dateIssues.push({
            kind: 'child_after_parent_death',
            recordId: child.id,
            label: cLabel,
            detail: `Born (${child.birth?.date?.raw}) >1 year after father ${getDisplayName(parent)}'s death (${parent.death?.date?.raw})`,
          });
        }
      };

      checkParent(husband, 'father');
      checkParent(wife, 'mother');
    }
  }

  // Unlinked individuals
  const unlinkedIndividuals = individuals
    .filter(
      (ind) =>
        ind.familyIdsAsChild.length === 0 &&
        ind.familyIdsAsSpouse.length === 0 &&
        !linkedIds.has(ind.id)
    )
    .map((ind) => ({ id: ind.id, name: getDisplayName(ind) }));

  // Potential duplicates: same normalized name + same birth year (ignoring redacted "Living")
  const dupBuckets = new Map<string, Individual[]>();
  for (const ind of individuals) {
    const rawName = getDisplayName(ind);
    if (rawName === 'Living') continue;
    const norm = normalizeNameForDup(rawName);
    if (!norm) continue;
    const bYear = ind.birth?.date?.year;
    if (bYear === undefined) continue;
    const key = `${norm}::${bYear}`;
    const list = dupBuckets.get(key) ?? [];
    list.push(ind);
    dupBuckets.set(key, list);
  }

  const potentialDuplicates: DuplicateCandidate[] = [];
  for (const [key, list] of dupBuckets.entries()) {
    if (list.length > 1) {
      const [normalizedName, yearStr] = key.split('::');
      potentialDuplicates.push({
        normalizedName,
        birthYear: Number(yearStr),
        individuals: list.map((ind) => ({
          id: ind.id,
          name: getDisplayName(ind),
          ...(ind.birth?.date?.raw ? { birth: ind.birth.date.raw } : {}),
          ...(ind.death?.date?.raw ? { death: ind.death.date.raw } : {}),
        })),
      });
    }
  }

  // Place name variations: group by normalized key (case/spacing/trailing punctuation)
  const placeGroups = new Map<string, Array<{ place: string; count: number }>>();
  for (const [place, count] of placeCounts.entries()) {
    const key = normalizePlaceKey(place);
    if (!key) continue;
    const arr = placeGroups.get(key) ?? [];
    arr.push({ place, count });
    placeGroups.set(key, arr);
  }

  const placeVariations: PlaceVariationGroup[] = [];
  for (const [canonical, variants] of placeGroups.entries()) {
    if (variants.length > 1) {
      variants.sort((a, b) => b.count - a.count);
      placeVariations.push({ canonical, variants });
    }
  }
  placeVariations.sort((a, b) => b.variants.length - a.variants.length);

  const topSurnames = [...surnameCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([surname, count]) => ({ surname, count }));

  const topPlaces = [...placeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([place, count]) => ({ place, count }));

  return {
    stats: {
      individualsCount: individuals.length,
      familiesCount: families.length,
      sourcesCount: Object.keys(model.sources).length,
      mediaCount: Object.keys(model.media).length,
      notesCount: Object.keys(model.notes).length,
      livingCount,
      deceasedCount,
      sexBreakdown,
      ...(earliestYear !== undefined ? { earliestYear } : {}),
      ...(latestYear !== undefined ? { latestYear } : {}),
      topSurnames,
      topPlaces,
    },
    unlinkedIndividuals,
    dateIssues,
    potentialDuplicates,
    placeVariations,
  };
}
