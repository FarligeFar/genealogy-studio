/**
 * Shared, stage-agnostic text sanitization and decoding utilities.
 * Reused across Stage 1 ingestion and Stages 2–5 presentation renderers.
 */

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  oslash: 'ø',
  Oslash: 'Ø',
  aring: 'å',
  Aring: 'Å',
  aelig: 'æ',
  AElig: 'Æ',
  auml: 'ä',
  Auml: 'Ä',
  ouml: 'ö',
  Ouml: 'Ö',
  uuml: 'ü',
  Uuml: 'Ü',
  szlig: 'ß',
  eacute: 'é',
  Eacute: 'É',
  egrave: 'è',
  ecirc: 'ê',
  ccedil: 'ç',
  ntilde: 'ñ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  acute: '´',
  bull: '•',
  raquo: '»',
  laquo: '«',
  hellip: '…',
  copy: '©',
  reg: '®',
  deg: '°',
  sect: '§',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
};

const CSS_PROP_MARKER =
  '(?:font-family|font-variant-|box-sizing|letter-spacing|word-spacing|background-color|text-decoration-|text-transform|text-indent|orphans\\s*:\\s*\\d|widows\\s*:\\s*\\d|-webkit-text-stroke|white-space\\s*:\\s*normal|margin-(?:left|right|top|bottom)|padding-(?:left|right|top|bottom)|!important|data-[a-z0-9-]+\\s*=)';

function decodeHtmlEntities(str: string): string {
  return str.replace(/&(#x?[0-9a-fA-F]+|[A-Za-z]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const cp = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    if (entity.startsWith('#')) {
      const cp = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    return NAMED_ENTITIES[entity] ?? full;
  });
}

function stripHtmlTags(str: string): string {
  return str
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|DSCR|DESCRIPTION)>/gi, '\n')
    .replace(
      /<(p|div|li|ul|ol|table|tr|td|th|h[1-6]|span|b|strong|i|em|u|a|DSCR|DESCRIPTION)(\s[^>]*)?>/gi,
      ''
    )
    .replace(/<[^>]+>/g, '');
}

function stripBrokenInlineCss(str: string): string {
  let out = str;
  // Remove leaked/split HTML attribute or inline CSS fragments ending with `">`
  // (e.g. `>0px !important;">; margin-left: 0px !important;" data-path-to-node="2,2,1,1,0">`)
  out = out.replace(
    new RegExp(`^[^\\n]*${CSS_PROP_MARKER}[^\\n]*">`, 'gim'),
    ''
  );
  out = out.replace(
    new RegExp(`[^\\n]*?${CSS_PROP_MARKER}[^\\n]*?">`, 'gi'),
    ''
  );
  // Trailing truncated CSS fragment at end of line without closing `">`
  out = out.replace(
    new RegExp(`(?:[a-z-]+:\\s*[^;\\n]+;\\s*)*[^;\\n]*${CSS_PROP_MARKER}[^\\n]*`, 'gi'),
    ''
  );
  // Standalone truncated multi-declaration CSS leftovers
  out = out.replace(/(?:^|\n)\s*"?(?:[a-z-]+:\s*[^;\n]+;\s*){2,}[^\n]*$/gim, '');
  return out;
}

/**
 * Clean vendor-exported rich text (such as GEDCOM `NOTE` fields containing
 * HTML tags, HTML entities, double-encoded markup, or truncated inline CSS)
 * into clean, readable UTF-8 plain text.
 */
export function cleanNoteText(raw: string): string {
  let text = stripHtmlTags(raw);
  text = decodeHtmlEntities(text);
  text = decodeHtmlEntities(text);
  text = stripHtmlTags(text);
  text = stripBrokenInlineCss(text);

  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Decode `application/x-www-form-urlencoded` values (such as percent-encoded
 * `WWW` tags where spaces are `+`). Returns the raw string if decoding fails.
 */
export function decodeFormUrl(raw: string): string {
  try {
    return decodeURIComponent(raw.replace(/\+/g, ' '));
  } catch {
    return raw;
  }
}

const PLACE_ALIASES: Array<[RegExp, string]> = [
  [/\b(danmark|dk)\b/g, 'denmark'],
  [/\bcopenhagen\b/g, 'københavn'],
  [/\bsverige\b/g, 'sweden'],
  [/\bnorge\b/g, 'norway'],
  [/\btyskland\b/g, 'germany'],
];

/**
 * Normalize a place or fact string for bilingual duplicate detection
 * (e.g., matching "Danmark" / "DK" with "Denmark", "Norge" with "Norway").
 */
export function normalizePlaceKey(place: string): string {
  let key = place
    .toLowerCase()
    .replace(/\s*,\s*/g, ', ')
    .replace(/[.,;:\-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of PLACE_ALIASES) {
    key = key.replace(pattern, replacement);
  }
  return key;
}

/**
 * Escape text for safe insertion into HTML5 content and attribute values.
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escape text for safe insertion into XML / SVG content and attribute values.
 */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
