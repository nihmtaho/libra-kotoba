import type { Repository } from '../repository';
import type { CreateDeckInput, DeleteDeckStrategy, DeckWithStats, Note, NoteType, UpdateDeckInput } from '../types';
import type { DeckRecord, WorkerRequest, WorkerRequestPayload, WorkerResponse } from './protocol';

interface PendingRequest {
  resolve: (data: unknown) => void;
  reject: (error: Error) => void;
}

function toDeck(record: DeckRecord): DeckWithStats {
  return {
    id: record.id,
    name: record.name,
    language: record.language,
    glyph: record.glyph ?? '',
    description: record.description ?? '',
    parentId: record.parentId,
    stats: {
      deckId: record.id,
      newCount: record.newCount,
      dueCount: record.dueCount,
      totalNotes: record.totalNotes,
    },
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

  async createDeck(input: CreateDeckInput): Promise<DeckWithStats> {
    const row = await this.request<DeckRecord>({ type: 'createDeck', input });
    return toDeck(row);
  }

  async updateDeck(id: number, input: UpdateDeckInput): Promise<DeckWithStats> {
    const row = await this.request<DeckRecord>({ type: 'updateDeck', deckId: id, input });
    return toDeck(row);
  }

  async deleteDeck(id: number, strategy: DeleteDeckStrategy): Promise<void> {
    await this.request<null>({ type: 'deleteDeck', deckId: id, strategy });
  }

  async listNoteTypes(): Promise<NoteType[]> {
    return this.request<NoteType[]>({ type: 'listNoteTypes' });
  }

  async listNotes(deckId: number): Promise<Note[]> {
    return this.request<Note[]>({ type: 'listNotes', deckId });
  }

  reset(): void {
    this.worker?.terminate();
    this.fail(new Error('SQLite worker đã được khởi động lại.'));
    this.worker = undefined;
  }

  private request<T>(payload: WorkerRequestPayload): Promise<T> {
    const worker = this.ensureWorker();
    const id = this.nextRequestId++;

    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: (data) => resolve(data as T),
        reject,
      });
      worker.postMessage({ ...payload, id } satisfies WorkerRequest);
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
      else pending.reject(new Error(response.error));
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
