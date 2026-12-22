/**
 * ============================================================================
 * IEEE 829 Test Specification — Stage 1: GEDCOM Encoding Detector & Decoder
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-STAGE1-ENCODING
 * 2. Test Items: `src/encoding.ts` (`decodeGedcomBuffer`, `decodeAnsel`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify automatic detection and decoding of UTF-8, UTF-16 LE/BE,
 *    Windows-1252 (ANSI), and legacy GEDCOM ANSEL byte streams into Unicode.
 *
 * 4. Input / Preconditions:
 *    Synthetic byte buffers constructed in memory with BOMs or `1 CHAR` headers.
 *
 * 5. Test Cases:
 *    - TC-ENC-01: Decodes UTF-8 with BOM and preserves Nordic characters.
 *    - TC-ENC-02: Decodes UTF-16LE and UTF-16BE with BOMs.
 *    - TC-ENC-03: Decodes Windows-1252 (`CHAR ANSI`) extended Latin characters.
 *    - TC-ENC-04: Decodes legacy GEDCOM ANSEL spacing and combining diacritics.
 *    - TC-ENC-05: Rejoins multi-byte UTF-8 characters split across CONC breaks.
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decodeGedcomBuffer } from '../src/encoding.js';

describe('TS-STAGE1-ENCODING: GEDCOM Encoding Detector & Decoder', () => {
  it('TC-ENC-01: decodes UTF-8 with BOM', () => {
    const content = '0 HEAD\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Søren /Ågård/\n0 TRLR\n';
    const buf = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(content, 'utf8')]);
    const res = decodeGedcomBuffer(buf);
    assert.equal(res.detectedEncoding, 'UTF-8 (BOM)');
    assert.ok(res.text.includes('Søren /Ågård/'));
  });

  it('TC-ENC-02: decodes UTF-16LE and UTF-16BE with BOM', () => {
    const content = '0 HEAD\n1 CHAR UNICODE\n0 @I1@ INDI\n1 NAME Müller /Østergård/\n0 TRLR\n';

    const leBuf = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(content, 'utf16le')]);
    const leRes = decodeGedcomBuffer(leBuf);
    assert.equal(leRes.detectedEncoding, 'UTF-16LE (BOM)');
    assert.ok(leRes.text.includes('Müller /Østergård/'));

    // Swap bytes for UTF-16BE
    const body = Buffer.from(content, 'utf16le');
    for (let i = 0; i < body.length; i += 2) {
      const tmp = body[i];
      body[i] = body[i + 1];
      body[i + 1] = tmp;
    }
    const beBuf = Buffer.concat([Buffer.from([0xfe, 0xff]), body]);
    const beRes = decodeGedcomBuffer(beBuf);
    assert.equal(beRes.detectedEncoding, 'UTF-16BE (BOM)');
    assert.ok(beRes.text.includes('Müller /Østergård/'));
  });

  it('TC-ENC-03: decodes Windows-1252 (CHAR ANSI)', () => {
    // 0xF8 = ø, 0xE6 = æ, 0xE5 = å in Windows-1252
    const prefix = Buffer.from('0 HEAD\n1 CHAR ANSI\n0 @I1@ INDI\n1 NAME S', 'ascii');
    const nameBytes = Buffer.from([0xf8, 0x72, 0x65, 0x6e, 0x20, 0x2f, 0xc6, 0x72, 0xf8, 0x2f]); // øren /Ærø/
    const suffix = Buffer.from('\n0 TRLR\n', 'ascii');
    const buf = Buffer.concat([prefix, nameBytes, suffix]);

    const res = decodeGedcomBuffer(buf);
    assert.equal(res.detectedEncoding, 'Windows-1252 (ANSI)');
    assert.ok(res.text.includes('Søren /Ærø/'));
  });

  it('TC-ENC-04: decodes legacy GEDCOM ANSEL with spacing and combining marks', () => {
    // In ANSEL: 0xB2 = ø, 0xEA + 'a' = å (combining ring above precedes 'a'), 0xE8 + 'u' = ü
    const prefix = Buffer.from('0 HEAD\n1 CHAR ANSEL\n0 @I1@ INDI\n1 NAME S', 'ascii');
    const nameBytes = Buffer.from([0xb2, 0x72, 0x65, 0x6e, 0x20, 0xea, 0x61, 0x20, 0x6d, 0xe8, 0x75, 0x6c, 0x6c, 0x65, 0x72]);
    const suffix = Buffer.from('\n0 TRLR\n', 'ascii');
    const buf = Buffer.concat([prefix, nameBytes, suffix]);

    const res = decodeGedcomBuffer(buf);
    assert.equal(res.detectedEncoding, 'ANSEL');
    assert.ok(res.text.includes('Søren å müller'));
  });

  it('TC-ENC-05: rejoins multi-byte UTF-8 characters split across CONC line breaks', () => {
    // 2-byte UTF-8 'æ' (0xC3 0xA6) split across CRLF + "3 CONC "
    const header = Buffer.from('0 HEAD\r\n1 CHAR UTF-8\r\n0 @N1@ NOTE\r\n2 TEXT H', 'ascii');
    const splitAe = Buffer.from([0xc3, 0x0d, 0x0a, 0x33, 0x20, 0x43, 0x4f, 0x4e, 0x43, 0x20, 0xa6]);
    const tail = Buffer.from('nder\r\n0 TRLR\r\n', 'ascii');
    const res = decodeGedcomBuffer(Buffer.concat([header, splitAe, tail]));

    assert.equal(res.detectedEncoding, 'UTF-8');
    assert.ok(!res.text.includes('\uFFFD'), 'Should not contain replacement character');
    assert.ok(res.text.includes('Hæ\r\n3 CONC nder'));
  });
});
