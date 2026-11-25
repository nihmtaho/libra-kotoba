import type { NoteFields, NoteStatus } from '../db/types.ts';

export interface FuriganaSegment {
  text: string;
  reading?: string;
}

export interface TemplateRequirement {
  requires: readonly string[];
}

const FURIGANA = /([\u4e00-\u9faf々]+)\[([^\]]+)\]/g;

export function normalizeSearch(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu, '');
}

export function normalizeTags(input: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const raw of input.split(',')) {
    const tag = raw.trim().replace(/\s+/g, ' ').toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }

  return tags;
}

export function autoCloze(expression: string, example: string, cloze: string): string {
  if (cloze.trim() || !expression || !example || !example.includes(expression)) {
    return cloze;
  }
  return example.replace(expression, `{{c1::${expression}}}`);
}

export function mergeFields(existing: NoteFields, changes: NoteFields): NoteFields {
  return { ...existing, ...changes };
}

export function parseFurigana(value: string): FuriganaSegment[] {
  const segments: FuriganaSegment[] = [];
  let last = 0;

  for (const match of value.matchAll(FURIGANA)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ text: value.slice(last, index) });
    segments.push({ text: match[1], reading: match[2] });
    last = index + match[0].length;
  }

  if (last < value.length) segments.push({ text: value.slice(last) });
  return segments;
}

export function applicableTemplates(
  fields: NoteFields,
  templates: readonly TemplateRequirement[],
): number[] {
  return templates.flatMap((template, index) => (
    template.requires.every((key) => {
      const value = fields[key];
      if (typeof value === 'string') return value.trim().length > 0;
      return typeof value?.mediaId === 'number';
    })
      ? [index]
      : []
  ));
}

export function noteStatus(states: readonly number[]): NoteStatus {
  if (states.length === 0) return 'new';
  if (states.includes(3)) return 'relearning';
  if (states.includes(1)) return 'learning';
  if (states.includes(0)) return 'new';
  return 'review';
}

export function collectMediaIds(fields: NoteFields): number[] {
  const ids = new Set<number>();

  for (const value of Object.values(fields)) {
    if (typeof value !== 'string' && typeof value.mediaId === 'number') {
      ids.add(value.mediaId);
    }
  }

  return [...ids];
}
