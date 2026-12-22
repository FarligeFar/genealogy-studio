/**
 * Stage 5 Slide Deck & Branch Story Planner.
 * Builds a structured, localized, privacy-safe SlideDeck from a validated FamilyTreeModel.
 */

import { buildPersonBiography, formatDateForBook } from '../book/biography.js';
import { renderBowtieChart } from '../charts/bowtie.js';
import { renderDescendantsChart } from '../charts/descendants.js';
import { renderFanChart } from '../charts/fan.js';
import {
  buildAncestorTree,
  buildBowtieData,
  ChartThemeName,
  ChartType,
  flattenAncestorTree,
  getYearSpan,
  resolveDefaultRootId,
} from '../charts/layout.js';
import { renderPedigreeChart } from '../charts/pedigree.js';
import { getLocale, LocaleCode, LocaleStrings } from '../i18n.js';
import { buildMediaOwnerIndex } from '../media/cache.js';
import {
  FamilyRelationshipStatus,
  formatLocalTimestamp,
  getDisplayName,
  getEffectiveSurname,
  getPrimaryPortrait,
  isFamilyDivorced,
  resolveFamilyRelationshipStatus,
} from '../model-utils.js';
import { cleanNoteText, decodeFormUrl, normalizePlaceKey } from '../text.js';
import { Family, FamilyTreeModel, Individual, MediaObject } from '../types.js';

export type SlideDeckMode = 'branch' | 'couple' | 'highlights';

export interface SlideDeckOptions {
  mode?: SlideDeckMode;
  rootId?: string;
  familyId?: string;
  generations?: number;
  maxPhotos?: number;
  maxStories?: number;
  lang?: LocaleCode;
  theme?: ChartThemeName;
  chartType?: ChartType;
  title?: string;
  includePhotos?: boolean;
  sourceFile?: string;
  generatedAt?: Date;
}

export interface SlidePhotoItem {
  id: string;
  src: string;
  isLocal: boolean;
  title?: string;
  caption?: string;
  date?: string;
  place?: string;
  tagged: Array<{ name: string; role?: string }>;
}

export interface SlidePersonCard {
  id: string;
  name: string;
  lifespan: string;
  ahnentafel?: number;
  portraitSrc?: string;
  facts: Array<{ label: string; text: string }>;
  noteExcerpt?: string;
  parentsLabel?: string;
  partnersLabel?: string;
  childrenCount?: number;
  websites: string[];
}

export type SlideContent =
  | {
      kind: 'title';
      eyebrow: string;
      title: string;
      subtitle: string;
      portraits: Array<{ src: string; alt: string }>;
      badges: string[];
    }
  | {
      kind: 'stats';
      eyebrow: string;
      title: string;
      stats: Array<{ label: string; value: string }>;
      topSurnames: Array<{ surname: string; count: number }>;
    }
  | {
      kind: 'chart';
      eyebrow: string;
      title: string;
      subtitle?: string;
      svg: string;
      chartType: ChartType;
    }
  | {
      kind: 'generation';
      eyebrow: string;
      title: string;
      cards: SlidePersonCard[];
    }
  | {
      kind: 'person';
      eyebrow: string;
      title: string;
      person: SlidePersonCard;
      score?: number;
      scoreLegend?: string;
    }
  | {
      kind: 'timeline';
      eyebrow: string;
      title: string;
      statusBadge?: string;
      isDivorced: boolean;
      partners?: SlidePersonCard[];
      events: Array<{ label: string; text: string }>;
      children: Array<{ id: string; name: string; yearSpan: string }>;
    }
  | {
      kind: 'gallery';
      eyebrow: string;
      title: string;
      subtitle?: string;
      photos: SlidePhotoItem[];
    }
  | {
      kind: 'sources';
      eyebrow: string;
      title: string;
      sources: Array<{ number: number; text: string }>;
    }
  | {
      kind: 'colophon';
      eyebrow: string;
      title: string;
      rows: Array<{ label: string; value: string }>;
      footerNote: string;
    };

export interface SlideDeck {
  title: string;
  mode: SlideDeckMode;
  lang: LocaleCode;
  theme: ChartThemeName;
  privacyMode: FamilyTreeModel['meta']['privacyMode'];
  sourceFile: string;
  generatedAt: string;
  slides: SlideContent[];
}

const PHOTOS_PER_SLIDE = 4;
const CARDS_PER_GENERATION_SLIDE = 4;
const DEFAULT_MAX_PHOTOS = 12;
const DEFAULT_MAX_STORIES = 6;

/** Return a safe http/https URL string or undefined for disallowed schemes. */
export function sanitizeHttpUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const decoded = decodeFormUrl(raw.trim());
  try {
    const parsed = new URL(decoded);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

/** Return true when a media object is flagged as a MyHeritage profile cutout duplicate. */
export function isCutoutMedia(media: MediaObject): boolean {
  if (media.isCutout) return true;
  const vals = media.customFields?._CUTOUT;
  return Boolean(vals && vals.some((v) => v.trim().toUpperCase() === 'Y'));
}

function isImageMedia(media: MediaObject): boolean {
  const src = media.localFile ?? media.file;
  if (!src) return false;
  const form = media.form?.toLowerCase().trim() ?? '';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'avif'].includes(form)) {
    return true;
  }
  if (form.startsWith('image/')) return true;
  if (/\.(jpe?g|png|webp|gif|svg|bmp|avif)(\?|#|$)/i.test(src)) return true;
  if (!form && /^https?:\/\//i.test(src)) return true;
  return false;
}

function isRedactedLiving(ind: Individual): boolean {
  return ind.isLiving && ind.names[0]?.full?.trim() === 'Living';
}

function relationshipLabel(status: FamilyRelationshipStatus, locale: LocaleStrings): string {
  switch (status) {
    case 'divorced':
      return locale.site.relStatusDivorced;
    case 'separated':
      return locale.site.relStatusSeparated;
    case 'married':
      return locale.site.relStatusMarried;
    case 'engaged':
      return locale.site.relStatusEngaged;
    case 'partners':
      return locale.site.relStatusPartners;
    case 'contract':
      return locale.site.relStatusContract;
    default:
      return locale.relLabels['MYHERITAGE:REL_OTHER'] ?? 'Relationship';
  }
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars - 1).trimEnd()}…`;
}

function collectSafeWebsites(ind: Individual): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const candidates = [
    ...(ind.birth?.website ? [ind.birth.website] : []),
    ...(ind.death?.website ? [ind.death.website] : []),
    ...ind.events.map((e) => e.website).filter((u): u is string => Boolean(u)),
    ...ind.attributes.map((a) => a.website).filter((u): u is string => Boolean(u)),
    ...(ind.customFields?.WWW ?? []),
  ];
  for (const raw of candidates) {
    const safe = sanitizeHttpUrl(raw);
    if (safe && !seen.has(safe)) {
      seen.add(safe);
      urls.push(safe);
    }
  }
  return urls.slice(0, 3);
}

function buildPersonCard(
  ind: Individual,
  model: FamilyTreeModel,
  locale: LocaleStrings,
  sourceNumberById: Map<string, number>,
  includePhotos: boolean,
  ahnentafel?: number,
  compact = false
): SlidePersonCard {
  const name = getDisplayName(ind, locale);
  const redacted = isRedactedLiving(ind);
  const lifespan = redacted ? locale.date.living : getYearSpan(ind, locale);

  if (redacted) {
    return {
      id: ind.id,
      name,
      lifespan,
      ...(ahnentafel !== undefined ? { ahnentafel } : {}),
      facts: [],
      websites: [],
    };
  }

  const bio = buildPersonBiography(ind, model, sourceNumberById, locale);
  const portrait = includePhotos ? getPrimaryPortrait(ind, model) : undefined;
  const noteExcerpt = bio.notes[0] ? truncateText(bio.notes[0], 320) : undefined;

  const parentsSummary = bio.parents
    .filter((p) => p.name && p.name !== locale.bio.unknown)
    .map((p) => p.name)
    .join(' & ');

  const partnersSummary = bio.families
    .map((f) => f.spouseName)
    .filter((n): n is string => Boolean(n && n !== locale.bio.unknown))
    .join(', ');

  const childrenCount = bio.families.reduce((sum, f) => sum + f.children.length, 0);

  const factLimit = compact ? 4 : 6;
  const factTextMax = compact ? 95 : 220;

  return {
    id: ind.id,
    name,
    lifespan,
    ...(ahnentafel !== undefined ? { ahnentafel } : {}),
    ...(portrait ? { portraitSrc: portrait.src } : {}),
    facts: bio.facts.slice(0, factLimit).map((f) => ({
      label: f.label,
      text: truncateText(f.text, factTextMax),
    })),
    ...(noteExcerpt ? { noteExcerpt } : {}),
    ...(parentsSummary ? { parentsLabel: truncateText(parentsSummary, compact ? 80 : 180) } : {}),
    ...(partnersSummary ? { partnersLabel: truncateText(partnersSummary, compact ? 80 : 180) } : {}),
    ...(childrenCount > 0 ? { childrenCount } : {}),
    websites: collectSafeWebsites(ind),
  };
}

function ancestorRoleLabel(gen: number, sex: Individual['sex'], locale: LocaleStrings): string {
  if (gen <= 1) return locale.slides.roleRoot;
  if (gen === 2) return sex === 'F' ? locale.slides.roleMother : locale.slides.roleFather;
  if (gen === 3) return locale.slides.roleGrandparent;
  if (gen === 4) return locale.slides.roleGreatGrandparent;
  return locale.slides.roleGreatNGrandparent(gen - 4);
}

function canonicalPhotoKey(media: MediaObject): string {
  if (media.photoRin?.trim()) return `rin:${media.photoRin.trim()}`;
  if (media.localFile?.trim()) return `local:${media.localFile.trim()}`;
  if (media.file?.trim()) return `file:${media.file.trim()}`;
  return `id:${media.id}`;
}

/**
 * Collect deduplicated gallery photos from media IDs.
 * Prefers `localFile ?? file`, excludes MyHeritage `_CUTOUT Y` duplicates,
 * deduplicates across inline `OBJE` clones sharing the same `photoRin`/`file`,
 * and resolves every tagged person + their relationship to the focal person/couple.
 */
function collectGalleryPhotos(
  mediaIds: Iterable<string>,
  model: FamilyTreeModel,
  locale: LocaleStrings,
  maxPhotos: number,
  roleByPersonId: Map<string, string>
): SlidePhotoItem[] {
  const ownerIndex = buildMediaOwnerIndex(model);

  // Merge all tagged individuals sharing the same canonical photo (e.g., MyHeritage
  // emits one inline OBJE per tagged person pointing at the same file / _PHOTO_RIN).
  const peopleByPhotoKey = new Map<string, Set<string>>();
  for (const [mid, m] of Object.entries(model.media)) {
    if (!m || isCutoutMedia(m)) continue;
    const key = canonicalPhotoKey(m);
    const refs = ownerIndex.get(mid) ?? [];
    for (const ref of refs) {
      if (ref.kind !== 'individual') continue;
      let set = peopleByPhotoKey.get(key);
      if (!set) {
        set = new Set();
        peopleByPhotoKey.set(key, set);
      }
      set.add(ref.id);
    }
  }

  const seenKeys = new Set<string>();
  const items: SlidePhotoItem[] = [];

  for (const id of mediaIds) {
    if (items.length >= maxPhotos) break;

    const media = model.media[id];
    if (!media) continue;
    if (isCutoutMedia(media)) continue;
    if (!isImageMedia(media)) continue;

    const key = canonicalPhotoKey(media);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const src = media.localFile ?? media.file;
    if (!src) continue;
    if (!media.localFile && /^https?:\/\//i.test(src) && !sanitizeHttpUrl(src)) continue;

    const dateStr = formatDateForBook(media.date, locale);
    const captionNote = media.notes.map(cleanNoteText).filter(Boolean)[0];

    const personIds = peopleByPhotoKey.get(key) ?? new Set<string>();
    const tagged: Array<{ name: string; role?: string }> = [];
    for (const pid of personIds) {
      const ind = model.individuals[pid];
      if (!ind || isRedactedLiving(ind)) continue;
      const role = roleByPersonId.get(pid);
      tagged.push({
        name: getDisplayName(ind, locale),
        ...(role ? { role } : {}),
      });
    }
    // Show focal/relationship-tagged people first, then other tagged people alphabetically
    tagged.sort((a, b) => {
      if (a.role && !b.role) return -1;
      if (!a.role && b.role) return 1;
      return a.name.localeCompare(b.name, locale.collation);
    });

    items.push({
      id: media.id,
      src,
      isLocal: Boolean(media.localFile),
      ...(media.title ? { title: media.title } : {}),
      ...(captionNote ? { caption: truncateText(captionNote, 110) } : {}),
      ...(dateStr ? { date: dateStr } : {}),
      ...(media.place ? { place: media.place } : {}),
      tagged: tagged.slice(0, 6),
    });
  }

  return items;
}

function appendGallerySlides(
  slides: SlideContent[],
  photos: SlidePhotoItem[],
  locale: LocaleStrings
): void {
  for (let i = 0; i < photos.length; i += PHOTOS_PER_SLIDE) {
    const chunk = photos.slice(i, i + PHOTOS_PER_SLIDE);
    slides.push({
      kind: 'gallery',
      eyebrow: locale.slides.eyebrowGallery,
      title: locale.slides.galleryTitle,
      subtitle: locale.slides.gallerySubtitle(photos.length),
      photos: chunk,
    });
  }
}

function buildSharedCoupleTimeline(
  family: Family,
  left: Individual | undefined,
  right: Individual | undefined,
  model: FamilyTreeModel,
  locale: LocaleStrings,
  divorced: boolean,
  referenceYear: number
): Array<{ label: string; text: string }> {
  type TimedEvent = { sortYear: number; order: number; label: string; text: string };
  const items: TimedEvent[] = [];
  let order = 0;

  const pushItem = (year: number | undefined, label: string, text: string) => {
    items.push({
      sortYear: year ?? Number.MAX_SAFE_INTEGER,
      order: order++,
      label,
      text: text || locale.date.dateUnknown,
    });
  };

  // 1. Direct FAM events (MARR, ENGA, MARC, DIV, custom EVEN, etc.)
  for (const ev of family.events) {
    const label =
      (ev.type && locale.relLabels[ev.type.trim().toUpperCase()]) ??
      locale.eventLabels[ev.tag.toUpperCase()] ??
      ev.tag;
    const parts = [
      formatDateForBook(ev.date, locale),
      ev.place,
      ev.description ? cleanNoteText(ev.description) : undefined,
    ].filter(Boolean);
    pushItem(ev.date?.year, label, parts.join(' — '));
  }

  // 2. Shared residences/censuses & shared moves (same year + normalized place)
  if (left && right && !isRedactedLiving(left) && !isRedactedLiving(right)) {
    const collectByKey = (ind: Individual, tags: Set<string>) => {
      const map = new Map<string, { year: number; place: string }>();
      for (const ev of [...ind.events, ...ind.attributes]) {
        const tag = ev.tag.toUpperCase();
        const type = ev.type?.trim().toUpperCase() ?? '';
        const matches = tags.has(tag) || (tag === 'EVEN' && tags.has(type));
        if (!matches) continue;
        const year = ev.date?.year;
        const place = ev.place?.trim();
        if (year === undefined || !place) continue;
        const key = `${year}|${normalizePlaceKey(place)}`;
        if (!map.has(key)) map.set(key, { year, place });
      }
      return map;
    };

    const resiTags = new Set(['RESI', 'CENS', 'FOLKETÆLLING', 'BOPÆL', 'BOSIDDENDE', 'BOR']);
    const moveTags = new Set(['EMIG', 'IMMI', 'MOVE', 'FLYTNING']);

    const leftResi = collectByKey(left, resiTags);
    const rightResi = collectByKey(right, resiTags);
    for (const [key, val] of leftResi) {
      if (rightResi.has(key)) {
        pushItem(val.year, locale.slides.timelineSharedResidence, `${val.year} — ${val.place}`);
      }
    }

    const leftMove = collectByKey(left, moveTags);
    const rightMove = collectByKey(right, moveTags);
    for (const [key, val] of leftMove) {
      if (rightMove.has(key)) {
        pushItem(val.year, locale.slides.timelineSharedMove, `${val.year} — ${val.place}`);
      }
    }
  }

  // 3. Children's births as timeline milestones (respecting privacy)
  for (const cid of family.childrenIds) {
    const child = model.individuals[cid];
    if (!child || isRedactedLiving(child)) continue;
    const birthYear = child.birth?.date?.year;
    if (birthYear === undefined) continue;
    const birthText = [formatDateForBook(child.birth?.date, locale), child.birth?.place]
      .filter(Boolean)
      .join(' — ');
    pushItem(birthYear, locale.slides.timelineChildBorn(getDisplayName(child, locale)), birthText);
  }

  // 4. Marriage anniversaries (25th Silver, 50th Gold) when applicable
  const marrEvent = family.events.find((e) => e.tag.toUpperCase() === 'MARR');
  const marrYear = marrEvent?.date?.year;
  const divEvent = family.events.find((e) => e.tag.toUpperCase() === 'DIV');
  const divYear = divEvent?.date?.year;
  const leftDeathYear = left && !isRedactedLiving(left) ? left.death?.date?.year : undefined;
  const rightDeathYear = right && !isRedactedLiving(right) ? right.death?.date?.year : undefined;
  const unionEndYear = Math.min(
    ...[divYear, leftDeathYear, rightDeathYear].filter((y): y is number => y !== undefined)
  );

  if (marrYear !== undefined) {
    for (const [years, label] of [
      [25, locale.slides.timelineSilverWedding],
      [50, locale.slides.timelineGoldenWedding],
    ] as const) {
      const targetYear = marrYear + years;
      if (targetYear > referenceYear) continue;
      if (Number.isFinite(unionEndYear) && targetYear > unionEndYear) continue;
      if (divorced && divYear === undefined) continue;
      pushItem(targetYear, label, String(targetYear));
    }
  }

  // 5. Partner deaths marking the end of the union
  for (const partner of [left, right]) {
    if (!partner || isRedactedLiving(partner)) continue;
    const deathYear = partner.death?.date?.year;
    if (deathYear === undefined) continue;
    const text = [formatDateForBook(partner.death?.date, locale), partner.death?.place]
      .filter(Boolean)
      .join(' — ');
    pushItem(deathYear, locale.slides.timelinePartnerDied(getDisplayName(partner, locale)), text);
  }

  items.sort((a, b) => a.sortYear - b.sortYear || a.order - b.order);
  return items.slice(0, 10).map(({ label, text }) => ({ label, text }));
}

function buildSourcesSlide(
  model: FamilyTreeModel,
  sourceNumberById: Map<string, number>,
  locale: LocaleStrings
): SlideContent {
  const entries = [...sourceNumberById.entries()]
    .sort((a, b) => a[1] - b[1])
    .slice(0, 18)
    .map(([id, number]) => {
      const src = model.sources[id];
      const parts = [src?.title, src?.author, src?.publication, src?.repository].filter(Boolean);
      const text = parts.length > 0 ? parts.join(' — ') : id;
      return { number, text: truncateText(cleanNoteText(text), 180) };
    });

  return {
    kind: 'sources',
    eyebrow: locale.slides.eyebrowSources,
    title: locale.slides.sourcesTitle,
    sources: entries,
  };
}

function stripEmbeddedSvgHeader(svg: string): string {
  // Remove standalone poster title/subtitle/top-divider that duplicate the slide header
  const stripped = svg
    .replace(/<text[^>]*class="chart-title"[^>]*>[\s\S]*?<\/text>\s*/g, '')
    .replace(/<text[^>]*class="chart-subtitle"[^>]*>[\s\S]*?<\/text>\s*/g, '')
    .replace(/<line x1="40" y1="74"[^>]*\/>\s*/g, '');

  // Trim the top 78px header strip from viewBox so the chart fills the slide larger
  return stripped.replace(
    /viewBox="0 0 (\d+) (\d+)"/,
    (_, w: string, h: string) => {
      const numH = Number.parseInt(h, 10);
      const cropTop = Math.min(78, Math.max(0, numH - 200));
      return `viewBox="0 ${cropTop} ${w} ${numH - cropTop}"`;
    }
  );
}

function renderEmbeddedChart(
  model: FamilyTreeModel,
  chartType: ChartType,
  opts: {
    lang: LocaleCode;
    theme: ChartThemeName;
    rootId?: string;
    familyId?: string;
    generations: number;
    includePhotos: boolean;
    sourceFile: string;
  }
): { svg: string; title: string; subtitle: string } {
  const chartOpts = {
    type: chartType,
    lang: opts.lang,
    theme: opts.theme,
    page: 'auto' as const,
    maxGenerations: opts.generations,
    includePhotos: opts.includePhotos,
    sourceFile: opts.sourceFile,
    ...(opts.rootId ? { rootId: opts.rootId } : {}),
    ...(opts.familyId ? { familyId: opts.familyId } : {}),
  };

  let res;
  switch (chartType) {
    case 'fan':
      res = renderFanChart(model, chartOpts);
      break;
    case 'bowtie':
      res = renderBowtieChart(model, chartOpts);
      break;
    case 'descendants':
      res = renderDescendantsChart(model, chartOpts);
      break;
    default:
      res = renderPedigreeChart(model, chartOpts);
      break;
  }

  return {
    svg: stripEmbeddedSvgHeader(res.svg),
    title: res.title,
    subtitle: `${getLocale(opts.lang).chart.subtitleGenerations(res.generations)} · ${getLocale(opts.lang).chart.peopleCount(res.peopleCount)}`,
  };
}

function computeYearSpan(model: FamilyTreeModel): string {
  let minYear = Infinity;
  let maxYear = -Infinity;
  for (const ind of Object.values(model.individuals)) {
    if (isRedactedLiving(ind)) continue;
    for (const y of [ind.birth?.date?.year, ind.death?.date?.year]) {
      if (y !== undefined && Number.isFinite(y)) {
        if (y < minYear) minYear = y;
        if (y > maxYear) maxYear = y;
      }
    }
  }
  if (!Number.isFinite(minYear)) return '—';
  return minYear === maxYear ? String(minYear) : `${minYear}–${maxYear}`;
}

function computeTopSurnames(
  model: FamilyTreeModel,
  locale: LocaleStrings
): Array<{ surname: string; count: number }> {
  const counts = new Map<string, number>();
  for (const ind of Object.values(model.individuals)) {
    if (isRedactedLiving(ind)) continue;
    const surname = getEffectiveSurname(ind, locale);
    if (surname === locale.book.unknownSurname || surname === locale.book.livingIndividuals) {
      continue;
    }
    counts.set(surname, (counts.get(surname) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], locale.collation))
    .slice(0, 8)
    .map(([surname, count]) => ({ surname, count }));
}

function scoreIndividualForHighlight(ind: Individual, model: FamilyTreeModel): number {
  if (isRedactedLiving(ind)) return -1;
  let score = 0;
  if (ind.birth?.date) score += 2;
  if (ind.death?.date) score += 2;

  const uniqueChildren = new Set<string>();
  for (const fid of ind.familyIdsAsSpouse) {
    const fam = model.families[fid];
    if (!fam) continue;
    for (const cid of fam.childrenIds) uniqueChildren.add(cid);
  }
  score += uniqueChildren.size;

  score += Math.min(ind.events.length, 5);
  score += Math.min(ind.attributes.length, 3);
  score += ind.inlineNotes.length * 3 + ind.noteIds.length * 3;
  score += ind.mediaIds.length > 0 ? 4 : 0;
  return score;
}

function resolveCoupleFamily(model: FamilyTreeModel, familyId?: string, rootId?: string): Family {
  if (familyId) {
    const fam = model.families[familyId];
    if (!fam) {
      throw new Error(`Family "${familyId}" not found in model.`);
    }
    return fam;
  }
  if (rootId) {
    const ind = model.individuals[rootId];
    if (ind) {
      for (const fid of ind.familyIdsAsSpouse) {
        if (model.families[fid]) return model.families[fid];
      }
    }
  }
  const families = Object.values(model.families);
  const withBoth = families.find((f) => f.husbandId && f.wifeId);
  if (withBoth) return withBoth;
  if (families[0]) return families[0];
  throw new Error('No families available in model to build a couple story.');
}

function resolveMode(opts: SlideDeckOptions): SlideDeckMode {
  if (opts.mode) return opts.mode;
  if (opts.familyId) return 'couple';
  if (opts.rootId) return 'branch';
  return 'highlights';
}

/**
 * Build a complete, localized, privacy-safe SlideDeck from a validated FamilyTreeModel.
 */
export function buildSlideDeck(model: FamilyTreeModel, opts: SlideDeckOptions = {}): SlideDeck {
  const lang = opts.lang ?? 'en';
  const locale = getLocale(lang);
  const theme = opts.theme ?? 'classic';
  const mode = resolveMode(opts);
  const includePhotos = opts.includePhotos ?? true;
  const maxPhotos = Math.max(0, Math.floor(opts.maxPhotos ?? DEFAULT_MAX_PHOTOS));
  const maxStories = Math.max(1, Math.min(12, Math.floor(opts.maxStories ?? DEFAULT_MAX_STORIES)));
  const generations = Math.max(2, Math.min(8, Math.floor(opts.generations ?? 4)));
  const sourceFile = opts.sourceFile ?? model.meta.inputFile ?? model.meta.file ?? locale.book.unknownGedcom;
  const generatedAt = formatLocalTimestamp(opts.generatedAt);

  const sourceNumberById = new Map<string, number>();
  const slides: SlideContent[] = [];
  let deckTitle = opts.title?.trim() ?? '';

  if (mode === 'branch') {
    const rootId = opts.rootId ?? resolveDefaultRootId(model, 'pedigree');
    const root = model.individuals[rootId];
    if (!root) throw new Error(`Root individual "${rootId}" not found in model.`);

    const rootName = getDisplayName(root, locale);
    deckTitle = deckTitle || locale.slides.deckTitleBranch(rootName);

    const tree = buildAncestorTree(model, rootId, generations);
    const nodes = flattenAncestorTree(tree);
    const uniqueGenDepth = Math.max(1, ...nodes.map((n) => n.gen));

    const rootPortrait = includePhotos ? getPrimaryPortrait(root, model) : undefined;
    slides.push({
      kind: 'title',
      eyebrow: locale.slides.modes.branch,
      title: deckTitle,
      subtitle: locale.slides.deckSubtitleBranch(uniqueGenDepth, nodes.length),
      portraits: rootPortrait ? [{ src: rootPortrait.src, alt: rootName }] : [],
      badges: [
        getYearSpan(root, locale),
        `${locale.slides.privacyLabel}: ${locale.book.privacyModes[model.meta.privacyMode]}`,
      ],
    });

    const chartType = opts.chartType ?? 'fan';
    const chart = renderEmbeddedChart(model, chartType, {
      lang,
      theme,
      rootId,
      generations,
      includePhotos,
      sourceFile,
    });
    slides.push({
      kind: 'chart',
      eyebrow: locale.slides.eyebrowChart,
      title: chart.title,
      subtitle: chart.subtitle,
      svg: chart.svg,
      chartType,
    });

    const byGen = new Map<number, typeof nodes>();
    for (const node of nodes) {
      const list = byGen.get(node.gen) ?? [];
      list.push(node);
      byGen.set(node.gen, list);
    }

    for (const gen of [...byGen.keys()].sort((a, b) => a - b)) {
      const genNodes = byGen.get(gen)!;
      const cards = genNodes.map((n) =>
        buildPersonCard(n.individual, model, locale, sourceNumberById, includePhotos, n.ahnentafel, true)
      );
      for (let i = 0; i < cards.length; i += CARDS_PER_GENERATION_SLIDE) {
        slides.push({
          kind: 'generation',
          eyebrow: locale.slides.eyebrowGeneration(gen),
          title: locale.slides.generationSlideTitle(gen),
          cards: cards.slice(i, i + CARDS_PER_GENERATION_SLIDE),
        });
      }
    }

    if (includePhotos && maxPhotos > 0) {
      const roleByPersonId = new Map<string, string>();
      for (const node of nodes) {
        roleByPersonId.set(
          node.individual.id,
          `#${node.ahnentafel} · ${ancestorRoleLabel(node.gen, node.individual.sex, locale)}`
        );
      }
      const mediaIds = nodes.flatMap((n) =>
        isRedactedLiving(n.individual) ? [] : n.individual.mediaIds
      );
      const photos = collectGalleryPhotos(mediaIds, model, locale, maxPhotos, roleByPersonId);
      appendGallerySlides(slides, photos, locale);
    }
  } else if (mode === 'couple') {
    const family = resolveCoupleFamily(model, opts.familyId, opts.rootId);
    const left = family.husbandId ? model.individuals[family.husbandId] : undefined;
    const right = family.wifeId ? model.individuals[family.wifeId] : undefined;

    const leftName = left ? getDisplayName(left, locale) : locale.bio.unknown;
    const rightName = right ? getDisplayName(right, locale) : locale.bio.unknown;
    const status = resolveFamilyRelationshipStatus(family);
    const statusLabel = relationshipLabel(status, locale);
    const divorced = isFamilyDivorced(family);

    deckTitle = deckTitle || locale.slides.deckTitleCouple(leftName, rightName);

    const portraits: Array<{ src: string; alt: string }> = [];
    if (includePhotos) {
      if (left) {
        const p = getPrimaryPortrait(left, model);
        if (p) portraits.push({ src: p.src, alt: leftName });
      }
      if (right) {
        const p = getPrimaryPortrait(right, model);
        if (p) portraits.push({ src: p.src, alt: rightName });
      }
    }

    slides.push({
      kind: 'title',
      eyebrow: locale.slides.modes.couple,
      title: deckTitle,
      subtitle: locale.slides.deckSubtitleCouple(statusLabel, family.childrenIds.length),
      portraits,
      badges: [
        statusLabel,
        `${locale.slides.privacyLabel}: ${locale.book.privacyModes[model.meta.privacyMode]}`,
      ],
    });

    const chartType = opts.chartType ?? 'bowtie';
    const bowtieData = buildBowtieData(model, {
      familyId: family.id,
      maxGenerations: generations,
    });
    const chart = renderEmbeddedChart(model, chartType, {
      lang,
      theme,
      familyId: family.id,
      ...(left ? { rootId: left.id } : right ? { rootId: right.id } : {}),
      generations,
      includePhotos,
      sourceFile,
    });
    slides.push({
      kind: 'chart',
      eyebrow: locale.slides.eyebrowChart,
      title: chart.title,
      subtitle: chart.subtitle,
      svg: chart.svg,
      chartType,
    });

    const partners: SlidePersonCard[] = [];
    for (const partner of [left, right]) {
      if (!partner) continue;
      partners.push(
        buildPersonCard(partner, model, locale, sourceNumberById, includePhotos, undefined, true)
      );
    }

    const referenceYear = (opts.generatedAt ?? new Date()).getFullYear();
    const famEvents = buildSharedCoupleTimeline(
      family,
      left,
      right,
      model,
      locale,
      divorced,
      referenceYear
    );

    const children = family.childrenIds
      .map((cid) => model.individuals[cid])
      .filter((c): c is Individual => Boolean(c))
      .map((c) => ({
        id: c.id,
        name: getDisplayName(c, locale),
        yearSpan: isRedactedLiving(c) ? locale.date.living : getYearSpan(c, locale),
      }));

    slides.push({
      kind: 'timeline',
      eyebrow: locale.slides.eyebrowTimeline,
      title: `${leftName} & ${rightName}`,
      statusBadge: statusLabel,
      isDivorced: divorced,
      partners,
      events: famEvents,
      children,
    });

    if (includePhotos && maxPhotos > 0) {
      const roleByPersonId = new Map<string, string>();
      if (bowtieData.left) roleByPersonId.set(bowtieData.left.id, locale.slides.rolePartner);
      if (bowtieData.right) roleByPersonId.set(bowtieData.right.id, locale.slides.rolePartner);
      for (const child of bowtieData.children) {
        roleByPersonId.set(child.id, locale.slides.roleChild);
      }
      const mediaIds = [
        ...family.mediaIds,
        ...(bowtieData.left && !isRedactedLiving(bowtieData.left) ? bowtieData.left.mediaIds : []),
        ...(bowtieData.right && !isRedactedLiving(bowtieData.right) ? bowtieData.right.mediaIds : []),
        ...bowtieData.children.flatMap((c) => (isRedactedLiving(c) ? [] : c.mediaIds)),
      ];
      const photos = collectGalleryPhotos(mediaIds, model, locale, maxPhotos, roleByPersonId);
      appendGallerySlides(slides, photos, locale);
    }
  } else {
    // Highlights / overview deck
    deckTitle = deckTitle || locale.slides.deckTitleHighlights;
    const allIndividuals = Object.values(model.individuals);
    const livingCount = allIndividuals.filter((i) => i.isLiving).length;
    const deceasedCount = allIndividuals.length - livingCount;
    const familiesCount = Object.keys(model.families).length;
    const sourcesCount = Object.keys(model.sources).length;
    const mediaCount = Object.keys(model.media).length;

    slides.push({
      kind: 'title',
      eyebrow: locale.slides.modes.highlights,
      title: deckTitle,
      subtitle: locale.slides.deckSubtitleHighlights(allIndividuals.length, familiesCount),
      portraits: [],
      badges: [
        computeYearSpan(model),
        `${locale.slides.privacyLabel}: ${locale.book.privacyModes[model.meta.privacyMode]}`,
      ],
    });

    slides.push({
      kind: 'stats',
      eyebrow: locale.slides.eyebrowOverview,
      title: locale.slides.statsTitle,
      stats: [
        { label: locale.slides.statsIndividuals, value: String(allIndividuals.length) },
        { label: locale.slides.statsFamilies, value: String(familiesCount) },
        { label: locale.slides.statsSources, value: String(sourcesCount) },
        { label: locale.slides.statsMedia, value: String(mediaCount) },
        { label: locale.slides.statsDeceased, value: String(deceasedCount) },
        { label: locale.slides.statsLiving, value: String(livingCount) },
        { label: locale.slides.statsSpan, value: computeYearSpan(model) },
      ],
      topSurnames: computeTopSurnames(model, locale),
    });

    if (allIndividuals.length > 0) {
      const rootId = opts.rootId ?? resolveDefaultRootId(model, 'pedigree');
      const chartType = opts.chartType ?? 'pedigree';
      const chart = renderEmbeddedChart(model, chartType, {
        lang,
        theme,
        rootId,
        generations,
        includePhotos,
        sourceFile,
      });
      slides.push({
        kind: 'chart',
        eyebrow: locale.slides.eyebrowChart,
        title: chart.title,
        subtitle: chart.subtitle,
        svg: chart.svg,
        chartType,
      });
    }

    const candidates = allIndividuals
      .map((ind) => ({ ind, score: scoreIndividualForHighlight(ind, model) }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score || a.ind.id.localeCompare(b.ind.id))
      .slice(0, maxStories);

    for (const { ind, score } of candidates) {
      const card = buildPersonCard(ind, model, locale, sourceNumberById, includePhotos);
      slides.push({
        kind: 'person',
        eyebrow: locale.slides.eyebrowStory,
        title: card.name,
        person: card,
        score,
        scoreLegend: locale.slides.scoreLegend,
      });
    }

    if (includePhotos && maxPhotos > 0) {
      const photos = collectGalleryPhotos(
        Object.keys(model.media),
        model,
        locale,
        maxPhotos,
        new Map()
      );
      appendGallerySlides(slides, photos, locale);
    }
  }

  // Only include the Sources slide when there are actual cited sources in this deck
  const sourcesSlide = buildSourcesSlide(model, sourceNumberById, locale);
  if (sourcesSlide.kind === 'sources' && sourcesSlide.sources.length > 0) {
    slides.push(sourcesSlide);
  }

  const totalSlidesWithColophon = slides.length + 1;
  slides.push({
    kind: 'colophon',
    eyebrow: locale.slides.eyebrowColophon,
    title: locale.slides.colophonTitle,
    rows: [
      { label: locale.slides.sourceLabel, value: sourceFile },
      { label: locale.slides.privacyLabel, value: locale.book.privacyModes[model.meta.privacyMode] },
      { label: locale.slides.themeLabel, value: theme },
      { label: locale.slides.generatedLabel, value: generatedAt },
      { label: locale.slides.slidesCount(totalSlidesWithColophon), value: locale.slides.modes[mode] },
    ],
    footerNote: locale.slides.footerNote,
  });

  return {
    title: deckTitle,
    mode,
    lang,
    theme,
    privacyMode: model.meta.privacyMode,
    sourceFile,
    generatedAt,
    slides,
  };
}
