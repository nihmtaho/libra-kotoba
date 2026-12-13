export type MediaKind = 'image' | 'audio';

export const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
export const MAX_NOTE_MEDIA_BYTES = 20 * 1024 * 1024;
export const MAX_AUDIO_SECONDS = 60;

const IMAGE_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const AUDIO_MIME = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/x-m4a',
]);

function bareMime(mime: string): string {
  return mime.split(';')[0].trim().toLowerCase();
}

export function mediaKind(mime: string): MediaKind | null {
  const type = bareMime(mime);
  if (IMAGE_MIME.has(type)) return 'image';
  if (AUDIO_MIME.has(type)) return 'audio';
  return null;
}

export function validateMediaFile(size: number, mime: string, kind: MediaKind): string | null {
  if (mediaKind(mime) !== kind) return 'Định dạng tệp không được hỗ trợ.';
  if (size > MAX_MEDIA_BYTES) return 'Tệp vượt quá 8 MB.';
  return null;
}

export function validateNoteMediaSize(bytes: readonly number[]): string | null {
  const total = bytes.reduce((sum, size) => sum + size, 0);
  return total > MAX_NOTE_MEDIA_BYTES ? 'Tổng media của ghi chú vượt quá 20 MB.' : null;
}

export function validateAudioDuration(seconds: number): string | null {
  return seconds > MAX_AUDIO_SECONDS ? 'Audio dài quá 60 giây.' : null;
}
