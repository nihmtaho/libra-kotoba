import type { Deck, Language, Note, NoteField, NoteFields, NoteType } from '../db/types.ts';

export const DECK_FORMAT = 'kotoba-deck';
export const DECK_VERSION = 1;

export interface DeckJsonDeck {
  name: string;
  language: Language;
  glyph: string;
  description: string;
}

export interface DeckJsonNote {
  fields: NoteFields;
  tags: string[];
}

export interface DeckJson {
  format: 'kotoba-deck';
  version: 1;
  deck: DeckJsonDeck;
  notes: DeckJsonNote[];
}

export interface MappedNote {
  fields: NoteFields;
  tags: string[];
}

export type MapCsvRowsResult =
  | { notes: MappedNote[]; errors: number[] }
  | { error: string };

type Row = Record<string, unknown>;

function isObject(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLanguage(value: unknown): value is Language {
  return value === 'ja' || value === 'en';
}

export function deckToJson(
  deck: Pick<Deck, 'name' | 'language' | 'glyph' | 'description'>,
  notes: readonly Pick<Note, 'fields' | 'tags'>[],
): DeckJson {
  return {
    format: DECK_FORMAT,
    version: DECK_VERSION,
    deck: {
      name: deck.name,
      language: deck.language,
      glyph: deck.glyph,
      description: deck.description,
    },
    notes: notes.map((note) => ({
      fields: textOnlyFields(note.fields),
      tags: [...note.tags],
    })),
  };
}

function textOnlyFields(fields: NoteFields): NoteFields {
  const result: NoteFields = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'string') result[key] = value;
  }
  return result;
}

export function validateDeckJson(value: unknown): DeckJson | null {
  if (!isObject(value)) return null;
  if (value.format !== DECK_FORMAT) return null;
  if (value.version !== DECK_VERSION) return null;

  const deck = value.deck;
  if (!isObject(deck)) return null;
  if (typeof deck.name !== 'string') return null;
  if (!isLanguage(deck.language)) return null;
  if (typeof deck.glyph !== 'string') return null;
  if (typeof deck.description !== 'string') return null;

  const notes = value.notes;
  if (!Array.isArray(notes)) return null;
  for (const note of notes) {
    if (!isObject(note) || !isObject(note.fields)) return null;
    if (!Object.values(note.fields).every((value) => typeof value === 'string')) return null;
    const tags = note.tags;
    if (!Array.isArray(tags) || !tags.every((tag: unknown) => typeof tag === 'string')) {
      return null;
    }
  }

  return value as unknown as DeckJson;
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function notesToCsv(noteType: NoteType, notes: readonly Note[]): string {
  const fields = noteType.fields.filter((field) => field.kind !== 'media');
  const header = [...fields.map((field) => field.label), 'tags'];

  const rows = notes.map((note) => [
    ...fields.map((field) => {
      const value = note.fields[field.key];
      return typeof value === 'string' ? value : '';
    }),
    note.tags.join('|'),
  ]);

  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}

export function parseCsv(text: string): string[][] {
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];

    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"' && field === '') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r' || char === '\n') {
      if (char === '\r' && input[index + 1] === '\n') index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase();
}

function columnIndex(field: NoteField, columns: Map<string, number>): number | undefined {
  return columns.get(normalizeHeader(field.label)) ?? columns.get(field.key.toLowerCase());
}

export function mapCsvRows(rows: readonly string[][], noteType: NoteType): MapCsvRowsResult {
  if (rows.length === 0) return { error: 'CSV trống' };

  const columns = new Map<string, number>();
  rows[0].forEach((header, index) => {
    const key = normalizeHeader(header);
    if (key !== '' && !columns.has(key)) columns.set(key, index);
  });

  const fields = noteType.fields.filter((field) => field.kind !== 'media');
  const mapped = fields.flatMap((field) => {
    const index = columnIndex(field, columns);
    return index === undefined ? [] : [{ field, index }];
  });

  for (const field of fields) {
    if (field.required && columnIndex(field, columns) === undefined) {
      return { error: `Thiếu cột bắt buộc: ${field.label}` };
    }
  }

  const tagsIndex = columns.get('tags');
  const notes: MappedNote[] = [];
  const errors: number[] = [];

  rows.slice(1).forEach((row, offset) => {
    const rowNumber = offset + 2;
    if (row.every((cell) => cell.trim() === '')) return;

    for (const field of fields) {
      if (!field.required) continue;
      const index = columnIndex(field, columns);
      if (index === undefined || (row[index] ?? '').trim() === '') {
        if (!errors.includes(rowNumber)) errors.push(rowNumber);
      }
    }

    const noteFields: NoteFields = {};
    for (const { field, index } of mapped) {
      noteFields[field.key] = row[index] ?? '';
    }

    const tags = tagsIndex === undefined
      ? []
      : (row[tagsIndex] ?? '').split('|').map((tag) => tag.trim()).filter(Boolean);

    notes.push({ fields: noteFields, tags });
  });

  return { notes, errors };
}
