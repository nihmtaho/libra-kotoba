import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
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
import { Icon } from '../../ui/icons';
import { Menu } from '../../ui/Menu';
import { RubyText } from '../../ui/Ruby';
import { LibraryHeader } from '../library/LibraryHeader';
import { NoteDialog } from './NoteDialog';
import { DeleteNoteDialog } from './DeleteNoteDialog';

const STATUS: Record<NoteStatus, { label: string; tone: 'blue' | 'amber' | 'mint' | 'shu' }> = {
  new: { label: 'Mới', tone: 'blue' },
  learning: { label: 'Đang học', tone: 'amber' },
  review: { label: 'Ôn tập', tone: 'mint' },
  relearning: { label: 'Học lại', tone: 'shu' },
};

const Page = styled.div`
  max-width: 1100px;
`;

const DeckPick = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;

  @media (max-width: 720px) {
    width: 100%;
  }
`;

const DeckPicker = styled(Select)`
  width: auto;
  min-width: 170px;
  max-width: 220px;
  min-height: 38px;
  padding: 6px 9px;
  border-color: ${({ theme }) => theme.color.line2};
  background: transparent;
  font-size: 12px;

  @media (max-width: 720px) {
    flex: 1;
    max-width: none;
  }
`;

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 22px 0 18px;
`;

const SearchWrap = styled.div`
  position: relative;
  flex: 1 1 240px;
  max-width: 340px;
`;

const SearchIcon = styled.span`
  position: absolute;
  top: 50%;
  left: 11px;
  display: flex;
  color: ${({ theme }) => theme.color.muted};
  pointer-events: none;
  transform: translateY(-50%);
`;

const SearchInput = styled(Input)`
  padding-left: 36px;
`;

const StatusSelect = styled(Select)`
  width: auto;
  min-width: 160px;
  border-color: ${({ theme }) => theme.color.line};
  background: transparent;
`;

const TagRow = styled.div`
  display: flex;
  flex: 1 0 100%;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
`;

const TagButton = styled.button<{ $active: boolean }>`
  min-height: 30px;
  padding: 3px 9px;
  border: 1px solid ${({ $active, theme }) => ($active ? theme.color.clayLine : 'transparent')};
  border-radius: ${({ theme }) => theme.radius.pill};
  background: ${({ $active, theme }) => ($active ? theme.color.clayBg : 'transparent')};
  color: ${({ $active, theme }) => ($active ? theme.color.clayHi : theme.color.muted)};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;

  &:hover {
    color: ${({ theme }) => theme.color.ink};
  }
`;

const ErrorLine = styled.div`
  margin-bottom: 14px;
`;

const NoteList = styled.div`
  border-top: 1px solid ${({ theme }) => theme.color.line2};
`;

const columns = `
  grid-template-columns:
    minmax(0, 1.05fr)
    minmax(0, 1.15fr)
    minmax(150px, .7fr)
    34px;
`;

const ListHead = styled.div`
  display: grid;
  ${columns}
  gap: 18px;
  padding: 8px 10px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;

  @media (max-width: 820px) {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
    border: 0;
  }
`;

const Row = styled.div`
  display: grid;
  ${columns}
  grid-template-areas: 'expression meaning meta actions';
  align-items: start;
  gap: 18px;
  padding: 16px 10px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  transition: background ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease};

  &:hover {
    background: ${({ theme }) => theme.color.panel2};
  }

  @media (max-width: 820px) {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'expression actions'
      'meaning meaning'
      'meta meta';
    gap: 8px 12px;
    padding: 16px 0;
  }
`;

const Expression = styled.div`
  grid-area: expression;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 19px;
  line-height: 1.7;

  ruby {
    ruby-position: over;
  }

  rt {
    color: ${({ theme }) => theme.color.muted};
    font-family: ${({ theme }) => theme.font.sans};
    font-size: .46em;
    letter-spacing: .02em;
  }
`;

const Meaning = styled.div`
  grid-area: meaning;
  padding-top: 3px;
  color: ${({ theme }) => theme.color.ink2};
  font-size: 13px;
  line-height: 1.55;
`;

const Meta = styled.div`
  grid-area: meta;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-top: 4px;

  @media (max-width: 820px) {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
`;

const Status = styled.span<{ $tone: 'blue' | 'amber' | 'mint' | 'shu' }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 10px;
  white-space: nowrap;

  &::before {
    content: '';
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: ${({ $tone, theme }) => (
      $tone === 'blue'
        ? theme.color.blue
        : $tone === 'amber'
          ? theme.color.amber
          : $tone === 'mint'
            ? theme.color.mint
            : theme.color.shu
    )};
  }
`;

const Tags = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Tag = styled.span`
  color: ${({ theme }) => theme.color.clayHi};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;
`;

const RowActions = styled.div`
  grid-area: actions;
  justify-self: end;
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

function rubyReading(expression: string, reading: string): ReactNode {
  const runs = [...expression.matchAll(/[\u3400-\u9faf々]+/g)];
  if (runs.length !== 1) return <ruby>{expression}<rt>{reading}</rt></ruby>;

  const [run] = runs;
  const index = run.index ?? 0;
  const prefix = expression.slice(0, index);
  const suffix = expression.slice(index + run[0].length);
  if (!reading.startsWith(prefix) || !reading.endsWith(suffix)) {
    return <ruby>{expression}<rt>{reading}</rt></ruby>;
  }

  const middle = reading.slice(prefix.length, reading.length - suffix.length);
  if (!middle) return expression;
  return (
    <>
      {prefix}
      <ruby>{run[0]}<rt>{middle}</rt></ruby>
      {suffix}
    </>
  );
}

function NoteItem({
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
  const status = STATUS[note.status];
  const hasKanji = /[\u3400-\u9faf々]/.test(expression);

  const display = furigana
    ? <RubyText value={furigana} />
    : noteType.language === 'ja' && readingText && hasKanji
      ? rubyReading(expression, readingText)
      : expression;

  return (
    <Row role="row">
      <Expression role="cell">{display}</Expression>
      <Meaning role="cell">{text(note.fields, meaning?.key)}</Meaning>
      <Meta role="cell">
        <Status $tone={status.tone}>{status.label}</Status>
        {note.tags.length > 0 ? (
          <Tags>
            {note.tags.map((tag) => <Tag key={tag}>#{tag}</Tag>)}
          </Tags>
        ) : null}
      </Meta>
      <RowActions role="cell">
        <Menu
          icon="more"
          ariaLabel={`Tuỳ chọn ${expression}`}
          items={[
            { label: 'Sửa ghi chú', onSelect: () => onEdit(note) },
            { label: 'Xoá ghi chú', onSelect: () => onDelete(note, expression), tone: 'danger' },
          ]}
        />
      </RowActions>
    </Row>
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

  const filtering = query !== '' || tagFilter !== null || statusFilter !== 'all';

  function clearFilters() {
    setQuery('');
    setTagFilter(null);
    setStatusFilter('all');
  }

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
      <Page>
        <LibraryHeader
          current="notes"
          onNavigate={setView}
          meta="Chưa có bộ thẻ"
          counts={{ decks: 0, notes: 0 }}
        />
        <EmptyState
          title="Chưa có bộ thẻ."
          description="Tạo bộ thẻ trước khi thêm ghi chú."
          action={<Button onClick={() => setView('decks')}>Bộ thẻ</Button>}
        />
      </Page>
    );
  }

  return (
    <Page>
      <LibraryHeader
        current="notes"
        onNavigate={setView}
        meta={`${deck.name} · ${notes.length} ghi chú`}
        counts={{ decks: decks.length, notes: notes.length }}
        actions={
          <>
            <DeckPick>
              Chọn bộ thẻ
              <DeckPicker
                aria-label="Chọn bộ thẻ"
                value={deck.id}
                onChange={(event) => setCurrentDeck(Number(event.target.value))}
              >
                {decks.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </DeckPicker>
            </DeckPick>
            <Button onClick={() => setDialogOpen(true)} disabled={!noteType}>
              Thêm ghi chú
            </Button>
            <Menu
              label="Nhập / xuất"
              items={[
                {
                  label: 'Nhập CSV',
                  onSelect: () => csvInputRef.current?.click(),
                  disabled: !noteType,
                },
                { label: 'Xuất CSV', onSelect: exportCsv, disabled: !noteType },
                { label: 'Xuất JSON', onSelect: exportJson },
              ]}
            />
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
      {ioError ? <ErrorLine><ErrorText role="alert">{ioError}</ErrorText></ErrorLine> : null}

      {noteType ? (
        <Toolbar>
          <SearchWrap>
            <SearchIcon aria-hidden="true"><Icon name="search" size={16} /></SearchIcon>
            <SearchInput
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
          {filtering ? (
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              Xoá lọc
            </Button>
          ) : null}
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
          <EmptyState
            title="Chưa có ghi chú."
            description="Thêm ghi chú đầu tiên cho bộ thẻ này."
          />
        ) : (
          <EmptyState
            title="Không có ghi chú nào khớp."
            description="Thử từ khoá khác hoặc xoá bộ lọc."
            action={<Button variant="secondary" onClick={clearFilters}>Xoá bộ lọc</Button>}
          />
        )
      ) : (
        <NoteList role="table" aria-label="Danh sách ghi chú">
          <ListHead role="row">
            <span role="columnheader">Biểu thức</span>
            <span role="columnheader">Nghĩa</span>
            <span role="columnheader">Trạng thái</span>
            <span role="columnheader" aria-label="Thao tác" />
          </ListHead>
          {visibleNotes.map((note) => {
            const rowType = noteTypeById.get(note.noteTypeId) ?? noteType;
            return rowType ? (
              <NoteItem
                key={note.id}
                note={note}
                noteType={rowType}
                onEdit={setEditingNote}
                onDelete={(target, expression) => setDeletingNote({ note: target, expression })}
              />
            ) : null;
          })}
        </NoteList>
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
    </Page>
  );
}
