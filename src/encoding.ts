export interface DecodedGedcom {
  text: string;
  detectedEncoding: string;
}

// GEDCOM ANSEL (ANSI/NISO Z39.47) spacing extended characters -> Unicode
const ANSEL_SPACING: Record<number, string> = {
  0xa1: 'Ł',
  0xa2: 'Ø',
  0xa3: 'Đ',
  0xa4: 'Þ',
  0xa5: 'Æ',
  0xa6: 'Œ',
  0xa7: 'ʹ',
  0xa8: '·',
  0xa9: '♭',
  0xaa: '®',
  0xab: '±',
  0xac: 'Ơ',
  0xad: 'Ư',
  0xae: 'ʼ',
  0xb0: 'ʻ',
  0xb1: 'ł',
  0xb2: 'ø',
  0xb3: 'đ',
  0xb4: 'þ',
  0xb5: 'æ',
  0xb6: 'œ',
  0xb7: 'ʺ',
  0xb8: 'ı',
  0xb9: '£',
  0xba: 'ð',
  0xbc: 'ơ',
  0xbd: 'ư',
  0xc0: '°',
  0xc1: 'ℓ',
  0xc2: '℗',
  0xc3: '©',
  0xc4: '♯',
  0xc5: '¿',
  0xc6: '¡',
  0xcf: 'ß',
};

// GEDCOM ANSEL combining marks (0xE0..0xFE precede the base character in ANSEL)
const ANSEL_COMBINING: Record<number, string> = {
  0xe0: '\u0309', // hook above
  0xe1: '\u0300', // grave
  0xe2: '\u0301', // acute
  0xe3: '\u0302', // circumflex
  0xe4: '\u0303', // tilde
  0xe5: '\u0304', // macron
  0xe6: '\u0306', // breve
  0xe7: '\u0307', // dot above
  0xe8: '\u0308', // diaeresis (umlaut)
  0xe9: '\u030c', // caron
  0xea: '\u030a', // ring above (e.g. å)
  0xeb: '\u0361', // ligature left half
  0xec: '\u0361', // ligature right half
  0xed: '\u0315', // comma above right
  0xee: '\u030b', // double acute
  0xef: '\u0310', // candrabindu
  0xf0: '\u0327', // cedilla
  0xf1: '\u0328', // ogonek
  0xf2: '\u0323', // dot below
  0xf3: '\u0324', // diaeresis below
  0xf4: '\u0325', // ring below
  0xf5: '\u0333', // double low line
  0xf6: '\u0332', // low line
  0xf7: '\u0326', // comma below
  0xf8: '\u031c', // left half ring below
  0xf9: '\u032e', // breve below
  0xfe: '\u0313', // comma above
};

/**
 * Decode a GEDCOM ANSEL byte buffer into NFC-normalized Unicode text.
 * In ANSEL, combining marks precede their base character; in Unicode they follow it.
 */
export function decodeAnsel(buf: Buffer): string {
  const out: string[] = [];
  let pendingCombining = '';

  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b < 0x80) {
      out.push(String.fromCharCode(b));
      if (pendingCombining) {
        out.push(pendingCombining);
        pendingCombining = '';
      }
      continue;
    }

    const comb = ANSEL_COMBINING[b];
    if (comb) {
      pendingCombining += comb;
      continue;
    }

    const mapped = ANSEL_SPACING[b] ?? String.fromCharCode(b);
    out.push(mapped);
    if (pendingCombining) {
      out.push(pendingCombining);
      pendingCombining = '';
    }
  }

  return out.join('').normalize('NFC');
}

function extractHeaderCharset(buf: Buffer): string | undefined {
  // Scan the first 2 KB as latin1 to locate `1 CHAR <VALUE>`
  const preview = buf.subarray(0, Math.min(buf.length, 2048)).toString('latin1');
  const match = /(?:^|\r?\n)1\s+CHAR\s+([^\r\n]+)/i.exec(preview);
  return match ? match[1].trim().toUpperCase() : undefined;
}

/**
 * Repair multi-byte UTF-8 characters split across a GEDCOM `CONC` line break
 * (e.g., `H<0xC3>\r\n3 CONC <0xA6>nder` → `H<0xC3 0xA6>\r\n3 CONC nder`).
 * Returns the original buffer unchanged when no split sequences are present.
 */
function expectedUtf8Length(leadByte: number): number {
  if (leadByte >= 0xc2 && leadByte <= 0xdf) return 2;
  if (leadByte >= 0xe0 && leadByte <= 0xef) return 3;
  if (leadByte >= 0xf0 && leadByte <= 0xf4) return 4;
  return 0;
}

function isContinuationByte(b: number): boolean {
  return b >= 0x80 && b <= 0xbf;
}

export function rejoinSplitUtf8AcrossConc(buf: Buffer): Buffer {
  // Fast check: scan for LF (0x0A) preceded by a byte >= 0x80 (ignoring CR)
  const parts: Buffer[] = [];
  let lastCopied = 0;
  let modified = false;
  let i = 0;

  while (i < buf.length) {
    if (buf[i] !== 0x0a) {
      i += 1;
      continue;
    }

    const eolEnd = i + 1;
    const eolStart = i > 0 && buf[i - 1] === 0x0d ? i - 1 : i;
    const prevByteIdx = eolStart - 1;
    if (prevByteIdx < 0 || buf[prevByteIdx] < 0x80) {
      i += 1;
      continue;
    }

    // Walk back up to 3 bytes to see if the previous line ends in an incomplete UTF-8 sequence
    let leadIdx = -1;
    let missing = 0;
    for (let back = 0; back < 3 && prevByteIdx - back >= 0; back += 1) {
      const idx = prevByteIdx - back;
      const b = buf[idx];
      if (isContinuationByte(b)) continue;
      const expected = expectedUtf8Length(b);
      if (expected > 0) {
        const have = back + 1;
        if (have < expected) {
          leadIdx = idx;
          missing = expected - have;
        }
      }
      break;
    }

    if (leadIdx < 0 || missing <= 0) {
      i += 1;
      continue;
    }

    // Check if the next line is `<digits> CONC <continuation bytes>`
    let p = eolEnd;
    let digits = 0;
    while (p < buf.length && buf[p] >= 0x30 && buf[p] <= 0x39) {
      p += 1;
      digits += 1;
    }
    if (
      digits > 0 &&
      p + 6 <= buf.length &&
      buf[p] === 0x20 &&
      buf[p + 1] === 0x43 && // C
      buf[p + 2] === 0x4f && // O
      buf[p + 3] === 0x4e && // N
      buf[p + 4] === 0x43 && // C
      buf[p + 5] === 0x20
    ) {
      const payloadStart = p + 6;
      let canTake = 0;
      while (
        canTake < missing &&
        payloadStart + canTake < buf.length &&
        isContinuationByte(buf[payloadStart + canTake])
      ) {
        canTake += 1;
      }

      if (canTake === missing) {
        // Move continuation bytes from after `CONC ` to before the line break
        parts.push(buf.subarray(lastCopied, eolStart));
        parts.push(buf.subarray(payloadStart, payloadStart + canTake));
        parts.push(buf.subarray(eolStart, payloadStart));
        lastCopied = payloadStart + canTake;
        modified = true;
        i = lastCopied;
        continue;
      }
    }

    i += 1;
  }

  if (!modified) return buf;
  parts.push(buf.subarray(lastCopied));
  return Buffer.concat(parts);
}

/**
 * Detect and decode a raw `.ged` file Buffer into a UTF-8 JavaScript string.
 * Supports UTF-8 (with/without BOM), UTF-16 LE/BE, Windows-1252/ANSI, ISO-8859-1,
 * Macintosh, ASCII, and legacy GEDCOM ANSEL.
 */
export function decodeGedcomBuffer(buf: Buffer): DecodedGedcom {
  // 1. Check BOMs first
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return {
      text: new TextDecoder('utf-8').decode(rejoinSplitUtf8AcrossConc(buf.subarray(3))),
      detectedEncoding: 'UTF-8 (BOM)',
    };
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return {
      text: new TextDecoder('utf-16le').decode(buf.subarray(2)),
      detectedEncoding: 'UTF-16LE (BOM)',
    };
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return {
      text: new TextDecoder('utf-16be').decode(buf.subarray(2)),
      detectedEncoding: 'UTF-16BE (BOM)',
    };
  }

  // 2. Check `1 CHAR` header tag
  const charHeader = extractHeaderCharset(buf);
  if (charHeader === 'UTF-8' || charHeader === 'UTF8') {
    return {
      text: new TextDecoder('utf-8').decode(rejoinSplitUtf8AcrossConc(buf)),
      detectedEncoding: 'UTF-8',
    };
  }
  if (charHeader === 'UNICODE') {
    return {
      text: new TextDecoder('utf-16le').decode(buf),
      detectedEncoding: 'UTF-16LE (UNICODE)',
    };
  }
  if (charHeader === 'ANSI' || charHeader === 'WINDOWS-1252' || charHeader === 'CP1252') {
    return {
      text: new TextDecoder('windows-1252').decode(buf),
      detectedEncoding: 'Windows-1252 (ANSI)',
    };
  }
  if (charHeader === 'ISO-8859-1' || charHeader === 'LATIN1' || charHeader === 'IBMPC') {
    return {
      text: new TextDecoder('iso-8859-1').decode(buf),
      detectedEncoding: charHeader,
    };
  }
  if (charHeader === 'MACINTOSH' || charHeader === 'MAC') {
    return {
      text: new TextDecoder('macintosh').decode(buf),
      detectedEncoding: 'Macintosh',
    };
  }
  if (charHeader === 'ANSEL') {
    return {
      text: decodeAnsel(buf),
      detectedEncoding: 'ANSEL',
    };
  }
  if (charHeader === 'ASCII') {
    return {
      text: new TextDecoder('utf-8').decode(buf),
      detectedEncoding: 'ASCII',
    };
  }

  // 3. Fallback: try strict UTF-8, otherwise Windows-1252
  try {
    return {
      text: new TextDecoder('utf-8', { fatal: true }).decode(buf),
      detectedEncoding: 'UTF-8 (auto)',
    };
  } catch {
    return {
      text: new TextDecoder('windows-1252').decode(buf),
      detectedEncoding: 'Windows-1252 (fallback)',
    };
  }
}
