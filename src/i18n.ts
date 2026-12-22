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
  site: {
    siteTitle: string;
    navOverview: string;
    navPeople: string;
    navFamilies: string;
    navSources: string;
    navMedia: string;
    navCharts: string;
    searchPlaceholder: string;
    searchNoResults: string;
    openRootPerson: string;
    statsIndividuals: string;
    statsFamilies: string;
    statsSources: string;
    statsMedia: string;
    statsCached: string;
    statsSpan: string;
    surnamesTitle: string;
    allSurnames: string;
    filterAll: string;
    filterLiving: string;
    filterDeceased: string;
    filterHasPhoto: string;
    filterNameOnly: string;
    filterSexAll: string;
    filterMale: string;
    filterFemale: string;
    filterUnknownSex: string;
    sortLabel: string;
    sortNameAsc: string;
    sortBirthAsc: string;
    sortBirthDesc: string;
    showingCount: (shown: number, total: number) => string;
    backToPeople: string;
    personNotFound: string;
    familyNotFound: string;
    alternateNames: string;
    timelineTitle: string;
    notesTitle: string;
    linksTitle: string;
    parentsTitle: string;
    partnersTitle: string;
    childrenTitle: string;
    siblingsTitle: string;
    photosTitle: string;
    miniTreeTitle: string;
    divorcedBadge: string;
    primaryBadge: string;
    cutoutBadge: string;
    childOne: string;
    childMany: string;
    relStatusMarried: string;
    relStatusDivorced: string;
    relStatusSeparated: string;
    relStatusEngaged: string;
    relStatusPartners: string;
    relStatusContract: string;
    sourcesTitle: string;
    referencedBy: string;
    noSources: string;
    mediaTitle: string;
    allAlbums: string;
    allPeople: string;
    mediaStatusAll: string;
    mediaStatusCached: string;
    mediaStatusRemote: string;
    mediaStatusMissing: string;
    filterShowCutouts: string;
    mediaAlbumLabel: string;
    mediaDateLabel: string;
    mediaPlaceLabel: string;
    mediaNotesLabel: string;
    mediaTaggedLabel: string;
    mediaFileLabel: string;
    mediaSizeLabel: string;
    mediaSourceUrlLabel: string;
    mediaUnavailable: string;
    noMedia: string;
    closeButton: string;
    chartsTitle: string;
    chartsEmpty: string;
    chartsHint: string;
    chartsRootLabel: string;
    chartsZoomIn: string;
    chartsZoomOut: string;
    chartsZoomReset: string;
    chartsOpenSvg: string;
    chartsDownloadSvg: string;
    chartsPrint: string;
    chartsShowInChart: string;
    chartsGenerationsLabel: string;
    chartsSearchPlaceholder: string;
    chartsCoupleLabel: string;
    chartsNoFamily: string;
    sourceLabel: string;
    privacyLabel: string;
    generatedLabel: string;
    footerNote: string;
  };
  slides: {
    deckTitleBranch: (name: string) => string;
    deckTitleCouple: (left: string, right: string) => string;
    deckTitleHighlights: string;
    deckSubtitleBranch: (gens: number, people: number) => string;
    deckSubtitleCouple: (statusLabel: string, childrenCount: number) => string;
    deckSubtitleHighlights: (people: number, families: number) => string;
    modes: Record<'branch' | 'couple' | 'highlights', string>;
    eyebrowOverview: string;
    eyebrowChart: string;
    eyebrowGeneration: (gen: number) => string;
    eyebrowPartner: string;
    eyebrowTimeline: string;
    eyebrowGallery: string;
    eyebrowStory: string;
    eyebrowSources: string;
    eyebrowColophon: string;
    statsTitle: string;
    statsIndividuals: string;
    statsFamilies: string;
    statsSources: string;
    statsMedia: string;
    statsLiving: string;
    statsDeceased: string;
    statsSpan: string;
    topSurnamesTitle: string;
    chartSlideTitle: (chartLabel: string) => string;
    generationSlideTitle: (gen: number) => string;
    sharedTimelineTitle: string;
    childrenTitle: string;
    noEventsRecorded: string;
    galleryTitle: string;
    gallerySubtitle: (count: number) => string;
    photoUnavailable: string;
    roleRoot: string;
    roleFather: string;
    roleMother: string;
    roleGrandparent: string;
    roleGreatGrandparent: string;
    roleGreatNGrandparent: (n: number) => string;
    rolePartner: string;
    roleChild: string;
    timelineSharedResidence: string;
    timelineSharedMove: string;
    timelineChildBorn: (name: string) => string;
    timelineSilverWedding: string;
    timelineGoldenWedding: string;
    timelinePartnerDied: (name: string) => string;
    scoreBadge: (score: number) => string;
    scoreLegend: string;
    storiesTitle: string;
    parentsLabel: string;
    partnersLabel: string;
    childrenLabel: string;
    notesLabel: string;
    linksLabel: string;
    sourcesTitle: string;
    noSources: string;
    colophonTitle: string;
    sourceLabel: string;
    privacyLabel: string;
    themeLabel: string;
    generatedLabel: string;
    slidesCount: (count: number) => string;
    footerNote: string;
    navPrev: string;
    navNext: string;
    navOverview: string;
    navFullscreen: string;
    navPrint: string;
    navClose: string;
    navControlsLabel: string;
    overviewTitle: string;
    keyboardHint: string;
    slideCounter: (current: number, total: number) => string;
  };
  quality: {
    reportTitle: string;
    reportSubtitle: string;
    sourceLabel: string;
    versionLabel: string;
    encodingLabel: string;
    privacyLabel: string;
    generatedLabel: string;
    minSeverityLabel: string;
    fuzzyDistanceLabel: string;
    severityLabel: string;
    categoryLabel: string;
    codeLabel: string;
    allSeverities: string;
    allCategories: string;
    allCodes: string;
    exportCsvButton: string;
    searchPlaceholder: string;
    noFindings: string;
    showingCount: (shown: number, total: number) => string;
    truncatedNote: (shown: number, total: number) => string;
    kpiTotalFindings: string;
    kpiHigh: string;
    kpiMedium: string;
    kpiLow: string;
    kpiIndividuals: string;
    kpiFamilies: string;
    kpiSources: string;
    kpiEventsWithoutSource: string;
    kpiFamiliesWithoutSource: string;
    kpiCitationsWithoutLocator: string;
    kpiDisconnectedComponents: string;
    summaryTitle: string;
    baselineTitle: string;
    validationTitle: string;
    validationValid: string;
    validationInvalid: (count: number) => string;
    validationWarnings: (count: number) => string;
    evidenceLabel: string;
    suggestionLabel: string;
    recordLabel: string;
    refsLabel: string;
    footerNote: string;
    printButton: string;
    severities: Record<'high' | 'medium' | 'low', string>;
    categories: Record<
      | 'dirty-notes'
      | 'name-tag-anomalies'
      | 'duplicate-facts'
      | 'fuzzy-places'
      | 'privacy-risk'
      | 'completeness'
      | 'consistency'
      | 'baseline'
      | 'integrity',
      string
    >;
    codeLabels: Record<string, string>;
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
  site: {
    siteTitle: 'Family History',
    navOverview: 'Overview',
    navPeople: 'People',
    navFamilies: 'Families',
    navSources: 'Sources',
    navMedia: 'Media',
    navCharts: 'Charts',
    searchPlaceholder: 'Search names, places, occupations, notes…',
    searchNoResults: 'No matching records found.',
    openRootPerson: 'Open focal person',
    statsIndividuals: 'Individuals',
    statsFamilies: 'Families',
    statsSources: 'Sources',
    statsMedia: 'Media Items',
    statsCached: 'Cached Locally',
    statsSpan: 'Year Span',
    surnamesTitle: 'Surnames',
    allSurnames: 'All surnames',
    filterAll: 'All',
    filterLiving: 'Living',
    filterDeceased: 'Deceased',
    filterHasPhoto: 'Has photo',
    filterNameOnly: 'Name only',
    filterSexAll: 'Any sex',
    filterMale: 'Male',
    filterFemale: 'Female',
    filterUnknownSex: 'Unknown',
    sortLabel: 'Sort',
    sortNameAsc: 'Name (A–Z)',
    sortBirthAsc: 'Birth year (oldest)',
    sortBirthDesc: 'Birth year (newest)',
    showingCount: (shown, total) => `Showing ${shown} of ${total}`,
    backToPeople: 'Back to people',
    personNotFound: 'Individual not found.',
    familyNotFound: 'Family not found.',
    alternateNames: 'Alternate names',
    timelineTitle: 'Life Events & Facts',
    notesTitle: 'Notes',
    linksTitle: 'Web Links',
    parentsTitle: 'Parents',
    partnersTitle: 'Partners & Marriages',
    childrenTitle: 'Children',
    siblingsTitle: 'Siblings',
    photosTitle: 'Photos & Media',
    miniTreeTitle: 'Immediate Tree',
    divorcedBadge: 'Divorced / Separated',
    primaryBadge: 'Primary',
    cutoutBadge: 'Cutout',
    childOne: 'child',
    childMany: 'children',
    relStatusMarried: 'Married',
    relStatusDivorced: 'Divorced',
    relStatusSeparated: 'Separated',
    relStatusEngaged: 'Engaged',
    relStatusPartners: 'Partners',
    relStatusContract: 'Marriage contract',
    sourcesTitle: 'Sources & Bibliography',
    referencedBy: 'Referenced by',
    noSources: 'No sources recorded.',
    mediaTitle: 'Media Gallery',
    allAlbums: 'All albums',
    allPeople: 'All tagged people',
    mediaStatusAll: 'All statuses',
    mediaStatusCached: 'Cached locally',
    mediaStatusRemote: 'Remote URL',
    mediaStatusMissing: 'Unavailable',
    filterShowCutouts: 'Show profile cutouts',
    mediaAlbumLabel: 'Album',
    mediaDateLabel: 'Date',
    mediaPlaceLabel: 'Place',
    mediaNotesLabel: 'Notes',
    mediaTaggedLabel: 'Tagged',
    mediaFileLabel: 'Format',
    mediaSizeLabel: 'Size',
    mediaSourceUrlLabel: 'Original URL',
    mediaUnavailable: 'Image unavailable',
    noMedia: 'No media items found.',
    closeButton: 'Close',
    chartsTitle: 'Interactive Family Charts',
    chartsEmpty: 'No charts were generated for this build.',
    chartsHint: 'Click a person to open their profile. Double-click to re-center the chart on them. Scroll to zoom; drag to pan.',
    chartsRootLabel: 'Focal person',
    chartsZoomIn: 'Zoom in',
    chartsZoomOut: 'Zoom out',
    chartsZoomReset: 'Reset view',
    chartsOpenSvg: 'Print Poster SVG',
    chartsDownloadSvg: 'Download SVG',
    chartsPrint: 'Print / PDF',
    chartsShowInChart: 'Show in chart',
    chartsGenerationsLabel: 'Generations',
    chartsSearchPlaceholder: 'Change focal person…',
    chartsCoupleLabel: 'Couple',
    chartsNoFamily: 'No partner/family recorded for this person.',
    sourceLabel: 'Source',
    privacyLabel: 'Privacy',
    generatedLabel: 'Generated',
    footerNote: 'Generated by Genealogy Studio',
  },
  slides: {
    deckTitleBranch: (name) => `Branch Story — ${name}`,
    deckTitleCouple: (left, right) => `Couple Story — ${left} & ${right}`,
    deckTitleHighlights: 'Family History Highlights',
    deckSubtitleBranch: (gens, people) =>
      `${gens} ${gens === 1 ? 'generation' : 'generations'} · ${people} ${people === 1 ? 'person' : 'people'}`,
    deckSubtitleCouple: (statusLabel, childrenCount) =>
      `${statusLabel} · ${childrenCount} ${childrenCount === 1 ? 'child' : 'children'}`,
    deckSubtitleHighlights: (people, families) =>
      `${people} ${people === 1 ? 'person' : 'people'} · ${families} ${families === 1 ? 'family' : 'families'}`,
    modes: {
      branch: 'Branch Story',
      couple: 'Couple Story',
      highlights: 'Highlights',
    },
    eyebrowOverview: 'At a Glance',
    eyebrowChart: 'Family Chart',
    eyebrowGeneration: (gen) => `Generation ${gen}`,
    eyebrowPartner: 'Partner Spotlight',
    eyebrowTimeline: 'Shared Timeline',
    eyebrowGallery: 'Photo Gallery',
    eyebrowStory: 'Featured Story',
    eyebrowSources: 'Bibliography',
    eyebrowColophon: 'Colophon',
    statsTitle: 'Tree Overview',
    statsIndividuals: 'Individuals',
    statsFamilies: 'Families',
    statsSources: 'Sources',
    statsMedia: 'Media Items',
    statsLiving: 'Living',
    statsDeceased: 'Deceased',
    statsSpan: 'Year Span',
    topSurnamesTitle: 'Most Common Surnames',
    chartSlideTitle: (chartLabel) => `${chartLabel} Chart`,
    generationSlideTitle: (gen) =>
      gen <= 1
        ? 'Focus Person'
        : gen === 2
          ? 'Parents'
          : gen === 3
            ? 'Grandparents'
            : gen === 4
              ? 'Great-Grandparents'
              : `${gen - 4}× Great-Grandparents`,
    sharedTimelineTitle: 'Shared Life Events & Children',
    childrenTitle: 'Children',
    noEventsRecorded: 'No dated events recorded.',
    galleryTitle: 'Photos & Memories',
    gallerySubtitle: (count) => `${count} ${count === 1 ? 'photo' : 'photos'}`,
    photoUnavailable: 'Image unavailable',
    roleRoot: 'Focus person',
    roleFather: 'Father',
    roleMother: 'Mother',
    roleGrandparent: 'Grandparent',
    roleGreatGrandparent: 'Great-grandparent',
    roleGreatNGrandparent: (n) => `${n}× great-grandparent`,
    rolePartner: 'Partner',
    roleChild: 'Child',
    timelineSharedResidence: 'Shared residence',
    timelineSharedMove: 'Shared move',
    timelineChildBorn: (name) => `Child born: ${name}`,
    timelineSilverWedding: 'Silver wedding (25 yrs)',
    timelineGoldenWedding: 'Golden wedding (50 yrs)',
    timelinePartnerDied: (name) => `${name} passed away`,
    scoreBadge: (score) => `Family Score: ${score}`,
    scoreLegend: 'Score: Birth +2 · Death +2 · Children +1 each · Events +1 (max 5) · Facts +1 (max 3) · Notes +3 each · Photo +4',
    storiesTitle: 'Notable Stories',
    parentsLabel: 'Parents',
    partnersLabel: 'Partners',
    childrenLabel: 'Children',
    notesLabel: 'Notes',
    linksLabel: 'Web Links',
    sourcesTitle: 'Sources & Citations',
    noSources: 'No sources cited in this deck.',
    colophonTitle: 'About This Presentation',
    sourceLabel: 'Source',
    privacyLabel: 'Privacy',
    themeLabel: 'Theme',
    generatedLabel: 'Generated',
    slidesCount: (count) => `${count} ${count === 1 ? 'slide' : 'slides'}`,
    footerNote: 'Generated by Genealogy Studio',
    navPrev: 'Previous',
    navNext: 'Next',
    navOverview: 'Overview',
    navFullscreen: 'Fullscreen',
    navPrint: 'Print / PDF',
    navClose: 'Close',
    navControlsLabel: 'Slide controls',
    overviewTitle: 'Slide Overview',
    keyboardHint: 'Arrow keys / Space to navigate · O for overview · F for fullscreen',
    slideCounter: (current, total) => `${current} / ${total}`,
  },
  quality: {
    reportTitle: 'Data Quality Toolbox Report',
    reportSubtitle: 'Automated sniffer checks for notes, anomalies, duplicates, places, privacy review & completeness',
    sourceLabel: 'Source',
    versionLabel: 'GEDCOM Version',
    encodingLabel: 'Encoding',
    privacyLabel: 'Privacy Mode',
    generatedLabel: 'Generated',
    minSeverityLabel: 'Min severity',
    fuzzyDistanceLabel: 'Fuzzy distance',
    severityLabel: 'Severity',
    categoryLabel: 'Category',
    codeLabel: 'Check Code',
    allSeverities: 'All severities',
    allCategories: 'All categories',
    allCodes: 'All check codes',
    exportCsvButton: 'Export CSV',
    searchPlaceholder: 'Search findings, record IDs, names, places, codes…',
    noFindings: 'No findings match the current filters.',
    showingCount: (shown, total) => `Showing ${shown} of ${total} findings`,
    truncatedNote: (shown, total) => `Showing first ${shown} of ${total} items (use --max-items to adjust).`,
    kpiTotalFindings: 'Total Findings',
    kpiHigh: 'High Severity',
    kpiMedium: 'Medium Severity',
    kpiLow: 'Low Severity',
    kpiIndividuals: 'Individuals',
    kpiFamilies: 'Families',
    kpiSources: 'Sources',
    kpiEventsWithoutSource: 'Events Without Source',
    kpiFamiliesWithoutSource: 'Families Without Source',
    kpiCitationsWithoutLocator: 'Citations Without Page/Locator',
    kpiDisconnectedComponents: 'Disconnected Islands',
    summaryTitle: 'Summary',
    baselineTitle: 'Stage 1 Baseline Checks',
    validationTitle: 'Model Integrity Validation',
    validationValid: 'All structural and privacy invariants passed.',
    validationInvalid: (count) => `${count} integrity error(s) detected.`,
    validationWarnings: (count) => `${count} integrity warning(s)`,
    evidenceLabel: 'Evidence',
    suggestionLabel: 'Suggested Action',
    recordLabel: 'Record',
    refsLabel: 'Affected Records',
    footerNote: 'Generated by Genealogy Studio — Stage 6 Data Quality Toolbox (read-only analysis)',
    printButton: 'Print / PDF',
    severities: {
      high: 'High',
      medium: 'Medium',
      low: 'Low',
    },
    categories: {
      'dirty-notes': 'Dirty Notes',
      'name-tag-anomalies': 'Name & Tag Anomalies',
      'duplicate-facts': 'Duplicate Facts',
      'fuzzy-places': 'Fuzzy Place Typos',
      'privacy-risk': 'Privacy Risk Review',
      completeness: 'Completeness & Evidence',
      consistency: 'Tree Consistency Checks',
      baseline: 'Stage 1 Baseline',
      integrity: 'Model Integrity',
    },
    codeLabels: {
      alt_name_anomaly: 'Alternate name anomaly',
      ancestor_cycle: 'Ancestor cycle',
      baptism_far_from_birth: 'Baptism far from birth',
      burial_before_birth: 'Burial before birth',
      burial_before_death: 'Burial before death',
      child_after_parent_death: 'Child born after parent death',
      child_before_parent_birth: 'Child born before parent',
      citation_missing_locator: 'Citation missing page/locator',
      conflicting_vital_dates: 'Conflicting vital assertions',
      death_before_birth: 'Death before birth',
      deceased_no_sources: 'Deceased without source',
      deceased_no_vital_dates: 'Deceased without vital dates',
      disconnected_island: 'Disconnected family group',
      divorce_before_marriage: 'Divorce before marriage',
      double_encoded_entity: 'Double-encoded HTML entity',
      duplicate_event: 'Duplicate fact/event',
      duplicate_media_url: 'Duplicate media file',
      duplicate_whitespace: 'Duplicate whitespace in name',
      email_in_text: 'Email address in note',
      embedded_html: 'Embedded HTML markup',
      empty_name: 'Empty name',
      fact_after_death: 'Fact after death',
      fact_before_birth: 'Fact before birth',
      family_event_after_spouse_death: 'Family event after spouse death',
      future_date: 'Future date',
      fuzzy_place_typo_d1: 'Fuzzy place typo (distance 1)',
      fuzzy_place_typo_d2: 'Fuzzy place typo (distance 2)',
      html_entity: 'HTML entity in note',
      id_number_in_text: 'ID-like number in note',
      inconsistent_name_casing: 'Inconsistent name casing',
      integrity_error: 'Model integrity error',
      integrity_warning: 'Model integrity warning',
      large_spouse_age_gap: 'Large spouse age gap',
      leaked_css_or_data_attr: 'Leaked inline CSS / data-*',
      living_but_too_old: 'Living but too old',
      living_name_in_deceased_note: 'Living relative name in note',
      long_unformatted_line: 'Long unformatted line',
      marriage_after_death: 'Marriage after death',
      marriage_before_birth: 'Marriage before birth',
      marriage_too_young: 'Married too young',
      married_name_as_maiden_name: 'Married name as maiden name',
      multiple_biological_families: 'Multiple birth families',
      multiple_birth_facts: 'Multiple birth facts',
      multiple_death_facts: 'Multiple death facts',
      multiple_marriages_same_couple: 'Multiple marriages (same couple)',
      numeric_name: 'Numeric name',
      orphaned_media: 'Orphaned media object',
      orphaned_note: 'Orphaned note',
      orphaned_source: 'Orphaned source',
      overlapping_marriages: 'Overlapping marriages',
      parent_age_old_review: 'Older parent (review)',
      parent_age_young_review: 'Young parent (review)',
      parent_too_old: 'Parent too old',
      parent_too_young: 'Parent too young',
      phone_in_text: 'Phone number in note',
      place_looks_like_date: 'Place looks like a date',
      place_variation: 'Place name variation',
      placeholder_name: 'Placeholder name',
      potential_duplicate: 'Potential duplicate person',
      prefix_in_given_name: 'Prefix in given name',
      recent_year_in_text: 'Recent year in note',
      replacement_char: 'Encoding error (U+FFFD)',
      siblings_same_first_name: 'Siblings share first name',
      siblings_too_close: 'Siblings born too close',
      stray_punctuation: 'Stray punctuation in name',
      street_address_in_text: 'Street address in note',
      suffix_in_given_name: 'Suffix in given name',
      tagged_in_photo_before_birth: 'Tagged in photo before birth',
      unbalanced_punctuation: 'Unbalanced punctuation in name',
      unlinked_individual: 'Unlinked individual',
      unparseable_date: 'Unparseable date',
      unrealistic_lifespan: 'Unrealistic lifespan',
      unusual_even_type: 'Unusual custom event type',
      vendor_custom_tag: 'Vendor custom tag',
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
  site: {
    siteTitle: 'Slægtshistorie',
    navOverview: 'Oversigt',
    navPeople: 'Personer',
    navFamilies: 'Familier',
    navSources: 'Kilder',
    navMedia: 'Medier',
    navCharts: 'Tavler',
    searchPlaceholder: 'Søg navne, steder, erhverv, noter…',
    searchNoResults: 'Ingen matchende poster fundet.',
    openRootPerson: 'Åbn fokusperson',
    statsIndividuals: 'Personer',
    statsFamilies: 'Familier',
    statsSources: 'Kilder',
    statsMedia: 'Medier',
    statsCached: 'Cachet lokalt',
    statsSpan: 'Årrække',
    surnamesTitle: 'Efternavne',
    allSurnames: 'Alle efternavne',
    filterAll: 'Alle',
    filterLiving: 'Nulevende',
    filterDeceased: 'Afdøde',
    filterHasPhoto: 'Har foto',
    filterNameOnly: 'Kun navn',
    filterSexAll: 'Alle køn',
    filterMale: 'Mand',
    filterFemale: 'Kvinde',
    filterUnknownSex: 'Ukendt',
    sortLabel: 'Sortér',
    sortNameAsc: 'Navn (A–Å)',
    sortBirthAsc: 'Fødselsår (ældste)',
    sortBirthDesc: 'Fødselsår (nyeste)',
    showingCount: (shown, total) => `Viser ${shown} af ${total}`,
    backToPeople: 'Tilbage til personer',
    personNotFound: 'Person blev ikke fundet.',
    familyNotFound: 'Familie blev ikke fundet.',
    alternateNames: 'Alternative navne',
    timelineTitle: 'Livsbegivenheder og fakta',
    notesTitle: 'Noter',
    linksTitle: 'Weblinks',
    parentsTitle: 'Forældre',
    partnersTitle: 'Partnere og ægteskaber',
    childrenTitle: 'Børn',
    siblingsTitle: 'Søskende',
    photosTitle: 'Fotos og medier',
    miniTreeTitle: 'Nærmeste træ',
    divorcedBadge: 'Skilt / Separeret',
    primaryBadge: 'Primær',
    cutoutBadge: 'Udklip',
    childOne: 'barn',
    childMany: 'børn',
    relStatusMarried: 'Gift',
    relStatusDivorced: 'Skilt',
    relStatusSeparated: 'Separeret',
    relStatusEngaged: 'Forlovet',
    relStatusPartners: 'Partnere',
    relStatusContract: 'Ægtepagt',
    sourcesTitle: 'Kilder og bibliografi',
    referencedBy: 'Citeret af',
    noSources: 'Ingen kilder registreret.',
    mediaTitle: 'Mediegalleri',
    allAlbums: 'Alle albummer',
    allPeople: 'Alle taggede personer',
    mediaStatusAll: 'Alle statusser',
    mediaStatusCached: 'Cachet lokalt',
    mediaStatusRemote: 'Ekstern URL',
    mediaStatusMissing: 'Utilgængelig',
    filterShowCutouts: 'Vis profiludklip',
    mediaAlbumLabel: 'Album',
    mediaDateLabel: 'Dato',
    mediaPlaceLabel: 'Sted',
    mediaNotesLabel: 'Noter',
    mediaTaggedLabel: 'Tagget',
    mediaFileLabel: 'Format',
    mediaSizeLabel: 'Størrelse',
    mediaSourceUrlLabel: 'Original URL',
    mediaUnavailable: 'Billede utilgængeligt',
    noMedia: 'Ingen medieposter fundet.',
    closeButton: 'Luk',
    chartsTitle: 'Interaktive slægtstavler',
    chartsEmpty: 'Der blev ikke genereret tavler til denne udgave.',
    chartsHint: 'Klik på en person for at åbne profilen. Dobbeltklik for at centrere tavlen på personen. Scroll for at zoome; træk for at panorere.',
    chartsRootLabel: 'Fokusperson',
    chartsZoomIn: 'Zoom ind',
    chartsZoomOut: 'Zoom ud',
    chartsZoomReset: 'Nulstil visning',
    chartsOpenSvg: 'Print-plakat SVG',
    chartsDownloadSvg: 'Hent SVG',
    chartsPrint: 'Udskriv / PDF',
    chartsShowInChart: 'Vis i tavle',
    chartsGenerationsLabel: 'Generationer',
    chartsSearchPlaceholder: 'Skift fokusperson…',
    chartsCoupleLabel: 'Par',
    chartsNoFamily: 'Ingen partner/familie registreret for denne person.',
    sourceLabel: 'Kilde',
    privacyLabel: 'Privatliv',
    generatedLabel: 'Genereret',
    footerNote: 'Genereret af Genealogy Studio',
  },
  slides: {
    deckTitleBranch: (name) => `Slægtshistorie — ${name}`,
    deckTitleCouple: (left, right) => `Parhistorie — ${left} & ${right}`,
    deckTitleHighlights: 'Slægtshistoriens højdepunkter',
    deckSubtitleBranch: (gens, people) =>
      `${gens} ${gens === 1 ? 'generation' : 'generationer'} · ${people} ${people === 1 ? 'person' : 'personer'}`,
    deckSubtitleCouple: (statusLabel, childrenCount) =>
      `${statusLabel} · ${childrenCount} ${childrenCount === 1 ? 'barn' : 'børn'}`,
    deckSubtitleHighlights: (people, families) =>
      `${people} ${people === 1 ? 'person' : 'personer'} · ${families} ${families === 1 ? 'familie' : 'familier'}`,
    modes: {
      branch: 'Slægtshistorie',
      couple: 'Parhistorie',
      highlights: 'Højdepunkter',
    },
    eyebrowOverview: 'Overblik',
    eyebrowChart: 'Slægtstavle',
    eyebrowGeneration: (gen) => `Generation ${gen}`,
    eyebrowPartner: 'Partnerprofil',
    eyebrowTimeline: 'Fælles tidslinje',
    eyebrowGallery: 'Fotogalleri',
    eyebrowStory: 'Udvalgt historie',
    eyebrowSources: 'Kilder',
    eyebrowColophon: 'Kolofon',
    statsTitle: 'Oversigt over træet',
    statsIndividuals: 'Personer',
    statsFamilies: 'Familier',
    statsSources: 'Kilder',
    statsMedia: 'Medier',
    statsLiving: 'Nulevende',
    statsDeceased: 'Afdøde',
    statsSpan: 'Årrække',
    topSurnamesTitle: 'Hyppigste efternavne',
    chartSlideTitle: (chartLabel) => `${chartLabel}`,
    generationSlideTitle: (gen) =>
      gen <= 1
        ? 'Fokusperson'
        : gen === 2
          ? 'Forældre'
          : gen === 3
            ? 'Bedsteforældre'
            : gen === 4
              ? 'Oldeforældre'
              : `${gen - 4}× Tipoldeforældre`,
    sharedTimelineTitle: 'Fælles begivenheder og børn',
    childrenTitle: 'Børn',
    noEventsRecorded: 'Ingen daterede begivenheder registreret.',
    galleryTitle: 'Fotos og minder',
    gallerySubtitle: (count) => `${count} ${count === 1 ? 'foto' : 'fotos'}`,
    photoUnavailable: 'Billede utilgængeligt',
    roleRoot: 'Fokusperson',
    roleFather: 'Far',
    roleMother: 'Mor',
    roleGrandparent: 'Bedsteforælder',
    roleGreatGrandparent: 'Oldeforælder',
    roleGreatNGrandparent: (n) => `${n}× tipoldeforælder`,
    rolePartner: 'Partner',
    roleChild: 'Barn',
    timelineSharedResidence: 'Fælles bopæl',
    timelineSharedMove: 'Fælles flytning',
    timelineChildBorn: (name) => `Barn født: ${name}`,
    timelineSilverWedding: 'Sølvbryllup (25 år)',
    timelineGoldenWedding: 'Guldbryllup (50 år)',
    timelinePartnerDied: (name) => `${name} død`,
    scoreBadge: (score) => `Familiescore: ${score}`,
    scoreLegend: 'Score: Født +2 · Død +2 · Børn +1 pr. barn · Begivenheder +1 (maks. 5) · Fakta +1 (maks. 3) · Noter +3 pr. stk. · Foto +4',
    storiesTitle: 'Udvalgte historier',
    parentsLabel: 'Forældre',
    partnersLabel: 'Partnere',
    childrenLabel: 'Børn',
    notesLabel: 'Noter',
    linksLabel: 'Weblinks',
    sourcesTitle: 'Kilder og referencer',
    noSources: 'Ingen kilder citeret i denne præsentation.',
    colophonTitle: 'Om denne præsentation',
    sourceLabel: 'Kilde',
    privacyLabel: 'Privatliv',
    themeLabel: 'Tema',
    generatedLabel: 'Genereret',
    slidesCount: (count) => `${count} ${count === 1 ? 'slide' : 'slides'}`,
    footerNote: 'Genereret af Genealogy Studio',
    navPrev: 'Forrige',
    navNext: 'Næste',
    navOverview: 'Oversigt',
    navFullscreen: 'Fuld skærm',
    navPrint: 'Udskriv / PDF',
    navClose: 'Luk',
    navControlsLabel: 'Slide-styring',
    overviewTitle: 'Slideoversigt',
    keyboardHint: 'Piletaster / Mellemrum for at navigere · O for oversigt · F for fuld skærm',
    slideCounter: (current, total) => `${current} / ${total}`,
  },
  quality: {
    reportTitle: 'Datakvalitetsrapport',
    reportSubtitle: 'Automatisk kontrol af noter, navne/tags, dubletter, stednavne, privatlivsrisici og fuldstændighed',
    sourceLabel: 'Kilde',
    versionLabel: 'GEDCOM-version',
    encodingLabel: 'Tegnkodning',
    privacyLabel: 'Privatlivstilstand',
    generatedLabel: 'Genereret',
    minSeverityLabel: 'Min. alvorlighed',
    fuzzyDistanceLabel: 'Fuzzy-afstand',
    severityLabel: 'Alvorlighed',
    categoryLabel: 'Kategori',
    codeLabel: 'Kontrolkode',
    allSeverities: 'Alle niveauer',
    allCategories: 'Alle kategorier',
    allCodes: 'Alle kontrolkoder',
    exportCsvButton: 'Eksportér CSV',
    searchPlaceholder: 'Søg i fund, post-ID, navne, steder, koder…',
    noFindings: 'Ingen fund matcher de valgte filtre.',
    showingCount: (shown, total) => `Viser ${shown} af ${total} fund`,
    truncatedNote: (shown, total) => `Viser de første ${shown} af ${total} fund (brug --max-items for at ændre).`,
    kpiTotalFindings: 'Fund i alt',
    kpiHigh: 'Høj alvorlighed',
    kpiMedium: 'Mellem alvorlighed',
    kpiLow: 'Lav alvorlighed',
    kpiIndividuals: 'Personer',
    kpiFamilies: 'Familier',
    kpiSources: 'Kilder',
    kpiEventsWithoutSource: 'Begivenheder uden kilde',
    kpiFamiliesWithoutSource: 'Familier uden kilde',
    kpiCitationsWithoutLocator: 'Henvisninger uden side/lokation',
    kpiDisconnectedComponents: 'Afkoblede grupper',
    summaryTitle: 'Oversigt',
    baselineTitle: 'Trin 1 basiskontrol',
    validationTitle: 'Integritetskontrol af model',
    validationValid: 'Alle struktur- og privatlivsinvarianter bestået.',
    validationInvalid: (count) => `${count} integritetsfejl fundet.`,
    validationWarnings: (count) => `${count} integritetsadvarsler`,
    evidenceLabel: 'Dokumentation',
    suggestionLabel: 'Anbefalet handling',
    recordLabel: 'Post',
    refsLabel: 'Berørte poster',
    footerNote: 'Genereret af Genealogy Studio — Trin 6 Datakvalitetsværktøj (skrivebeskyttet analyse)',
    printButton: 'Udskriv / PDF',
    severities: {
      high: 'Høj',
      medium: 'Mellem',
      low: 'Lav',
    },
    categories: {
      'dirty-notes': 'Urene noter',
      'name-tag-anomalies': 'Navne- og tag-afvigelser',
      'duplicate-facts': 'Dublerede fakta',
      'fuzzy-places': 'Mulige stavefejl i steder',
      'privacy-risk': 'Privatlivsgennemgang',
      completeness: 'Fuldstændighed og kilder',
      consistency: 'Konsekvenskontrol af slægtstræ',
      baseline: 'Trin 1 basiskontrol',
      integrity: 'Modelintegritet',
    },
    codeLabels: {
      alt_name_anomaly: 'Afvigelse i alternativt navn',
      ancestor_cycle: 'Cirkulær slægtslinje',
      baptism_far_from_birth: 'Dåb langt efter fødsel',
      burial_before_birth: 'Begravelse før fødsel',
      burial_before_death: 'Begravelse før død',
      child_after_parent_death: 'Barn født efter forælders død',
      child_before_parent_birth: 'Barn født før forælder',
      citation_missing_locator: 'Kildehenvisning uden side/lokation',
      conflicting_vital_dates: 'Modstridende livsdatoer',
      death_before_birth: 'Død før fødsel',
      deceased_no_sources: 'Afdød uden kilde',
      deceased_no_vital_dates: 'Afdød uden livsdatoer',
      disconnected_island: 'Afkoblet familiegruppe',
      divorce_before_marriage: 'Skilsmisse før vielse',
      double_encoded_entity: 'Dobbeltkodet HTML-entitet',
      duplicate_event: 'Dubleret fakta/begivenhed',
      duplicate_media_url: 'Dubleret mediefil',
      duplicate_whitespace: 'Dobbelt mellemrum i navn',
      email_in_text: 'E-mailadresse i note',
      embedded_html: 'Indlejret HTML-kode',
      empty_name: 'Tomt navn',
      fact_after_death: 'Begivenhed efter død',
      fact_before_birth: 'Begivenhed før fødsel',
      family_event_after_spouse_death: 'Familiebegivenhed efter ægtefælles død',
      future_date: 'Fremtidig dato',
      fuzzy_place_typo_d1: 'Mulig stavefejl i sted (afstand 1)',
      fuzzy_place_typo_d2: 'Mulig stavefejl i sted (afstand 2)',
      html_entity: 'HTML-entitet i note',
      id_number_in_text: 'ID-lignende nummer i note',
      inconsistent_name_casing: 'Forkert brug af store/små bogstaver',
      integrity_error: 'Modelintegritetsfejl',
      integrity_warning: 'Modelintegritetsadvarsel',
      large_spouse_age_gap: 'Stor aldersforskel mellem ægtefæller',
      leaked_css_or_data_attr: 'Lækket CSS / data-* attribut',
      living_but_too_old: 'Nulevende, men for gammel',
      living_name_in_deceased_note: 'Nulevende persons navn i note',
      long_unformatted_line: 'Lang uformateret linje',
      marriage_after_death: 'Vielse efter død',
      marriage_before_birth: 'Vielse før fødsel',
      marriage_too_young: 'Viet i for ung alder',
      married_name_as_maiden_name: 'Gift navn som pigenavn',
      multiple_biological_families: 'Flere fødselsfamilier',
      multiple_birth_facts: 'Flere fødselsfakta',
      multiple_death_facts: 'Flere dødsfakta',
      multiple_marriages_same_couple: 'Flere vielser (samme par)',
      numeric_name: 'Numerisk navn',
      orphaned_media: 'Ubrugt medieobjekt',
      orphaned_note: 'Ubrugt note',
      orphaned_source: 'Ubrugt kilde',
      overlapping_marriages: 'Overlappende ægteskaber',
      parent_age_old_review: 'Ældre forælder (gennemgang)',
      parent_age_young_review: 'Ung forælder (gennemgang)',
      parent_too_old: 'Forælder for gammel',
      parent_too_young: 'Forælder for ung',
      phone_in_text: 'Telefonnummer i note',
      place_looks_like_date: 'Stednavn ligner en dato',
      place_variation: 'Stednavnsvariation',
      placeholder_name: 'Pladsholdernavn',
      potential_duplicate: 'Mulig dubletperson',
      prefix_in_given_name: 'Præfiks i fornavn',
      recent_year_in_text: 'Nyligt årstal i note',
      replacement_char: 'Tegnkodningsfejl (U+FFFD)',
      siblings_same_first_name: 'Søskende med samme fornavn',
      siblings_too_close: 'Søskende født tæt på hinanden',
      stray_punctuation: 'Fejlplaceret tegnsætning i navn',
      street_address_in_text: 'Gadeadresse i note',
      suffix_in_given_name: 'Suffiks i fornavn',
      tagged_in_photo_before_birth: 'Tagget på foto før fødsel',
      unbalanced_punctuation: 'Ubalancerede parenteser/anførselstegn',
      unlinked_individual: 'Uforbundet person',
      unparseable_date: 'Utolkbar dato',
      unrealistic_lifespan: 'Urealistisk levetid',
      unusual_even_type: 'Usædvanlig brugerdefineret hændelsestype',
      vendor_custom_tag: 'Leverandørspecifikt tag',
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
