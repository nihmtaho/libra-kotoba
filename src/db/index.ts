import { memoryRepository } from './memory';

// The SQLite/OPFS adapter replaces this in the data slice. The UI only knows
// the Repository interface, so the swap does not touch components.
export const repository = memoryRepository;
export const repositoryLabel = 'memory · mock';
