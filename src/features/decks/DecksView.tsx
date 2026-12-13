import { useMemo, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { ApkgReport, DeckWithStats } from '../../db/types';
import { repository } from '../../db';
import { dbVersionAtom, decksAtom, totalsAtom } from '../../state/decks';
import { addSampleDeckAtom } from '../../state/onboarding';
import { startSessionAtom } from '../../state/study';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { validateDeckJson } from '../../lib/deck-io';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { ErrorText } from '../../ui/Field';
import { Menu } from '../../ui/Menu';
import { LibraryHeader } from '../library/LibraryHeader';
import { DeckCard } from './DeckCard';
import { DeckDialog } from './DeckDialog';
import { DeleteDeckDialog } from './DeleteDeckDialog';

const Page = styled.div`
  max-width: 1100px;
`;

const DeckList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Report = styled.p`
  display: flex;
  gap: 9px;
  margin: 0 0 18px;
  padding: 0 0 14px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  color: ${({ theme }) => theme.color.muted};
  font-size: 12px;
  line-height: 1.55;

  &::before {
    content: '';
    flex: 0 0 auto;
    width: 5px;
    height: 5px;
    margin-top: 7px;
    border-radius: 50%;
    background: ${({ theme }) => theme.color.clay};
  }
`;

export function DecksView() {
  const decks = useAtomValue(decksAtom);
  const totals = useAtomValue(totalsAtom);
  const setView = useSetAtom(viewAtom);
  const setCurrentDeck = useSetAtom(currentDeckIdAtom);
  const startSession = useSetAtom(startSessionAtom);
  const setDbVersion = useSetAtom(dbVersionAtom);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeck, setEditingDeck] = useState<DeckWithStats | null>(null);
  const [deletingDeck, setDeletingDeck] = useState<DeckWithStats | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [apkgReport, setApkgReport] = useState<ApkgReport | null>(null);
  const [sampleState, setSampleState] = useState<'idle' | 'loading'>('idle');
  const [sampleError, setSampleError] = useState<string | null>(null);
  const addSampleDeck = useSetAtom(addSampleDeckAtom);

  const deckNames = useMemo(() => new Map(decks.map((deck) => [deck.id, deck.name])), [decks]);
  const hasDecks = decks.length > 0;

  const childCount = deletingDeck
    ? decks.filter((deck) => deck.parentId === deletingDeck.id).length
    : 0;

  function openCreate() {
    setEditingDeck(null);
    setFormOpen(true);
  }

  function openEdit(deck: DeckWithStats) {
    setEditingDeck(deck);
    setFormOpen(true);
  }

  async function addSample() {
    setSampleState('loading');
    setSampleError(null);
    const result = await addSampleDeck();
    if (!result.ok) setSampleError(result.error.message);
    setSampleState('idle');
  }

  function openDeck(id: number) {
    setCurrentDeck(id);
    setView('notes');
  }

  function quickStudy(deck: DeckWithStats) {
    setCurrentDeck(deck.id);
    startSession('flash');
    setView('flash');
  }

  async function importJson(file: File) {
    setImportError(null);
    setApkgReport(null);
    try {
      const data = validateDeckJson(JSON.parse(await file.text()) as unknown);
      if (!data) {
        setImportError('Tệp deck không hợp lệ hoặc khác phiên bản.');
        return;
      }
      const result = await repository.importDeck(data);
      if (!result.ok) {
        setImportError(result.error.message);
        return;
      }
      setDbVersion((version) => version + 1);
    } catch (failure) {
      setImportError(failure instanceof Error ? failure.message : 'Không đọc được tệp deck.');
    }
  }

  function chooseJsonFile() {
    // Created on demand so a hidden file input is not always in the page.
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.hidden = true;
    input.oncancel = () => input.remove();
    input.onchange = () => {
      const file = input.files?.[0];
      input.remove();
      if (file) void importJson(file);
    };
    document.body.append(input);
    input.click();
  }

  async function importApkgFile(file: File) {
    setImportError(null);
    setApkgReport(null);
    try {
      const result = await repository.importApkg(await file.arrayBuffer());
      if (!result.ok) {
        setImportError(result.error.message);
        return;
      }
      setApkgReport(result.value);
      setDbVersion((version) => version + 1);
    } catch (failure) {
      setImportError(failure instanceof Error ? failure.message : 'Không đọc được tệp .apkg.');
    }
  }

  function chooseApkgFile() {
    // Created on demand so the backup spec's generic file input selector still matches one node.
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.apkg,application/zip';
    input.hidden = true;
    input.oncancel = () => input.remove();
    input.onchange = () => {
      const file = input.files?.[0];
      input.remove();
      if (file) void importApkgFile(file);
    };
    document.body.append(input);
    input.click();
  }

  return (
    <Page>
      <LibraryHeader
        current="decks"
        onNavigate={setView}
        meta={`${decks.length} bộ thẻ · ${totals.totalNotes} ghi chú`}
        counts={{ decks: decks.length, notes: totals.totalNotes }}
        actions={
          <>
            <Menu
              label="Nhập"
              items={[
                { label: 'Tệp deck (.json)', onSelect: chooseJsonFile },
                { label: 'Anki (.apkg)', onSelect: chooseApkgFile },
              ]}
            />
            <Button onClick={openCreate}>Tạo bộ thẻ</Button>
          </>
        }
      />

      {importError ? <ErrorText role="alert">{importError}</ErrorText> : null}
      {apkgReport ? (
        <Report role="status">
          {`Đã nhập ${apkgReport.decks} bộ · ${apkgReport.notes} ghi chú · ${apkgReport.cards} card · bỏ qua ${apkgReport.skippedModels} model, ${apkgReport.skippedCards} card, ${apkgReport.mediaSkipped} media`}
        </Report>
      ) : null}

      {!hasDecks ? (
        <>
          <EmptyState
            title="Chưa có bộ thẻ."
            description="Bắt đầu với bộ thẻ mẫu 12 câu, hoặc tự tạo bộ thẻ đầu tiên."
            action={
              <Button onClick={() => void addSample()} disabled={sampleState === 'loading'}>
                {sampleState === 'loading' ? 'Đang tạo…' : 'Dùng bộ thẻ mẫu'}
              </Button>
            }
          />
          {sampleError ? <ErrorText role="alert">{sampleError}</ErrorText> : null}
        </>
      ) : (
        <DeckList aria-label="Bộ thẻ">
          {decks.map((deck) => (
            <DeckCard
              key={deck.id}
              deck={deck}
              parentName={deck.parentId === null ? undefined : deckNames.get(deck.parentId)}
              onOpen={openDeck}
              onEdit={openEdit}
              onDelete={setDeletingDeck}
              onStudy={quickStudy}
            />
          ))}
        </DeckList>
      )}

      {formOpen ? (
        <DeckDialog
          decks={decks}
          deck={editingDeck}
          onClose={() => setFormOpen(false)}
        />
      ) : null}
      {deletingDeck ? (
        <DeleteDeckDialog
          deck={deletingDeck}
          childCount={childCount}
          onClose={() => setDeletingDeck(null)}
        />
      ) : null}
    </Page>
  );
}
