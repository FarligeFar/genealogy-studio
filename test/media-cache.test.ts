/**
 * IEEE 829 Test Specification
 * Test Suite ID: TS-STAGE4-MEDIA
 * Component:     Stage 4 Local Media Cache (src/media/cache.ts)
 * Data Policy:   Synthetic fixtures + local loopback HTTP server only (no external network).
 */

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  buildMediaFileName,
  buildMediaOwnerIndex,
  cacheModelMedia,
  resolveMediaOwnerKey,
} from '../src/media/cache.js';
import { getPrimaryPortrait } from '../src/model-utils.js';
import { FamilyTreeModel } from '../src/types.js';

const FAKE_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const FAKE_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);

function makeSyntheticModel(baseUrl: string): FamilyTreeModel {
  return {
    meta: { privacyMode: 'redact', inputFile: 'synthetic.ged', customFields: {} },
    individuals: {
      I1: {
        id: 'I1',
        xref: '@I1@',
        names: [{ full: 'Søren Lindbæk', given: 'Søren', surname: 'Lindbæk', notes: [], sources: [] }],
        sex: 'M',
        events: [],
        attributes: [],
        familyIdsAsSpouse: ['F1'],
        familyIdsAsChild: [],
        mediaIds: ['M1', 'M_SHARED'],
        noteIds: [],
        inlineNotes: [],
        sources: [],
        customFields: {},
        isLiving: false,
      },
      I2: {
        id: 'I2',
        xref: '@I2@',
        names: [{ full: 'Anna Møller', given: 'Anna', surname: 'Møller', notes: [], sources: [] }],
        sex: 'F',
        events: [],
        attributes: [],
        familyIdsAsSpouse: ['F1'],
        familyIdsAsChild: [],
        mediaIds: ['M_SHARED', 'M_FAIL'],
        noteIds: [],
        inlineNotes: [],
        sources: [],
        customFields: {},
        isLiving: false,
      },
      I3: {
        id: 'I3',
        xref: '@I3@',
        names: [{ full: 'Clara Lindbæk', given: 'Clara', surname: 'Lindbæk', notes: [], sources: [] }],
        sex: 'F',
        events: [],
        attributes: [],
        familyIdsAsSpouse: [],
        familyIdsAsChild: ['F1'],
        mediaIds: ['M_LOCAL'],
        noteIds: [],
        inlineNotes: [],
        sources: [],
        customFields: {},
        isLiving: false,
      },
    },
    families: {
      F1: {
        id: 'F1',
        xref: '@F1@',
        husbandId: 'I1',
        wifeId: 'I2',
        childrenIds: ['I3'],
        events: [],
        mediaIds: ['M_FAM'],
        noteIds: [],
        inlineNotes: [],
        sources: [],
        customFields: {},
      },
    },
    sources: {},
    media: {
      M1: {
        id: 'M1',
        file: `${baseUrl}/soren.jpg`,
        form: 'jpg',
        title: 'Portrait of Søren',
        isPrimary: true,
        notes: ['Taken in Copenhagen'],
        customFields: {},
      },
      M_SHARED: {
        id: 'M_SHARED',
        file: `${baseUrl}/couple-photo`,
        title: 'Couple Photo',
        notes: ['Both tagged'],
        customFields: {},
      },
      M_FAIL: {
        id: 'M_FAIL',
        file: `${baseUrl}/expired.jpg`,
        form: 'jpg',
        title: 'Expired CDN URL',
        notes: [],
        customFields: {},
      },
      M_FAM: {
        id: 'M_FAM',
        file: `${baseUrl}/wedding.jpg`,
        form: 'jpg',
        title: 'Wedding Photo',
        notes: [],
        customFields: {},
      },
      M_LOCAL: {
        id: 'M_LOCAL',
        file: 'C:\\photos\\local-only.jpg',
        form: 'jpg',
        notes: [],
        customFields: {},
      },
    },
    notes: {},
  };
}

describe('TS-STAGE4-MEDIA: Local Media Cache', () => {
  let server: Server;
  let baseUrl: string;
  let hits: Record<string, number>;
  let tempRoot: string;

  before(async () => {
    hits = {};
    tempRoot = mkdtempSync(join(tmpdir(), 'gs-stage4-media-'));
    server = createServer((req, res) => {
      const path = req.url ?? '/';
      hits[path] = (hits[path] ?? 0) + 1;
      if (path === '/soren.jpg' || path === '/wedding.jpg') {
        res.writeHead(200, { 'Content-Type': 'image/jpeg' });
        res.end(FAKE_JPEG);
        return;
      }
      if (path === '/couple-photo') {
        res.writeHead(200, { 'Content-Type': 'image/png' });
        res.end(FAKE_PNG);
        return;
      }
      if (path === '/clip') {
        res.writeHead(200, { 'Content-Type': 'video/mp4' });
        res.end(FAKE_JPEG);
        return;
      }
      if (path === '/voice') {
        res.writeHead(200, { 'Content-Type': 'audio/mpeg' });
        res.end(FAKE_JPEG);
        return;
      }
      if (path === '/mystery') {
        res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
        res.end(FAKE_JPEG);
        return;
      }
      if (path === '/huge') {
        res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': '50000' });
        res.end(Buffer.alloc(50000, 0xaa));
        return;
      }
      if (path === '/expired.jpg') {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }
      res.writeHead(404);
      res.end('Not Found');
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('TC-MEDIA-01: Generates clean single-hyphen deterministic filenames and SHARED prefix', () => {
    const model = makeSyntheticModel(baseUrl);
    const index = buildMediaOwnerIndex(model);

    assert.equal(resolveMediaOwnerKey(index.get('M1') ?? []), 'I1');
    assert.equal(resolveMediaOwnerKey(index.get('M_SHARED') ?? []), 'SHARED');
    assert.equal(resolveMediaOwnerKey(index.get('M_FAM') ?? []), 'F1');

    assert.equal(buildMediaFileName('I1', 'M1', '.jpg'), 'I1-M1.jpg');
    assert.equal(buildMediaFileName('SHARED', 'M_SHARED', '.png'), 'SHARED-M_SHARED.png');
    assert.equal(buildMediaFileName('F1', 'OBJE_INLINE_1', '.jpg'), 'F1-OBJE_INLINE_1.jpg');
    assert.equal(buildMediaFileName('I1', 'M1', '.jpg').includes('__'), false);
  });

  it('TC-MEDIA-02: Downloads reachable URLs, infers extension from Content-Type, handles 403 gracefully', async () => {
    const mediaDir = join(tempRoot, 'cache-basic');
    const warnings: string[] = [];
    const model = makeSyntheticModel(baseUrl);

    const res = await cacheModelMedia(model, {
      mediaDir,
      onWarning: (msg) => warnings.push(msg),
    });

    assert.equal(res.summary.downloaded, 3);
    assert.equal(res.summary.failed, 1);
    assert.equal(res.summary.skippedNonUrl, 1);
    assert.equal(warnings.length, 1);

    assert.ok(res.model.media.M1.localFile);
    assert.equal(basename(res.model.media.M1.localFile!), 'I1-M1.jpg');
    assert.ok(res.model.media.M_SHARED.localFile);
    assert.equal(basename(res.model.media.M_SHARED.localFile!), 'SHARED-M_SHARED.png');
    assert.ok(res.model.media.M_FAM.localFile);
    assert.equal(basename(res.model.media.M_FAM.localFile!), 'F1-M_FAM.jpg');
    assert.equal(res.model.media.M_FAIL.localFile, undefined);
    assert.equal(res.model.media.M_LOCAL.localFile, undefined);

    // Metadata preserved verbatim on MediaObject
    assert.deepEqual(res.model.media.M1.notes, ['Taken in Copenhagen']);
    assert.equal(res.model.media.M1.title, 'Portrait of Søren');

    // No stray .part files left behind
    const files = readdirSync(mediaDir);
    assert.equal(files.some((f) => f.endsWith('.part')), false);
    assert.equal(existsSync(res.manifestPath), true);

    // Stage 2/3 shared helper picks localFile automatically
    const portrait = getPrimaryPortrait(res.model.individuals.I1, res.model);
    assert.equal(portrait?.isLocal, true);
    assert.equal(portrait?.src, res.model.media.M1.localFile);
  });

  it('TC-MEDIA-03: Skips already-cached files and known failed URLs on repeat run', async () => {
    const mediaDir = join(tempRoot, 'cache-basic');
    const beforeSoren = hits['/soren.jpg'] ?? 0;
    const beforeExpired = hits['/expired.jpg'] ?? 0;

    const res = await cacheModelMedia(makeSyntheticModel(baseUrl), {
      mediaDir,
      onWarning: () => {},
    });

    assert.equal(res.summary.cached, 3);
    assert.equal(res.summary.downloaded, 0);
    assert.equal(res.summary.skippedFailed, 1);
    assert.equal(hits['/soren.jpg'], beforeSoren);
    assert.equal(hits['/expired.jpg'], beforeExpired);
  });

  it('TC-MEDIA-04: Respects --person scope and --include-family-media', async () => {
    const mediaDir = join(tempRoot, 'cache-scoped');
    const model = makeSyntheticModel(baseUrl);

    const res = await cacheModelMedia(model, {
      mediaDir,
      personIds: ['I1'],
      scope: 'person',
      includeFamilyMedia: false,
      onWarning: () => {},
    });

    assert.equal(res.summary.targeted, 2); // M1 + M_SHARED
    assert.equal(res.summary.downloaded, 2);
    assert.ok(res.model.media.M1.localFile);
    assert.ok(res.model.media.M_SHARED.localFile);
    assert.equal(res.model.media.M_FAM.localFile, undefined);
    assert.equal(res.model.media.M_FAIL.localFile, undefined);

    const resWithFam = await cacheModelMedia(model, {
      mediaDir,
      personIds: ['I1'],
      scope: 'person',
      includeFamilyMedia: true,
      onWarning: () => {},
    });
    assert.equal(resWithFam.summary.cached, 2);
    assert.equal(resWithFam.summary.downloaded, 1); // M_FAM only
    assert.ok(resWithFam.model.media.M_FAM.localFile);
  });

  it('TC-MEDIA-05: Supports offline skipNetwork mode while reusing cached files', async () => {
    const mediaDir = join(tempRoot, 'cache-basic');
    const beforeHits = { ...hits };

    const res = await cacheModelMedia(makeSyntheticModel(baseUrl), {
      mediaDir,
      skipNetwork: true,
      onWarning: () => {},
    });

    assert.equal(res.summary.cached, 3);
    assert.equal(res.summary.downloaded, 0);
    assert.deepEqual(hits, beforeHits);
  });

  it('TC-MEDIA-06: Handles pre-aborted AbortSignal cleanly without corrupting manifest', async () => {
    const mediaDir = join(tempRoot, 'cache-abort');
    const controller = new AbortController();
    controller.abort();

    const res = await cacheModelMedia(makeSyntheticModel(baseUrl), {
      mediaDir,
      signal: controller.signal,
      onWarning: () => {},
    });

    assert.equal(res.summary.aborted, true);
    assert.equal(res.summary.downloaded, 0);
    assert.equal(existsSync(res.manifestPath), true);
  });

  it('TC-MEDIA-07: Preserves video/audio extensions and falls back to .bin (never .jpg) for unknown types', async () => {
    const mediaDir = join(tempRoot, 'cache-types');
    const model: FamilyTreeModel = {
      meta: { privacyMode: 'full', inputFile: 'synthetic.ged', customFields: {} },
      individuals: {},
      families: {},
      sources: {},
      notes: {},
      media: {
        M_VID: { id: 'M_VID', file: `${baseUrl}/clip`, notes: [], customFields: {} },
        M_AUD: { id: 'M_AUD', file: `${baseUrl}/voice`, notes: [], customFields: {} },
        M_UNK: { id: 'M_UNK', file: `${baseUrl}/mystery`, notes: [], customFields: {} },
      },
    };

    const res = await cacheModelMedia(model, { mediaDir, onWarning: () => {} });
    assert.equal(res.summary.downloaded, 3);
    assert.equal(basename(res.model.media.M_VID.localFile!), 'UNLINKED-M_VID.mp4');
    assert.equal(basename(res.model.media.M_AUD.localFile!), 'UNLINKED-M_AUD.mp3');
    assert.equal(basename(res.model.media.M_UNK.localFile!), 'UNLINKED-M_UNK.bin');
  });

  it('TC-MEDIA-08: Enforces maxBytes guard, limit cap, retryFailed, and force re-download', async () => {
    const mediaDir = join(tempRoot, 'cache-guards');
    const model: FamilyTreeModel = {
      meta: { privacyMode: 'full', inputFile: 'synthetic.ged', customFields: {} },
      individuals: {},
      families: {},
      sources: {},
      notes: {},
      media: {
        M_HUGE: { id: 'M_HUGE', file: `${baseUrl}/huge`, form: 'jpg', notes: [], customFields: {} },
        M_A: { id: 'M_A', file: `${baseUrl}/soren.jpg`, form: 'jpg', notes: [], customFields: {} },
        M_B: { id: 'M_B', file: `${baseUrl}/wedding.jpg`, form: 'jpg', notes: [], customFields: {} },
      },
    };

    // Limit to 2 attempts: M_HUGE rejected by maxBytes (2048), M_A succeeds, M_B skipped by limit
    const r1 = await cacheModelMedia(model, {
      mediaDir,
      maxBytes: 2048,
      limit: 2,
      onWarning: () => {},
    });
    assert.equal(r1.summary.failed, 1);
    assert.equal(r1.summary.downloaded, 1);
    assert.equal(r1.summary.skippedLimit, 1);
    assert.equal(readdirSync(mediaDir).some((f) => f.endsWith('.part')), false);

    // Retry with higher maxBytes: M_HUGE and M_B now succeed, M_A reused from cache
    const r2 = await cacheModelMedia(model, {
      mediaDir,
      maxBytes: 100000,
      retryFailed: true,
      onWarning: () => {},
    });
    assert.equal(r2.summary.cached, 1);
    assert.equal(r2.summary.downloaded, 2);
    assert.equal(r2.summary.failed, 0);

    // Force re-download refreshes all 3
    const r3 = await cacheModelMedia(model, {
      mediaDir,
      maxBytes: 100000,
      force: true,
      onWarning: () => {},
    });
    assert.equal(r3.summary.downloaded, 3);
    assert.equal(r3.summary.cached, 0);
  });
});
