import { EventRecord, FamilyTreeModel, SourceCitation } from './types.js';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate structural and referential integrity of a FamilyTreeModel.
 * Reusable across all pipeline stages (before writing or consuming `output/model.json`).
 */
export function validateModelIntegrity(model: FamilyTreeModel): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['Model is null or not an object'], warnings };
  }

  if (!model.meta || !['full', 'redact', 'exclude'].includes(model.meta.privacyMode)) {
    errors.push(`Invalid meta.privacyMode: ${String(model.meta?.privacyMode)}`);
  }

  const checkKeyMatch = (map: Record<string, { id: string }>, label: string) => {
    for (const [key, item] of Object.entries(map)) {
      if (item.id !== key) {
        errors.push(`${label} key "${key}" does not match record id "${item.id}"`);
      }
    }
  };

  checkKeyMatch(model.individuals, 'Individual');
  checkKeyMatch(model.families, 'Family');
  checkKeyMatch(model.sources, 'Source');
  checkKeyMatch(model.media, 'MediaObject');
  checkKeyMatch(model.notes, 'NoteRecord');

  const checkMediaRefs = (mediaIds: string[], owner: string) => {
    for (const mid of mediaIds) {
      if (!model.media[mid]) {
        errors.push(`${owner} references missing media "${mid}"`);
      }
    }
  };

  const checkNoteRefs = (noteIds: string[], owner: string) => {
    for (const nid of noteIds) {
      if (!model.notes[nid]) {
        warnings.push(`${owner} references missing top-level note "${nid}"`);
      }
    }
  };

  const checkSourceRefs = (sources: SourceCitation[], owner: string) => {
    for (const s of sources) {
      if (s.sourceId && !model.sources[s.sourceId]) {
        warnings.push(`${owner} references missing source "${s.sourceId}"`);
      }
    }
  };

  const checkEvent = (ev: EventRecord | undefined, owner: string) => {
    if (!ev) return;
    checkMediaRefs(ev.mediaIds, `${owner} (${ev.tag})`);
    checkSourceRefs(ev.sources, `${owner} (${ev.tag})`);
  };

  // Validate individuals
  for (const [id, ind] of Object.entries(model.individuals)) {
    const owner = `Individual ${id}`;
    if (ind.names.length === 0) {
      warnings.push(`${owner} has no NAME record`);
    }

    for (const famId of ind.familyIdsAsChild) {
      if (!model.families[famId]) {
        errors.push(`${owner} FAMC references missing family "${famId}"`);
      }
    }
    for (const famId of ind.familyIdsAsSpouse) {
      if (!model.families[famId]) {
        errors.push(`${owner} FAMS references missing family "${famId}"`);
      }
    }

    checkMediaRefs(ind.mediaIds, owner);
    checkNoteRefs(ind.noteIds, owner);
    checkSourceRefs(ind.sources, owner);
    checkEvent(ind.birth, owner);
    checkEvent(ind.death, owner);
    checkEvent(ind.burial, owner);
    for (const ev of ind.events) checkEvent(ev, owner);
    for (const attr of ind.attributes) checkEvent(attr, owner);

    // Privacy mode invariants
    if (model.meta.privacyMode === 'redact' && ind.isLiving) {
      if (ind.names[0]?.full !== 'Living') {
        errors.push(`${owner} is living in redact mode but name is not "Living"`);
      }
      if (ind.events.length > 0 || ind.birth || ind.death || ind.mediaIds.length > 0) {
        errors.push(`${owner} is living in redact mode but still contains personal events or media`);
      }
    }
    if (model.meta.privacyMode === 'exclude' && ind.isLiving) {
      errors.push(`${owner} is living but was not excluded in exclude mode`);
    }
  }

  // Validate families
  for (const [id, fam] of Object.entries(model.families)) {
    const owner = `Family ${id}`;
    if (fam.husbandId && !model.individuals[fam.husbandId]) {
      errors.push(`${owner} husbandId "${fam.husbandId}" references missing individual`);
    }
    if (fam.wifeId && !model.individuals[fam.wifeId]) {
      errors.push(`${owner} wifeId "${fam.wifeId}" references missing individual`);
    }
    for (const cid of fam.childrenIds) {
      if (!model.individuals[cid]) {
        errors.push(`${owner} childrenIds "${cid}" references missing individual`);
      }
    }
    checkMediaRefs(fam.mediaIds, owner);
    checkNoteRefs(fam.noteIds, owner);
    checkSourceRefs(fam.sources, owner);
    for (const ev of fam.events) checkEvent(ev, owner);
  }

  // Validate sources
  for (const [id, sour] of Object.entries(model.sources)) {
    const owner = `Source ${id}`;
    checkMediaRefs(sour.mediaIds, owner);
    checkNoteRefs(sour.noteIds, owner);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
