import { SqliteRepository } from './sqlite/client';

export const repository = new SqliteRepository();
export const repositoryLabel = 'sqlite · opfs';

export function resetRepository(): void {
  repository.reset();
}
