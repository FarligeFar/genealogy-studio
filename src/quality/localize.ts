/**
 * Localization helper for Stage 6 finding messages (`detail`, `suggestion`, `evidence`, `refs`).
 * Keeps English output untouched and translates all generated messages cleanly into Danish
 * using shared month and qualifier strings from `src/i18n.ts`.
 */

import { LocaleStrings } from '../i18n.js';
import { QualityFinding } from './sniffers.js';

const EN_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const DA_SUGGESTIONS: Record<string, string> = {
  'Re-export GEDCOM using UTF-8 or verify source file encoding.':
    'Eksporter GEDCOM igen i UTF-8, eller kontroller kildefilens tegnkodning.',
  'Strip HTML tags in the source genealogy program or review note formatting.':
    'Fjern HTML-tags i slægtsprogrammet, eller gennemgå notens formatering.',
  'Decode double-encoded entities in the original note text.':
    'Afkod dobbeltkodede HTML-entiteter i den oprindelige notetekst.',
  'Replace HTML entity with its plain UTF-8 character.':
    'Erstat HTML-entiteten med det almindelige UTF-8-tegn.',
  'Add paragraph breaks to improve readability in books and web pages.':
    'Indsæt afsnitsskift for bedre læsbarhed i bøger og på websider.',
  'Add a known name or document why the name is missing.':
    'Tilføj et kendt navn, eller dokumenter hvorfor navnet mangler.',
  'Replace placeholder with a verified name or mark as unknown.':
    'Erstat pladsholdernavnet med et verificeret navn, eller markér som ukendt.',
  'Remove numeric IDs or mis-entered years from the NAME field.':
    'Fjern tal-ID’er eller fejlintastede årstal fra navnefeltet.',
  'Balance or remove stray punctuation in the NAME field.':
    'Afbalancer eller fjern overflødig tegnsætning i navnefeltet.',
  'Collapse multiple spaces to a single space.':
    'Saml flere mellemrum til et enkelt mellemrum.',
  'Clean up stray commas, slashes, or trailing punctuation.':
    'Ryd op i løse kommaer, skråstreger eller afsluttende tegnsætning.',
  'Verify whether this type should map to a standard GEDCOM event or i18n label.':
    'Kontroller, om denne hændelsestype bør kobles til en standardhændelse eller i18n-etiket.',
  'Confirm no critical facts are trapped inside vendor-specific tags.':
    'Bekræft, at ingen vigtige fakta ligger gemt i leverandørspecifikke tags.',
  'Merge duplicate facts and preserve any unique source citations.':
    'Flet dublerede fakta, og bevar alle unikke kildehenvisninger.',
  'Review before publishing publicly; redact contact details manually if needed.':
    'Gennemgå før offentliggørelse; slør kontaktoplysninger manuelt ved behov.',
  'Urgently review and remove personal ID numbers before sharing.':
    'Gennemgå straks, og fjern personlige ID-numre før deling.',
  'Review before publishing publicly; remove living contact info manually if needed.':
    'Gennemgå før offentliggørelse; fjern kontaktoplysninger for nulevende manuelt ved behov.',
  'Confirm whether this is a historical address or belongs to a living person.':
    'Bekræft, om adressen er historisk eller tilhører en nulevende person.',
  'Check whether the text reveals details about living relatives.':
    'Kontroller, om teksten afslører oplysninger om nulevende slægtninge.',
  'Manually review before publishing in redact/exclude mode.':
    'Gennemgå manuelt før offentliggørelse i sløret/udeladt tilstand.',
  'Verify whether this branch should be linked to a parent or spouse in the main tree.':
    'Kontroller, om denne gren skal kobles til en forælder eller ægtefælle i hovedtræet.',
  'Standardize the date to GEDCOM 5.5.1 format (e.g., "14 MAY 1882" or "ABT 1882").':
    'Standardiser datoen til GEDCOM 5.5.1-format (f.eks. "14 MAY 1882" eller "ABT 1882").',
  'Standardize the date to GEDCOM 5.5.1 format.':
    'Standardiser datoen til GEDCOM 5.5.1-format.',
  'Search parish or civil registers to establish at least one vital date.':
    'Søg i kirkebøger eller civilregistre for at finde mindst én livsdato.',
  'Attach a primary source citation (birth/baptism, census, or death record).':
    'Vedhæft en primær kildehenvisning (fødsel/dåb, folketælling eller død).',
  'Add a page, folio, film, or image locator so the citation can be independently verified.':
    'Tilføj side, opslag, film eller billednummer, så kildehenvisningen kan verificeres uafhængigt.',
  'Preserve both conflicting assertions with their source citations and document a proof conclusion rather than deleting dissent.':
    'Bevar begge modstridende oplysninger med kildehenvisninger, og dokumenter en konklusion frem for at slette den ene.',
  'Review the alternate name entry for stray formatting or misplaced text.':
    'Gennemgå det alternative navn for fejlformatering eller fejlplaceret tekst.',
  'Mark individual as deceased or correct the birth date.':
    'Markér personen som afdød, eller ret fødselsdatoen.',
  'Correct either the event date or the birth date.':
    'Ret enten begivenhedsdatoen eller fødselsdatoen.',
  'Verify the event date and death date.':
    'Kontroller begivenhedsdatoen og dødsdatoen.',
  'Merge duplicate birth facts and keep the best-sourced one.':
    'Flet dublerede fødselsfakta, og behold den bedst dokumenterede.',
  'Merge duplicate death facts and keep the best-sourced one.':
    'Flet dublerede dødsfakta, og behold den bedst dokumenterede.',
  'Confirm whether one link is adoptive/foster or a duplicate family merge.':
    'Bekræft, om linket er adoption/pleje eller en dubleret familiefletning.',
  'Verify whether this is an adult baptism or a transcription typo in birth/baptism year.':
    'Kontroller, om der er tale om voksendåb eller en slåfejl i fødsels-/dåbsåret.',
  'Verify marriage, divorce, or prior spouse death dates.':
    'Kontroller datoer for vielse, skilsmisse eller tidligere ægtefælles død.',
  'Review capitalization in the NAME field.':
    'Gennemgå brug af store og små bogstaver i navnefeltet.',
  'Verify the photo date, birth date, or person tag.':
    'Kontroller fotodatoen, fødselsdatoen eller persontagget.',
  'Remove redundant marriage facts or document why multiple exist.':
    'Fjern overflødige vielsesfakta, eller dokumenter hvorfor der er flere.',
  'Correct either the divorce date or the marriage date.':
    'Ret enten skilsmissedatoen eller vielsesdatoen.',
  'Verify the family event date and spouse death date.':
    'Kontroller familiebegivenhedens dato og ægtefællens dødsdato.',
  'Verify birth dates for both spouses.':
    'Kontroller begge ægtefællers fødselsdatoer.',
  'Move married name to _MARNM if different from birth surname.':
    'Flyt gift navn til feltet for tilgiftet navn, hvis det afviger fra pigenavnet.',
  'Double-check birth dates for parent and child.':
    'Dobbelttjek fødselsdatoer for forælder og barn.',
  'Verify birth dates or check whether one sibling belongs to a different mother.':
    'Kontroller fødselsdatoer, eller undersøg om en søskende har en anden mor.',
  'Confirm historical reuse of a deceased sibling\'s name.':
    'Bekræft historisk opkaldelse efter en afdød søskende.',
  'Check for duplicate sibling records or missing infant death dates.':
    'Tjek for dublerede søskendeposter eller manglende dødsdato på spædbarn.',
  'Inspect FAMC/FAMS links to break the cycle.':
    'Gennemgå familieforbindelserne for at bryde den cirkulære slægtslinje.',
  'Attach this source to relevant facts or remove unused records.':
    'Tilknyt kilden til relevante fakta, eller fjern ubrugte poster.',
  'Re-link or remove orphaned note records.':
    'Gentilknyt eller fjern ubrugte noteposter.',
  'Link to the relevant person/event or prune unused media.':
    'Tilknyt til den relevante person/begivenhed, eller fjern ubrugte medier.',
  'Deduplicate media records if they refer to the same asset.':
    'Fjern dublerede medieposter, hvis de peger på samme fil.',
  'Connect to parents or spouse, or confirm record is intentionally standalone.':
    'Forbind til forældre eller ægtefælle, eller bekræft at posten skal stå alene.',
  'Verify dates against primary records.':
    'Kontroller datoerne mod primærkilder.',
  'Compare parents, spouses, and places before merging in your source software.':
    'Sammenlign forældre, ægtefæller og steder før fletning i dit slægtsprogram.',
  'Standardize place formatting across events.':
    'Standardiser stednavnsformatering på tværs af begivenheder.',
};

function localizeDatesInText(text: string, locale: LocaleStrings): string {
  let out = text;
  // Qualifiers
  out = out
    .replace(/\bABT\b/g, locale.date.about)
    .replace(/\bCAL\b/g, locale.date.calculated)
    .replace(/\bEST\b/g, locale.date.estimated)
    .replace(/\bBEF\b/g, locale.date.before)
    .replace(/\bAFT\b/g, locale.date.after)
    .replace(/\bBET\b/g, locale.date.between)
    .replace(/\bAND\b/g, locale.date.and)
    .replace(/\bFROM\b/g, locale.date.from)
    .replace(/\bTO\b/g, locale.date.to);

  // Month abbreviations (e.g. "28 JUN 1848" -> "28 jun. 1848")
  for (let i = 0; i < EN_MONTHS.length; i += 1) {
    const en = EN_MONTHS[i];
    const loc = locale.months[i];
    out = out.replace(new RegExp(`\\b${en}\\b`, 'g'), loc);
  }
  return out;
}

function translateDetailDa(detail: string, locale: LocaleStrings): string {
  const s = localizeDatesInText(detail, locale);

  // Direct exact matches first
  const exact: Record<string, string> = {
    'Contains Unicode replacement character (U+FFFD), indicating an encoding error.':
      'Indeholder Unicode-erstatningstegn (U+FFFD), som tyder på en tegnkodningsfejl.',
    'Contains embedded HTML markup tags.': 'Indeholder indlejrede HTML-tags.',
    'Contains double-encoded HTML entity (e.g., &amp;nbsp;).':
      'Indeholder en dobbeltkodet HTML-entitet (f.eks. &amp;nbsp;).',
    'Contains raw HTML entity sequence.': 'Indeholder en rå HTML-entitet.',
    'Contains leaked inline CSS or data-* HTML attribute fragment.':
      'Indeholder lækket inline-CSS eller data-*-attribut.',
    'Individual has an empty primary name.': 'Personen har et tomt primært navn.',
    'Primary name contains consecutive spaces.': 'Det primære navn indeholder dobbelte mellemrum.',
    'Free text contains what appears to be an email address.':
      'Fritekst indeholder noget, der ligner en e-mailadresse.',
    'Free text contains a pattern resembling a personal ID number (e.g., CPR/SSN).':
      'Fritekst indeholder et mønster, der ligner et personligt ID-nummer (f.eks. CPR/SSN).',
    'Free text contains what appears to be a phone number.':
      'Fritekst indeholder noget, der ligner et telefonnummer.',
    'Free text contains a potential street address.':
      'Fritekst indeholder en mulig gadeadresse.',
    'Deceased individual has no recorded birth, death, or burial date.':
      'Afdød person har ingen registreret fødsels-, døds- eller begravelsesdato.',
    'Deceased individual has no person-level source citation.':
      'Afdød person har ingen kildehenvisning på personniveau.',
    'Individual appears as their own ancestor (circular parent-child link).':
      'Personen optræder som sin egen ane (cirkulær forælder-barn-forbindelse).',
    'Top-level source record is not cited by any individual or family.':
      'Kildeposten er ikke citeret af nogen person eller familie.',
    'Top-level note record is not linked to any individual, family, or source.':
      'Noteposten er ikke koblet til nogen person, familie eller kilde.',
    'Media object is not attached to any individual, family, or source.':
      'Medieobjektet er ikke koblet til nogen person, familie eller kilde.',
    'Individual is not linked to any family (no FAMC or FAMS reference).':
      'Personen er ikke koblet til nogen familie (ingen forældre- eller ægtefællerelation).',
    'Potential duplicate individuals share normalized name and birth year.':
      'Mulige dubletter deler normaliseret navn og fødselsår.',
  };
  if (exact[s]) return exact[s];

  // Pattern-based translations (preserving names, IDs, counts, and localized dates)
  const patterns: Array<[RegExp, string]> = [
    [/^Contains a very long unformatted single line \((\d+) characters\)\.$/, 'Indeholder en meget lang uformateret linje ($1 tegn).'],
    [/^Primary name "(.+)" appears to be a placeholder\.$/, 'Det primære navn "$1" ligner et pladsholdernavn.'],
    [/^Primary name "(.+)" contains unexpected numeric characters\.$/, 'Det primære navn "$1" indeholder uventede tal.'],
    [/^Primary name "(.+)" has unbalanced parentheses, brackets, or quotes\.$/, 'Det primære navn "$1" har ubalancerede parenteser eller anførselstegn.'],
    [/^Primary name "(.+)" contains stray or repeated punctuation\.$/, 'Det primære navn "$1" indeholder fejlplaceret eller gentaget tegnsætning.'],
    [/^Unusual custom EVEN\.TYPE used (\d+) time\(s\)\.$/, 'Usædvanlig brugerdefineret hændelsestype brugt $1 gang(e).'],
    [/^Vendor-specific custom tag observed (\d+) time\(s\)\.$/, 'Leverandørspecifikt tag fundet $1 gang(e).'],
    [/^(.+) appears (\d+) times with matching normalized details \(bilingual place-aware\)\.$/, '$1 optræder $2 gange med ens normaliserede detaljer (tosproget stedkontrol).'],
    [/^Edit distance (\d+) between "(.+)" \((\d+)×\) and "(.+)" \((\d+)×\)\.$/, 'Redigeringsafstand $1 mellem "$2" ($3×) og "$4" ($5×).'],
    [/^Deceased person's note mentions a recent year \((\d+)\)\.$/, 'Afdød persons note nævner et nyligt årstal ($1).'],
    [/^Free text mentions living individual \(([^)]+)\) by full name\.$/, 'Fritekst nævner nulevende person ($1) med fulde navn.'],
    [/^Family group of (\d+) individuals is not connected to the main tree component\.$/, 'Familiegruppe på $1 personer er ikke forbundet til hovedtræet.'],
    [/^Date value "(.+)" could not be parsed into a structured date\.$/, 'Datoværdien "$1" kunne ikke fortolkes som en struktureret dato.'],
    [/^Marked as living, but birth year \((.+)\) indicates age ~(\d+)\.$/, 'Markeret som nulevende, men fødselsåret ($1) angiver en alder på ca. $2 år.'],
    [/^(.+) \((.+)\) is before (.+) \((.+)\)\.$/, '$1 ($2) er før $3 ($4).'],
    [/^(.+) \((.+)\) is after (.+) \((.+)\)\.$/, '$1 ($2) er efter $3 ($4).'],
    [/^Individual has (\d+) BIRT facts recorded\.$/, 'Personen har $1 fødselsfakta registreret.'],
    [/^Individual has (\d+) DEAT facts recorded\.$/, 'Personen har $1 dødsfakta registreret.'],
    [/^Individual has (\d+) conflicting (.+) assertions \((.+)\)\.$/, 'Personen har $1 modstridende $2-oplysninger ($3).'],
    [/^Source citation \((.+)\) lacks a page\/folio locator\.$/, 'Kildehenvisning ($1) mangler side-/opslagsangivelse.'],
    [/^Alternate name "(.+)" has formatting or punctuation anomalies\.$/, 'Det alternative navn "$1" har formaterings- eller tegnsætningsafvigelser.'],
    [/^Given name "(.+)" ends with suffix "(.+)"\.$/, 'Fornavnet "$1" slutter med suffikset "$2".'],
    [/^Given name "(.+)" starts with honorific\/prefix "(.+)"\.$/, 'Fornavnet "$1" starter med præfikset/titlen "$2".'],
    [/^Individual is linked as a child in (\d+) families \((.+)\) with no ADOP event\.$/, 'Personen er koblet som barn i $1 familier ($2) uden adoptionshændelse.'],
    [/^(\w+) \((.+)\) is ~(\d+) years after birth \((.+)\)\.$/, '$1 ($2) er ca. $3 år efter fødslen ($4).'],
    [/^Marriage in (\S+) \((.+)\) occurs before end of (\S+) \((.+)\)\.$/, 'Vielse i $1 ($2) sker før afslutningen af $3 ($4).'],
    [/^Name "(.+)" may have inconsistent capitalization\.$/, 'Navnet "$1" kan have forkert brug af store og små bogstaver.'],
    [/^Place value "(.+)" looks like a date\.$/, 'Stednavnet "$1" ligner en dato.'],
    [/^Tagged in photo "(.+)" dated (.+), before birth \((.+)\)\.$/, 'Tagget på fotoet "$1" dateret $2, før fødslen ($3).'],
    [/^Couple has (\d+) MARR facts recorded in (\S+)\.$/, 'Parret har $1 vielsesfakta registreret i $2.'],
    [/^Divorce \((.+)\) occurs before marriage \((.+)\)\.$/, 'Skilsmisse ($1) sker før vielse ($2).'],
    [/^Family (\w+) \((.+)\) occurs after (.+)'s death \((.+)\)\.$/, 'Familiebegivenhed ($1, $2) sker efter $3’s død ($4).'],
    [/^Age difference between spouses is ~(\d+) years \((.+) vs (.+)\)\.$/, 'Aldersforskellen mellem ægtefæller er ca. $1 år ($2 vs. $3).'],
    [/^Maiden surname "(.+)" matches husband's surname "(.+)"\.$/, 'Pigenavnet "$1" er det samme som ægtefællens efternavn "$2".'],
    [/^(father|mother) (.+) was ~(\d+) at child's birth \((.+)\)\.$/, '$1 $2 var ca. $3 år ved barnets fødsel ($4).'],
    [/^Siblings born (\d+) day\(s\) apart \((.+) vs (.+)\)\.$/, 'Søskende født med $1 dags mellemrum ($2 vs. $3).'],
    [/^(\d+) siblings in (\S+) share first given name "(.+)" \(likely necronym: earlier sibling died before later birth\)\.$/, '$1 søskende i $2 deler fornavnet "$3" (sandsynligvis opkaldelse efter afdød søskende).'],
    [/^(\d+) siblings in (\S+) share first given name "(.+)"\.$/, '$1 søskende i $2 deler fornavnet "$3".'],
    [/^Same media file\/URL is referenced under (\d+) distinct OBJE records\.$/, 'Samme mediefil/URL er refereret af $1 forskellige medieposter.'],
    [/^Place appears in (\d+) spelling\/case variants\.$/, 'Stednavnet optræder i $1 stave-/store-små-bogstav-varianter.'],
    // Stage 1 baseline date issues
    [/^Date "(.+)" is after (\d+)$/, 'Datoen "$1" er efter $2.'],
    [/^Death \((.+)\) is before birth \((.+)\)$/, 'Død ($1) er før fødsel ($2).'],
    [/^Burial \((.+)\) is before birth \((.+)\)$/, 'Begravelse ($1) er før fødsel ($2).'],
    [/^Burial \((.+)\) is before death \((.+)\)$/, 'Begravelse ($1) er før død ($2).'],
    [/^Lifespan of ~(\d+) years \((.+) – (.+)\)$/, 'Levetid på ca. $1 år ($2 – $3).'],
    [/^Marriage \((.+)\) before birth \((.+)\)$/, 'Vielse ($1) er før fødsel ($2).'],
    [/^Age ~(\d+) at marriage \((.+)\)$/, 'Alder ca. $1 år ved vielse ($2).'],
    [/^Marriage \((.+)\) after death \((.+)\)$/, 'Vielse ($1) er efter død ($2).'],
    [/^Born \((.+)\) before (father|mother) (.+) \((.+)\)$/, 'Født ($1) før $2 $3 ($4).'],
    [/^Born \((.+)\) after mother (.+)'s death \((.+)\)$/, 'Født ($1) efter mor $2’s død ($3).'],
    [/^Born \((.+)\) >1 year after father (.+)'s death \((.+)\)$/, 'Født ($1) mere end 1 år efter far $2’s død ($3).'],
  ];

  for (const [re, repl] of patterns) {
    if (re.test(s)) {
      return s
        .replace(re, repl)
        .replace(/\bfather\b/g, locale.bio.father.toLowerCase())
        .replace(/\bmother\b/g, locale.bio.mother.toLowerCase());
    }
  }
  return s;
}

function translateSuggestionDa(suggestion: string | undefined): string | undefined {
  if (!suggestion) return undefined;
  if (DA_SUGGESTIONS[suggestion]) return DA_SUGGESTIONS[suggestion];
  if (suggestion.startsWith('Remove pasted rich-text styling fragment (')) {
    return suggestion.replace(
      'Remove pasted rich-text styling fragment (',
      'Fjern indsat CSS-/formateringsfragment ('
    );
  }
  if (suggestion.startsWith('Move "') && suggestion.includes('NSFX (suffix) field.')) {
    return suggestion
      .replace('Move "', 'Flyt "')
      .replace('" to the dedicated NSFX (suffix) field.', '" til suffiksfeltet (NSFX).');
  }
  if (suggestion.startsWith('Move "') && suggestion.includes('NPFX (prefix) field.')) {
    return suggestion
      .replace('Move "', 'Flyt "')
      .replace('" to the dedicated NPFX (prefix) field.', '" til præfiksfeltet (NPFX).');
  }
  if (suggestion.startsWith('Move "') && suggestion.includes('from PLAC to the DATE field.')) {
    return suggestion
      .replace('Move "', 'Flyt "')
      .replace('" from PLAC to the DATE field.', '" fra stedfeltet til datofeltet.');
  }
  if (suggestion.startsWith('Check whether "') && suggestion.includes('is a typo for "')) {
    return suggestion
      .replace('Check whether "', 'Kontroller, om "')
      .replace('" is a typo for "', '" er en stavefejl for "');
  }
  return suggestion;
}

export function localizeFinding(finding: QualityFinding, locale: LocaleStrings): QualityFinding {
  if (locale.code === 'en') return finding;

  const evidence = finding.evidence
    ? finding.evidence
        .replace(/^Sample:/, 'Eksempel:')
        .replace(/^rare="/, 'sjælden="')
        .replace(/ vs common="/, ' vs. almindelig="')
        .replace('[redacted pattern match]', '[sløret mønsterfund]')
    : undefined;

  const refs = finding.refs?.map((r) => r.replace(/^\+(\d+) more$/, '+$1 flere'));

  return {
    ...finding,
    detail: translateDetailDa(finding.detail, locale),
    ...(evidence !== undefined ? { evidence } : {}),
    ...(refs ? { refs } : {}),
    ...(finding.suggestion !== undefined
      ? { suggestion: translateSuggestionDa(finding.suggestion) }
      : {}),
  };
}
