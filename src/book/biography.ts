import { dateToEarliestDays } from '../dates.js';
import { getLocale, LocaleStrings } from '../i18n.js';
import { resolveFamilyRelationshipStatus } from '../model-utils.js';
import { cleanNoteText, normalizePlaceKey } from '../text.js';
import { EventRecord, FamilyTreeModel, GedcomDate, Individual, SourceCitation } from '../types.js';

export { cleanNoteText };

export interface BiographyFact {
  label: string;
  text: string;
  citations: number[];
}

export interface BiographyFamilyLink {
  relationshipLabel: string;
  spouseName?: string;
  spouseId?: string;
  marriageText?: string;
  otherEvents: Array<{ label: string; text: string }>;
  children: Array<{ id: string; name: string; birthYear?: number }>;
  citations: number[];
}

export interface PersonBiography {
  id: string;
  displayName: string;
  alternateNames: string[];
  lifespan?: string;
  sex: Individual['sex'];
  isLiving: boolean;
  portraitSrc?: string;
  portraitCaption?: string;
  parents: Array<{ role: string; id?: string; name: string }>;
  facts: BiographyFact[];
  families: BiographyFamilyLink[];
  notes: string[];
  citations: number[];
}

const POINT_EVENT_TAGS = new Set([
  'BIRT',
  'CHR',
  'BAPM',
  'DEAT',
  'BURI',
  'CREM',
  'CONF',
  'MARR',
  'DIV',
  'ENGA',
  'MARC',
  'FCOM',
  'GRAD',
  'RETI',
  'EMIG',
  'IMMI',
  'NATU',
]);

/** Format a structured GedcomDate into a localized readable string. */
export function formatDateForBook(
  d?: GedcomDate,
  locale: LocaleStrings = getLocale('en'),
  context: 'point' | 'period' = 'period'
): string | undefined {
  if (!d) return undefined;
  const fmtSimple = (y?: number, m?: number, day?: number): string => {
    const parts: string[] = [];
    if (day !== undefined) parts.push(String(day));
    if (m !== undefined && locale.months[m - 1]) parts.push(locale.months[m - 1]);
    if (y !== undefined) parts.push(String(y));
    return parts.join(' ');
  };

  if (d.kind === 'phrase') return d.phrase ?? d.raw;
  if (d.kind === 'unknown') return d.raw;

  const fmtQualifier = (q?: GedcomDate['kind']): string => {
    switch (q) {
      case 'about':
        return `${locale.date.about} `;
      case 'calculated':
        return `${locale.date.calculated} `;
      case 'estimated':
        return `${locale.date.estimated} `;
      case 'before':
        return `${locale.date.before} `;
      case 'after':
        return `${locale.date.after} `;
      default:
        return '';
    }
  };

  const start = fmtSimple(d.year, d.month, d.day);
  const end = fmtSimple(d.endYear, d.endMonth, d.endDay);
  const startWithQual = `${fmtQualifier(d.startQualifier)}${start}`;
  const endWithQual = `${fmtQualifier(d.endQualifier)}${end}`;

  switch (d.kind) {
    case 'exact':
      return start || d.raw;
    case 'about':
      return `${locale.date.about} ${start}`;
    case 'calculated':
      return `${locale.date.calculated} ${start}`;
    case 'estimated':
      return `${locale.date.estimated} ${start}`;
    case 'before':
      return `${locale.date.before} ${start}`;
    case 'after':
      return `${locale.date.after} ${start}`;
    case 'between':
      return start && end
        ? `${locale.date.between} ${startWithQual} ${locale.date.and} ${endWithQual}`
        : d.raw;
    case 'from_to':
      return start && end
        ? `${locale.date.from} ${startWithQual} ${locale.date.to} ${endWithQual}`
        : d.raw;
    case 'from':
      return `${context === 'point' ? locale.date.after : locale.date.from} ${start}`;
    case 'to':
      return `${context === 'point' ? locale.date.before : locale.date.until} ${start}`;
    case 'interpreted':
      return d.phrase ? `${start} (${d.phrase})` : start;
    default:
      return d.raw;
  }
}

function getName(ind: Individual | undefined, locale: LocaleStrings): string {
  if (!ind) return locale.bio.unknown;
  const raw = ind.names[0]?.full?.trim();
  if (!raw) return locale.bio.unknown;
  return ind.isLiving && raw === 'Living' ? locale.bio.living : raw;
}

function mapCitations(
  citations: SourceCitation[],
  sourceNumberById: Map<string, number>
): number[] {
  const nums: number[] = [];
  for (const c of citations) {
    if (!c.sourceId) continue;
    const n = sourceNumberById.get(c.sourceId);
    if (n !== undefined && !nums.includes(n)) nums.push(n);
  }
  return nums;
}

function resolveEventLabel(
  ev: EventRecord,
  locale: LocaleStrings,
  isContactOnlyResi = false
): { label: string; typeUsedAsLabel: boolean } {
  if (isContactOnlyResi) {
    return { label: locale.eventLabels.CONTACT ?? 'Contact', typeUsedAsLabel: false };
  }
  if (ev.tag === 'EVEN' && ev.type?.trim()) {
    const rawType = ev.type.trim().replace(/[:.]+$/, '').trim();
    const mapped = locale.relLabels[rawType.toUpperCase()];
    if (mapped) return { label: mapped, typeUsedAsLabel: true };
    const censusYearMatch =
      rawType.match(/^Folketælling\s+(\d{4})$/i) ?? rawType.match(/^FT[-\s]?(\d{4})$/i);
    if (censusYearMatch) {
      return { label: `${locale.eventLabels.CENS} ${censusYearMatch[1]}`, typeUsedAsLabel: true };
    }
    const resiYearMatch = rawType.match(/^Bopæl\s+(\d{4})$/i);
    if (resiYearMatch) {
      return { label: `${locale.eventLabels.RESI} ${resiYearMatch[1]}`, typeUsedAsLabel: true };
    }
    return { label: rawType, typeUsedAsLabel: true };
  }
  return { label: locale.eventLabels[ev.tag] ?? ev.tag, typeUsedAsLabel: false };
}

function formatEventText(
  ev: EventRecord,
  locale: LocaleStrings,
  includeType = true
): string {
  const dateStr = formatDateForBook(
    ev.date,
    locale,
    POINT_EVENT_TAGS.has(ev.tag) ? 'point' : 'period'
  );
  const localizedAge = ev.age
    ? ev.age.replace(/^About\s+/i, `${locale.date.about} `)
    : undefined;
  const ageStr = localizedAge ? `${locale.bio.age} ${localizedAge}` : undefined;
  const dateAndAge =
    dateStr && ageStr ? `${dateStr} (${ageStr})` : dateStr || ageStr || '';

  const cleanedNotes = ev.notes
    .map(cleanNoteText)
    .filter((n) => n && !/^Current (address|occupation):\d+$/i.test(n));

  const details = [
    ev.description,
    includeType ? ev.type : undefined,
    ev.cause ? `${locale.bio.cause}: ${ev.cause}` : undefined,
    ev.email,
    ev.phone ? `${locale.bio.tel} ${ev.phone}` : undefined,
    ev.website,
    cleanedNotes.length > 0 ? cleanedNotes.join('; ') : undefined,
  ]
    .filter(Boolean)
    .join('; ');

  const location = [
    ev.place,
    ev.address && ev.address !== ev.place ? ev.address : undefined,
  ]
    .filter(Boolean)
    .join(', ');

  return [dateAndAge, details, location].filter(Boolean).join(' - ') || locale.date.dateUnknown;
}

/**
 * Build structured, localized biography content for a single individual in the book.
 */
export function buildPersonBiography(
  ind: Individual,
  model: FamilyTreeModel,
  sourceNumberById: Map<string, number>,
  locale: LocaleStrings = getLocale('en')
): PersonBiography {
  const displayName = getName(ind, locale);
  const primaryName = ind.names[0];
  const alternateNames: string[] = [];
  if (primaryName?.marriedName && primaryName.marriedName !== primaryName.surname) {
    alternateNames.push(`${locale.bio.marriedName}: ${primaryName.marriedName}`);
  }
  if (primaryName?.formerName) {
    alternateNames.push(`${locale.bio.formerName}: ${primaryName.formerName}`);
  }
  if (primaryName?.nickname) {
    alternateNames.push(`${locale.bio.knownAs}: ${primaryName.nickname}`);
  }

  const bStr = formatDateForBook(ind.birth?.date, locale);
  const dStr = formatDateForBook(ind.death?.date, locale);
  let lifespan: string | undefined;
  if (ind.isLiving && primaryName?.full === 'Living') {
    lifespan = locale.bio.living;
  } else if (bStr || dStr) {
    lifespan = `${bStr ?? '?'} – ${dStr ?? (ind.isLiving ? locale.date.living : '?')}`;
  }

  // Pick primary portrait (or first available image), preferring localFile over remote file
  let portraitSrc: string | undefined;
  let portraitCaption: string | undefined;
  if (ind.mediaIds.length > 0) {
    const mediaObjs = ind.mediaIds
      .map((mid) => model.media[mid])
      .filter((m) => m && (m.localFile || m.file));
    const chosen = mediaObjs.find((m) => m.isPrimary) ?? mediaObjs[0];
    if (chosen) {
      portraitSrc = chosen.localFile ?? chosen.file;
      portraitCaption = chosen.title ?? chosen.album;
    }
  }

  // Parents (always include Father and Mother, showing localized Unknown when missing)
  const parents: PersonBiography['parents'] = [];
  let hasFather = false;
  let hasMother = false;
  for (const famId of ind.familyIdsAsChild) {
    const fam = model.families[famId];
    if (!fam) continue;
    if (fam.husbandId && model.individuals[fam.husbandId]) {
      hasFather = true;
      parents.push({
        role: locale.bio.father,
        id: fam.husbandId,
        name: getName(model.individuals[fam.husbandId], locale),
      });
    }
    if (fam.wifeId && model.individuals[fam.wifeId]) {
      hasMother = true;
      parents.push({
        role: locale.bio.mother,
        id: fam.wifeId,
        name: getName(model.individuals[fam.wifeId], locale),
      });
    }
  }
  if (!hasFather) {
    parents.unshift({ role: locale.bio.father, name: locale.bio.unknown });
  }
  if (!hasMother) {
    parents.push({ role: locale.bio.mother, name: locale.bio.unknown });
  }

  // Facts: collect all vital events, events, and attributes, then sort chronologically
  const rawFacts: Array<{
    fact: BiographyFact;
    days?: number;
    tieRank: number;
    order: number;
  }> = [];

  const getTieRank = (tag: string, isContactOnly: boolean): number => {
    if (tag === 'BIRT') return 0;
    if (tag === 'CHR' || tag === 'BAPM') return 1;
    if (tag === 'DEAT') return 8;
    if (tag === 'BURI' || tag === 'CREM') return 9;
    if (isContactOnly) return 10;
    return 5;
  };

  const pushEvent = (ev?: EventRecord) => {
    if (!ev) return;
    const isContactOnlyResi =
      ev.tag === 'RESI' &&
      !ev.date &&
      !ev.place &&
      !ev.address &&
      !ev.description &&
      Boolean(ev.email || ev.phone || ev.website);
    const { label, typeUsedAsLabel } = resolveEventLabel(ev, locale, isContactOnlyResi);
    rawFacts.push({
      fact: {
        label,
        text: formatEventText(ev, locale, !typeUsedAsLabel),
        citations: mapCitations(ev.sources, sourceNumberById),
      },
      days: dateToEarliestDays(ev.date),
      tieRank: getTieRank(ev.tag, isContactOnlyResi),
      order: rawFacts.length,
    });
  };

  pushEvent(ind.birth);
  for (const ev of ind.events) pushEvent(ev);
  for (const attr of ind.attributes) pushEvent(attr);
  pushEvent(ind.death);
  pushEvent(ind.burial);

  rawFacts.sort((a, b) => {
    // Undated events go after dated events (except BIRT which stays first if undated)
    if (a.days !== undefined && b.days !== undefined) {
      if (a.days !== b.days) return a.days - b.days;
      if (a.tieRank !== b.tieRank) return a.tieRank - b.tieRank;
      return a.order - b.order;
    }
    if (a.days !== undefined && b.days === undefined) {
      return b.tieRank === 0 ? 1 : -1;
    }
    if (a.days === undefined && b.days !== undefined) {
      return a.tieRank === 0 ? -1 : 1;
    }
    if (a.tieRank !== b.tieRank) return a.tieRank - b.tieRank;
    return a.order - b.order;
  });

  // Deduplicate identical facts while merging any source citations
  const facts: BiographyFact[] = [];
  const seenFactIndex = new Map<string, number>();
  for (const r of rawFacts) {
    const key = `${r.fact.label.toLowerCase()}||${normalizePlaceKey(r.fact.text)}`;
    const existingIdx = seenFactIndex.get(key);
    if (existingIdx !== undefined) {
      const existing = facts[existingIdx];
      for (const c of r.fact.citations) {
        if (!existing.citations.includes(c)) existing.citations.push(c);
      }
      continue;
    }
    seenFactIndex.set(key, facts.length);
    facts.push(r.fact);
  }

  // Spouse families
  const families: BiographyFamilyLink[] = [];
  for (const famId of ind.familyIdsAsSpouse) {
    const fam = model.families[famId];
    if (!fam) continue;
    const spouseId = fam.husbandId === ind.id ? fam.wifeId : fam.husbandId;
    const spouse = spouseId ? model.individuals[spouseId] : undefined;
    // Skip completely empty stray FAM records (no spouse, children, events, or sources)
    if (!spouse && fam.childrenIds.length === 0 && fam.events.length === 0 && fam.sources.length === 0) {
      continue;
    }
    const marr = fam.events.find((e) => e.tag === 'MARR');
    const relEvent = fam.events.find(
      (e) => e.tag === 'EVEN' && e.type?.trim().toUpperCase().startsWith('MYHERITAGE:REL_')
    );
    const status = resolveFamilyRelationshipStatus(fam);

    let relationshipLabel: string;
    if (marr) {
      relationshipLabel = locale.book.marriageUnion;
    } else if (relEvent?.type) {
      const mapped = locale.relLabels[relEvent.type.trim().toUpperCase()];
      relationshipLabel = mapped ?? locale.relLabels['MYHERITAGE:REL_OTHER'] ?? locale.book.marriageUnion;
    } else if (status === 'divorced') {
      relationshipLabel = locale.eventLabels.DIV ?? 'Divorced';
    } else if (status === 'separated') {
      relationshipLabel = locale.relLabels['MYHERITAGE:REL_SEPARATED'] ?? 'Separated';
    } else if (status === 'engaged') {
      relationshipLabel = locale.eventLabels.ENGA ?? 'Engaged';
    } else if (status === 'contract') {
      relationshipLabel = locale.eventLabels.MARC ?? 'Marriage contract';
    } else {
      relationshipLabel = locale.relLabels['MYHERITAGE:REL_OTHER'] ?? 'Relationship';
    }

    const marriageText = marr ? formatEventText(marr, locale) : undefined;
    const otherEvents = fam.events
      .filter((e) => {
        if (e.tag === 'MARR') return false;
        // Skip empty MYHERITAGE:REL_* event when already promoted to relationshipLabel
        if (e === relEvent) {
          const hasContent = Boolean(
            e.date || e.place || e.address || e.description || e.notes.length > 0
          );
          return hasContent;
        }
        return true;
      })
      .map((e) => {
        const { label, typeUsedAsLabel } = resolveEventLabel(e, locale);
        return {
          label,
          text: formatEventText(e, locale, !typeUsedAsLabel),
        };
      });
    const children = fam.childrenIds
      .map((cid) => model.individuals[cid])
      .filter(Boolean)
      .map((c) => ({
        id: c.id,
        name: getName(c, locale),
        birthYear: c.birth?.date?.year,
      }));

    families.push({
      relationshipLabel,
      ...(spouse ? { spouseName: getName(spouse, locale), spouseId: spouse.id } : {}),
      ...(marriageText ? { marriageText } : {}),
      otherEvents,
      children,
      citations: mapCitations([...fam.sources, ...fam.events.flatMap((e) => e.sources)], sourceNumberById),
    });
  }

  // Notes (inline + resolved top-level notes, stripped of embedded HTML/entities)
  const notes: string[] = [
    ...ind.inlineNotes.map(cleanNoteText),
    ...ind.noteIds
      .map((nid) => model.notes[nid]?.text)
      .filter((t): t is string => Boolean(t))
      .map(cleanNoteText),
  ].filter(Boolean);

  return {
    id: ind.id,
    displayName,
    alternateNames,
    ...(lifespan ? { lifespan } : {}),
    sex: ind.sex,
    isLiving: ind.isLiving,
    ...(portraitSrc ? { portraitSrc } : {}),
    ...(portraitCaption ? { portraitCaption } : {}),
    parents,
    facts,
    families,
    notes,
    citations: mapCitations(ind.sources, sourceNumberById),
  };
}
