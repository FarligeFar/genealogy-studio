/**
 * Stage 4 Local Media Cache.
 * Downloads reachable remote media URLs into `output/media/` using atomic writes,
 * a resumable manifest, bounded concurrency, and single-hyphen deterministic filenames.
 */

import { createHash } from 'node:crypto';
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { EventRecord, FamilyTreeModel, MediaObject } from '../types.js';

export type MediaCacheScope = 'all' | 'person' | 'ancestors' | 'descendants';
export type MediaManifestStatus = 'cached' | 'failed';

export interface MediaOwnerRef {
  kind: 'individual' | 'family' | 'source';
  id: string;
  eventTag?: string;
}

export interface MediaManifestEntry {
  mediaId: string;
  ownerKey: string;
  fileName: string;
  localFile: string;
  status: MediaManifestStatus;
  urlHash: string;
  contentType?: string;
  bytes?: number;
  httpStatus?: number;
  lastAttempt: string;
  error?: string;
}

export interface MediaManifest {
  version: 1;
  updatedAt: string;
  entries: Record<string, MediaManifestEntry>;
}

export interface MediaCacheOptions {
  /** Directory where cached files and manifest.json are stored (e.g. `output/media`). */
  mediaDir: string;
  /** Skip network calls while still populating `localFile` for already-cached files. */
  skipNetwork?: boolean;
  /** Re-download even if a valid cached file already exists. */
  force?: boolean;
  /** Retry URLs previously recorded as failed in manifest.json. */
  retryFailed?: boolean;
  /** Scope of media to download. Defaults to `all` (or `person` when `personIds` is provided). */
  scope?: MediaCacheScope;
  /** Target individual IDs when scoping downloads. */
  personIds?: string[];
  /** Max traversal depth for `ancestors` or `descendants` scope. */
  generations?: number;
  /** Also include family-level media for scoped individuals. */
  includeFamilyMedia?: boolean;
  /** Maximum concurrent HTTP downloads (default: 4). */
  concurrency?: number;
  /** Per-request timeout in milliseconds (default: 15000). */
  timeoutMs?: number;
  /** Maximum allowed size per file in bytes (default: 25 MiB). */
  maxBytes?: number;
  /** Optional cap on number of new downloads attempted in a single run. */
  limit?: number;
  /** Optional AbortSignal for graceful cancellation / SIGINT handling. */
  signal?: AbortSignal;
  /** Optional logger for warnings and progress. */
  onWarning?: (message: string) => void;
}

export interface MediaCacheSummary {
  totalMedia: number;
  targeted: number;
  downloaded: number;
  cached: number;
  skippedFailed: number;
  skippedNonUrl: number;
  skippedLimit: number;
  failed: number;
  aborted: boolean;
}

export interface MediaCacheResult {
  model: FamilyTreeModel;
  manifest: MediaManifest;
  manifestPath: string;
  summary: MediaCacheSummary;
  failures: Array<{ mediaId: string; url: string; reason: string; httpStatus?: number }>;
}

const CONTENT_TYPE_EXT: Record<string, string> = {
  // Images
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'image/bmp': '.bmp',
  'image/avif': '.avif',
  'image/tiff': '.tif',
  'image/heic': '.heic',
  'image/heif': '.heif',
  // Video
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-msvideo': '.avi',
  'video/x-matroska': '.mkv',
  'video/ogg': '.ogv',
  'video/x-m4v': '.m4v',
  // Audio
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/ogg': '.ogg',
  'audio/flac': '.flac',
  'audio/aac': '.aac',
  // Documents & archives
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.ms-powerpoint': '.ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'application/vnd.oasis.opendocument.text': '.odt',
  'application/rtf': '.rtf',
  'text/plain': '.txt',
  'text/csv': '.csv',
  'text/html': '.html',
  'application/xml': '.xml',
  'text/xml': '.xml',
  'application/json': '.json',
  'application/zip': '.zip',
  'application/x-rar-compressed': '.rar',
  'application/x-7z-compressed': '.7z',
  'application/gzip': '.gz',
};

const KNOWN_EXTS = new Set([
  // Images
  'jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'avif', 'tif', 'tiff', 'heic', 'heif',
  // Video
  'mp4', 'webm', 'mov', 'avi', 'mkv', 'ogv', 'm4v',
  // Audio
  'mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'wma',
  // Documents & archives
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'rtf', 'txt', 'csv', 'html', 'htm', 'xml', 'json',
  'zip', 'rar', '7z', 'tar', 'gz',
]);

function isRemoteHttpUrl(value?: string): value is string {
  if (!value) return false;
  return /^https?:\/\//i.test(value.trim());
}

function hashUrl(url: string): string {
  return createHash('sha256').update(url).digest('hex').slice(0, 16);
}

/** Sanitize an ID segment so generated filenames are Windows- and URL-safe. */
export function sanitizeFileSegment(raw: string): string {
  const cleaned = raw.trim().replace(/[^A-Za-z0-9._-]/g, '_');
  return cleaned || 'item';
}

function inferExtension(media: MediaObject, contentType?: string): string {
  if (contentType) {
    const mime = contentType.split(';')[0].trim().toLowerCase();
    if (CONTENT_TYPE_EXT[mime]) return CONTENT_TYPE_EXT[mime];
  }
  const form = media.form?.trim().toLowerCase().replace(/^\./, '') ?? '';
  if (CONTENT_TYPE_EXT[form]) {
    return CONTENT_TYPE_EXT[form];
  }
  if (KNOWN_EXTS.has(form)) {
    return form === 'jpeg' ? '.jpg' : form === 'tiff' ? '.tif' : `.${form}`;
  }
  const raw = media.file ?? '';
  const urlPath = raw.split(/[?#]/)[0];
  const extMatch = /\.([A-Za-z0-9]{2,5})$/.exec(urlPath);
  if (extMatch) {
    const ext = extMatch[1].toLowerCase();
    if (KNOWN_EXTS.has(ext)) {
      return ext === 'jpeg' ? '.jpg' : ext === 'tiff' ? '.tif' : `.${ext}`;
    }
  }
  return '.bin';
}

/**
 * Build an inverted index mapping every `mediaId` to all individuals, families,
 * and sources that reference it (directly or via events/attributes).
 */
export function buildMediaOwnerIndex(
  model: FamilyTreeModel
): Map<string, MediaOwnerRef[]> {
  const index = new Map<string, MediaOwnerRef[]>();

  const add = (mediaId: string, ref: MediaOwnerRef) => {
    let list = index.get(mediaId);
    if (!list) {
      list = [];
      index.set(mediaId, list);
    }
    const exists = list.some(
      (r) => r.kind === ref.kind && r.id === ref.id && r.eventTag === ref.eventTag
    );
    if (!exists) list.push(ref);
  };

  const scanEvent = (
    ev: EventRecord | undefined,
    kind: MediaOwnerRef['kind'],
    id: string
  ) => {
    if (!ev) return;
    for (const mid of ev.mediaIds) {
      add(mid, { kind, id, eventTag: ev.tag });
    }
  };

  for (const ind of Object.values(model.individuals)) {
    for (const mid of ind.mediaIds) add(mid, { kind: 'individual', id: ind.id });
    scanEvent(ind.birth, 'individual', ind.id);
    scanEvent(ind.death, 'individual', ind.id);
    scanEvent(ind.burial, 'individual', ind.id);
    for (const ev of ind.events) scanEvent(ev, 'individual', ind.id);
    for (const attr of ind.attributes) scanEvent(attr, 'individual', ind.id);
  }

  for (const fam of Object.values(model.families)) {
    for (const mid of fam.mediaIds) add(mid, { kind: 'family', id: fam.id });
    for (const ev of fam.events) scanEvent(ev, 'family', fam.id);
  }

  for (const sour of Object.values(model.sources)) {
    for (const mid of sour.mediaIds) add(mid, { kind: 'source', id: sour.id });
  }

  return index;
}

/**
 * Determine the clean owner key prefix for deterministic single-hyphen filenames:
 * - Single individual owner: `<personId>`
 * - Single family or source owner: `<familyId>` / `<sourceId>`
 * - Shared across multiple owners (or unlinked): `SHARED`
 */
export function resolveMediaOwnerKey(owners: MediaOwnerRef[]): string {
  const uniqueEntities = new Set<string>();
  const uniqueIndividuals = new Set<string>();

  for (const ref of owners) {
    uniqueEntities.add(`${ref.kind}:${ref.id}`);
    if (ref.kind === 'individual') uniqueIndividuals.add(ref.id);
  }

  if (uniqueEntities.size === 1) {
    const only = [...uniqueEntities][0];
    return sanitizeFileSegment(only.split(':')[1] ?? 'SHARED');
  }
  if (uniqueEntities.size === 0) return 'UNLINKED';
  return 'SHARED';
}

/** Build a clean single-hyphen deterministic filename (e.g. `I1-OBJE_INLINE_1.jpg`). */
export function buildMediaFileName(
  ownerKey: string,
  mediaId: string,
  ext: string
): string {
  const safeOwner = sanitizeFileSegment(ownerKey);
  const safeMedia = sanitizeFileSegment(mediaId);
  const safeExt = ext.startsWith('.') ? ext : `.${ext}`;
  return `${safeOwner}-${safeMedia}${safeExt}`;
}

function loadManifest(manifestPath: string): MediaManifest {
  if (!existsSync(manifestPath)) {
    return { version: 1, updatedAt: new Date().toISOString(), entries: {} };
  }
  try {
    const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as Partial<MediaManifest>;
    if (parsed && typeof parsed === 'object' && parsed.entries) {
      return {
        version: 1,
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
        entries: parsed.entries,
      };
    }
  } catch {
    // Ignore corrupt manifest and rebuild cleanly
  }
  return { version: 1, updatedAt: new Date().toISOString(), entries: {} };
}

function saveManifest(manifestPath: string, manifest: MediaManifest): void {
  manifest.updatedAt = new Date().toISOString();
  const tmpPath = `${manifestPath}.tmp`;
  writeFileSync(tmpPath, JSON.stringify(manifest, null, 2), 'utf8');
  renameSync(tmpPath, manifestPath);
}

function collectScopedIndividuals(
  model: FamilyTreeModel,
  rootIds: string[],
  scope: MediaCacheScope,
  maxGenerations: number
): Set<string> {
  const selected = new Set<string>();
  const queue: Array<{ id: string; depth: number }> = [];

  for (const id of rootIds) {
    if (model.individuals[id] && !selected.has(id)) {
      selected.add(id);
      queue.push({ id, depth: 1 });
    }
  }

  if (scope === 'person') return selected;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.depth >= maxGenerations) continue;
    const ind = model.individuals[current.id];
    if (!ind) continue;

    if (scope === 'ancestors') {
      for (const famId of ind.familyIdsAsChild) {
        const fam = model.families[famId];
        if (!fam) continue;
        for (const pid of [fam.husbandId, fam.wifeId]) {
          if (pid && model.individuals[pid] && !selected.has(pid)) {
            selected.add(pid);
            queue.push({ id: pid, depth: current.depth + 1 });
          }
        }
      }
    } else if (scope === 'descendants') {
      for (const famId of ind.familyIdsAsSpouse) {
        const fam = model.families[famId];
        if (!fam) continue;
        for (const cid of fam.childrenIds) {
          if (model.individuals[cid] && !selected.has(cid)) {
            selected.add(cid);
            queue.push({ id: cid, depth: current.depth + 1 });
          }
        }
      }
    }
  }

  return selected;
}

function resolveTargetMediaIds(
  model: FamilyTreeModel,
  ownerIndex: Map<string, MediaOwnerRef[]>,
  opts: MediaCacheOptions
): Set<string> {
  const hasPersonFilter = Boolean(opts.personIds && opts.personIds.length > 0);
  const scope: MediaCacheScope = opts.scope ?? (hasPersonFilter ? 'person' : 'all');

  if (scope === 'all' || !hasPersonFilter) {
    return new Set(Object.keys(model.media));
  }

  const maxGen = Math.max(1, opts.generations ?? 5);
  const scopedPeople = collectScopedIndividuals(model, opts.personIds ?? [], scope, maxGen);
  const scopedFamilies = new Set<string>();

  if (opts.includeFamilyMedia) {
    for (const pid of scopedPeople) {
      const ind = model.individuals[pid];
      if (!ind) continue;
      for (const famId of ind.familyIdsAsSpouse) scopedFamilies.add(famId);
      for (const famId of ind.familyIdsAsChild) scopedFamilies.add(famId);
    }
  }

  const targeted = new Set<string>();
  for (const [mediaId, owners] of ownerIndex.entries()) {
    if (!model.media[mediaId]) continue;
    const match = owners.some(
      (o) =>
        (o.kind === 'individual' && scopedPeople.has(o.id)) ||
        (o.kind === 'family' && scopedFamilies.has(o.id))
    );
    if (match) targeted.add(mediaId);
  }
  return targeted;
}

function safeUnlink(filePath: string): void {
  try {
    if (existsSync(filePath)) unlinkSync(filePath);
  } catch {
    // Best-effort cleanup
  }
}

function isValidCachedFile(filePath: string): number | undefined {
  if (!existsSync(filePath)) return undefined;
  try {
    const stat = statSync(filePath);
    return stat.isFile() && stat.size > 0 ? stat.size : undefined;
  } catch {
    return undefined;
  }
}

async function downloadToFileAtomic(
  url: string,
  targetPath: string,
  timeoutMs: number,
  maxBytes: number,
  parentSignal?: AbortSignal
): Promise<{ bytes: number; contentType?: string; httpStatus: number }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);
  const onParentAbort = () => controller.abort(parentSignal?.reason ?? new Error('Aborted'));

  if (parentSignal) {
    if (parentSignal.aborted) {
      clearTimeout(timeout);
      throw new Error('Aborted');
    }
    parentSignal.addEventListener('abort', onParentAbort, { once: true });
  }

  const partPath = `${targetPath}.part`;

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
    });

    if (!response.ok) {
      const err = new Error(`HTTP ${response.status} ${response.statusText}`.trim()) as Error & {
        httpStatus?: number;
      };
      err.httpStatus = response.status;
      throw err;
    }

    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > maxBytes) {
        throw new Error(`File exceeds max size guard (${declared} > ${maxBytes} bytes)`);
      }
    }

    const contentType = response.headers.get('content-type') ?? undefined;
    if (!response.body) {
      throw new Error('Empty response body');
    }

    const reader = response.body.getReader();
    const out = createWriteStream(partPath);
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          throw new Error(`File exceeds max size guard (> ${maxBytes} bytes)`);
        }
        await new Promise<void>((res, rej) => {
          out.write(value, (writeErr) => (writeErr ? rej(writeErr) : res()));
        });
      }
      await new Promise<void>((res, rej) => {
        out.end((endErr?: Error | null) => (endErr ? rej(endErr) : res()));
      });
    } catch (streamErr) {
      out.destroy();
      throw streamErr;
    }

    if (totalBytes === 0) {
      throw new Error('Downloaded empty file (0 bytes)');
    }

    renameSync(partPath, targetPath);
    return {
      bytes: totalBytes,
      ...(contentType ? { contentType } : {}),
      httpStatus: response.status,
    };
  } catch (err) {
    safeUnlink(partPath);
    throw err;
  } finally {
    clearTimeout(timeout);
    if (parentSignal) {
      parentSignal.removeEventListener('abort', onParentAbort);
    }
  }
}

/**
 * Cache reachable remote media URLs into `opts.mediaDir` and return a cloned
 * `FamilyTreeModel` with `localFile` populated for every cached item.
 * Never throws on expired/unreachable URLs.
 */
export async function cacheModelMedia(
  inputModel: FamilyTreeModel,
  opts: MediaCacheOptions
): Promise<MediaCacheResult> {
  const mediaDir = resolve(opts.mediaDir);
  mkdirSync(mediaDir, { recursive: true });

  const manifestPath = join(mediaDir, 'manifest.json');
  const manifest = loadManifest(manifestPath);
  const ownerIndex = buildMediaOwnerIndex(inputModel);
  const targetIds = resolveTargetMediaIds(inputModel, ownerIndex, opts);

  const concurrency = Math.max(1, opts.concurrency ?? 4);
  const timeoutMs = Math.max(1000, opts.timeoutMs ?? 15000);
  const maxBytes = Math.max(1024, opts.maxBytes ?? 25 * 1024 * 1024);
  const warn = opts.onWarning ?? ((msg: string) => console.warn(`[media-cache] ${msg}`));

  const updatedMedia: Record<string, MediaObject> = {};
  const summary: MediaCacheSummary = {
    totalMedia: Object.keys(inputModel.media).length,
    targeted: targetIds.size,
    downloaded: 0,
    cached: 0,
    skippedFailed: 0,
    skippedNonUrl: 0,
    skippedLimit: 0,
    failed: 0,
    aborted: false,
  };
  const failures: MediaCacheResult['failures'] = [];
  const toDownload: Array<{
    mediaId: string;
    media: MediaObject;
    ownerKey: string;
    url: string;
    urlHash: string;
  }> = [];

  for (const [mediaId, media] of Object.entries(inputModel.media)) {
    const cloned: MediaObject = { ...media };
    updatedMedia[mediaId] = cloned;

    const owners = ownerIndex.get(mediaId) ?? [];
    const ownerKey = resolveMediaOwnerKey(owners);
    const url = media.file?.trim();
    const urlHash = url ? hashUrl(url) : '';
    const existingEntry = manifest.entries[mediaId];

    // If manifest already points to a valid cached file, reuse it immediately
    if (existingEntry?.status === 'cached') {
      const candidatePath = resolve(mediaDir, existingEntry.fileName);
      const validSize = isValidCachedFile(candidatePath);
      if (validSize !== undefined && !opts.force) {
        cloned.localFile = candidatePath;
        summary.cached += 1;
        continue;
      }
    }

    // If no manifest entry yet, check deterministic default filename on disk
    if (!existingEntry && media.file) {
      const fallbackName = buildMediaFileName(ownerKey, mediaId, inferExtension(media));
      const fallbackPath = join(mediaDir, fallbackName);
      const validSize = isValidCachedFile(fallbackPath);
      if (validSize !== undefined && !opts.force) {
        cloned.localFile = fallbackPath;
        manifest.entries[mediaId] = {
          mediaId,
          ownerKey,
          fileName: fallbackName,
          localFile: fallbackPath,
          status: 'cached',
          urlHash,
          bytes: validSize,
          lastAttempt: new Date().toISOString(),
        };
        summary.cached += 1;
        continue;
      }
    }

    if (!targetIds.has(mediaId)) {
      continue;
    }

    if (!isRemoteHttpUrl(url)) {
      summary.skippedNonUrl += 1;
      continue;
    }

    if (opts.skipNetwork) {
      continue;
    }

    if (
      !opts.force &&
      !opts.retryFailed &&
      existingEntry?.status === 'failed' &&
      existingEntry.urlHash === urlHash
    ) {
      summary.skippedFailed += 1;
      continue;
    }

    if (opts.limit !== undefined && toDownload.length >= opts.limit) {
      summary.skippedLimit += 1;
      continue;
    }

    toDownload.push({ mediaId, media: cloned, ownerKey, url, urlHash });
  }

  let cursor = 0;
  const workerCount = Math.min(concurrency, Math.max(1, toDownload.length));

  const runWorker = async (): Promise<void> => {
    while (true) {
      if (opts.signal?.aborted) {
        summary.aborted = true;
        return;
      }
      const idx = cursor++;
      if (idx >= toDownload.length) return;
      const item = toDownload[idx];

      const initialExt = inferExtension(item.media);
      const initialName = buildMediaFileName(item.ownerKey, item.mediaId, initialExt);
      const targetPath = join(mediaDir, initialName);

      try {
        const res = await downloadToFileAtomic(
          item.url,
          targetPath,
          timeoutMs,
          maxBytes,
          opts.signal
        );

        let finalName = initialName;
        let finalPath = targetPath;
        const detectedExt = inferExtension(item.media, res.contentType);
        if (detectedExt !== initialExt) {
          finalName = buildMediaFileName(item.ownerKey, item.mediaId, detectedExt);
          finalPath = join(mediaDir, finalName);
          renameSync(targetPath, finalPath);
        }

        item.media.localFile = finalPath;
        manifest.entries[item.mediaId] = {
          mediaId: item.mediaId,
          ownerKey: item.ownerKey,
          fileName: finalName,
          localFile: finalPath,
          status: 'cached',
          urlHash: item.urlHash,
          ...(res.contentType ? { contentType: res.contentType } : {}),
          bytes: res.bytes,
          httpStatus: res.httpStatus,
          lastAttempt: new Date().toISOString(),
        };
        summary.downloaded += 1;
      } catch (err) {
        if (opts.signal?.aborted) {
          summary.aborted = true;
          return;
        }
        const reason = err instanceof Error ? err.message : String(err);
        const httpStatus = (err as { httpStatus?: number })?.httpStatus;
        manifest.entries[item.mediaId] = {
          mediaId: item.mediaId,
          ownerKey: item.ownerKey,
          fileName: initialName,
          localFile: '',
          status: 'failed',
          urlHash: item.urlHash,
          ...(httpStatus !== undefined ? { httpStatus } : {}),
          lastAttempt: new Date().toISOString(),
          error: reason,
        };
        summary.failed += 1;
        failures.push({
          mediaId: item.mediaId,
          url: item.url,
          reason,
          ...(httpStatus !== undefined ? { httpStatus } : {}),
        });
        warn(`Failed to cache ${item.mediaId} (${reason}); falling back to remote URL or placeholder.`);
      }
    }
  };

  if (toDownload.length > 0) {
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  }

  saveManifest(manifestPath, manifest);

  const model: FamilyTreeModel = {
    ...inputModel,
    media: updatedMedia,
  };

  return { model, manifest, manifestPath, summary, failures };
}
