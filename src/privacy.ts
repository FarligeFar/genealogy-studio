import { EventRecord, FamilyTreeModel, Individual, MediaObject, PrivacyMode } from './types.js';

/** Configuration for privacy filtering of living individuals and their media. */
export interface PrivacyOptions {
  /** `full`: keep all data; `redact`: mask living details as `"Living"`; `exclude`: remove living records. */
  mode: PrivacyMode;
  /** Reference year used for age-based living estimation (defaults to current year). */
  referenceYear?: number;
  /** Maximum age without a death record before an individual is assumed deceased (default: 110). */
  maxLivingAge?: number;
}

/**
 * Determine whether an individual should be treated as living based on their own record.
 * Rules: explicit `DEAT`/`BURI`/`CREM` -> deceased; age > `maxLivingAge` -> deceased;
 * recent birth or unknown birth without death record -> living (conservative default).
 */
export function evaluateLivingStatus(
  ind: Individual,
  referenceYear: number,
  maxLivingAge: number
): { isLiving: boolean; reason: string } {
  if (ind.death || ind.burial) {
    return { isLiving: false, reason: 'has_death_or_burial_record' };
  }

  const hasDeathEvent = ind.events.some(
    (e) => e.tag === 'DEAT' || e.tag === 'BURI' || e.tag === 'CREM'
  );
  if (hasDeathEvent) {
    return { isLiving: false, reason: 'has_death_event' };
  }

  const birthYear = ind.birth?.date?.year;
  if (birthYear !== undefined) {
    const age = referenceYear - birthYear;
    if (age > maxLivingAge) {
      return { isLiving: false, reason: `age_over_${maxLivingAge}` };
    }
    return { isLiving: true, reason: 'recent_birth_without_death' };
  }

  // Conservative default: no death record and unknown birth year -> treat as living
  return { isLiving: true, reason: 'no_death_record_unknown_birth' };
}

/**
 * Infer deceased status for historical ancestors whose own birth/death dates are missing
 * (e.g., parents of someone born in 1712 or spouse of someone born in 1688).
 * Never overrides an individual who has a known recent birth date.
 */
function inferLivingStatuses(
  model: FamilyTreeModel,
  referenceYear: number,
  maxLivingAge: number
): Map<string, { isLiving: boolean; reason: string }> {
  const cutoffYear = referenceYear - maxLivingAge;
  const statuses = new Map<string, { isLiving: boolean; reason: string }>();

  for (const [id, ind] of Object.entries(model.individuals)) {
    statuses.set(id, evaluateLivingStatus(ind, referenceYear, maxLivingAge));
  }

  const earliestEventYear = (ind: Individual): number | undefined => {
    let min: number | undefined;
    for (const ev of [...ind.events, ...ind.attributes]) {
      const y = ev.date?.year;
      if (y !== undefined && (min === undefined || y < min)) min = y;
    }
    return min;
  };

  const earliestFamilyActivityYear = (ind: Individual): number | undefined => {
    let min = earliestEventYear(ind);
    for (const famId of ind.familyIdsAsSpouse) {
      const fam = model.families[famId];
      if (!fam) continue;
      for (const ev of fam.events) {
        const y = ev.date?.year;
        if (y !== undefined && (min === undefined || y < min)) min = y;
      }
      for (const gcid of fam.childrenIds) {
        const gcBirth = model.individuals[gcid]?.birth?.date?.year;
        if (gcBirth !== undefined && (min === undefined || gcBirth < min)) min = gcBirth;
      }
    }
    return min;
  };

  // Iterative pass so parents/grandparents of newly classified historical ancestors resolve too
  let changed = true;
  while (changed) {
    changed = false;
    for (const [id, ind] of Object.entries(model.individuals)) {
      const current = statuses.get(id)!;
      if (!current.isLiving || current.reason !== 'no_death_record_unknown_birth') continue;

      // 1. Own historical non-birth event before cutoffYear
      const firstEv = earliestEventYear(ind);
      if (firstEv !== undefined && firstEv < cutoffYear) {
        statuses.set(id, { isLiving: false, reason: `historical_event_before_${cutoffYear}` });
        changed = true;
        continue;
      }

      // 2. Family-based inference (spouse families: marriage, children, spouse birth year)
      let inferredReason: string | undefined;
      for (const famId of ind.familyIdsAsSpouse) {
        const fam = model.families[famId];
        if (!fam) continue;

        for (const ev of fam.events) {
          if (ev.date?.year !== undefined && ev.date.year < cutoffYear + 15) {
            inferredReason = `family_event_before_${cutoffYear + 15}`;
            break;
          }
        }
        if (inferredReason) break;

        for (const cid of fam.childrenIds) {
          const child = model.individuals[cid];
          const childBirth = child?.birth?.date?.year;
          if (childBirth !== undefined && childBirth < cutoffYear + 12) {
            inferredReason = 'parent_of_historical_child';
            break;
          }
          if (child && statuses.get(cid)?.isLiving === false && childBirth === undefined) {
            const childFirstEv = earliestFamilyActivityYear(child);
            if (childFirstEv !== undefined && childFirstEv < cutoffYear + 24) {
              inferredReason = 'parent_of_historical_child';
              break;
            }
          }
        }
        if (inferredReason) break;

        const spouseId = fam.husbandId === id ? fam.wifeId : fam.husbandId;
        const spouse = spouseId ? model.individuals[spouseId] : undefined;
        const spouseBirth = spouse?.birth?.date?.year;
        if (spouseBirth !== undefined && spouseBirth < cutoffYear - 25) {
          inferredReason = 'spouse_of_historical_person';
          break;
        }
      }

      // 3. Child of a very early ancestor (parent born >80 years before cutoff)
      if (!inferredReason) {
        for (const famId of ind.familyIdsAsChild) {
          const fam = model.families[famId];
          if (!fam) continue;
          for (const pid of [fam.husbandId, fam.wifeId]) {
            if (!pid) continue;
            const pBirth = model.individuals[pid]?.birth?.date?.year;
            if (pBirth !== undefined && pBirth < cutoffYear - 80) {
              inferredReason = 'child_of_historical_parent';
              break;
            }
          }
          if (inferredReason) break;
        }
      }

      if (inferredReason) {
        statuses.set(id, { isLiving: false, reason: inferredReason });
        changed = true;
      }
    }
  }

  return statuses;
}

/**
 * Apply privacy filtering (`full` | `redact` | `exclude`) to a FamilyTreeModel.
 * Always annotates `isLiving` and `livingReason` on individuals.
 * Returns a new model (does not mutate the input model).
 */
export function applyPrivacyFilter(
  model: FamilyTreeModel,
  options: PrivacyOptions
): FamilyTreeModel {
  const referenceYear = options.referenceYear ?? new Date().getFullYear();
  const maxLivingAge = options.maxLivingAge ?? 110;
  const mode = options.mode;

  const statuses = inferLivingStatuses(model, referenceYear, maxLivingAge);
  const individuals: Record<string, Individual> = {};
  const excludedIds = new Set<string>();

  for (const [id, ind] of Object.entries(model.individuals)) {
    const { isLiving, reason } = statuses.get(id)!;

    if (mode === 'exclude' && isLiving) {
      excludedIds.add(id);
      continue;
    }

    if (mode === 'redact' && isLiving) {
      individuals[id] = {
        id: ind.id,
        xref: ind.xref,
        names: [{ full: 'Living', notes: [], sources: [] }],
        sex: ind.sex,
        events: [],
        attributes: [],
        familyIdsAsSpouse: [...ind.familyIdsAsSpouse],
        familyIdsAsChild: [...ind.familyIdsAsChild],
        mediaIds: [],
        noteIds: [],
        inlineNotes: [],
        sources: [],
        customFields: {},
        isLiving: true,
        livingReason: reason,
      };
      continue;
    }

    individuals[id] = {
      ...ind,
      isLiving,
      livingReason: reason,
    };
  }

  const families: FamilyTreeModel['families'] = {};
  for (const [famId, fam] of Object.entries(model.families)) {
    const husbandId =
      fam.husbandId && !excludedIds.has(fam.husbandId) ? fam.husbandId : undefined;
    const wifeId = fam.wifeId && !excludedIds.has(fam.wifeId) ? fam.wifeId : undefined;
    const childrenIds = fam.childrenIds.filter((cid) => !excludedIds.has(cid));
    const { husbandId: _h, wifeId: _w, ...restFam } = fam;

    families[famId] = {
      ...restFam,
      ...(husbandId ? { husbandId } : {}),
      ...(wifeId ? { wifeId } : {}),
      childrenIds,
    };
  }

  let media: Record<string, MediaObject> = model.media;
  if (mode !== 'full') {
    const referencedMediaIds = new Set<string>();
    const addEventMedia = (ev?: EventRecord) => {
      if (!ev) return;
      for (const mid of ev.mediaIds) referencedMediaIds.add(mid);
    };

    for (const ind of Object.values(individuals)) {
      for (const mid of ind.mediaIds) referencedMediaIds.add(mid);
      addEventMedia(ind.birth);
      addEventMedia(ind.death);
      addEventMedia(ind.burial);
      for (const ev of ind.events) addEventMedia(ev);
      for (const attr of ind.attributes) addEventMedia(attr);
    }
    for (const fam of Object.values(families)) {
      for (const mid of fam.mediaIds) referencedMediaIds.add(mid);
      for (const ev of fam.events) addEventMedia(ev);
    }
    for (const sour of Object.values(model.sources)) {
      for (const mid of sour.mediaIds) referencedMediaIds.add(mid);
    }

    media = {};
    for (const [mid, mObj] of Object.entries(model.media)) {
      if (referencedMediaIds.has(mid)) {
        media[mid] = mObj;
      }
    }
  }

  return {
    meta: {
      ...model.meta,
      privacyMode: mode,
    },
    individuals,
    families,
    sources: model.sources,
    media,
    notes: model.notes,
  };
}
