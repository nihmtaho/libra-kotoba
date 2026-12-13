import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { repository } from '../../db';
import type { NoteField } from '../../db/types';
import {
  MAX_AUDIO_SECONDS,
  mediaKind,
  validateAudioDuration,
  validateMediaFile,
} from '../../lib/media';
import { Button } from '../../ui/Button';
import { ErrorText, Input } from '../../ui/Field';

export type MediaSelection =
  | { type: 'existing'; mediaId: number }
  | { type: 'new'; file: File };

export interface MediaFieldProps {
  id: string;
  field: NoteField;
  expression: string;
  selection: MediaSelection | null;
  onChange: (selection: MediaSelection | null) => void;
}

const Preview = styled.img`
  display: block;
  max-width: 100%;
  max-height: 180px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.md};
  object-fit: contain;
`;

const Player = styled.audio`
  width: 100%;
`;

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

const FileInput = styled(Input)`
  padding: 7px 9px;
`;

function audioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const finish = (value: number | null) => {
      URL.revokeObjectURL(url);
      audio.onloadedmetadata = null;
      audio.onerror = null;
      resolve(value);
    };
    audio.onloadedmetadata = () => finish(Number.isFinite(audio.duration) ? audio.duration : null);
    audio.onerror = () => finish(null);
    audio.src = url;
  });
}

export function MediaField({ id, field, expression, selection, onChange }: MediaFieldProps) {
  const kind = field.media === 'audio' ? 'audio' : 'image';
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    async function load() {
      if (!selection) {
        setUrl(null);
        return;
      }
      if (selection.type === 'new') {
        objectUrl = URL.createObjectURL(selection.file);
        setUrl(objectUrl);
        return;
      }
      const record = await repository.getMedia(selection.mediaId).catch(() => null);
      if (cancelled || !record) return;
      objectUrl = URL.createObjectURL(new Blob([record.bytes], { type: record.mime }));
      setUrl(objectUrl);
    }

    void load();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selection]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = null;
      recorder.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function accept(file: File) {
    setError(null);
    if (mediaKind(file.type) !== kind) {
      setError('Định dạng tệp không được hỗ trợ.');
      return;
    }
    const sizeError = validateMediaFile(file.size, file.type, kind);
    if (sizeError) {
      setError(sizeError);
      return;
    }
    if (kind === 'audio') {
      const duration = await audioDuration(file);
      if (duration !== null) {
        const durationError = validateAudioDuration(duration);
        if (durationError) {
          setError(durationError);
          return;
        }
      }
    }
    onChange({ type: 'new', file });
  }

  async function startRecording() {
    setError(null);
    if (typeof MediaRecorder === 'undefined' || typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      setError('Trình duyệt không hỗ trợ ghi âm.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        stream.getTracks().forEach((track) => track.stop());
        recorderRef.current = null;
        streamRef.current = null;
        setRecording(false);

        const elapsed = Math.min(MAX_AUDIO_SECONDS, (Date.now() - startedRef.current) / 1000);
        const first = chunks[0];
        const mime = recorder.mimeType
          || (first instanceof Blob ? first.type : '')
          || 'audio/webm';
        const blob = new Blob(chunks, { type: mime });
        const extension = mime.includes('mp4') ? 'm4a' : (mime.includes('ogg') ? 'ogg' : 'webm');
        const file = new File([blob], `ghi-am.${extension}`, { type: mime });

        const sizeError = validateMediaFile(file.size, mime, 'audio');
        if (sizeError) {
          setError(sizeError);
          return;
        }
        const durationError = validateAudioDuration(elapsed);
        if (durationError) {
          setError(durationError);
          return;
        }
        onChange({ type: 'new', file });
      };

      recorderRef.current = recorder;
      streamRef.current = stream;
      startedRef.current = Date.now();
      recorder.start();
      setRecording(true);
      timerRef.current = window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, MAX_AUDIO_SECONDS * 1000);
    } catch {
      setError('Không truy cập được micro. Kiểm tra quyền ghi âm.');
    }
  }

  return (
    <Row>
      {url && kind === 'image' ? (
        <Preview src={url} alt={`Minh hoạ cho ${expression}`} />
      ) : null}
      {url && kind === 'audio' ? (
        <Player ref={audioRef} controls src={url} />
      ) : null}

      <Row>
        <FileInput
          id={id}
          type="file"
          accept={kind === 'image' ? 'image/*' : 'audio/*'}
          aria-label={kind === 'image' ? 'Chọn ảnh' : 'Chọn file'}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void accept(file);
          }}
        />
        {kind === 'audio' ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              if (recording) recorderRef.current?.stop();
              else void startRecording();
            }}
          >
            {recording ? 'Dừng' : 'Ghi âm'}
          </Button>
        ) : null}
        {kind === 'audio' && url ? (
          <Button size="sm" variant="secondary" onClick={() => void audioRef.current?.play()}>
            Nghe lại
          </Button>
        ) : null}
        {selection ? (
          <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
            Xoá
          </Button>
        ) : null}
      </Row>

      {error ? <ErrorText role="alert">{error}</ErrorText> : null}
    </Row>
  );
}
