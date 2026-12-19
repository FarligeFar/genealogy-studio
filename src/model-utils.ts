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
 * Return `true` when a family record represents a divorced or separated union.
 */
export function isFamilyDivorced(family?: Family): boolean {
  if (!family) return false;
  return family.events.some((ev) => {
    const tag = ev.tag.toUpperCase();
    const type = ev.type?.toUpperCase() ?? '';
    return (
      tag === 'DIV' ||
      type === 'DIV' ||
      type === 'MYHERITAGE:REL_DIVORCED' ||
      type === 'MYHERITAGE:REL_SEPARATED'
    );
  });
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
