import { SqliteRepository } from './sqlite/client';

export const repository = new SqliteRepository();

export function resetRepository(): void {
  repository.reset();
}
