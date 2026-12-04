export type Language = 'ja' | 'en';

export interface Deck {
  id: number;
  name: string;
  language: Language;
  glyph: string;
  description: string;
  parentId: number | null;
  config: DeckConfig;
}

export interface DeckStats {
  deckId: number;
  newCount: number;
  dueCount: number;
  totalNotes: number;
}

declare const aggregate: unique symbol;

// Marks stats that already include every descendant, so they must never be summed again.
export type AggregateStats = DeckStats & { readonly [aggregate]: true };

export function aggregateStats(stats: DeckStats): AggregateStats {
  return stats as AggregateStats;
}

export interface DeckWithStats extends Deck {
  stats: AggregateStats;
}

export interface LibraryTotals {
  deckCount: number;
  newCount: number;
  dueCount: number;
  totalNotes: number;
}

export type AppErrorCode = 'DECK_HAS_NOTES' | 'DB_UNAVAILABLE';

export const DECK_HAS_NOTES_MESSAGE =
  'Bộ thẻ đã có ghi chú. Xoá ghi chú trước khi đổi ngôn ngữ.';

export interface AppError {
  code: AppErrorCode;
  message: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: AppError };

export interface CreateDeckInput {
  name: string;
  language: Language;
  glyph: string;
  description: string;
  parentId?: number | null;
  config: DeckConfig;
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

export interface MediaRecord {
  id: number;
  filename: string;
  mime: string;
  bytes: ArrayBuffer;
}

export type PutMediaInput = Omit<MediaRecord, 'id'>;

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

export interface CreateNoteInput {
  deckId: number;
  noteTypeId: number;
  fields: NoteFields;
  tags: string[];
}
export interface UpdateNoteInput {
  fields: NoteFields;
  tags: string[];
}

export interface CardRecord {
  id: number;
  noteId: number;
  templateIdx: number;
  due: number;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview: number | null;
}

export interface StudyCard {
  card: CardRecord;
  noteId: number;
  fields: NoteFields;
  template: NoteTemplate;
  language: Language;
}

export interface DeckConfig {
  newPerDay: number;
  reviewsPerDay: number;
  desiredRetention: number;
}

export type ReviewMode = 'flash' | 'type_cells' | 'type_free' | 'cloze' | 'dialogue';

export interface ReviewCardInput {
  cardId: number;
  rating: number;
  mode: ReviewMode;
  now: number;
  elapsedMs: number;
}
