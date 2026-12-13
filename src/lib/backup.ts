import type { BackupData } from '../db/types.ts';

export const BACKUP_FORMAT = 'kotoba-backup';
export const BACKUP_VERSION = 1;
export const CURRENT_SCHEMA_VERSION = 4;
const MIN_SCHEMA_VERSION = 3;

const DAY = 86_400_000;

type Row = Record<string, unknown>;

function isObject(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validRows(value: unknown, required?: (row: Row) => boolean): boolean {
  return Array.isArray(value)
    && value.every((row) => isObject(row) && isNumber(row.id) && (required?.(row) ?? true));
}

export function validateBackup(
  value: unknown,
  currentSchema = CURRENT_SCHEMA_VERSION,
): BackupData | null {
  if (!isObject(value)) return null;
  if (value.format !== BACKUP_FORMAT) return null;
  if (value.version !== BACKUP_VERSION) return null;
  // Schema 3 predates learning_steps; restore fills it with a safe default.
  if (!isNumber(value.schemaVersion)
    || !Number.isInteger(value.schemaVersion)
    || value.schemaVersion < MIN_SCHEMA_VERSION
    || value.schemaVersion > currentSchema) return null;
  if (!isNumber(value.exportedAt)) return null;
  if (!validRows(value.decks)) return null;
  if (!validRows(value.noteTypes)) return null;
  if (!validRows(value.notes, (row) => typeof row.fields_json === 'string')) return null;
  if (!validRows(value.cards)) return null;
  if (!validRows(value.reviewLogs)) return null;
  if (!validRows(value.media, (row) => typeof row.data === 'string')) return null;
  return value as unknown as BackupData;
}

export function shouldRemind(
  lastBackupAt: number | null,
  now: number,
  days = 7,
): boolean {
  if (lastBackupAt === null) return true;
  return now - lastBackupAt >= days * DAY;
}

export function backupFileName(now: number): string {
  const date = new Date(now);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `kotoba-${date.getFullYear()}-${month}-${day}.json.gz`;
}

const BASE64_CHUNK = 0x8000;

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + BASE64_CHUNK));
  }
  return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}
