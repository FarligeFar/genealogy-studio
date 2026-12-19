import { LocaleCode, LocaleStrings } from '../i18n.js';
import {
  formatLocalTimestamp,
  getDisplayName,
  getPrimaryPortrait,
  isFamilyDivorced,
  PortraitInfo,
} from '../model-utils.js';
import { Family, FamilyTreeModel, Individual } from '../types.js';

export {
  formatLocalTimestamp,
  getDisplayName,
  getPrimaryPortrait,
  isFamilyDivorced,
  type PortraitInfo,
};

export type ChartType = 'pedigree' | 'fan' | 'descendants' | 'bowtie';
export type ChartThemeName = 'classic' | 'modern' | 'mono';
export type PageSize = 'a4' | 'a3' | 'a2' | 'a1' | 'auto';

export interface ChartRenderOptions {
  type: ChartType;
  lang?: LocaleCode;
  rootId?: string;
  familyId?: string;
  maxGenerations?: number;
  title?: string;
  theme?: ChartThemeName;
  page?: PageSize;
  includePhotos?: boolean;
  sourceFile?: string;
}

export interface AncestorNode {
  individual: Individual;
  gen: number; // 1-based (root = 1)
  slot: number; // 0-based index within generation (0 .. 2^(gen-1)-1)
  ahnentafel: number; // 2^(gen-1) + slot
  branch: 'root' | 'paternal' | 'maternal';
  father?: AncestorNode;
  mother?: AncestorNode;
}

export interface DescendantUnion {
  familyId: string;
  partner?: Individual;
  children: DescendantNode[];
  isDivorced?: boolean;
}

export interface DescendantNode {
  individual: Individual;
  gen: number; // 1-based (root = 1)
  unions: DescendantUnion[];
}

export interface BowtieData {
  family: Family;
  left?: Individual;
  right?: Individual;
  leftAncestors?: AncestorNode;
  rightAncestors?: AncestorNode;
  children: Individual[];
  totalPeople: number;
}

export interface ChartRenderResult {
  svg: string;
  title: string;
  type: ChartType;
  lang: LocaleCode;
  width: number;
  height: number;
  peopleCount: number;
  generations: number;
}

export function getYearSpan(ind: Individual, locale: LocaleStrings): string {
  const b = ind.birth?.date?.year;
  const d = ind.death?.date?.year;
  if (b !== undefined && d !== undefined) return `${b}–${d}`;
  if (b !== undefined) {
    return ind.isLiving ? `${locale.date.bornPrefix} ${b}` : `${b}–?`;
  }
  if (d !== undefined) return `?–${d}`;
  return ind.isLiving ? `?–${locale.date.living}` : '?–?';
}

export function truncateText(text: string, maxChars: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  if (maxChars <= 1) return trimmed.slice(0, maxChars);
  return `${trimmed.slice(0, maxChars - 1).trimEnd()}…`;
}

/**
 * Word-wrap a label into at most `maxLines` lines of up to `maxChars` characters.
 * Appends an ellipsis only if the final line still overflows.
 */
export function wrapTextLines(
  text: string,
  maxChars: number,
  maxLines = 2
): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [''];
  if (maxLines <= 1 || cleaned.length <= maxChars) {
    return [truncateText(cleaned, maxChars)];
  }

  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        lines.push(truncateText(rest, maxChars));
        return lines;
      }
      current = word;
    } else {
      // Single word longer than a line
      lines.push(truncateText(word, maxChars));
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i + 1).join(' ');
        if (rest) lines.push(truncateText(rest, maxChars));
        return lines;
      }
      current = '';
    }
  }

  if (current) lines.push(truncateText(current, maxChars));
  return lines.slice(0, maxLines);
}

export function getParents(
  model: FamilyTreeModel,
  ind: Individual
): { father?: Individual; mother?: Individual } {
  for (const famId of ind.familyIdsAsChild) {
    const fam = model.families[famId];
    if (!fam) continue;
    const father = fam.husbandId ? model.individuals[fam.husbandId] : undefined;
    const mother = fam.wifeId ? model.individuals[fam.wifeId] : undefined;
    if (father || mother) {
      return { father, mother };
    }
  }
  return {};
}

/**
 * Build a binary ancestor tree up to `maxGenerations` with cycle protection.
 */
export function buildAncestorTree(
  model: FamilyTreeModel,
  rootId: string,
  maxGenerations: number
): AncestorNode {
  const root = model.individuals[rootId];
  if (!root) {
    throw new Error(`Root individual "${rootId}" not found in model.`);
  }

  const visited = new Set<string>([rootId]);

  const walk = (
    ind: Individual,
    gen: number,
    slot: number,
    branch: 'root' | 'paternal' | 'maternal'
  ): AncestorNode => {
    const ahnentafel = Math.pow(2, gen - 1) + slot;
    const node: AncestorNode = { individual: ind, gen, slot, ahnentafel, branch };

    if (gen < maxGenerations) {
      const { father, mother } = getParents(model, ind);
      if (father && !visited.has(father.id)) {
        visited.add(father.id);
        const childBranch = gen === 1 ? 'paternal' : branch;
        node.father = walk(father, gen + 1, slot * 2, childBranch);
      }
      if (mother && !visited.has(mother.id)) {
        visited.add(mother.id);
        const childBranch = gen === 1 ? 'maternal' : branch;
        node.mother = walk(mother, gen + 1, slot * 2 + 1, childBranch);
      }
    }
    return node;
  };

  return walk(root, 1, 0, 'root');
}

/**
 * Count unique individuals and deepest generation in an ancestor tree.
 */
export function measureAncestorTree(root: AncestorNode): {
  peopleCount: number;
  maxDepth: number;
} {
  let peopleCount = 0;
  let maxDepth = 0;
  const visit = (node: AncestorNode | undefined): void => {
    if (!node) return;
    peopleCount += 1;
    if (node.gen > maxDepth) maxDepth = node.gen;
    visit(node.father);
    visit(node.mother);
  };
  visit(root);
  return { peopleCount, maxDepth };
}

/**
 * Flatten an ancestor tree into an array of slots for rendering.
 */
export function flattenAncestorTree(root: AncestorNode): AncestorNode[] {
  const out: AncestorNode[] = [];
  const visit = (node: AncestorNode | undefined): void => {
    if (!node) return;
    out.push(node);
    visit(node.father);
    visit(node.mother);
  };
  visit(root);
  return out;
}

/**
 * Build a descendant tree (with spouse/partner unions) up to `maxGenerations`.
 */
export function buildDescendantTree(
  model: FamilyTreeModel,
  rootId: string,
  maxGenerations: number
): DescendantNode {
  const root = model.individuals[rootId];
  if (!root) {
    throw new Error(`Root individual "${rootId}" not found in model.`);
  }

  const visited = new Set<string>([rootId]);

  const walk = (ind: Individual, gen: number): DescendantNode => {
    const unions: DescendantUnion[] = [];

    for (const famId of ind.familyIdsAsSpouse) {
      const fam = model.families[famId];
      if (!fam) continue;
      const partnerId =
        fam.husbandId === ind.id
          ? fam.wifeId
          : fam.wifeId === ind.id
            ? fam.husbandId
            : fam.husbandId ?? fam.wifeId;
      const partner = partnerId ? model.individuals[partnerId] : undefined;

      const children: DescendantNode[] = [];
      if (gen < maxGenerations) {
        for (const childId of fam.childrenIds) {
          const child = model.individuals[childId];
          if (!child || visited.has(child.id)) continue;
          visited.add(child.id);
          children.push(walk(child, gen + 1));
        }
      }

      if (partner || children.length > 0) {
        unions.push({
          familyId: fam.id,
          partner,
          children,
          isDivorced: isFamilyDivorced(fam),
        });
      }
    }

    return { individual: ind, gen, unions };
  };

  return walk(root, 1);
}

/**
 * Count unique individuals (including partners) and deepest generation in a descendant tree.
 */
export function measureDescendantTree(root: DescendantNode): {
  peopleCount: number;
  maxDepth: number;
} {
  const seen = new Set<string>();
  let maxDepth = 0;

  const visit = (node: DescendantNode): void => {
    seen.add(node.individual.id);
    if (node.gen > maxDepth) maxDepth = node.gen;
    for (const union of node.unions) {
      if (union.partner) seen.add(union.partner.id);
      for (const child of union.children) {
        visit(child);
      }
    }
  };

  visit(root);
  return { peopleCount: seen.size, maxDepth };
}

/**
 * Infer a sensible default root individual ID when `--root` is omitted.
 */
export function resolveDefaultRootId(
  model: FamilyTreeModel,
  preferredType: ChartType
): string {
  const ids = Object.keys(model.individuals);
  if (ids.length === 0) {
    throw new Error('Model contains no individuals.');
  }
  if (preferredType === 'descendants') {
    const withChildren = ids.find((id) => {
      const ind = model.individuals[id];
      return ind.familyIdsAsSpouse.some((fid) => (model.families[fid]?.childrenIds.length ?? 0) > 0);
    });
    if (withChildren) return withChildren;
  }
  // Prefer someone with parents for pedigree/fan
  const withParents = ids.find((id) => {
    const ind = model.individuals[id];
    const { father, mother } = getParents(model, ind);
    return Boolean(father || mother);
  });
  return withParents ?? ids[0];
}

/**
 * Resolve the couple family and ancestor branches for a bowtie chart.
 */
export function buildBowtieData(
  model: FamilyTreeModel,
  opts: { familyId?: string; rootId?: string; maxGenerations: number }
): BowtieData {
  let family: Family | undefined;

  if (opts.familyId) {
    family = model.families[opts.familyId];
    if (!family) {
      throw new Error(`Family "${opts.familyId}" not found in model.`);
    }
  } else if (opts.rootId) {
    const root = model.individuals[opts.rootId];
    if (!root) {
      throw new Error(`Root individual "${opts.rootId}" not found in model.`);
    }
    const spouseFams = root.familyIdsAsSpouse
      .map((fid) => model.families[fid])
      .filter((f): f is Family => Boolean(f));

    // Prefer a family with both partners, then one with children, then first available
    family =
      spouseFams.find((f) => f.husbandId && f.wifeId) ??
      spouseFams.find((f) => f.childrenIds.length > 0) ??
      spouseFams[0];

    if (!family) {
      throw new Error(`Individual "${opts.rootId}" has no spouse/couple family for a bowtie chart.`);
    }
  } else {
    const fams = Object.values(model.families);
    family =
      fams.find((f) => f.husbandId && f.wifeId && f.childrenIds.length > 0) ??
      fams.find((f) => f.husbandId && f.wifeId) ??
      fams[0];
    if (!family) {
      throw new Error('Model contains no families for a bowtie chart.');
    }
  }

  const left = family.husbandId ? model.individuals[family.husbandId] : undefined;
  const right = family.wifeId ? model.individuals[family.wifeId] : undefined;
  const children = family.childrenIds
    .map((id) => model.individuals[id])
    .filter((ind): ind is Individual => Boolean(ind));

  const leftAncestors = left
    ? buildAncestorTree(model, left.id, opts.maxGenerations)
    : undefined;
  const rightAncestors = right
    ? buildAncestorTree(model, right.id, opts.maxGenerations)
    : undefined;

  const uniqueIds = new Set<string>();
  const collect = (node?: AncestorNode) => {
    if (!node) return;
    uniqueIds.add(node.individual.id);
    collect(node.father);
    collect(node.mother);
  };
  collect(leftAncestors);
  collect(rightAncestors);
  for (const child of children) uniqueIds.add(child.id);

  return {
    family,
    left,
    right,
    leftAncestors,
    rightAncestors,
    children,
    totalPeople: uniqueIds.size,
  };
}
