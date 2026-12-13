import type { Note, NoteFields, NoteStatus, NoteType } from '../db/types.ts';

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

export interface NoteFilter {
  query: string;
  tag: string | null;
  status: NoteStatus | 'all';
}

export function noteMatchesFilter(
  note: Pick<Note, 'fields' | 'tags' | 'status'>,
  noteType: Pick<NoteType, 'fields'>,
  filter: NoteFilter,
): boolean {
  if (filter.tag !== null && !note.tags.includes(filter.tag)) return false;
  if (filter.status !== 'all' && note.status !== filter.status) return false;

  const query = normalizeSearch(filter.query);
  if (!query) return true;

  const text = noteType.fields
    .filter((field) => field.searchable)
    .map((field) => note.fields[field.key])
    .filter((value): value is string => typeof value === 'string');

  return normalizeSearch([...text, ...note.tags].join(' ')).includes(query);
}

export function filterNotes(
  notes: readonly Note[],
  noteType: Pick<NoteType, 'fields'>,
  filter: NoteFilter,
): Note[] {
  return notes.filter((note) => noteMatchesFilter(note, noteType, filter));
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

export type TemplateSegment =
  | { kind: 'text'; text: string }
  | { kind: 'field'; key: string; value: string }
  | { kind: 'media'; key: string; mediaId: number };

const TEMPLATE_FIELD = /\{\{([A-Za-z0-9_-]+)\}\}/g;

export function renderTemplate(template: string, fields: NoteFields): TemplateSegment[] {
  const segments: TemplateSegment[] = [];
  let last = 0;

  for (const match of template.matchAll(TEMPLATE_FIELD)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ kind: 'text', text: template.slice(last, index) });
    const key = match[1];
    const value = fields[key];
    if (typeof value === 'string') {
      if (value !== '') segments.push({ kind: 'field', key, value });
    } else if (typeof value?.mediaId === 'number') {
      segments.push({ kind: 'media', key, mediaId: value.mediaId });
    }
    last = index + match[0].length;
  }

  if (last < template.length) segments.push({ kind: 'text', text: template.slice(last) });
  return segments;
}

export interface ExistingCard {
  templateIdx: number;
  reps: number;
  lastReview: number | null;
}
export interface CardSyncPlan {
  add: number[];
  remove: number[];
}
export function planCardSync(
  existing: readonly ExistingCard[],
  wanted: readonly number[],
): CardSyncPlan {
  const wantedSet = new Set(wanted);
  const existingSet = new Set(existing.map((card) => card.templateIdx));
  return {
    add: wanted.filter((templateIdx) => !existingSet.has(templateIdx)),
    remove: existing
      .filter((card) => (
        !wantedSet.has(card.templateIdx)
        && card.reps === 0
        && card.lastReview === null
      ))
      .map((card) => card.templateIdx),
  };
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

export function removedMediaIds(previous: NoteFields, next: NoteFields): number[] {
  const kept = new Set(collectMediaIds(next));
  return collectMediaIds(previous).filter((id) => !kept.has(id));
}
