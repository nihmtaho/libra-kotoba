import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_MEDIA_BYTES,
  MAX_NOTE_MEDIA_BYTES,
  mediaKind,
  validateAudioDuration,
  validateMediaFile,
  validateNoteMediaSize,
} from './media.ts';

test('mediaKind accepts image and audio mime types with codec parameters', () => {
  assert.equal(mediaKind('image/png'), 'image');
  assert.equal(mediaKind('IMAGE/JPEG'), 'image');
  assert.equal(mediaKind('audio/webm;codecs=opus'), 'audio');
  assert.equal(mediaKind('text/plain'), null);
  assert.equal(mediaKind(''), null);
});

test('validateMediaFile enforces kind and the 8 MB per-file limit', () => {
  assert.equal(validateMediaFile(1024, 'image/png', 'image'), null);
  assert.equal(validateMediaFile(MAX_MEDIA_BYTES, 'image/png', 'image'), null);
  assert.match(validateMediaFile(MAX_MEDIA_BYTES + 1, 'image/png', 'image') ?? '', /8 MB/);
  assert.match(validateMediaFile(1024, 'audio/webm', 'image') ?? '', /không được hỗ trợ/);
});

test('validateNoteMediaSize enforces the 20 MB per-note limit', () => {
  assert.equal(validateNoteMediaSize([MAX_MEDIA_BYTES, MAX_MEDIA_BYTES]), null);
  assert.match(validateNoteMediaSize([MAX_NOTE_MEDIA_BYTES, 1]) ?? '', /20 MB/);
});

test('validateAudioDuration enforces 60 seconds', () => {
  assert.equal(validateAudioDuration(60), null);
  assert.match(validateAudioDuration(60.1) ?? '', /60 giây/);
});
