import { useEffect, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { Note, NoteFields, NoteType } from '../../db/types';
import { decksAtom } from '../../state/decks';
import { noteTypesAtom, notesAtom } from '../../state/notes';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { Select } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { RubyText } from '../../ui/Ruby';
import { NoteDialog } from './NoteDialog';

const DeckPicker = styled(Select)`
  width: auto;
  min-width: 180px;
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

function text(fields: NoteFields, key: string | undefined): string {
  if (!key) return '';
  const value = fields[key];
  return typeof value === 'string' ? value : '';
}

function NoteRow({ note, noteType }: { note: Note; noteType: NoteType }) {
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
  const [dialogOpen, setDialogOpen] = useState(false);

  const deck = decks.find((item) => item.id === currentDeckId) ?? decks[0] ?? null;

  useEffect(() => {
    if (deck && currentDeckId !== deck.id) setCurrentDeck(deck.id);
  }, [currentDeckId, deck, setCurrentDeck]);

  const noteType = deck
    ? noteTypes.find((type) => type.language === deck.language)
    : undefined;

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
          </>
        }
      />

      {notes.length === 0 ? (
        <EmptyState title="Chưa có ghi chú." description="Thêm một thẻ mới." />
      ) : noteType ? (
        <Table>
          <thead>
            <tr>
              <Th>Biểu thức</Th>
              <Th>Nghĩa</Th>
              <Th>Tag</Th>
            </tr>
          </thead>
          <tbody>
            {notes.map((note) => (
              <NoteRow key={note.id} note={note} noteType={noteType} />
            ))}
          </tbody>
        </Table>
      ) : null}

      {dialogOpen && noteType ? (
        <NoteDialog
          deckId={deck.id}
          noteType={noteType}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}
    </>
  );
}
