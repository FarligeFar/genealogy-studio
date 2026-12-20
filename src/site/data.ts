/**
 * Transforms a validated Stage 1/4 FamilyTreeModel into a lean, localized,
 * client-ready payload with an inverted media index for the static website.
 */

import { basename, relative } from 'node:path';
import { buildPersonBiography, formatDateForBook } from '../book/biography.js';
import { getYearSpan } from '../charts/layout.js';
import { getLocale, LocaleCode } from '../i18n.js';
import { buildMediaOwnerIndex } from '../media/cache.js';
import {
  formatLocalTimestamp,
  getDisplayName,
  getPrimaryPortrait,
  isFamilyDivorced,
} from '../model-utils.js';
import { cleanNoteText } from '../text.js';
import { EventRecord, FamilyTreeModel, Individual } from '../types.js';

export type SiteMediaStatus = 'cached' | 'remote' | 'missing';

export interface SiteMediaItem {
  id: string;
  src?: string;
  status: SiteMediaStatus;
  isLocal: boolean;
  title?: string;
  album?: string;
  date?: string;
  place?: string;
  form?: string;
  fileSize?: number;
  isPrimary?: boolean;
  isCutout?: boolean;
  notes: string[];
  originalUrl?: string;
  taggedIndividuals: Array<{ id: string; name: string; eventTag?: string }>;
  taggedFamilies: Array<{ id: string; label: string; eventTag?: string }>;
  taggedSources: Array<{ id: string; label: string }>;
}

export interface SitePerson {
  id: string;
  name: string;
  surname: string;
  alternateNames: string[];
  sex: Individual['sex'];
  isLiving: boolean;
  birthYear?: number;
  deathYear?: number;
  lifespan: string;
  yearSpan: string;
  portraitMediaId?: string;
  portraitSrc?: string;
  parents: Array<{ role: string; id?: string; name: string }>;
  siblings: Array<{ id: string; name: string; yearSpan: string }>;
  facts: Array<{ label: string; text: string; citations: number[] }>;
  families: Array<{
    familyId: string;
    relationshipLabel: string;
    spouseId?: string;
    spouseName?: string;
    isDivorced: boolean;
    marriageText?: string;
    children: Array<{ id: string; name: string; birthYear?: number }>;
  }>;
  notes: string[];
  websites: string[];
  mediaIds: string[];
  citations: number[];
  searchText: string;
}

export type FamilyRelationshipStatus =
  | 'divorced'
  | 'separated'
  | 'married'
  | 'engaged'
  | 'partners'
  | 'contract'
  | 'unknown';

export interface SiteFamily {
  id: string;
  title: string;
  husbandId?: string;
  husbandName?: string;
  wifeId?: string;
  wifeName?: string;
  isDivorced: boolean;
  relationshipStatus: FamilyRelationshipStatus;
  children: Array<{ id: string; name: string; yearSpan: string }>;
  events: Array<{ label: string; text: string }>;
  notes: string[];
  mediaIds: string[];
  citations: number[];
}

export interface SiteSource {
  number: number;
  id: string;
  title: string;
  author?: string;
  publication?: string;
  repository?: string;
  text?: string;
  notes: string[];
  mediaIds: string[];
  referencedByPeople: Array<{ id: string; name: string }>;
  referencedByFamilies: Array<{ id: string; label: string }>;
}

export interface SiteChartEntry {
  type: 'pedigree' | 'fan' | 'descendants' | 'bowtie';
  label: string;
  file: string;
  title: string;
  width: number;
  height: number;
  peopleCount: number;
  generations: number;
}

export interface SiteChartSet {
  rootId: string;
  rootName: string;
  charts: SiteChartEntry[];
}

export interface SiteDataPayload {
  meta: {
    title: string;
    lang: LocaleCode;
    htmlLang: string;
    collation: string;
    theme: 'classic' | 'modern' | 'mono';
    privacyMode: 'full' | 'redact' | 'exclude';
    sourceFile: string;
    generatedAt: string;
    rootId?: string;
  };
  stats: {
    individuals: number;
    families: number;
    sources: number;
    media: number;
    cachedMedia: number;
    minYear?: number;
    maxYear?: number;
  };
  surnames: Array<{ surname: string; count: number }>;
  people: Record<string, SitePerson>;
  peopleOrder: string[];
  families: Record<string, SiteFamily>;
  familiesOrder: string[];
  sources: SiteSource[];
  media: Record<string, SiteMediaItem>;
  mediaOrder: string[];
  albums: string[];
  chartSets: SiteChartSet[];
  strings: Record<string, string>;
}

export interface BuildSiteDataOptions {
  lang: LocaleCode;
  title?: string;
  theme: 'classic' | 'modern' | 'mono';
  siteDir: string;
  copyMedia?: boolean;
  rootId?: string;
  sourceFile?: string;
  chartSets?: SiteChartSet[];
}

/**
 * Validate and normalize an external URL, allowing only `http:` and `https:`.
 * Returns `undefined` for unsafe schemes (e.g. `javascript:`, `data:`).
 */
export function sanitizeWebUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function toPosixPath(p: string): string {
  return p.replace(/\\/g, '/');
}

function resolveSiteMediaSrc(
  localFile: string | undefined,
  remoteFile: string | undefined,
  siteDir: string,
  copyMedia: boolean
): { src?: string; status: SiteMediaStatus; isLocal: boolean } {
  if (localFile) {
    const src = copyMedia
      ? `media/${basename(localFile)}`
      : toPosixPath(relative(siteDir, localFile));
    return { src, status: 'cached', isLocal: true };
  }
  const safeRemote = sanitizeWebUrl(remoteFile);
  if (safeRemote) {
    return { src: safeRemote, status: 'remote', isLocal: false };
  }
  return { status: 'missing', isLocal: false };
}

function collectWebsites(ind: Individual): string[] {
  const seen = new Set<string>();
  const addFromEvent = (ev?: EventRecord) => {
    if (!ev?.website) return;
    const safe = sanitizeWebUrl(ev.website);
    if (safe) seen.add(safe);
  };
  addFromEvent(ind.birth);
  addFromEvent(ind.death);
  addFromEvent(ind.burial);
  for (const ev of ind.events) addFromEvent(ev);
  for (const attr of ind.attributes) addFromEvent(attr);
  return [...seen];
}

function collectSiblings(
  ind: Individual,
  model: FamilyTreeModel,
  locale: ReturnType<typeof getLocale>
): Array<{ id: string; name: string; yearSpan: string }> {
  const seen = new Set<string>([ind.id]);
  const out: Array<{ id: string; name: string; yearSpan: string }> = [];
  for (const famId of ind.familyIdsAsChild) {
    const fam = model.families[famId];
    if (!fam) continue;
    for (const cid of fam.childrenIds) {
      if (seen.has(cid)) continue;
      const sib = model.individuals[cid];
      if (!sib) continue;
      seen.add(cid);
      out.push({
        id: sib.id,
        name: getDisplayName(sib, locale),
        yearSpan: getYearSpan(sib, locale),
      });
    }
  }
  return out;
}

function pickDefaultRootId(model: FamilyTreeModel, requested?: string): string | undefined {
  if (requested && model.individuals[requested]) return requested;
  const ids = Object.keys(model.individuals);
  return ids[0];
}

export function buildSiteData(
  model: FamilyTreeModel,
  opts: BuildSiteDataOptions
): SiteDataPayload {
  const locale = getLocale(opts.lang);
  const copyMedia = Boolean(opts.copyMedia);
  const ownerIndex = buildMediaOwnerIndex(model);

  // Number sources deterministically for citation chips
  const sortedSourceIds = Object.keys(model.sources).sort((a, b) => a.localeCompare(b));
  const sourceNumberById = new Map<string, number>();
  sortedSourceIds.forEach((sid, idx) => sourceNumberById.set(sid, idx + 1));

  // Build inverted media catalog with full preserved metadata
  const media: Record<string, SiteMediaItem> = {};
  const albumsSet = new Set<string>();
  let cachedMediaCount = 0;

  const getFamilyLabel = (famId: string): string => {
    const fam = model.families[famId];
    if (!fam) return famId;
    const h = fam.husbandId ? model.individuals[fam.husbandId] : undefined;
    const w = fam.wifeId ? model.individuals[fam.wifeId] : undefined;
    const parts = [
      h ? getDisplayName(h, locale) : undefined,
      w ? getDisplayName(w, locale) : undefined,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' & ') : famId;
  };

  for (const [mediaId, m] of Object.entries(model.media)) {
    const resolved = resolveSiteMediaSrc(m.localFile, m.file, opts.siteDir, copyMedia);
    if (resolved.isLocal) cachedMediaCount += 1;
    if (m.album) albumsSet.add(m.album);

    const owners = ownerIndex.get(mediaId) ?? [];
    const taggedIndividuals: SiteMediaItem['taggedIndividuals'] = [];
    const taggedFamilies: SiteMediaItem['taggedFamilies'] = [];
    const taggedSources: SiteMediaItem['taggedSources'] = [];

    for (const ref of owners) {
      if (ref.kind === 'individual') {
        const ind = model.individuals[ref.id];
        if (!ind) continue;
        taggedIndividuals.push({
          id: ind.id,
          name: getDisplayName(ind, locale),
          ...(ref.eventTag ? { eventTag: ref.eventTag } : {}),
        });
      } else if (ref.kind === 'family') {
        if (!model.families[ref.id]) continue;
        taggedFamilies.push({
          id: ref.id,
          label: getFamilyLabel(ref.id),
          ...(ref.eventTag ? { eventTag: ref.eventTag } : {}),
        });
      } else if (ref.kind === 'source') {
        const sour = model.sources[ref.id];
        if (!sour) continue;
        taggedSources.push({
          id: sour.id,
          label: sour.title ?? sour.id,
        });
      }
    }

    const formattedDate = formatDateForBook(m.date, locale);
    const cleanedNotes = (m.notes ?? []).map(cleanNoteText).filter(Boolean);
    const safeOrigUrl = sanitizeWebUrl(m.file);

    media[mediaId] = {
      id: mediaId,
      ...(resolved.src ? { src: resolved.src } : {}),
      status: resolved.status,
      isLocal: resolved.isLocal,
      ...(m.title ? { title: m.title } : {}),
      ...(m.album ? { album: m.album } : {}),
      ...(formattedDate ? { date: formattedDate } : {}),
      ...(m.place ? { place: m.place } : {}),
      ...(m.form ? { form: m.form } : {}),
      ...(m.fileSize !== undefined ? { fileSize: m.fileSize } : {}),
      ...(m.isPrimary ? { isPrimary: true } : {}),
      ...(m.isCutout ? { isCutout: true } : {}),
      notes: cleanedNotes,
      ...(safeOrigUrl ? { originalUrl: safeOrigUrl } : {}),
      taggedIndividuals,
      taggedFamilies,
      taggedSources,
    };
  }

  // Track source backlinks
  const sourcePeopleLinks = new Map<string, Map<string, string>>();
  const sourceFamilyLinks = new Map<string, Map<string, string>>();
  const addSourcePerson = (sid: string | undefined, ind: Individual) => {
    if (!sid || !model.sources[sid]) return;
    let map = sourcePeopleLinks.get(sid);
    if (!map) {
      map = new Map();
      sourcePeopleLinks.set(sid, map);
    }
    map.set(ind.id, getDisplayName(ind, locale));
  };
  const addSourceFamily = (sid: string | undefined, famId: string) => {
    if (!sid || !model.sources[sid]) return;
    let map = sourceFamilyLinks.get(sid);
    if (!map) {
      map = new Map();
      sourceFamilyLinks.set(sid, map);
    }
    map.set(famId, getFamilyLabel(famId));
  };

  // Build people records
  const people: Record<string, SitePerson> = {};
  const surnameCounts = new Map<string, number>();
  let minYear: number | undefined;
  let maxYear: number | undefined;

  const trackYear = (y?: number) => {
    if (y === undefined || !Number.isFinite(y)) return;
    if (minYear === undefined || y < minYear) minYear = y;
    if (maxYear === undefined || y > maxYear) maxYear = y;
  };

  for (const ind of Object.values(model.individuals)) {
    const bio = buildPersonBiography(ind, model, sourceNumberById, locale);
    const primary = ind.names[0];
    const surname = ind.isLiving && primary?.full === 'Living'
      ? locale.book.livingIndividuals
      : (primary?.surname?.trim() ||
         primary?.marriedName?.trim() ||
         primary?.formerName?.trim() ||
         locale.book.unknownSurname);

    surnameCounts.set(surname, (surnameCounts.get(surname) ?? 0) + 1);

    const birthYear = ind.birth?.date?.year;
    const deathYear = ind.death?.date?.year;
    trackYear(birthYear);
    trackYear(deathYear);

    // Collect every media ID linked to this person (direct + events/attributes)
    const indMediaSet = new Set<string>(ind.mediaIds.filter((mid) => Boolean(media[mid])));
    const collectEventMedia = (ev?: EventRecord) => {
      if (!ev) return;
      for (const mid of ev.mediaIds) {
        if (media[mid]) indMediaSet.add(mid);
      }
      for (const sc of ev.sources) addSourcePerson(sc.sourceId, ind);
    };
    for (const sc of ind.sources) addSourcePerson(sc.sourceId, ind);
    collectEventMedia(ind.birth);
    collectEventMedia(ind.death);
    collectEventMedia(ind.burial);
    for (const ev of ind.events) collectEventMedia(ev);
    for (const attr of ind.attributes) collectEventMedia(attr);

    const portrait = getPrimaryPortrait(ind, model);
    const portraitItem = portrait ? media[portrait.id] : undefined;

    const familyLinks: SitePerson['families'] = [];
    for (const famId of ind.familyIdsAsSpouse) {
      const fam = model.families[famId];
      if (!fam) continue;
      const spouseId = fam.husbandId === ind.id ? fam.wifeId : fam.husbandId;
      const spouse = spouseId ? model.individuals[spouseId] : undefined;
      const marr = fam.events.find((e) => e.tag === 'MARR');
      const relEvent = fam.events.find(
        (e) => e.tag === 'EVEN' && e.type?.trim().toUpperCase().startsWith('MYHERITAGE:REL_')
      );
      let relationshipLabel = locale.book.marriageUnion;
      if (!marr && relEvent?.type) {
        relationshipLabel =
          locale.relLabels[relEvent.type.trim().toUpperCase()] ??
          locale.relLabels['MYHERITAGE:REL_OTHER'] ??
          locale.book.marriageUnion;
      }
      familyLinks.push({
        familyId: fam.id,
        relationshipLabel,
        ...(spouse ? { spouseId: spouse.id, spouseName: getDisplayName(spouse, locale) } : {}),
        isDivorced: isFamilyDivorced(fam),
        ...(marr?.date ? { marriageText: formatDateForBook(marr.date, locale, 'point') } : {}),
        children: fam.childrenIds
          .map((cid) => model.individuals[cid])
          .filter((c): c is Individual => Boolean(c))
          .map((c) => ({
            id: c.id,
            name: getDisplayName(c, locale),
            ...(c.birth?.date?.year !== undefined ? { birthYear: c.birth.date.year } : {}),
          })),
      });
    }

    const websites = collectWebsites(ind);
    const searchParts = [
      bio.displayName,
      ...bio.alternateNames,
      surname,
      ...bio.facts.map((f) => `${f.label} ${f.text}`),
      ...bio.notes,
      ...websites,
    ];

    people[ind.id] = {
      id: ind.id,
      name: bio.displayName,
      surname,
      alternateNames: bio.alternateNames,
      sex: ind.sex,
      isLiving: ind.isLiving,
      ...(birthYear !== undefined ? { birthYear } : {}),
      ...(deathYear !== undefined ? { deathYear } : {}),
      lifespan: bio.lifespan ?? getYearSpan(ind, locale),
      yearSpan: getYearSpan(ind, locale),
      ...(portraitItem ? { portraitMediaId: portraitItem.id } : {}),
      ...(portraitItem?.src ? { portraitSrc: portraitItem.src } : {}),
      parents: bio.parents,
      siblings: collectSiblings(ind, model, locale),
      facts: bio.facts,
      families: familyLinks,
      notes: bio.notes,
      websites,
      mediaIds: [...indMediaSet],
      citations: bio.citations,
      searchText: searchParts.join(' ').toLowerCase(),
    };
  }

  const collator = new Intl.Collator(locale.collation, { sensitivity: 'base' });
  const peopleOrder = Object.values(people)
    .sort((a, b) => collator.compare(a.name, b.name))
    .map((p) => p.id);

  // Build families
  const families: Record<string, SiteFamily> = {};
  for (const fam of Object.values(model.families)) {
    const famMediaSet = new Set<string>(fam.mediaIds.filter((mid) => Boolean(media[mid])));
    const citationsSet = new Set<number>();
    const addCitations = (list: Array<{ sourceId?: string }>) => {
      for (const sc of list) {
        addSourceFamily(sc.sourceId, fam.id);
        if (sc.sourceId && sourceNumberById.has(sc.sourceId)) {
          citationsSet.add(sourceNumberById.get(sc.sourceId)!);
        }
      }
    };
    addCitations(fam.sources);

    const events: SiteFamily['events'] = [];
    for (const ev of fam.events) {
      for (const mid of ev.mediaIds) {
        if (media[mid]) famMediaSet.add(mid);
      }
      addCitations(ev.sources);
      const label =
        locale.eventLabels[ev.tag.toUpperCase()] ??
        (ev.type ? (locale.relLabels[ev.type.toUpperCase()] ?? ev.type) : ev.tag);
      const textParts = [
        ev.date ? formatDateForBook(ev.date, locale, 'point') : undefined,
        ev.place,
        ev.description,
      ].filter(Boolean);
      events.push({
        label,
        text: textParts.join(' — ') || locale.date.dateUnknown,
      });
    }

    const husband = fam.husbandId ? model.individuals[fam.husbandId] : undefined;
    const wife = fam.wifeId ? model.individuals[fam.wifeId] : undefined;
    const notes = [
      ...fam.inlineNotes.map(cleanNoteText),
      ...fam.noteIds
        .map((nid) => model.notes[nid]?.text)
        .filter((t): t is string => Boolean(t))
        .map(cleanNoteText),
    ].filter(Boolean);

    const hasEvent = (pred: (ev: EventRecord) => boolean) => fam.events.some(pred);
    let relationshipStatus: FamilyRelationshipStatus = 'unknown';
    if (
      hasEvent((e) => {
        const tag = e.tag.toUpperCase();
        const type = e.type?.trim().toUpperCase() ?? '';
        return tag === 'DIV' || type === 'DIV' || type === 'MYHERITAGE:REL_DIVORCED';
      })
    ) {
      relationshipStatus = 'divorced';
    } else if (
      hasEvent((e) => {
        const type = e.type?.trim().toUpperCase() ?? '';
        return type === 'MYHERITAGE:REL_SEPARATED' || type === 'SEPARATION';
      })
    ) {
      relationshipStatus = 'separated';
    } else if (hasEvent((e) => e.tag.toUpperCase() === 'MARR')) {
      relationshipStatus = 'married';
    } else if (
      hasEvent((e) => {
        const tag = e.tag.toUpperCase();
        const type = e.type?.trim().toUpperCase() ?? '';
        return tag === 'ENGA' || type === 'MYHERITAGE:REL_ENGAGED' || type === 'TROLOVELSE';
      })
    ) {
      relationshipStatus = 'engaged';
    } else if (
      hasEvent((e) => (e.type?.trim().toUpperCase() ?? '') === 'MYHERITAGE:REL_PARTNERS')
    ) {
      relationshipStatus = 'partners';
    } else if (hasEvent((e) => e.tag.toUpperCase() === 'MARC')) {
      relationshipStatus = 'contract';
    }

    families[fam.id] = {
      id: fam.id,
      title: getFamilyLabel(fam.id),
      ...(husband ? { husbandId: husband.id, husbandName: getDisplayName(husband, locale) } : {}),
      ...(wife ? { wifeId: wife.id, wifeName: getDisplayName(wife, locale) } : {}),
      isDivorced: isFamilyDivorced(fam) || relationshipStatus === 'separated',
      relationshipStatus,
      children: fam.childrenIds
        .map((cid) => model.individuals[cid])
        .filter((c): c is Individual => Boolean(c))
        .map((c) => ({
          id: c.id,
          name: getDisplayName(c, locale),
          yearSpan: getYearSpan(c, locale),
        })),
      events,
      notes,
      mediaIds: [...famMediaSet],
      citations: [...citationsSet].sort((a, b) => a - b),
    };
  }

  const familiesOrder = Object.values(families)
    .sort((a, b) => collator.compare(a.title, b.title))
    .map((f) => f.id);

  // Build sources
  const sources: SiteSource[] = sortedSourceIds.map((sid) => {
    const s = model.sources[sid];
    const num = sourceNumberById.get(sid)!;
    const notes = [
      ...s.inlineNotes.map(cleanNoteText),
      ...s.noteIds
        .map((nid) => model.notes[nid]?.text)
        .filter((t): t is string => Boolean(t))
        .map(cleanNoteText),
    ].filter(Boolean);
    return {
      number: num,
      id: sid,
      title: s.title ?? sid,
      ...(s.author ? { author: s.author } : {}),
      ...(s.publication ? { publication: s.publication } : {}),
      ...(s.repository ? { repository: s.repository } : {}),
      ...(s.text ? { text: cleanNoteText(s.text) } : {}),
      notes,
      mediaIds: s.mediaIds.filter((mid) => Boolean(media[mid])),
      referencedByPeople: [...(sourcePeopleLinks.get(sid)?.entries() ?? [])].map(([id, name]) => ({
        id,
        name,
      })),
      referencedByFamilies: [...(sourceFamilyLinks.get(sid)?.entries() ?? [])].map(
        ([id, label]) => ({ id, label })
      ),
    };
  });

  const mediaOrder = Object.keys(media).sort((a, b) => {
    const ma = media[a];
    const mb = media[b];
    const la = ma.title ?? ma.album ?? a;
    const lb = mb.title ?? mb.album ?? b;
    return collator.compare(la, lb);
  });

  const surnames = [...surnameCounts.entries()]
    .map(([surname, count]) => ({ surname, count }))
    .sort((a, b) => b.count - a.count || collator.compare(a.surname, b.surname));

  const rootId = pickDefaultRootId(model, opts.rootId);

  const flatStrings: Record<string, string> = {};
  for (const [k, v] of Object.entries(locale.site)) {
    if (typeof v === 'string') flatStrings[k] = v;
  }
  flatStrings.livingLabel = locale.bio.living;
  flatStrings.unknownLabel = locale.bio.unknown;
  flatStrings.privacyValue = locale.book.privacyModes[model.meta.privacyMode];
  flatStrings.chartPedigree = locale.chart.chartTypes.pedigree;
  flatStrings.chartFan = locale.chart.chartTypes.fan;
  flatStrings.chartDescendants = locale.chart.chartTypes.descendants;
  flatStrings.chartBowtie = locale.chart.chartTypes.bowtie;
  flatStrings.legendUnion = locale.chart.legendUnion;
  flatStrings.legendDivorced = locale.chart.legendDivorced;

  return {
    meta: {
      title: opts.title ?? locale.site.siteTitle,
      lang: opts.lang,
      htmlLang: locale.htmlLang,
      collation: locale.collation,
      theme: opts.theme,
      privacyMode: model.meta.privacyMode,
      sourceFile: opts.sourceFile ?? model.meta.inputFile ?? model.meta.file ?? 'model.json',
      generatedAt: formatLocalTimestamp(),
      ...(rootId ? { rootId } : {}),
    },
    stats: {
      individuals: Object.keys(people).length,
      families: Object.keys(families).length,
      sources: sources.length,
      media: Object.keys(media).length,
      cachedMedia: cachedMediaCount,
      ...(minYear !== undefined ? { minYear } : {}),
      ...(maxYear !== undefined ? { maxYear } : {}),
    },
    surnames,
    people,
    peopleOrder,
    families,
    familiesOrder,
    sources,
    media,
    mediaOrder,
    albums: [...albumsSet].sort((a, b) => collator.compare(a, b)),
    chartSets: opts.chartSets ?? [],
    strings: flatStrings,
  };
}
