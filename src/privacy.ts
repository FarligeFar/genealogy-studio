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
 * Determine whether an individual should be treated as living.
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

  const individuals: Record<string, Individual> = {};
  const excludedIds = new Set<string>();

  for (const [id, ind] of Object.entries(model.individuals)) {
    const { isLiving, reason } = evaluateLivingStatus(ind, referenceYear, maxLivingAge);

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
