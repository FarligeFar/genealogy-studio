import { CalendarType, DateKind, GedcomDate } from './types.js';

const MONTHS: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
};

const CALENDAR_MAP: Record<string, CalendarType> = {
  '@#DGREGORIAN@': 'GREGORIAN',
  '@#DJULIAN@': 'JULIAN',
  '@#DHEBREW@': 'HEBREW',
  '@#DFRENCH R@': 'FRENCH_R',
};

interface DateParts {
  year?: number;
  month?: number;
  day?: number;
}

/**
 * Parse a single simple date token sequence (`DD MMM YYYY`, `MMM YYYY`, or `YYYY`).
 */
function parseSimpleDate(text: string): DateParts | undefined {
  const tokens = text.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return undefined;

  // Handle "DD MMM YYYY"
  if (tokens.length === 3) {
    const day = Number(tokens[0]);
    const month = MONTHS[tokens[1]];
    const year = parseYearToken(tokens[2]);
    if (Number.isInteger(day) && day >= 1 && day <= 31 && month && year !== undefined) {
      return { day, month, year };
    }
  }

  // Handle "MMM YYYY"
  if (tokens.length === 2) {
    const month = MONTHS[tokens[0]];
    const year = parseYearToken(tokens[1]);
    if (month && year !== undefined) {
      return { month, year };
    }
  }

  // Handle "YYYY"
  if (tokens.length === 1) {
    const year = parseYearToken(tokens[0]);
    if (year !== undefined) {
      return { year };
    }
  }

  return undefined;
}

/**
 * Parse a 1–4 digit year token, supporting dual-year notation (e.g. `1723/24`).
 */
function parseYearToken(token: string): number | undefined {
  // Support dual-year notation like "1723/24" -> 1724 or "1723/1724"
  const dual = /^(\d{3,4})\/\d{1,4}$/.exec(token);
  const base = dual ? dual[1] : token;
  if (!/^\d{1,4}$/.test(base)) return undefined;
  const num = Number(base);
  return Number.isFinite(num) ? num : undefined;
}

/**
 * Parse a GEDCOM 5.5.1 date value into a structured GedcomDate.
 */
export function parseGedcomDate(rawInput: string): GedcomDate {
  const raw = rawInput.trim();
  if (!raw) {
    return { raw: rawInput, kind: 'unknown', calendar: 'GREGORIAN' };
  }

  let working = raw;
  let calendar: CalendarType = 'GREGORIAN';

  // Extract optional calendar escape prefix
  const calMatch = /^(@#D[A-Z ]+@)\s*(.*)$/i.exec(working);
  if (calMatch) {
    const calKey = calMatch[1].toUpperCase();
    if (CALENDAR_MAP[calKey]) {
      calendar = CALENDAR_MAP[calKey];
    }
    working = calMatch[2].trim();
  }

  // Date phrase in parentheses: "(phrase)"
  if (/^\(.*\)$/.test(working)) {
    return {
      raw,
      kind: 'phrase',
      calendar,
      phrase: working.slice(1, -1).trim(),
    };
  }

  // Interpreted date: "INT <date> (<phrase>)"
  const intMatch = /^INT\s+(.+?)\s*\((.+)\)$/i.exec(working);
  if (intMatch) {
    const parts = parseSimpleDate(intMatch[1]);
    return {
      raw,
      kind: 'interpreted',
      calendar,
      ...parts,
      phrase: intMatch[2].trim(),
    };
  }

  const QUALIFIER_PREFIXES: Array<[RegExp, DateKind]> = [
    [/^ABT\s+(.+)$/i, 'about'],
    [/^CAL\s+(.+)$/i, 'calculated'],
    [/^EST\s+(.+)$/i, 'estimated'],
    [/^BEF\s+(.+)$/i, 'before'],
    [/^AFT\s+(.+)$/i, 'after'],
  ];

  const parseEndpoint = (endpoint: string): { parts?: DateParts; qualifier?: DateKind } => {
    const trimmed = endpoint.trim();
    for (const [re, kind] of QUALIFIER_PREFIXES) {
      const m = re.exec(trimmed);
      if (m) {
        return { parts: parseSimpleDate(m[1]), qualifier: kind };
      }
    }
    return { parts: parseSimpleDate(trimmed) };
  };

  // Range: "BET <d1> AND <d2>"
  const betMatch = /^BET\s+(.+?)\s+AND\s+(.+)$/i.exec(working);
  if (betMatch) {
    const start = parseEndpoint(betMatch[1]);
    const end = parseEndpoint(betMatch[2]);
    return {
      raw,
      kind: 'between',
      calendar,
      ...start.parts,
      ...(start.qualifier ? { startQualifier: start.qualifier } : {}),
      ...(end.parts?.year !== undefined ? { endYear: end.parts.year } : {}),
      ...(end.parts?.month !== undefined ? { endMonth: end.parts.month } : {}),
      ...(end.parts?.day !== undefined ? { endDay: end.parts.day } : {}),
      ...(end.qualifier ? { endQualifier: end.qualifier } : {}),
    };
  }

  // Period: "FROM <d1> TO <d2>"
  const fromToMatch = /^FROM\s+(.+?)\s+TO\s+(.+)$/i.exec(working);
  if (fromToMatch) {
    const start = parseEndpoint(fromToMatch[1]);
    const end = parseEndpoint(fromToMatch[2]);
    return {
      raw,
      kind: 'from_to',
      calendar,
      ...start.parts,
      ...(start.qualifier ? { startQualifier: start.qualifier } : {}),
      ...(end.parts?.year !== undefined ? { endYear: end.parts.year } : {}),
      ...(end.parts?.month !== undefined ? { endMonth: end.parts.month } : {}),
      ...(end.parts?.day !== undefined ? { endDay: end.parts.day } : {}),
      ...(end.qualifier ? { endQualifier: end.qualifier } : {}),
    };
  }

  // Single-qualifier prefixes
  const prefixes: Array<[RegExp, DateKind]> = [
    [/^ABT\s+(.+)$/i, 'about'],
    [/^CAL\s+(.+)$/i, 'calculated'],
    [/^EST\s+(.+)$/i, 'estimated'],
    [/^BEF\s+(.+)$/i, 'before'],
    [/^AFT\s+(.+)$/i, 'after'],
    [/^FROM\s+(.+)$/i, 'from'],
    [/^TO\s+(.+)$/i, 'to'],
  ];

  for (const [re, kind] of prefixes) {
    const m = re.exec(working);
    if (m) {
      const parts = parseSimpleDate(m[1]);
      return {
        raw,
        kind,
        calendar,
        ...parts,
      };
    }
  }

  // Exact date
  const exact = parseSimpleDate(working);
  if (exact) {
    return {
      raw,
      kind: 'exact',
      calendar,
      ...exact,
    };
  }

  // Fallback: try extracting a 4-digit year if present in a free-form date
  const yearFallback = /\b(\d{4})\b/.exec(working);
  if (yearFallback) {
    return {
      raw,
      kind: 'phrase',
      calendar,
      year: Number(yearFallback[1]),
      phrase: working,
    };
  }

  return {
    raw,
    kind: 'unknown',
    calendar,
    phrase: working,
  };
}

/**
 * Convert a GedcomDate to its earliest possible comparable day count.
 * Uses a fixed 366-day year / 31-day month monotonic mapping for fast ordering.
 * Returns undefined if no year is present.
 */
export function dateToEarliestDays(d?: GedcomDate): number | undefined {
  if (!d || d.year === undefined) return undefined;
  const month = d.month ?? 1;
  const day = d.day ?? 1;
  return d.year * 366 + month * 31 + day;
}

/**
 * Convert a GedcomDate to its latest possible comparable day count.
 * Returns undefined if no year is present.
 */
export function dateToLatestDays(d?: GedcomDate): number | undefined {
  if (!d || d.year === undefined) return undefined;
  const year = d.endYear ?? d.year;
  const month =
    d.endYear !== undefined ? (d.endMonth ?? 12) : (d.endMonth ?? d.month ?? 12);
  const day =
    d.endYear !== undefined || d.endMonth !== undefined
      ? (d.endDay ?? 31)
      : (d.endDay ?? d.day ?? 31);
  return year * 366 + month * 31 + day;
}

/**
 * Returns true only if date `a` is strictly before date `b` even accounting
 * for partial dates (e.g., "1925" is not strictly before "16 OCT 1925").
 */
export function isDateStrictlyBefore(a?: GedcomDate, b?: GedcomDate): boolean {
  const aLatest = dateToLatestDays(a);
  const bEarliest = dateToEarliestDays(b);
  if (aLatest === undefined || bEarliest === undefined) return false;
  return aLatest < bEarliest;
}

/**
 * Convert a GedcomDate to a comparable numeric timestamp (approx days since year 0)
 * for chronological ordering. Returns undefined if no year.
 */
export function dateToComparableDays(d?: GedcomDate): number | undefined {
  return dateToEarliestDays(d);
}
