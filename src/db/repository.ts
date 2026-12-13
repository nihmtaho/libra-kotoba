import type { ApkgReport, BackupData, CardRecord, CreateDeckInput, CreateNoteInput, DeleteDeckStrategy, DeckWithStats, ImportNote, LibraryTotals, MediaRecord, Note, NoteType, PutMediaInput, Result, ReviewCardInput, StatsInput, StatsSnapshot, StudyCard, UpdateDeckInput, UpdateNoteInput } from './types';
import type { DeckJson } from '../lib/deck-io';

export interface Repository {
  listDecks(): Promise<DeckWithStats[]>;
  libraryTotals(): Promise<LibraryTotals>;
  createDeck(input: CreateDeckInput): Promise<Result<DeckWithStats>>;
  updateDeck(id: number, input: UpdateDeckInput): Promise<Result<DeckWithStats>>;
  deleteDeck(id: number, strategy: DeleteDeckStrategy): Promise<Result<void>>;
  listNoteTypes(): Promise<NoteType[]>;
  listNotes(deckId: number): Promise<Note[]>;
  createNote(input: CreateNoteInput): Promise<Result<Note>>;
  importNotes(deckId: number, notes: ImportNote[]): Promise<Result<number>>;
  importDeck(data: DeckJson): Promise<Result<number>>;
  importApkg(bytes: ArrayBuffer): Promise<Result<ApkgReport>>;
  updateNote(id: number, input: UpdateNoteInput): Promise<Result<Note>>;
  deleteNote(id: number): Promise<Result<void>>;
  listStudyCards(deckId: number, now: number, templateSuffix?: string): Promise<StudyCard[]>;
  reviewCard(input: ReviewCardInput): Promise<Result<CardRecord>>;
  getStats(input: StatsInput): Promise<StatsSnapshot>;
  putMedia(input: PutMediaInput): Promise<MediaRecord>;
  getMedia(id: number): Promise<MediaRecord | null>;
  exportBackup(): Promise<BackupData>;
  restoreBackup(data: BackupData): Promise<Result<void>>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<Result<void>>;
}
