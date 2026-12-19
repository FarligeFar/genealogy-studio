import { getLocale, LocaleCode, LocaleStrings } from '../i18n.js';
import { EventRecord, FamilyTreeModel, Individual, Source, SourceCitation } from '../types.js';

export type BookMode = 'ancestors' | 'descendants' | 'all';

export interface BookPersonEntry {
  individual: Individual;
  ahnentafel?: number;
  generation?: number;
  relationLabel?: string;
}

export interface BookChapter {
  id: string;
  title: string;
  subtitle?: string;
  entries: BookPersonEntry[];
}

export interface NumberedSource {
  number: number;
  id: string;
  source: Source;
}

export interface BookIndexEntry {
  name: string;
  individualId: string;
  years?: string;
  ref?: string;
}

export interface BookPlan {
  title: string;
  mode: BookMode;
  lang: LocaleCode;
  rootId?: string;
  sourceFile?: string;
  generatedAt: string;
  totalPeople: number;
  chapters: BookChapter[];
  sources: NumberedSource[];
  sourceNumberById: Map<string, number>;
  index: BookIndexEntry[];
}

export interface PlanOptions {
  mode?: BookMode;
  lang?: LocaleCode;
  rootId?: string;
  maxGenerations?: number;
  title?: string;
  sourceFile?: string;
}

function formatLocalTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getGenerationTitle(
  gen: number,
  mode: 'ancestors' | 'descendants',
  locale: LocaleStrings
): string {
  if (gen === 1) return locale.book.genStart;
  if (mode === 'ancestors') {
    if (gen === 2) return locale.book.genParents;
    if (gen === 3) return locale.book.genGrandparents;
    if (gen === 4) return locale.book.genGreatGrandparents;
    return locale.book.genGreatNGrandparents(gen - 2, gen);
  }
  if (gen === 2) return locale.book.genChildren;
  if (gen === 3) return locale.book.genGrandchildren;
  if (gen === 4) return locale.book.genGreatGrandchildren;
  return locale.book.genGreatNGrandchildren(gen - 2, gen);
}

function getDisplayName(ind: Individual, locale: LocaleStrings): string {
  const raw = ind.names[0]?.full?.trim();
  if (!raw) return locale.bio.unknown;
  return ind.isLiving && raw === 'Living' ? locale.bio.living : raw;
}

function getYearSpan(ind: Individual, locale: LocaleStrings): string | undefined {
  const b = ind.birth?.date?.year;
  const d = ind.death?.date?.year;
  if (b !== undefined && d !== undefined) return `${b}–${d}`;
  if (b !== undefined) return `${locale.date.bornPrefix} ${b}`;
  if (d !== undefined) return `${locale.date.diedPrefix} ${d}`;
  return undefined;
}

function formatPeopleCount(count: number, locale: LocaleStrings): string {
  return `${count} ${count === 1 ? locale.book.person : locale.book.people}`;
}

function collectCitationsFromEvent(ev?: EventRecord): SourceCitation[] {
  return ev ? ev.sources : [];
}

function planAncestors(
  model: FamilyTreeModel,
  rootId: string,
  maxGenerations: number,
  locale: LocaleStrings
): BookChapter[] {
  const root = model.individuals[rootId];
  if (!root) {
    throw new Error(`Root individual "${rootId}" not found in model.`);
  }

  const visited = new Set<string>([rootId]);
  const byGen = new Map<number, BookPersonEntry[]>();
  const queue: Array<{ id: string; gen: number; ahnentafel: number; branch: string }> = [
    { id: rootId, gen: 1, ahnentafel: 1, branch: '' },
  ];

  while (queue.length > 0) {
    const { id, gen, ahnentafel, branch } = queue.shift()!;
    const ind = model.individuals[id];
    if (!ind) continue;

    const list = byGen.get(gen) ?? [];
    list.push({
      individual: ind,
      ahnentafel,
      generation: gen,
      relationLabel: `#${ahnentafel}${branch}`,
    });
    byGen.set(gen, list);

    if (gen >= maxGenerations) continue;

    const fatherIds: string[] = [];
    const motherIds: string[] = [];
    for (const famId of ind.familyIdsAsChild) {
      const fam = model.families[famId];
      if (!fam) continue;
      if (fam.husbandId && model.individuals[fam.husbandId] && !fatherIds.includes(fam.husbandId)) {
        fatherIds.push(fam.husbandId);
      }
      if (fam.wifeId && model.individuals[fam.wifeId] && !motherIds.includes(fam.wifeId)) {
        motherIds.push(fam.wifeId);
      }
    }

    const enqueueParents = (parentIds: string[], nextNum: number) => {
      const needsSuffix = parentIds.length > 1;
      parentIds.forEach((pid, idx) => {
        if (visited.has(pid)) return;
        visited.add(pid);
        const suffix = needsSuffix ? String.fromCharCode(97 + idx) : '';
        queue.push({ id: pid, gen: gen + 1, ahnentafel: nextNum, branch: `${branch}${suffix}` });
      });
    };

    enqueueParents(fatherIds, ahnentafel * 2);
    enqueueParents(motherIds, ahnentafel * 2 + 1);
  }

  return [...byGen.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([gen, entries]) => {
      const standardCount = 2 ** (gen - 1);
      const hasBranchSuffix = entries.some((e) => /[a-z]$/.test(e.relationLabel ?? ''));
      const subtitle =
        hasBranchSuffix && entries.length > standardCount
          ? locale.book.pedigreeBranchNote(standardCount, entries.length)
          : formatPeopleCount(entries.length, locale);

      return {
        id: `chapter-gen-${gen}`,
        title: getGenerationTitle(gen, 'ancestors', locale),
        subtitle,
        entries: entries.sort((a, b) => {
          const numDiff = (a.ahnentafel ?? 0) - (b.ahnentafel ?? 0);
          if (numDiff !== 0) return numDiff;
          return (a.relationLabel ?? '').localeCompare(b.relationLabel ?? '');
        }),
      };
    });
}

function planDescendants(
  model: FamilyTreeModel,
  rootId: string,
  maxGenerations: number,
  locale: LocaleStrings
): BookChapter[] {
  const root = model.individuals[rootId];
  if (!root) {
    throw new Error(`Root individual "${rootId}" not found in model.`);
  }

  const visited = new Set<string>([rootId]);
  const byGen = new Map<number, BookPersonEntry[]>();
  const queue: Array<{ id: string; gen: number }> = [{ id: rootId, gen: 1 }];

  while (queue.length > 0) {
    const { id, gen } = queue.shift()!;
    const ind = model.individuals[id];
    if (!ind) continue;

    const list = byGen.get(gen) ?? [];
    list.push({ individual: ind, generation: gen });
    byGen.set(gen, list);

    if (gen >= maxGenerations) continue;

    for (const famId of ind.familyIdsAsSpouse) {
      const fam = model.families[famId];
      if (!fam) continue;
      for (const childId of fam.childrenIds) {
        if (model.individuals[childId] && !visited.has(childId)) {
          visited.add(childId);
          queue.push({ id: childId, gen: gen + 1 });
        }
      }
    }
  }

  return [...byGen.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([gen, entries]) => ({
      id: `chapter-gen-${gen}`,
      title: getGenerationTitle(gen, 'descendants', locale),
      subtitle: formatPeopleCount(entries.length, locale),
      entries,
    }));
}

function planAllBySurname(model: FamilyTreeModel, locale: LocaleStrings): BookChapter[] {
  const groups = new Map<string, BookPersonEntry[]>();

  for (const ind of Object.values(model.individuals)) {
    const primary = ind.names[0];
    let groupKey: string;
    if (ind.isLiving && primary?.full === 'Living') {
      groupKey = locale.book.livingIndividuals;
    } else if (primary?.surname?.trim()) {
      groupKey = primary.surname.trim();
    } else {
      groupKey = locale.book.unknownSurname;
    }

    const list = groups.get(groupKey) ?? [];
    list.push({ individual: ind });
    groups.set(groupKey, list);
  }

  const sortedKeys = [...groups.keys()].sort((a, b) => {
    const aSpecial = a === locale.book.livingIndividuals || a === locale.book.unknownSurname;
    const bSpecial = b === locale.book.livingIndividuals || b === locale.book.unknownSurname;
    if (aSpecial !== bSpecial) return aSpecial ? 1 : -1;
    return a.localeCompare(b, locale.collation);
  });

  return sortedKeys.map((surname, idx) => {
    const entries = groups.get(surname)!;
    entries.sort((a, b) => {
      const nameCmp = getDisplayName(a.individual, locale).localeCompare(
        getDisplayName(b.individual, locale),
        locale.collation
      );
      if (nameCmp !== 0) return nameCmp;
      return (a.individual.birth?.date?.year ?? 9999) - (b.individual.birth?.date?.year ?? 9999);
    });
    return {
      id: `chapter-surname-${idx + 1}`,
      title: surname,
      subtitle: formatPeopleCount(entries.length, locale),
      entries,
    };
  });
}

/**
 * Plan a printable family book (chapters, numbered sources, and alphabetical index)
 * from a validated FamilyTreeModel.
 */
export function planBook(model: FamilyTreeModel, options: PlanOptions = {}): BookPlan {
  const lang: LocaleCode = options.lang ?? 'en';
  const locale = getLocale(lang);
  const mode: BookMode = options.mode ?? (options.rootId ? 'ancestors' : 'all');
  const maxGenerations = options.maxGenerations ?? 12;

  if ((mode === 'ancestors' || mode === 'descendants') && !options.rootId) {
    throw new Error(`Book mode "${mode}" requires --root <individualId>.`);
  }

  let chapters: BookChapter[];
  if (mode === 'ancestors') {
    chapters = planAncestors(model, options.rootId!, maxGenerations, locale);
  } else if (mode === 'descendants') {
    chapters = planDescendants(model, options.rootId!, maxGenerations, locale);
  } else {
    chapters = planAllBySurname(model, locale);
  }

  // Number cited sources in order of appearance
  const sourceNumberById = new Map<string, number>();
  const sources: NumberedSource[] = [];

  const registerCitation = (cit: SourceCitation) => {
    if (!cit.sourceId || !model.sources[cit.sourceId]) return;
    if (!sourceNumberById.has(cit.sourceId)) {
      const num = sources.length + 1;
      sourceNumberById.set(cit.sourceId, num);
      sources.push({ number: num, id: cit.sourceId, source: model.sources[cit.sourceId] });
    }
  };

  let totalPeople = 0;
  const index: BookIndexEntry[] = [];

  for (const chapter of chapters) {
    for (const entry of chapter.entries) {
      totalPeople += 1;
      const ind = entry.individual;

      for (const n of ind.names) n.sources.forEach(registerCitation);
      ind.sources.forEach(registerCitation);
      collectCitationsFromEvent(ind.birth).forEach(registerCitation);
      collectCitationsFromEvent(ind.death).forEach(registerCitation);
      collectCitationsFromEvent(ind.burial).forEach(registerCitation);
      for (const ev of ind.events) ev.sources.forEach(registerCitation);
      for (const attr of ind.attributes) attr.sources.forEach(registerCitation);
      for (const famId of ind.familyIdsAsSpouse) {
        const fam = model.families[famId];
        if (!fam) continue;
        fam.sources.forEach(registerCitation);
        for (const ev of fam.events) ev.sources.forEach(registerCitation);
      }

      const rawName = ind.names[0]?.full || ind.xref;
      if (rawName !== 'Living') {
        index.push({
          name: getDisplayName(ind, locale),
          individualId: ind.id,
          years: getYearSpan(ind, locale),
          ref: entry.relationLabel ?? chapter.title,
        });
      }
    }
  }

  index.sort((a, b) => a.name.localeCompare(b.name, locale.collation));

  const rootName = options.rootId
    ? getDisplayName(model.individuals[options.rootId], locale)
    : undefined;
  const defaultTitle =
    mode === 'ancestors' && rootName
      ? locale.book.titleAncestors(rootName)
      : mode === 'descendants' && rootName
        ? locale.book.titleDescendants(rootName)
        : locale.book.titleAll;

  const sourceFile = options.sourceFile ?? model.meta.inputFile ?? model.meta.file;

  return {
    title: options.title ?? defaultTitle,
    mode,
    lang,
    ...(options.rootId ? { rootId: options.rootId } : {}),
    ...(sourceFile ? { sourceFile } : {}),
    generatedAt: formatLocalTimestamp(new Date()),
    totalPeople,
    chapters,
    sources,
    sourceNumberById,
    index,
  };
}
