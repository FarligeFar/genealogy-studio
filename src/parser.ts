import { GedcomNode } from './types.js';

const LINE_RE = /^(\d+)\s+(?:(@[^@]+@)\s+)?([A-Za-z0-9_]+)(?:\s(.*))?$/;

/**
 * Unescape GEDCOM 5.5.1 literal at-signs (`@@` -> `@`) in non-pointer values.
 * Pointer values like `@I1@` are preserved as-is.
 */
function unescapeGedcomValue(raw: string): string {
  if (/^@[^@]+@$/.test(raw.trim())) {
    return raw.trim();
  }
  return raw.replace(/@@/g, '@');
}

/**
 * Parse a UTF-8 GEDCOM 5.5.1 string into a forest of level-0 GedcomNode trees.
 * - Strips UTF-8 BOM if present
 * - Resolves CONT (newline + value) and CONC (direct concatenation)
 * - Preserves MyHeritage custom `_` tags
 */
export function parseGedcom(input: string): GedcomNode[] {
  const cleaned = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const lines = cleaned.split(/\r\n|\n|\r/);

  const roots: GedcomNode[] = [];
  const stack: GedcomNode[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    if (!rawLine || rawLine.trim() === '') continue;

    const match = LINE_RE.exec(rawLine.trimStart());
    if (!match) {
      // Skip malformed/non-standard lines gracefully without crashing
      continue;
    }

    const level = Number(match[1]);
    const xref = match[2];
    const tag = match[3];
    const rawValue = match[4] ?? '';
    const value = unescapeGedcomValue(rawValue);

    // Handle CONT / CONC continuations on the parent node
    if ((tag === 'CONT' || tag === 'CONC') && stack.length > 0) {
      // Find the parent at level - 1 (or top of stack if level > stack top)
      while (stack.length > 0 && stack[stack.length - 1].level >= level) {
        stack.pop();
      }
      const parent = stack[stack.length - 1];
      if (parent) {
        if (tag === 'CONT') {
          parent.value = parent.value.length > 0 ? `${parent.value}\n${value}` : `\n${value}`;
        } else {
          parent.value = `${parent.value}${value}`;
        }
        continue;
      }
    }

    const node: GedcomNode = {
      level,
      ...(xref ? { xref } : {}),
      tag,
      value,
      line: idx + 1,
      children: [],
    };

    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop();
    }

    if (stack.length === 0) {
      roots.push(node);
    } else {
      stack[stack.length - 1].children.push(node);
    }
    stack.push(node);
  }

  return roots;
}

/** Find first direct child with given tag. */
export function findChild(node: GedcomNode, tag: string): GedcomNode | undefined {
  return node.children.find((c) => c.tag === tag);
}

/** Find all direct children with given tag. */
export function findChildren(node: GedcomNode, tag: string): GedcomNode[] {
  return node.children.filter((c) => c.tag === tag);
}
