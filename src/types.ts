/** Privacy filtering mode applied to living individuals and their media. */
export type PrivacyMode = 'full' | 'redact' | 'exclude';

/** Raw node in the parsed GEDCOM 5.5.1 AST. */
export interface GedcomNode {
  level: number;
  xref?: string;
  tag: string;
  value: string;
  line: number;
  children: GedcomNode[];
}

export type DateKind =
  | 'exact'
  | 'about'
  | 'calculated'
  | 'estimated'
  | 'before'
  | 'after'
  | 'between'
  | 'from_to'
  | 'from'
  | 'to'
  | 'interpreted'
  | 'phrase'
  | 'unknown';

export type CalendarType = 'GREGORIAN' | 'JULIAN' | 'HEBREW' | 'FRENCH_R';

/** Structured representation of a GEDCOM 5.5.1 date value (including ranges and qualifiers). */
export interface GedcomDate {
  raw: string;
  kind: DateKind;
  calendar: CalendarType;
  year?: number;
  month?: number;
  day?: number;
  startQualifier?: DateKind;
  endYear?: number;
  endMonth?: number;
  endDay?: number;
  endQualifier?: DateKind;
  phrase?: string;
}

export interface SourceCitation {
  sourceId?: string;
  page?: string;
  quality?: number;
  text?: string;
  notes: string[];
  customFields?: Record<string, string[]>;
}

export interface EventRecord {
  tag: string;
  type?: string;
  date?: GedcomDate;
  place?: string;
  address?: string;
  age?: string;
  cause?: string;
  description?: string;
  email?: string;
  phone?: string;
  website?: string;
  notes: string[];
  sources: SourceCitation[];
  mediaIds: string[];
  customFields?: Record<string, string[]>;
}

export interface NameRecord {
  full: string;
  given?: string;
  surname?: string;
  prefix?: string;
  suffix?: string;
  nickname?: string;
  marriedName?: string;
  formerName?: string;
  type?: string;
  notes: string[];
  sources: SourceCitation[];
}

export interface Individual {
  id: string;
  xref: string;
  names: NameRecord[];
  sex: 'M' | 'F' | 'X' | 'U';
  birth?: EventRecord;
  death?: EventRecord;
  burial?: EventRecord;
  events: EventRecord[];
  attributes: EventRecord[];
  familyIdsAsSpouse: string[];
  familyIdsAsChild: string[];
  mediaIds: string[];
  noteIds: string[];
  inlineNotes: string[];
  sources: SourceCitation[];
  customFields: Record<string, string[]>;
  isLiving: boolean;
  livingReason?: string;
}

export interface Family {
  id: string;
  xref: string;
  husbandId?: string;
  wifeId?: string;
  childrenIds: string[];
  events: EventRecord[];
  mediaIds: string[];
  noteIds: string[];
  inlineNotes: string[];
  sources: SourceCitation[];
  customFields: Record<string, string[]>;
}

export interface Source {
  id: string;
  xref: string;
  title?: string;
  author?: string;
  publication?: string;
  repository?: string;
  text?: string;
  mediaIds: string[];
  noteIds: string[];
  inlineNotes: string[];
  customFields: Record<string, string[]>;
}

export interface MediaObject {
  id: string;
  xref?: string;
  file?: string;
  /** Optional local cached file path (populated in Stage 4 or media caching). */
  localFile?: string;
  form?: string;
  title?: string;
  album?: string;
  date?: GedcomDate;
  place?: string;
  isPrimary?: boolean;
  isCutout?: boolean;
  position?: string;
  fileSize?: number;
  photoRin?: string;
  notes: string[];
  customFields: Record<string, string[]>;
}

export interface NoteRecord {
  id: string;
  xref?: string;
  text: string;
}

export interface TreeMeta {
  source?: string;
  sourceName?: string;
  version?: string;
  encoding?: string;
  exportedAt?: string;
  file?: string;
  /** Basename of the input `.ged` file processed by Stage 1. */
  inputFile?: string;
  /** SHA-256 hex digest of the raw input `.ged` bytes for reproducibility. */
  inputSha256?: string;
  privacyMode: PrivacyMode;
  customFields: Record<string, string[]>;
}

/** Top-level normalized genealogy model written to `output/model.json` and consumed by Stages 2–5. */
export interface FamilyTreeModel {
  meta: TreeMeta;
  individuals: Record<string, Individual>;
  families: Record<string, Family>;
  sources: Record<string, Source>;
  media: Record<string, MediaObject>;
  notes: Record<string, NoteRecord>;
}
