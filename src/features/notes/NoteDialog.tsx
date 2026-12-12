import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSetAtom } from 'jotai';
import styled from 'styled-components';
import { repository } from '../../db';
import type { Note, NoteField, NoteFields, NoteType } from '../../db/types';
import { validateNoteMediaSize } from '../../lib/media';
import { normalizeTags } from '../../lib/notes';
import { suggestReading } from '../../lib/reading';
import { createNoteAtom, updateNoteAtom } from '../../state/notes';
import { Button } from '../../ui/Button';
import { ErrorText, Field, Hint, Input, Label, Select, TextArea } from '../../ui/Field';
import { Icon } from '../../ui/icons';
import { IconButton } from '../../ui/IconButton';
import { MediaField } from './MediaField';
import type { MediaSelection } from './MediaField';

const Dialog = styled.dialog`
  width: min(640px, calc(100vw - 32px));
  max-height: calc(100vh - 32px);
  padding: 0;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.panel};
  color: ${({ theme }) => theme.color.ink};
  box-shadow: ${({ theme }) => theme.shadow.dialog};

  &::backdrop {
    background: ${({ theme }) => theme.color.overlay};
    -webkit-backdrop-filter: blur(5px);
    backdrop-filter: blur(5px);
  }
`;

const Head = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 22px 0;
`;

const Title = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 26px;
  font-weight: 600;
  line-height: 1.1;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 22px 22px;
  overflow-y: auto;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
`;

const ReadingRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
`;

export interface NoteDialogProps {
  deckId: number;
  noteType: NoteType;
  note?: Note | null;
  onClose: () => void;
}

export function NoteDialog({ deckId, noteType, note, onClose }: NoteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const createNote = useSetAtom(createNoteAtom);
  const updateNote = useSetAtom(updateNoteAtom);
  const fields = noteType.fields;
  const textFields = fields.filter((field) => field.kind !== 'media');
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (note) {
      for (const field of textFields) {
        const value = note.fields[field.key];
        if (typeof value === 'string') initial[field.key] = value;
      }
    }
    return initial;
  });
  const [media, setMedia] = useState<Record<string, MediaSelection | null>>(() => {
    const initial: Record<string, MediaSelection | null> = {};
    if (note) {
      for (const field of fields) {
        if (field.kind !== 'media') continue;
        const value = note.fields[field.key];
        if (value !== undefined && typeof value !== 'string' && typeof value.mediaId === 'number') {
          initial[field.key] = { type: 'existing', mediaId: value.mediaId };
        }
      }
    }
    return initial;
  });
  const primary = fields.find((field) => field.role === 'primary');
  const expression = primary ? (values[primary.key] ?? '') : '';
  const [tags, setTags] = useState(note ? note.tags.join(', ') : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readingLoading, setReadingLoading] = useState(false);
  const [readingError, setReadingError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    requestAnimationFrame(() => {
      dialog.querySelector<HTMLElement>('input, textarea, select')?.focus();
    });
  }, []);

  function update(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function suggest(field: NoteField) {
    const source = noteType.fields.find((entry) => entry.role === 'primary');
    const text = (source ? (values[source.key] ?? '') : '').trim();
    if (!text) {
      setReadingError('Nhập biểu thức trước để gợi ý cách đọc.');
      return;
    }
    setReadingLoading(true);
    setReadingError(null);
    try {
      update(field.key, await suggestReading(text));
    } catch {
      setReadingError('Không tải được từ điển. Nhập tay nhé.');
    } finally {
      setReadingLoading(false);
    }
  }

  function control(field: NoteField) {
    const id = `note-field-${field.key}`;
    const value = values[field.key] ?? '';
    const required = field.required ? true : undefined;

    if (field.kind === 'furigana') {
      return (
        <>
          <Input
            id={id}
            value={value}
            onChange={(event) => update(field.key, event.target.value)}
            aria-required={required}
          />
          <ReadingRow>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={readingLoading || value.trim() !== ''}
              onClick={() => void suggest(field)}
            >
              Gợi ý cách đọc
            </Button>
            {readingLoading ? <Hint role="status">Đang tải từ điển…</Hint> : null}
            {readingError ? <ErrorText role="alert">{readingError}</ErrorText> : null}
          </ReadingRow>
        </>
      );
    }

    if (field.kind === 'textarea') {
      return (
        <TextArea
          id={id}
          rows={3}
          value={value}
          onChange={(event) => update(field.key, event.target.value)}
          aria-required={required}
        />
      );
    }

    if (field.kind === 'select') {
      return (
        <Select
          id={id}
          value={value}
          onChange={(event) => update(field.key, event.target.value)}
          aria-required={required}
        >
          <option value="">—</option>
          {(field.options ?? []).map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </Select>
      );
    }

    return (
      <Input
        id={id}
        value={value}
        onChange={(event) => update(field.key, event.target.value)}
        aria-required={required}
      />
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const missing = textFields.find(
      (field) => field.required && !(values[field.key] ?? '').trim(),
    );
    if (missing) {
      setError(`Nhập ${missing.label}.`);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const nextFields: NoteFields = note ? { ...note.fields } : {};
      for (const field of textFields) {
        const value = (values[field.key] ?? '').trim();
        if (value) nextFields[field.key] = value;
        else delete nextFields[field.key];
      }

      const sizes: number[] = [];
      for (const field of fields) {
        if (field.kind !== 'media') continue;
        const selection = media[field.key];
        if (!selection) {
          delete nextFields[field.key];
          continue;
        }
        if (selection.type === 'new') {
          sizes.push(selection.file.size);
          continue;
        }
        const record = await repository.getMedia(selection.mediaId).catch(() => null);
        if (record) sizes.push(record.bytes.byteLength);
      }
      const sizeError = validateNoteMediaSize(sizes);
      if (sizeError) {
        setError(sizeError);
        return;
      }

      for (const field of fields) {
        if (field.kind !== 'media') continue;
        const selection = media[field.key];
        if (!selection) continue;
        if (selection.type === 'existing') {
          nextFields[field.key] = { mediaId: selection.mediaId };
          continue;
        }
        const bytes = await selection.file.arrayBuffer();
        const record = await repository.putMedia({
          filename: selection.file.name,
          mime: selection.file.type,
          bytes,
        });
        nextFields[field.key] = { mediaId: record.id };
      }

      const result = note
        ? await updateNote(note.id, { fields: nextFields, tags: normalizeTags(tags) })
        : await createNote({
          deckId,
          noteTypeId: noteType.id,
          fields: nextFields,
          tags: normalizeTags(tags),
        });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Không lưu được media.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="note-dialog-title"
    >
      <Head>
        <Title id="note-dialog-title">{note ? 'Sửa ghi chú' : 'Ghi chú mới'}</Title>
        <IconButton label="Đóng" onClick={onClose}>
          <Icon name="close" />
        </IconButton>
      </Head>
      <Form onSubmit={handleSubmit}>
        {fields.map((field) => (
          <Field key={field.key}>
            <Label
              htmlFor={field.kind === 'media'
                ? `note-field-${field.key}-file`
                : `note-field-${field.key}`}
            >
              {field.label}
            </Label>
            {field.kind === 'media' ? (
              <MediaField
                id={`note-field-${field.key}-file`}
                field={field}
                expression={expression}
                selection={media[field.key] ?? null}
                onChange={(selection) => {
                  setMedia((current) => ({ ...current, [field.key]: selection }));
                }}
              />
            ) : control(field)}
            {field.hint ? <Hint>{field.hint}</Hint> : null}
          </Field>
        ))}

        <Field>
          <Label htmlFor="note-field-tags">Tag</Label>
          <Input
            id="note-field-tags"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="n5, giao tiếp"
          />
          <Hint>Cách nhau bằng dấu phẩy.</Hint>
        </Field>

        {error ? <ErrorText role="alert">{error}</ErrorText> : null}

        <Actions>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Đang lưu…' : (note ? 'Lưu ghi chú' : 'Thêm ghi chú')}
          </Button>
        </Actions>
      </Form>
    </Dialog>
  );
}
