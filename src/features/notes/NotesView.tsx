import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { Note, NoteFields, NoteStatus, NoteType } from '../../db/types';
import { repository } from '../../db';
import { dbVersionAtom, decksAtom } from '../../state/decks';
import {
  noteTypesAtom,
  notesAtom,
  searchQueryAtom,
  statusFilterAtom,
  tagFilterAtom,
} from '../../state/notes';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { deckToJson, mapCsvRows, notesToCsv, parseCsv } from '../../lib/deck-io';
import { noteMatchesFilter } from '../../lib/notes';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { ErrorText, Input, Select } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { RubyText } from '../../ui/Ruby';
import { NoteDialog } from './NoteDialog';
import { DeleteNoteDialog } from './DeleteNoteDialog';

const DeckPicker = styled(Select)`
  width: auto;
  min-width: 180px;
`;

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
`;

const SearchWrap = styled.div`
  flex: 1 1 220px;
  max-width: 320px;
`;

const StatusSelect = styled(Select)`
  width: auto;
  min-width: 160px;
`;

const TagRow = styled.div`
  display: flex;
  flex: 1 0 100%;
  flex-wrap: wrap;
  gap: 6px;
`;

const TagButton = styled.button<{ $active: boolean }>`
  min-height: 36px;
  padding: 6px 12px;
  border: 1px solid ${({ theme, $active }) => (
    $active ? theme.color.clayLine : theme.color.line2
  )};
  border-radius: ${({ theme }) => theme.radius.pill};
  background: ${({ theme, $active }) => (
    $active ? theme.color.clayBg : 'transparent'
  )};
  color: ${({ theme, $active }) => (
    $active ? theme.color.clayHi : theme.color.muted
  )};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
  cursor: pointer;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card};
  background: ${({ theme }) => theme.color.panel};
  overflow: hidden;
`;

const Th = styled.th`
  padding: 11px 14px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  font-weight: 500;
  letter-spacing: .12em;
  text-align: left;
  text-transform: uppercase;
`;

const Td = styled.td`
  padding: 12px 14px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  color: ${({ theme }) => theme.color.ink2};
  font-size: 13px;
  vertical-align: top;

  &:first-child {
    color: ${({ theme }) => theme.color.ink};
    font-family: ${({ theme }) => theme.font.jp};
    font-size: 16px;
  }

  tr:last-child & {
    border-bottom: 0;
  }
`;

const Tags = styled.span`
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const Tag = styled.span`
  color: ${({ theme }) => theme.color.clayHi};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
`;
const RowActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

function text(fields: NoteFields, key: string | undefined): string {
  if (!key) return '';
  const value = fields[key];
  return typeof value === 'string' ? value : '';
}

function downloadText(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function NoteRow({
  note,
  noteType,
  onEdit,
  onDelete,
}: {
  note: Note;
  noteType: NoteType;
  onEdit: (note: Note) => void;
  onDelete: (note: Note, expression: string) => void;
}) {
  const primary = noteType.fields.find((field) => field.role === 'primary');
  const reading = noteType.fields.find((field) => field.role === 'reading');
  const meaning = noteType.fields.find((field) => field.role === 'meaning');

  const expression = text(note.fields, primary?.key);
  const readingText = text(note.fields, reading?.key);
  const furigana = text(note.fields, 'furigana');
  const rubyValue = furigana
    || (noteType.language === 'ja' && readingText ? `${expression}[${readingText}]` : expression);

  return (
    <tr>
      <Td><RubyText value={rubyValue} /></Td>
      <Td>{text(note.fields, meaning?.key)}</Td>
      <Td>
        <Tags>
          {note.tags.map((tag) => <Tag key={tag}>#{tag}</Tag>)}
        </Tags>
      </Td>
      <Td>
        <RowActions>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Sửa ${expression}`}
            onClick={() => onEdit(note)}
          >
            Sửa
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Xoá ${expression}`}
            onClick={() => onDelete(note, expression)}
          >
            Xoá
          </Button>
        </RowActions>
      </Td>
    </tr>
  );
}

export function NotesView() {
  const decks = useAtomValue(decksAtom);
  const notes = useAtomValue(notesAtom);
  const noteTypes = useAtomValue(noteTypesAtom);
  const currentDeckId = useAtomValue(currentDeckIdAtom);
  const setCurrentDeck = useSetAtom(currentDeckIdAtom);
  const setView = useSetAtom(viewAtom);
  const setDbVersion = useSetAtom(dbVersionAtom);
  const query = useAtomValue(searchQueryAtom);
  const setQuery = useSetAtom(searchQueryAtom);
  const tagFilter = useAtomValue(tagFilterAtom);
  const setTagFilter = useSetAtom(tagFilterAtom);
  const statusFilter = useAtomValue(statusFilterAtom);
  const setStatusFilter = useSetAtom(statusFilterAtom);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deletingNote, setDeletingNote] = useState<{
    note: Note;
    expression: string;
  } | null>(null);
  const [ioError, setIoError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const deck = decks.find((item) => item.id === currentDeckId) ?? decks[0] ?? null;
  const noteType = deck
    ? noteTypes.find((type) => type.language === deck.language)
    : undefined;
  const noteTypeById = useMemo(
    () => new Map(noteTypes.map((type) => [type.id, type])),
    [noteTypes],
  );
  const editingNoteType = editingNote
    ? noteTypeById.get(editingNote.noteTypeId) ?? noteType
    : undefined;

  const visibleNotes = useMemo(
    () => notes.filter((note) => noteMatchesFilter(
      note,
      noteTypeById.get(note.noteTypeId) ?? noteType ?? { fields: [] },
      { query, tag: tagFilter, status: statusFilter },
    )),
    [notes, noteTypeById, noteType, query, tagFilter, statusFilter],
  );

  const tags = useMemo(
    () => [...new Set(notes.flatMap((note) => note.tags))].sort(),
    [notes],
  );

  function exportJson() {
    if (!deck) return;
    setIoError(null);
    downloadText(
      `${deck.name}.json`,
      JSON.stringify(deckToJson(deck, notes), null, 2),
      'application/json',
    );
  }

  function exportCsv() {
    if (!deck || !noteType) return;
    setIoError(null);
    downloadText(`${deck.name}.csv`, notesToCsv(noteType, notes), 'text/csv;charset=utf-8');
  }

  async function importCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !deck || !noteType) return;
    setIoError(null);
    try {
      const mapped = mapCsvRows(parseCsv(await file.text()), noteType);
      if ('error' in mapped) {
        setIoError(mapped.error);
        return;
      }
      if (mapped.errors.length > 0) {
        setIoError(`Dòng lỗi: ${mapped.errors.join(', ')}`);
        return;
      }
      const result = await repository.importNotes(deck.id, mapped.notes);
      if (!result.ok) {
        setIoError(result.error.message);
        return;
      }
      setDbVersion((version) => version + 1);
    } catch (failure) {
      setIoError(failure instanceof Error ? failure.message : 'Không nhập được CSV.');
    }
  }

  useEffect(() => {
    if (deck && currentDeckId !== deck.id) setCurrentDeck(deck.id);
  }, [currentDeckId, deck, setCurrentDeck]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      if (
        tagName === 'INPUT'
        || tagName === 'TEXTAREA'
        || tagName === 'SELECT'
        || target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!deck) {
    return (
      <>
        <PageHeader eyebrow="thư viện" title="Ghi chú" />
        <EmptyState
          title="Chưa có bộ thẻ."
          description="Tạo bộ thẻ trước khi thêm ghi chú."
          action={<Button onClick={() => setView('decks')}>Bộ thẻ</Button>}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="thư viện"
        title="Ghi chú"
        meta={`${deck.name} · ${notes.length} ghi chú`}
        actions={
          <>
            <DeckPicker
              aria-label="Chọn bộ thẻ"
              value={deck.id}
              onChange={(event) => setCurrentDeck(Number(event.target.value))}
            >
              {decks.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </DeckPicker>
            <Button onClick={() => setDialogOpen(true)} disabled={!noteType}>
              Thêm ghi chú
            </Button>
            <Button variant="secondary" onClick={exportJson}>
              Xuất JSON
            </Button>
            <Button variant="secondary" onClick={exportCsv} disabled={!noteType}>
              Xuất CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => csvInputRef.current?.click()}
              disabled={!noteType}
            >
              Nhập CSV
            </Button>
          </>
        }
      />

      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,text/csv"
        aria-label="Tệp CSV"
        hidden
        onChange={importCsv}
      />
      {ioError ? <ErrorText role="alert">{ioError}</ErrorText> : null}

      {noteType ? (
        <Toolbar>
          <SearchWrap>
            <Input
              ref={searchRef}
              aria-label="Tìm ghi chú"
              placeholder="Tìm ghi chú…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </SearchWrap>
          <StatusSelect
            aria-label="Trạng thái"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as NoteStatus | 'all')}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="new">Mới</option>
            <option value="learning">Đang học</option>
            <option value="review">Ôn tập</option>
            <option value="relearning">Học lại</option>
          </StatusSelect>
          {tags.length > 0 ? (
            <TagRow>
              {tags.map((tag) => (
                <TagButton
                  key={tag}
                  type="button"
                  aria-label={`Lọc theo tag ${tag}`}
                  aria-pressed={tagFilter === tag}
                  $active={tagFilter === tag}
                  onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                >
                  #{tag}
                </TagButton>
              ))}
            </TagRow>
          ) : null}
        </Toolbar>
      ) : null}

      {visibleNotes.length === 0 ? (
        notes.length === 0 ? (
          <EmptyState title="Chưa có ghi chú." description="Thêm một thẻ mới." />
        ) : (
          <EmptyState title="Không có ghi chú nào khớp." />
        )
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Biểu thức</Th>
              <Th>Nghĩa</Th>
              <Th>Tag</Th>
              <Th>Thao tác</Th>
            </tr>
          </thead>
          <tbody>
            {visibleNotes.map((note) => {
              const rowType = noteTypeById.get(note.noteTypeId) ?? noteType;
              return rowType ? (
                <NoteRow
                  key={note.id}
                  note={note}
                  noteType={rowType}
                  onEdit={setEditingNote}
                  onDelete={(target, expression) => setDeletingNote({ note: target, expression })}
                />
              ) : null;
            })}
          </tbody>
        </Table>
      )}

      {dialogOpen && noteType ? (
        <NoteDialog
          deckId={deck.id}
          noteType={noteType}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}
      {editingNote && editingNoteType ? (
        <NoteDialog
          deckId={deck.id}
          noteType={editingNoteType}
          note={editingNote}
          onClose={() => setEditingNote(null)}
        />
      ) : null}
      {deletingNote ? (
        <DeleteNoteDialog
          note={deletingNote.note}
          expression={deletingNote.expression}
          onClose={() => setDeletingNote(null)}
        />
      ) : null}
    </>
  );
}
