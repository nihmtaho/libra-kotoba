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

export interface ImportNote {
  fields: NoteFields;
  tags: string[];
}

export interface ApkgReport {
  decks: number;
  noteTypes: number;
  notes: number;
  cards: number;
  skippedModels: number;
  skippedCards: number;
  mediaSkipped: number;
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
  learningSteps: number;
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

export type RetentionDays = 30 | 90 | 365;

export interface StatsInput {
  deckId: number | null;
  retentionDays: RetentionDays;
  now: number;
}

export interface DayCount {
  day: string;
  count: number;
}

export interface StatsSnapshot {
  now: number;
  heatmap: DayCount[];
  retention: { reviews: number; remembered: number };
  forecast: DayCount[];
  streak: number;
}

// Raw table rows, snake_case, so a restore can insert them unchanged.
export interface BackupDeck {
  id: number;
  name: string;
  language: string;
  glyph: string | null;
  description: string | null;
  parent_id: number | null;
  config_json: string | null;
  created_at: number | null;
  updated_at: number | null;
}

export interface BackupNoteType {
  id: number;
  name: string | null;
  language: string | null;
  fields_json: string | null;
  templates_json: string | null;
}

export interface BackupNote {
  id: number;
  deck_id: number | null;
  note_type_id: number | null;
  fields_json: string;
  tags: string | null;
  created_at: number | null;
  updated_at: number | null;
}

export interface BackupCard {
  id: number;
  note_id: number | null;
  template_idx: number | null;
  due: number | null;
  stability: number | null;
  difficulty: number | null;
  elapsed_days: number | null;
  scheduled_days: number | null;
  learning_steps?: number | null;
  reps: number | null;
  lapses: number | null;
  state: number | null;
  last_review: number | null;
}

export interface BackupReviewLog {
  id: number;
  card_id: number | null;
  mode: string | null;
  rating: number | null;
  reviewed_at: number | null;
  elapsed_ms: number | null;
}

export interface BackupMedia {
  id: number;
  filename: string | null;
  mime: string | null;
  data: string;
}

export interface BackupData {
  format: 'kotoba-backup';
  version: 1;
  schemaVersion: number;
  exportedAt: number;
  decks: BackupDeck[];
  noteTypes: BackupNoteType[];
  notes: BackupNote[];
  cards: BackupCard[];
  reviewLogs: BackupReviewLog[];
  media: BackupMedia[];
}
