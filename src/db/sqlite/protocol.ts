import type { AppError, ApkgReport, BackupData, CardRecord, CreateDeckInput, CreateNoteInput, DeckConfig, DeleteDeckStrategy, ImportNote, Language, LibraryTotals, MediaRecord, Note, NoteType, PutMediaInput, ReviewCardInput, StatsInput, StatsSnapshot, StudyCard, UpdateDeckInput, UpdateNoteInput } from '../types';
import type { DeckJson } from '../../lib/deck-io';

export interface DeckRecord {
  id: number;
  name: string;
  language: Language;
  glyph: string | null;
  description: string | null;
  parentId: number | null;
  config: DeckConfig;
  newCount: number;
  dueCount: number;
  totalNotes: number;
}

export type WorkerRequestPayload =
  | { type: 'listDecks' }
  | { type: 'createDeck'; input: CreateDeckInput }
  | { type: 'updateDeck'; deckId: number; input: UpdateDeckInput }
  | { type: 'deleteDeck'; deckId: number; strategy: DeleteDeckStrategy }
  | { type: 'listNoteTypes' }
  | { type: 'listNotes'; deckId: number }
  | { type: 'createNote'; input: CreateNoteInput }
  | { type: 'importNotes'; deckId: number; notes: ImportNote[] }
  | { type: 'importDeck'; data: DeckJson }
  | { type: 'importApkg'; bytes: ArrayBuffer }
  | { type: 'updateNote'; noteId: number; input: UpdateNoteInput }
  | { type: 'deleteNote'; noteId: number }
  | { type: 'listStudyCards'; deckId: number; now: number; templateSuffix?: string }
  | { type: 'reviewCard'; input: ReviewCardInput }
  | { type: 'getStats'; input: StatsInput }
  | { type: 'putMedia'; input: PutMediaInput }
  | { type: 'getMedia'; mediaId: number }
  | { type: 'libraryTotals' }
  | { type: 'exportBackup' }
  | { type: 'restoreBackup'; data: BackupData }
  | { type: 'getMeta'; key: string }
  | { type: 'setMeta'; key: string; value: string };

export type WorkerRequest = WorkerRequestPayload & { id: number };

export type WorkerResponse =
  | { id: number; ok: true; data: ApkgReport | BackupData | DeckRecord | DeckRecord[] | LibraryTotals | NoteType[] | Note | Note[] | MediaRecord | StudyCard[] | CardRecord | StatsSnapshot | number | string | null }
  | { id: number; ok: false; error: AppError };
