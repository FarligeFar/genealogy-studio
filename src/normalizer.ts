import { parseGedcomDate } from './dates.js';
import { findChild, findChildren } from './parser.js';
import { decodeFormUrl } from './text.js';
import {
  EventRecord,
  Family,
  FamilyTreeModel,
  GedcomNode,
  Individual,
  MediaObject,
  NameRecord,
  NoteRecord,
  Source,
  SourceCitation,
  TreeMeta,
} from './types.js';

const INDI_ATTRIBUTE_TAGS = new Set([
  'RESI',
  'OCCU',
  'EDUC',
  'NATI',
  'RELI',
  'TITL',
  'PROP',
  'CAST',
  'DSCR',
  'IDNO',
  'SSN',
  'NCHI',
]);

const INDI_EVENT_TAGS = new Set([
  'BIRT',
  'DEAT',
  'BURI',
  'CREM',
  'CHR',
  'BAPM',
  'BARM',
  'BASM',
  'BLES',
  'CHRA',
  'CONF',
  'FCOM',
  'ORDN',
  'ADOP',
  'EMIG',
  'IMMI',
  'NATU',
  'PROB',
  'WILL',
  'GRAD',
  'RETI',
  'CENS',
  'EVEN',
]);

const FAM_EVENT_TAGS = new Set([
  'MARR',
  'DIV',
  'ENGA',
  'MARB',
  'MARC',
  'MARL',
  'MARS',
  'ANUL',
  'DIVF',
  'CENS',
  'RESI',
  'EVEN',
]);

function isPointer(val: string): boolean {
  return /^@[^@]+@$/.test(val.trim());
}

function stripXref(xref: string): string {
  return xref.trim().replace(/^@|@$/g, '');
}

function collectCustomFields(children: GedcomNode[]): Record<string, string[]> {
  const custom: Record<string, string[]> = {};
  for (const child of children) {
    if (child.tag.startsWith('_')) {
      if (!custom[child.tag]) custom[child.tag] = [];
      custom[child.tag].push(child.value);
    }
  }
  return custom;
}

/**
 * Tracks shared media and note registries across top-level and inline GEDCOM sub-records
 * (e.g. MyHeritage inline `1 OBJE` photo attachments).
 */
class NormalizerContext {
  media: Record<string, MediaObject> = {};
  notes: Record<string, NoteRecord> = {};
  private inlineMediaSeq = 0;

  registerInlineMedia(node: GedcomNode): string {
    if (isPointer(node.value)) {
      return stripXref(node.value);
    }
    this.inlineMediaSeq += 1;
    const id = `OBJE_INLINE_${this.inlineMediaSeq}`;
    this.media[id] = this.buildMediaObject(id, undefined, node);
    return id;
  }

  buildMediaObject(id: string, xref: string | undefined, node: GedcomNode): MediaObject {
    const file = findChild(node, 'FILE')?.value;
    const form = findChild(node, 'FORM')?.value ?? findChild(node, '_TYPE')?.value;
    const title = findChild(node, 'TITL')?.value;
    const album = findChild(node, '_ALBUM')?.value;
    const dateStr = findChild(node, '_DATE')?.value ?? findChild(node, 'DATE')?.value;
    const place = findChild(node, '_PLACE')?.value ?? findChild(node, 'PLAC')?.value;
    const primVal = findChild(node, '_PRIM')?.value;
    const cutoutVal = findChild(node, '_CUTOUT')?.value;
    const position = findChild(node, '_POSITION')?.value;
    const fileSizeStr = findChild(node, '_FILESIZE')?.value;
    const photoRin = findChild(node, '_PHOTO_RIN')?.value;

    const notes = findChildren(node, 'NOTE').map((n) => n.value).filter(Boolean);
    const customFields = collectCustomFields(node.children);

    return {
      id,
      ...(xref ? { xref } : {}),
      ...(file ? { file } : {}),
      ...(form ? { form } : {}),
      ...(title ? { title } : {}),
      ...(album ? { album } : {}),
      ...(dateStr ? { date: parseGedcomDate(dateStr) } : {}),
      ...(place ? { place } : {}),
      ...(primVal ? { isPrimary: primVal.toUpperCase() === 'Y' } : {}),
      ...(cutoutVal ? { isCutout: cutoutVal.toUpperCase() === 'Y' } : {}),
      ...(position ? { position } : {}),
      ...(fileSizeStr && !Number.isNaN(Number(fileSizeStr)) ? { fileSize: Number(fileSizeStr) } : {}),
      ...(photoRin ? { photoRin } : {}),
      notes,
      customFields,
    };
  }

  extractNotes(node: GedcomNode): { noteIds: string[]; inlineNotes: string[] } {
    const noteIds: string[] = [];
    const inlineNotes: string[] = [];
    for (const child of findChildren(node, 'NOTE')) {
      if (isPointer(child.value)) {
        noteIds.push(stripXref(child.value));
      } else if (child.value.trim()) {
        inlineNotes.push(child.value);
      }
    }
    return { noteIds, inlineNotes };
  }

  extractMediaIds(node: GedcomNode): string[] {
    return findChildren(node, 'OBJE').map((obje) => this.registerInlineMedia(obje));
  }

  extractSourceCitations(node: GedcomNode): SourceCitation[] {
    return findChildren(node, 'SOUR').map((sour) => {
      const sourceId = isPointer(sour.value) ? stripXref(sour.value) : undefined;
      const page = findChild(sour, 'PAGE')?.value;
      const quayStr = findChild(sour, 'QUAY')?.value;
      const dataNode = findChild(sour, 'DATA');
      const text = dataNode ? findChild(dataNode, 'TEXT')?.value : findChild(sour, 'TEXT')?.value;
      const notes = findChildren(sour, 'NOTE').map((n) => n.value).filter(Boolean);
      const customFields = collectCustomFields(sour.children);

      return {
        ...(sourceId ? { sourceId } : {}),
        ...(page ? { page } : {}),
        ...(quayStr && !Number.isNaN(Number(quayStr)) ? { quality: Number(quayStr) } : {}),
        ...(text ? { text } : {}),
        notes,
        ...(Object.keys(customFields).length > 0 ? { customFields } : {}),
      };
    });
  }

  buildEvent(node: GedcomNode): EventRecord {
    const dateNode = findChild(node, 'DATE');
    const placNode = findChild(node, 'PLAC');
    const addrNode = findChild(node, 'ADDR');
    const ageNode = findChild(node, 'AGE');
    const causNode = findChild(node, 'CAUS');
    const typeNode = findChild(node, 'TYPE');
    const emailNode = findChild(node, 'EMAIL');
    const phonNode = findChild(node, 'PHON');
    const wwwNode = findChild(node, 'WWW');
    const notes = findChildren(node, 'NOTE').map((n) => n.value).filter(Boolean);
    const sources = this.extractSourceCitations(node);
    const mediaIds = this.extractMediaIds(node);
    const customFields = collectCustomFields(node.children);

    let address: string | undefined;
    if (addrNode) {
      const subParts = [
        findChild(addrNode, 'ADR1')?.value,
        findChild(addrNode, 'ADR2')?.value,
        [findChild(addrNode, 'POST')?.value, findChild(addrNode, 'CITY')?.value]
          .filter(Boolean)
          .join(' '),
        findChild(addrNode, 'STAE')?.value,
        findChild(addrNode, 'CTRY')?.value,
      ]
        .map((p) => p?.trim())
        .filter((p): p is string => Boolean(p));

      if (subParts.length > 0) {
        address = subParts.join(', ');
      } else if (addrNode.value.trim()) {
        address = addrNode.value.replace(/\s*\n\s*/g, ', ').trim();
      }
    }

    const description =
      node.value && node.value.toUpperCase() !== 'Y' ? node.value : undefined;

    return {
      tag: node.tag,
      ...(typeNode?.value ? { type: typeNode.value } : {}),
      ...(dateNode?.value ? { date: parseGedcomDate(dateNode.value) } : {}),
      ...(placNode?.value ? { place: placNode.value } : {}),
      ...(address ? { address } : {}),
      ...(ageNode?.value ? { age: ageNode.value } : {}),
      ...(causNode?.value ? { cause: causNode.value } : {}),
      ...(description ? { description } : {}),
      ...(emailNode?.value ? { email: emailNode.value } : {}),
      ...(phonNode?.value ? { phone: phonNode.value } : {}),
      ...(wwwNode?.value ? { website: decodeFormUrl(wwwNode.value) } : {}),
      notes,
      sources,
      mediaIds,
      ...(Object.keys(customFields).length > 0 ? { customFields } : {}),
    };
  }
}

/**
 * Parse a `NAME` node into structured components, falling back to slash notation (`Given /Surname/`)
 * and extracting MyHeritage custom name tags (`_MARNM`, `_FORMERNAME`).
 */
function parseNameRecord(node: GedcomNode, ctx: NormalizerContext): NameRecord {
  const full = node.value.trim();
  let given = findChild(node, 'GIVN')?.value.trim();
  let surname = findChild(node, 'SURN')?.value.trim();

  // Fallback: extract from "Given /Surname/" if GIVN/SURN missing
  if (!given || !surname) {
    const slashMatch = /^(.*?)\s*\/([^/]*)\/(.*)$/.exec(full);
    if (slashMatch) {
      if (!given && slashMatch[1].trim()) given = slashMatch[1].trim();
      if (!surname && slashMatch[2].trim()) surname = slashMatch[2].trim();
    } else if (!given && full) {
      given = full;
    }
  }

  const prefix = findChild(node, 'NPFX')?.value;
  const suffix = findChild(node, 'NSFX')?.value;
  const nickname = findChild(node, 'NICK')?.value;
  const marriedName = findChild(node, '_MARNM')?.value;
  const formerName = findChild(node, '_FORMERNAME')?.value;
  const type = findChild(node, 'TYPE')?.value;
  const notes = findChildren(node, 'NOTE').map((n) => n.value).filter(Boolean);
  const sources = ctx.extractSourceCitations(node);

  return {
    full: full.replace(/\//g, '').replace(/\s+/g, ' ').trim(),
    ...(given ? { given } : {}),
    ...(surname ? { surname } : {}),
    ...(prefix ? { prefix } : {}),
    ...(suffix ? { suffix } : {}),
    ...(nickname ? { nickname } : {}),
    ...(marriedName ? { marriedName } : {}),
    ...(formerName ? { formerName } : {}),
    ...(type ? { type } : {}),
    notes,
    sources,
  };
}

function normalizeHead(headNode: GedcomNode | undefined): TreeMeta {
  if (!headNode) {
    return { privacyMode: 'full', customFields: {} };
  }
  const sourNode = findChild(headNode, 'SOUR');
  const gedcNode = findChild(headNode, 'GEDC');
  const charNode = findChild(headNode, 'CHAR');
  const dateNode = findChild(headNode, 'DATE');
  const fileNode = findChild(headNode, 'FILE');

  return {
    ...(sourNode?.value ? { source: sourNode.value } : {}),
    ...(sourNode ? { sourceName: findChild(sourNode, 'NAME')?.value } : {}),
    ...(gedcNode ? { version: findChild(gedcNode, 'VERS')?.value } : {}),
    ...(charNode?.value ? { encoding: charNode.value } : {}),
    ...(dateNode?.value ? { exportedAt: dateNode.value } : {}),
    ...(fileNode?.value ? { file: fileNode.value } : {}),
    privacyMode: 'full',
    customFields: collectCustomFields(headNode.children),
  };
}

/**
 * Normalize parsed GEDCOM AST nodes into a structured FamilyTreeModel.
 */
export function normalizeGedcom(roots: GedcomNode[]): FamilyTreeModel {
  const ctx = new NormalizerContext();
  const headNode = roots.find((r) => r.tag === 'HEAD');
  const meta = normalizeHead(headNode);

  const individuals: Record<string, Individual> = {};
  const families: Record<string, Family> = {};
  const sources: Record<string, Source> = {};

  // First pass: top-level OBJE and NOTE records
  for (const root of roots) {
    if (!root.xref) continue;
    const id = stripXref(root.xref);
    if (root.tag === 'OBJE') {
      ctx.media[id] = ctx.buildMediaObject(id, root.xref, root);
    } else if (root.tag === 'NOTE') {
      ctx.notes[id] = { id, xref: root.xref, text: root.value };
    }
  }

  // Second pass: SOUR, INDI, FAM
  for (const root of roots) {
    if (!root.xref) continue;
    const id = stripXref(root.xref);

    if (root.tag === 'SOUR') {
      const { noteIds, inlineNotes } = ctx.extractNotes(root);
      sources[id] = {
        id,
        xref: root.xref,
        ...(findChild(root, 'TITL')?.value ? { title: findChild(root, 'TITL')?.value } : {}),
        ...(findChild(root, 'AUTH')?.value ? { author: findChild(root, 'AUTH')?.value } : {}),
        ...(findChild(root, 'PUBL')?.value ? { publication: findChild(root, 'PUBL')?.value } : {}),
        ...(findChild(root, 'REPO')?.value ? { repository: findChild(root, 'REPO')?.value } : {}),
        ...(findChild(root, 'TEXT')?.value ? { text: findChild(root, 'TEXT')?.value } : {}),
        mediaIds: ctx.extractMediaIds(root),
        noteIds,
        inlineNotes,
        customFields: collectCustomFields(root.children),
      };
    } else if (root.tag === 'INDI') {
      const names = findChildren(root, 'NAME').map((n) => parseNameRecord(n, ctx));
      const sexRaw = findChild(root, 'SEX')?.value.trim().toUpperCase();
      const sex: Individual['sex'] =
        sexRaw === 'M' || sexRaw === 'F' || sexRaw === 'X' ? sexRaw : 'U';

      let birth: EventRecord | undefined;
      let death: EventRecord | undefined;
      let burial: EventRecord | undefined;
      const events: EventRecord[] = [];
      const attributes: EventRecord[] = [];

      for (const child of root.children) {
        if (child.tag === 'BIRT' && !birth) {
          birth = ctx.buildEvent(child);
        } else if (child.tag === 'DEAT' && !death) {
          death = ctx.buildEvent(child);
        } else if (child.tag === 'BURI' && !burial) {
          burial = ctx.buildEvent(child);
        } else if (INDI_EVENT_TAGS.has(child.tag)) {
          events.push(ctx.buildEvent(child));
        } else if (INDI_ATTRIBUTE_TAGS.has(child.tag)) {
          attributes.push(ctx.buildEvent(child));
        }
      }

      const familyIdsAsSpouse = findChildren(root, 'FAMS')
        .map((c) => stripXref(c.value))
        .filter(Boolean);
      const familyIdsAsChild = findChildren(root, 'FAMC')
        .map((c) => stripXref(c.value))
        .filter(Boolean);
      const { noteIds, inlineNotes } = ctx.extractNotes(root);

      individuals[id] = {
        id,
        xref: root.xref,
        names,
        sex,
        ...(birth ? { birth } : {}),
        ...(death ? { death } : {}),
        ...(burial ? { burial } : {}),
        events,
        attributes,
        familyIdsAsSpouse,
        familyIdsAsChild,
        mediaIds: ctx.extractMediaIds(root),
        noteIds,
        inlineNotes,
        sources: ctx.extractSourceCitations(root),
        customFields: collectCustomFields(root.children),
        isLiving: false,
      };
    } else if (root.tag === 'FAM') {
      const husbVal = findChild(root, 'HUSB')?.value;
      const wifeVal = findChild(root, 'WIFE')?.value;
      const childrenIds = findChildren(root, 'CHIL')
        .map((c) => stripXref(c.value))
        .filter(Boolean);
      const events = root.children
        .filter((c) => FAM_EVENT_TAGS.has(c.tag))
        .map((c) => ctx.buildEvent(c));
      const { noteIds, inlineNotes } = ctx.extractNotes(root);

      families[id] = {
        id,
        xref: root.xref,
        ...(husbVal ? { husbandId: stripXref(husbVal) } : {}),
        ...(wifeVal ? { wifeId: stripXref(wifeVal) } : {}),
        childrenIds,
        events,
        mediaIds: ctx.extractMediaIds(root),
        noteIds,
        inlineNotes,
        sources: ctx.extractSourceCitations(root),
        customFields: collectCustomFields(root.children),
      };
    }
  }

  return {
    meta,
    individuals,
    families,
    sources,
    media: ctx.media,
    notes: ctx.notes,
  };
}
