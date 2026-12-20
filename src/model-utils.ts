/**
 * Shared, stage-agnostic model and display helpers reused across Stages 2–5
 * (Books, Charts, Interactive Website, Slide Decks).
 */

import { LocaleStrings } from './i18n.js';
import { Family, FamilyTreeModel, Individual, MediaObject } from './types.js';

export interface PortraitInfo {
  id: string;
  src: string;
  isLocal: boolean;
  title?: string;
}

export type FamilyRelationshipStatus =
  | 'divorced'
  | 'separated'
  | 'married'
  | 'engaged'
  | 'partners'
  | 'contract'
  | 'unknown';

/**
 * Format a Date as `YYYY-MM-DD HH:MM` in local time for colophons and footers.
 */
export function formatLocalTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Return a localized display name for an individual, falling back to `Unknown` / `Ukendt`
 * when blank and translating `"Living"` placeholders in redacted models.
 */
export function getDisplayName(ind: Individual, locale: LocaleStrings): string {
  const raw = ind.names[0]?.full?.trim();
  if (!raw) return locale.bio.unknown;
  return ind.isLiving && raw === 'Living' ? locale.bio.living : raw;
}

/**
 * Return the localized effective surname for grouping and filtering:
 * `surname` → `marriedName` → `formerName` → `Unknown Surname` / `Ukendt efternavn`.
 * Living redacted records return `Living Individuals` / `Nulevende personer`.
 */
export function getEffectiveSurname(ind: Individual, locale: LocaleStrings): string {
  const primary = ind.names[0];
  if (ind.isLiving && primary?.full === 'Living') {
    return locale.book.livingIndividuals;
  }
  return (
    primary?.surname?.trim() ||
    primary?.marriedName?.trim() ||
    primary?.formerName?.trim() ||
    locale.book.unknownSurname
  );
}

/**
 * Classify a family record into one of 7 normalized relationship statuses
 * using strict precedence (`divorced` → `separated` → `married` → `engaged` → `partners` → `contract` → `unknown`).
 */
export function resolveFamilyRelationshipStatus(family?: Family): FamilyRelationshipStatus {
  if (!family) return 'unknown';
  const has = (pred: (tag: string, type: string) => boolean) =>
    family.events.some((ev) => pred(ev.tag.toUpperCase(), ev.type?.trim().toUpperCase() ?? ''));

  if (has((tag, type) => tag === 'DIV' || type === 'DIV' || type === 'MYHERITAGE:REL_DIVORCED')) {
    return 'divorced';
  }
  if (has((_, type) => type === 'MYHERITAGE:REL_SEPARATED' || type === 'SEPARATION')) {
    return 'separated';
  }
  if (has((tag) => tag === 'MARR')) {
    return 'married';
  }
  if (has((tag, type) => tag === 'ENGA' || type === 'MYHERITAGE:REL_ENGAGED' || type === 'TROLOVELSE')) {
    return 'engaged';
  }
  if (has((_, type) => type === 'MYHERITAGE:REL_PARTNERS')) {
    return 'partners';
  }
  if (has((tag) => tag === 'MARC')) {
    return 'contract';
  }
  return 'unknown';
}

/**
 * Return `true` when a family record represents a divorced or separated union.
 */
export function isFamilyDivorced(family?: Family): boolean {
  const status = resolveFamilyRelationshipStatus(family);
  return status === 'divorced' || status === 'separated';
}

function isLikelyImageMedia(media: MediaObject): boolean {
  const src = media.localFile ?? media.file;
  if (!src) return false;
  const form = media.form?.toLowerCase().trim() ?? '';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'avif'].includes(form)) {
    return true;
  }
  if (form.startsWith('image/')) return true;
  if (/\.(jpe?g|png|webp|gif|svg|bmp|avif)(\?|#|$)/i.test(src)) return true;
  // Remote signed CDN URLs without explicit extension are still usable if no non-image form is set
  if (!form && /^https?:\/\//i.test(src)) return true;
  return false;
}

/**
 * Resolve the primary portrait for an individual.
 * Stage 4–ready: automatically prefers `localFile` (cached in `output/media/`)
 * over the remote `file` URL, prefers `_PRIM` photos, and respects privacy pruning.
 */
export function getPrimaryPortrait(
  ind: Individual,
  model: FamilyTreeModel
): PortraitInfo | undefined {
  if (!ind.mediaIds || ind.mediaIds.length === 0) return undefined;

  let fallback: PortraitInfo | undefined;
  for (const mediaId of ind.mediaIds) {
    const media = model.media[mediaId];
    if (!media || !isLikelyImageMedia(media)) continue;
    const src = media.localFile ?? media.file;
    if (!src) continue;
    const info: PortraitInfo = {
      id: media.id,
      src,
      isLocal: Boolean(media.localFile),
      ...(media.title ? { title: media.title } : {}),
    };
    if (media.isPrimary) return info;
    if (!fallback) fallback = info;
  }
  return fallback;
}
