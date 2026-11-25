export type Language = 'ja' | 'en';

export interface Deck {
  id: number;
  name: string;
  language: Language;
  glyph: string;
  description: string;
  parentId: number | null;
}

export interface DeckStats {
  deckId: number;
  newCount: number;
  dueCount: number;
  totalNotes: number;
}

export interface DeckWithStats extends Deck {
  stats: DeckStats;
}

export interface CreateDeckInput {
  name: string;
  language: Language;
  glyph: string;
  description: string;
  parentId?: number | null;
}

export type UpdateDeckInput = CreateDeckInput;

export type DeleteDeckStrategy = 'cascade' | 'promote';

export type NoteStatus = 'new' | 'learning' | 'review' | 'relearning';

export type NoteFieldKind = 'text' | 'textarea' | 'select' | 'furigana' | 'media';

export type NoteFieldRole = 'primary' | 'reading' | 'meaning' | 'example' | 'exampleVi';

export interface NoteField {
  key: string;
  label: string;
  kind: NoteFieldKind;
  required?: boolean;
  searchable?: boolean;
  role?: NoteFieldRole;
  options?: string[];
  hint?: string;
  media?: 'audio' | 'image';
}

export interface NoteTemplate {
  key: string;
  name: string;
  requires: string[];
  front: string;
  back: string;
}

export interface NoteType {
  id: number;
  name: string;
  language: Language;
  fields: NoteField[];
  templates: NoteTemplate[];
}

export interface MediaRef {
  mediaId: number;
}

export type FieldValue = string | MediaRef;

export type NoteFields = Record<string, FieldValue>;

export interface Note {
  id: number;
  deckId: number;
  noteTypeId: number;
  fields: NoteFields;
  tags: string[];
  status: NoteStatus;
  createdAt: number;
  updatedAt: number;
}
