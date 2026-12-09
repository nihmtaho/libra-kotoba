import type { Repository } from '../repository';
import { aggregateStats } from '../types';
import type { AppError, ApkgReport, BackupData, CardRecord, CreateDeckInput, CreateNoteInput, DeleteDeckStrategy, DeckWithStats, ImportNote, LibraryTotals, MediaRecord, Note, NoteType, PutMediaInput, Result, ReviewCardInput, StatsInput, StatsSnapshot, StudyCard, UpdateDeckInput, UpdateNoteInput } from '../types';
import type { DeckJson } from '../../lib/deck-io';
import type { DeckRecord, WorkerRequest, WorkerRequestPayload, WorkerResponse } from './protocol';

interface PendingRequest {
  resolve: (data: unknown) => void;
  reject: (error: Error) => void;
}

class WorkerFailure extends Error {
  constructor(readonly detail: AppError) {
    super(detail.message);
  }
}

function toAppError(error: unknown): AppError {
  if (error instanceof WorkerFailure) return error.detail;
  return {
    code: 'DB_UNAVAILABLE',
    message: error instanceof Error ? error.message : 'Không truy cập được dữ liệu cục bộ.',
  };
}

function toDeck(record: DeckRecord): DeckWithStats {
  return {
    id: record.id,
    name: record.name,
    language: record.language,
    glyph: record.glyph ?? '',
    description: record.description ?? '',
    parentId: record.parentId,
    config: record.config,
    stats: aggregateStats({
      deckId: record.id,
      newCount: record.newCount,
      dueCount: record.dueCount,
      totalNotes: record.totalNotes,
    }),
  };
}

export class SqliteRepository implements Repository {
  private worker: Worker | undefined;
  private nextRequestId = 1;
  private readonly pending = new Map<number, PendingRequest>();

  async listDecks(): Promise<DeckWithStats[]> {
    const rows = await this.request<DeckRecord[]>({ type: 'listDecks' });
    return rows.map(toDeck);
  }

  async libraryTotals(): Promise<LibraryTotals> {
    return this.request<LibraryTotals>({ type: 'libraryTotals' });
  }

  async createDeck(input: CreateDeckInput): Promise<Result<DeckWithStats>> {
    return this.write(async () => toDeck(await this.request<DeckRecord>({ type: 'createDeck', input })));
  }

  async updateDeck(id: number, input: UpdateDeckInput): Promise<Result<DeckWithStats>> {
    return this.write(async () => toDeck(
      await this.request<DeckRecord>({ type: 'updateDeck', deckId: id, input }),
    ));
  }

  async deleteDeck(id: number, strategy: DeleteDeckStrategy): Promise<Result<void>> {
    return this.write(async () => {
      await this.request<null>({ type: 'deleteDeck', deckId: id, strategy });
    });
  }

  async listNoteTypes(): Promise<NoteType[]> {
    return this.request<NoteType[]>({ type: 'listNoteTypes' });
  }

  async listNotes(deckId: number): Promise<Note[]> {
    return this.request<Note[]>({ type: 'listNotes', deckId });
  }

  async createNote(input: CreateNoteInput): Promise<Result<Note>> {
    return this.write(() => this.request<Note>({ type: 'createNote', input }));
  }
  async importNotes(deckId: number, notes: ImportNote[]): Promise<Result<number>> {
    return this.write(() => this.request<number>({ type: 'importNotes', deckId, notes }));
  }
  async importDeck(data: DeckJson): Promise<Result<number>> {
    return this.write(() => this.request<number>({ type: 'importDeck', data }));
  }
  async importApkg(bytes: ArrayBuffer): Promise<Result<ApkgReport>> {
    return this.write(() => this.request<ApkgReport>({ type: 'importApkg', bytes }, [bytes]));
  }
  async updateNote(id: number, input: UpdateNoteInput): Promise<Result<Note>> {
    return this.write(() => this.request<Note>({ type: 'updateNote', noteId: id, input }));
  }
  async deleteNote(id: number): Promise<Result<void>> {
    return this.write(async () => {
      await this.request<null>({ type: 'deleteNote', noteId: id });
    });
  }
  async listStudyCards(
    deckId: number,
    now: number,
    templateSuffix?: string,
  ): Promise<StudyCard[]> {
    return this.request<StudyCard[]>({ type: 'listStudyCards', deckId, now, templateSuffix });
  }
  async reviewCard(input: ReviewCardInput): Promise<Result<CardRecord>> {
    return this.write(() => this.request<CardRecord>({ type: 'reviewCard', input }));
  }
  async getStats(input: StatsInput): Promise<StatsSnapshot> {
    return this.request<StatsSnapshot>({ type: 'getStats', input });
  }

  async putMedia(input: PutMediaInput): Promise<MediaRecord> {
    return this.request<MediaRecord>({ type: 'putMedia', input }, [input.bytes]);
  }

  async getMedia(id: number): Promise<MediaRecord | null> {
    return this.request<MediaRecord | null>({ type: 'getMedia', mediaId: id });
  }

  async exportBackup(): Promise<BackupData> {
    return this.request<BackupData>({ type: 'exportBackup' });
  }

  async restoreBackup(data: BackupData): Promise<Result<void>> {
    return this.write(async () => {
      await this.request<null>({ type: 'restoreBackup', data });
    });
  }

  async getMeta(key: string): Promise<string | null> {
    return this.request<string | null>({ type: 'getMeta', key });
  }

  async setMeta(key: string, value: string): Promise<Result<void>> {
    return this.write(async () => {
      await this.request<null>({ type: 'setMeta', key, value });
    });
  }

  reset(): void {
    this.worker?.terminate();
    this.fail(new Error('SQLite worker đã được khởi động lại.'));
    this.worker = undefined;
  }

  private async write<T>(run: () => Promise<T>): Promise<Result<T>> {
    try {
      return { ok: true, value: await run() };
    } catch (error) {
      return { ok: false, error: toAppError(error) };
    }
  }

  private request<T>(payload: WorkerRequestPayload, transfer: Transferable[] = []): Promise<T> {
    const worker = this.ensureWorker();
    const id = this.nextRequestId++;

    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: (data) => resolve(data as T),
        reject,
      });
      worker.postMessage({ ...payload, id } satisfies WorkerRequest, transfer);
    });
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;

    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const response = event.data;
      const pending = this.pending.get(response.id);
      if (!pending) return;

      this.pending.delete(response.id);
      if (response.ok) pending.resolve(response.data);
      else pending.reject(new WorkerFailure(response.error));
    };

    worker.onerror = (event) => {
      this.fail(new Error(event.message || 'SQLite worker failed to load.'));
      worker.terminate();
      if (this.worker === worker) this.worker = undefined;
    };

    this.worker = worker;
    return worker;
  }

  private fail(error: Error): void {
    for (const pending of this.pending.values()) pending.reject(error);
    this.pending.clear();
  }
}
