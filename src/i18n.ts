/**
 * Shared, strongly-typed localization (i18n) registry for all Genealogy Studio stages.
 * Code and CLI identifiers remain English; output artifacts (books, charts, websites,
 * slides) select a locale via `--lang en|da`.
 */

export type LocaleCode = 'en' | 'da';

export interface LocaleStrings {
  code: LocaleCode;
  htmlLang: string;
  collation: string;
  months: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  date: {
    about: string;
    calculated: string;
    estimated: string;
    before: string;
    after: string;
    between: string;
    and: string;
    from: string;
    to: string;
    until: string;
    bornPrefix: string;
    diedPrefix: string;
    living: string;
    dateUnknown: string;
  };
  eventLabels: Record<string, string>;
  relLabels: Record<string, string>;
  bio: {
    living: string;
    unknown: string;
    partner: string;
    father: string;
    mother: string;
    marriedName: string;
    formerName: string;
    knownAs: string;
    age: string;
    cause: string;
    tel: string;
  };
  book: {
    printButton: string;
    tableOfContents: string;
    sourcesTitle: string;
    indexTitle: string;
    parents: string;
    marriageUnion: string;
    children: string;
    unknownSurname: string;
    livingIndividuals: string;
    unknownGedcom: string;
    mode: string;
    individuals: string;
    chapters: string;
    person: string;
    people: string;
    citedSources: string;
    namedIndividuals: string;
    source: string;
    privacy: string;
    generated: string;
    colophonTitle: string;
    pedigreeBranchNote: (standardCount: number, actualCount: number) => string;
    genStart: string;
    genParents: string;
    genGrandparents: string;
    genGreatGrandparents: string;
    genGreatNGrandparents: (n: number, gen: number) => string;
    genChildren: string;
    genGrandchildren: string;
    genGreatGrandchildren: string;
    genGreatNGrandchildren: (n: number, gen: number) => string;
    titleAncestors: (name: string) => string;
    titleDescendants: (name: string) => string;
    titleAll: string;
    modes: Record<'ancestors' | 'descendants' | 'all', string>;
    privacyModes: Record<'full' | 'redact' | 'exclude', string>;
  };
  chart: {
    printButton: string;
    titlePedigree: (name: string) => string;
    titleFan: (name: string) => string;
    titleDescendants: (name: string) => string;
    titleBowtie: (left: string, right: string) => string;
    subtitleGenerations: (count: number) => string;
    generationLabel: (gen: number) => string;
    partnerLabel: string;
    childrenLabel: string;
    leftBranchLabel: (name: string) => string;
    rightBranchLabel: (name: string) => string;
    sourceLabel: string;
    privacyLabel: string;
    generatedLabel: string;
    peopleCount: (count: number) => string;
    emptyPlaceholder: string;
    legendUnion: string;
    legendDivorced: string;
    chartTypes: Record<'pedigree' | 'fan' | 'descendants' | 'bowtie', string>;
  };
}

const EN_LOCALE: LocaleStrings = {
  code: 'en',
  htmlLang: 'en',
  collation: 'en',
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  date: {
    about: 'abt.',
    calculated: 'calc.',
    estimated: 'est.',
    before: 'before',
    after: 'after',
    between: 'between',
    and: 'and',
    from: 'from',
    to: 'to',
    until: 'until',
    bornPrefix: 'b.',
    diedPrefix: 'd.',
    living: 'living',
    dateUnknown: 'date unknown',
  },
  eventLabels: {
    BIRT: 'Born',
    CHR: 'Baptized',
    BAPM: 'Baptized',
    DEAT: 'Died',
    BURI: 'Buried',
    CREM: 'Cremated',
    CONF: 'Confirmed',
    EMIG: 'Emigrated',
    IMMI: 'Immigrated',
    NATU: 'Naturalized',
    GRAD: 'Graduated',
    RETI: 'Retired',
    CENS: 'Census',
    RESI: 'Residence',
    OCCU: 'Occupation',
    EDUC: 'Education',
    TITL: 'Title',
    EVEN: 'Event',
    PROB: 'Probate',
    WILL: 'Will',
    FCOM: 'First Communion',
    DSCR: 'Description',
    NCHI: 'Number of children',
    MARR: 'Married',
    DIV: 'Divorced',
    ENGA: 'Engaged',
    MARC: 'Marriage contract',
    CONTACT: 'Contact',
  },
  relLabels: {
    'MYHERITAGE:REL_UNKNOWN': 'Relationship (unknown status)',
    'MYHERITAGE:REL_PARTNERS': 'Partners',
    'MYHERITAGE:REL_MARRIED': 'Married',
    'MYHERITAGE:REL_DIVORCED': 'Divorced',
    'MYHERITAGE:REL_SEPARATED': 'Separated',
    'MYHERITAGE:REL_ENGAGED': 'Engaged',
    'MYHERITAGE:REL_OTHER': 'Relationship',
    'MYHERITAGE:BABY_NAMING': 'Baby naming',
    'MYHERITAGE:LINEAGE': 'Lineage',
    DEGREE: 'Degree',
    ILLNESS: 'Illness',
    MOVE: 'Move',
    FUNERAL: 'Funeral',
    'DEATH OF SPOUSE': 'Death of Spouse',
    MARRIAGE: 'Marriage',
    'ALTERNATE CHRISTENING': 'Alternate Christening',
    COMMENT: 'Comment',
    MARR: 'Marriage',
    DEED: 'Deed',
    'FOLKETÆLLING': 'Census',
    'DØBT': 'Baptized',
    'DÅB': 'Baptized',
    SKIFTE: 'Probate',
    BEGRAVELSE: 'Burial',
    VIET: 'Married',
    'GIFTERMÅL': 'Marriage',
    'BOPÆL': 'Residence',
    BOSIDDENDE: 'Residence',
    BOR: 'Residence',
    ADRESSE: 'Address',
    TROLOVET: 'Betrothed',
    'GÅRDFÆSTER': 'Tenant Farmer',
    EJENDOM: 'Property',
  },
  bio: {
    living: 'Living',
    unknown: 'Unknown',
    partner: 'Partner',
    father: 'Father',
    mother: 'Mother',
    marriedName: 'Married name',
    formerName: 'Former name',
    knownAs: 'Known as',
    age: 'age',
    cause: 'cause',
    tel: 'tel.',
  },
  book: {
    printButton: 'Print / Save as PDF',
    tableOfContents: 'Table of Contents',
    sourcesTitle: 'Sources & Bibliography',
    indexTitle: 'Name Index',
    parents: 'Parents',
    marriageUnion: 'Marriage',
    children: 'Children',
    unknownSurname: 'Unknown Surname',
    livingIndividuals: 'Living Individuals',
    unknownGedcom: 'Unknown GEDCOM',
    mode: 'Mode',
    individuals: 'individuals',
    chapters: 'chapters',
    person: 'person',
    people: 'people',
    citedSources: 'cited sources',
    namedIndividuals: 'named individuals',
    source: 'Source',
    privacy: 'Privacy',
    generated: 'Generated',
    colophonTitle: 'Colophon',
    pedigreeBranchNote: (std, act) => `${act} people (standard ${std}; includes secondary parent branch a/b)`,
    genStart: 'Generation 1 — Starting Person',
    genParents: 'Generation 2 — Parents',
    genGrandparents: 'Generation 3 — Grandparents',
    genGreatGrandparents: 'Generation 4 — Great-Grandparents',
    genGreatNGrandparents: (n, gen) => `Generation ${gen} — ${n}× Great-Grandparents`,
    genChildren: 'Generation 2 — Children',
    genGrandchildren: 'Generation 3 — Grandchildren',
    genGreatGrandchildren: 'Generation 4 — Great-Grandchildren',
    genGreatNGrandchildren: (n, gen) => `Generation ${gen} — ${n}× Great-Grandchildren`,
    titleAncestors: (name) => `Ancestors of ${name}`,
    titleDescendants: (name) => `Descendants of ${name}`,
    titleAll: 'Family History Book',
    modes: {
      ancestors: 'ancestors',
      descendants: 'descendants',
      all: 'all',
    },
    privacyModes: {
      full: 'full',
      redact: 'redact',
      exclude: 'exclude',
    },
  },
  chart: {
    printButton: 'Print / Save as PDF',
    titlePedigree: (name) => `Pedigree Chart — ${name}`,
    titleFan: (name) => `Fan Chart — ${name}`,
    titleDescendants: (name) => `Descendant Chart — ${name}`,
    titleBowtie: (left, right) => `Bowtie Chart — ${left} & ${right}`,
    subtitleGenerations: (count) =>
      count === 1 ? '1 generation' : `${count} generations`,
    generationLabel: (gen) => `Gen ${gen}`,
    partnerLabel: 'Partner',
    childrenLabel: 'Children',
    leftBranchLabel: (name) => `${name}'s Ancestors`,
    rightBranchLabel: (name) => `${name}'s Ancestors`,
    sourceLabel: 'Source',
    privacyLabel: 'Privacy',
    generatedLabel: 'Generated',
    peopleCount: (count) => (count === 1 ? '1 person' : `${count} people`),
    emptyPlaceholder: 'Unknown',
    legendUnion: 'Union / Married',
    legendDivorced: 'Divorced / Separated',
    chartTypes: {
      pedigree: 'Pedigree',
      fan: 'Fan',
      descendants: 'Descendants',
      bowtie: 'Bowtie',
    },
  },
};

const DA_LOCALE: LocaleStrings = {
  code: 'da',
  htmlLang: 'da',
  collation: 'da',
  months: ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.'],
  date: {
    about: 'ca.',
    calculated: 'beregnet',
    estimated: 'anslået',
    before: 'før',
    after: 'efter',
    between: 'mellem',
    and: 'og',
    from: 'fra',
    to: 'til',
    until: 'indtil',
    bornPrefix: 'f.',
    diedPrefix: 'd.',
    living: 'nulevende',
    dateUnknown: 'dato ukendt',
  },
  eventLabels: {
    BIRT: 'Født',
    CHR: 'Døbt',
    BAPM: 'Døbt',
    DEAT: 'Død',
    BURI: 'Begravet',
    CREM: 'Kremeret',
    CONF: 'Konfirmeret',
    EMIG: 'Udvandret',
    IMMI: 'Indvandret',
    NATU: 'Naturaliseret',
    GRAD: 'Uddannet',
    RETI: 'Pensioneret',
    CENS: 'Folketælling',
    RESI: 'Bopæl',
    OCCU: 'Erhverv',
    EDUC: 'Uddannelse',
    TITL: 'Titel',
    EVEN: 'Begivenhed',
    PROB: 'Skifte',
    WILL: 'Testamente',
    FCOM: 'Første kommunion',
    DSCR: 'Beskrivelse',
    NCHI: 'Antal børn',
    MARR: 'Gift',
    DIV: 'Skilt',
    ENGA: 'Forlovet',
    MARC: 'Ægtepagt',
    CONTACT: 'Kontakt',
  },
  relLabels: {
    'MYHERITAGE:REL_UNKNOWN': 'Forhold (ukendt status)',
    'MYHERITAGE:REL_PARTNERS': 'Partnere',
    'MYHERITAGE:REL_MARRIED': 'Gift',
    'MYHERITAGE:REL_DIVORCED': 'Skilt',
    'MYHERITAGE:REL_SEPARATED': 'Separeret',
    'MYHERITAGE:REL_ENGAGED': 'Forlovet',
    'MYHERITAGE:REL_OTHER': 'Forhold',
    'MYHERITAGE:BABY_NAMING': 'Navngivning',
    'MYHERITAGE:LINEAGE': 'Slægtslinje',
    DEGREE: 'Grad',
    ILLNESS: 'Sygdom',
    MOVE: 'Flytning',
    FUNERAL: 'Bisættelse / Begravelse',
    'DEATH OF SPOUSE': 'Ægtefælles død',
    MARRIAGE: 'Vielse',
    'ALTERNATE CHRISTENING': 'Anden dåb',
    COMMENT: 'Kommentar',
    MARR: 'Vielse',
    DEED: 'Skøde',
  },
  bio: {
    living: 'Nulevende',
    unknown: 'Ukendt',
    partner: 'Partner',
    father: 'Far',
    mother: 'Mor',
    marriedName: 'Gift navn',
    formerName: 'Tidligere navn',
    knownAs: 'Kaldt',
    age: 'alder',
    cause: 'årsag',
    tel: 'tlf.',
  },
  book: {
    printButton: 'Udskriv / Gem som PDF',
    tableOfContents: 'Indholdsfortegnelse',
    sourcesTitle: 'Kilder og bibliografi',
    indexTitle: 'Navneregister',
    parents: 'Forældre',
    marriageUnion: 'Ægteskab',
    children: 'Børn',
    unknownSurname: 'Ukendt efternavn',
    livingIndividuals: 'Nulevende personer',
    unknownGedcom: 'Ukendt GEDCOM',
    mode: 'Tilstand',
    individuals: 'personer',
    chapters: 'kapitler',
    person: 'person',
    people: 'personer',
    citedSources: 'citerede kilder',
    namedIndividuals: 'navngivne personer',
    source: 'Kilde',
    privacy: 'Privatliv',
    generated: 'Genereret',
    colophonTitle: 'Kolofon',
    pedigreeBranchNote: (std, act) => `${act} personer (standard ${std}; inkl. sekundær forældrelinje a/b)`,
    genStart: 'Generation 1 — Startperson',
    genParents: 'Generation 2 — Forældre',
    genGrandparents: 'Generation 3 — Bedsteforældre',
    genGreatGrandparents: 'Generation 4 — Oldeforældre',
    genGreatNGrandparents: (n, gen) => `Generation ${gen} — ${n}× Tipoldeforældre`,
    genChildren: 'Generation 2 — Børn',
    genGrandchildren: 'Generation 3 — Børnebørn',
    genGreatGrandchildren: 'Generation 4 — Oldebørn',
    genGreatNGrandchildren: (n, gen) => `Generation ${gen} — ${n}× Tipoldebørn`,
    titleAncestors: (name) => `Aner til ${name}`,
    titleDescendants: (name) => `Efterkommere efter ${name}`,
    titleAll: 'Slægtsbog',
    modes: {
      ancestors: 'aner',
      descendants: 'efterkommere',
      all: 'alle',
    },
    privacyModes: {
      full: 'fuld',
      redact: 'sløret',
      exclude: 'udeladt',
    },
  },
  chart: {
    printButton: 'Udskriv / Gem som PDF',
    titlePedigree: (name) => `Anetavle — ${name}`,
    titleFan: (name) => `Vifteoversigt — ${name}`,
    titleDescendants: (name) => `Efterkommertavle — ${name}`,
    titleBowtie: (left, right) => `Sløjfeoversigt — ${left} & ${right}`,
    subtitleGenerations: (count) =>
      count === 1 ? '1 generation' : `${count} generationer`,
    generationLabel: (gen) => `Gen ${gen}`,
    partnerLabel: 'Partner',
    childrenLabel: 'Børn',
    leftBranchLabel: (name) => `Aner til ${name}`,
    rightBranchLabel: (name) => `Aner til ${name}`,
    sourceLabel: 'Kilde',
    privacyLabel: 'Privatliv',
    generatedLabel: 'Genereret',
    peopleCount: (count) => (count === 1 ? '1 person' : `${count} personer`),
    emptyPlaceholder: 'Ukendt',
    legendUnion: 'Forhold / Gift',
    legendDivorced: 'Skilt / Separeret',
    chartTypes: {
      pedigree: 'Anetavle',
      fan: 'Vifte',
      descendants: 'Efterkommere',
      bowtie: 'Sløjfe',
    },
  },
};

export const LOCALES: Record<LocaleCode, LocaleStrings> = {
  en: EN_LOCALE,
  da: DA_LOCALE,
};

/**
 * Validate and normalize a `--lang` CLI flag value.
 */
export function parseLocale(raw?: string): LocaleCode {
  if (!raw) return 'en';
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'en' || normalized === 'da') return normalized;
  throw new Error(`Unsupported locale "${raw}". Supported locales: en, da.`);
}

/**
 * Retrieve the strongly-typed localization bundle for a locale code.
 */
export function getLocale(code: LocaleCode = 'en'): LocaleStrings {
  return LOCALES[code];
}
