import type {
  Language,
  NoteField,
  NoteFieldRole,
  NoteFields,
  NoteTemplate,
} from '../db/types.ts';

// Anki collection JSON shapes used by .apkg import.

export interface AnkiModelField {
  name: string;
  ord: number;
}

export interface AnkiModelTemplate {
  name: string;
  qfmt: string;
  afmt: string;
  ord?: number;
}

export interface AnkiModel {
  id: number;
  name: string;
  flds: AnkiModelField[];
  tmpls: AnkiModelTemplate[];
}

export interface AnkiDeckEntry {
  id: number;
  name: string;
}

export interface AnkiNoteRow {
  mid: number;
  flds: string;
  tags: string;
}

export interface MappedAnkiModel {
  name: string;
  language: Language;
  fields: NoteField[];
  templates: NoteTemplate[];
}

export interface MappedAnkiDeck {
  key: string;
  name: string;
  parentKey: string | null;
}

const BLOCK_BOUNDARY =
  /<br\s*\/?>|<hr\b[^>]*>|<\/(?:div|p|li|ul|ol|tr|table|h[1-6]|blockquote|pre)\s*>/gi;
const TAG = /<[^>]*>/g;
const ENTITY = /&(nbsp|amp|lt|gt|quot|#39|apos);/gi;
const ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  apos: "'",
};

export function stripHtml(value: string): string {
  return value
    .replace(BLOCK_BOUNDARY, '\n')
    .replace(TAG, '')
    .replace(ENTITY, (match, entity: string) => ENTITIES[entity.toLowerCase()] ?? match)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const KANA = /[\u3040-\u30ff\u31f0-\u31ff]/;
const KANJI = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

export function inferLanguage(values: readonly string[]): Language {
  return values.some((value) => KANA.test(value) || KANJI.test(value)) ? 'ja' : 'en';
}

export function slugFieldName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '_')
      .replace(/^_+|_+$/g, '') || 'field'
  );
}

const EXAMPLE_VI = /translation|vietnamese|dịch/;
const READING = /reading|ipa|pronunciation/;
const EXAMPLE = /example|sentence|ví dụ/;
const MEANING = /back|meaning|definition|nghĩa/;
const PRIMARY = /front|expression|phrase|word|term/;

export function inferRole(name: string): NoteFieldRole | undefined {
  const value = name.trim().toLowerCase();
  if (EXAMPLE_VI.test(value)) return 'exampleVi';
  if (READING.test(value)) return 'reading';
  if (EXAMPLE.test(value)) return 'example';
  if (MEANING.test(value)) return 'meaning';
  if (PRIMARY.test(value)) return 'primary';
  return undefined;
}

const FIELD_REF = /\{\{([^{}]+)\}\}/g;

function referencedKeys(source: string, byName: ReadonlyMap<string, string>): string[] {
  const keys: string[] = [];

  for (const match of source.matchAll(FIELD_REF)) {
    let token = match[1].trim();
    const colon = token.lastIndexOf(':');
    if (colon >= 0) token = token.slice(colon + 1).trim();
    token = token.replace(/^[#^/]+/, '').trim();
    const key = byName.get(token);
    if (key) keys.push(key);
  }

  return keys;
}

function fieldKind(role: NoteFieldRole | undefined): NoteField['kind'] {
  return role === 'meaning' || role === 'example' || role === 'exampleVi'
    ? 'textarea'
    : 'text';
}

export function mapAnkiModel(model: AnkiModel, language: Language): MappedAnkiModel | null {
  if (model.flds.length === 0 || model.tmpls.length === 0) return null;

  const sorted = [...model.flds].sort((a, b) => a.ord - b.ord);
  const byName = new Map<string, string>();
  const fields: NoteField[] = sorted.map((field) => {
    const key = slugFieldName(field.name);
    byName.set(field.name.trim(), key);
    const role = inferRole(field.name);
    const mapped: NoteField = {
      key,
      label: field.name,
      kind: fieldKind(role),
      required: false,
    };
    if (role) mapped.role = role;
    return mapped;
  });

  const templates: NoteTemplate[] = model.tmpls.map((template, index) => {
    const ord = template.ord ?? index;
    const requires = [
      ...referencedKeys(template.qfmt, byName),
      ...referencedKeys(template.afmt, byName),
    ];
    return {
      key: `${slugFieldName(model.name)}-${ord}`,
      name: template.name,
      requires: [...new Set(requires)],
      front: stripHtml(template.qfmt),
      back: stripHtml(template.afmt),
    };
  });

  return { name: model.name, language, fields, templates };
}

function deckValues(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'object' && value !== null) return Object.values(value);
  return [];
}

export function mapAnkiDecks(raw: string): MappedAnkiDeck[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  const decks: MappedAnkiDeck[] = [];

  for (const entry of deckValues(parsed)) {
    if (typeof entry !== 'object' || entry === null) continue;
    const name = (entry as { name?: unknown }).name;
    if (typeof name !== 'string') continue;

    const parts = name
      .split('::')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    if (parts.length === 0) continue;

    decks.push({
      key: parts.join('::'),
      name: parts[parts.length - 1],
      parentKey: parts.length > 1 ? parts.slice(0, -1).join('::') : null,
    });
  }

  return decks;
}

export function mapAnkiNote(flds: string, fields: readonly NoteField[]): NoteFields {
  const values = flds.split('\x1f');
  const mapped: NoteFields = {};

  fields.forEach((field, index) => {
    const value = values[index]?.trim();
    if (value) mapped[field.key] = value;
  });

  return mapped;
}

export function splitAnkiTags(tags: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of tags.split(/\s+/)) {
    const tag = raw.trim().toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    result.push(tag);
  }

  return result;
}
