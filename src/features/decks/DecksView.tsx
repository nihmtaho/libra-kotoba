import { useMemo, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { ApkgReport, DeckWithStats } from '../../db/types';
import { repository } from '../../db';
import { dbVersionAtom, decksAtom, totalsAtom } from '../../state/decks';
import { startSessionAtom } from '../../state/study';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { validateDeckJson } from '../../lib/deck-io';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { ErrorText } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { DataSection } from '../data/DataSection';
import { DeckCard } from './DeckCard';
import type { QuickStudyOwner } from './DeckCard';
import { DeckDialog } from './DeckDialog';
import { DeleteDeckDialog } from './DeleteDeckDialog';
import { TodayPanel } from './TodayPanel';

const Section = styled.section`
  margin-top: 32px;
`;

const SectionHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;

  h2 {
    margin: 0;
    color: ${({ theme }) => theme.color.ink};
    font-family: ${({ theme }) => theme.font.serif};
    font-size: 26px;
    font-weight: 600;
    line-height: 1.1;
  }
`;

const Muted = styled.span`
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .1em;
  text-transform: uppercase;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
`;

const Report = styled.p`
  margin: 0 0 14px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
  line-height: 1.6;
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

  function openDeck(id: number) {
    setCurrentDeck(id);
    setView('notes');
  }

  function quickStudy(deck: DeckWithStats, owner: QuickStudyOwner) {
    setCurrentDeck(deck.id);
    startSession(owner);
    setView(owner);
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
    <>
      <PageHeader
        eyebrow="thư viện"
        title="Bộ thẻ"
        meta={`${decks.length} bộ thẻ · ${totals.totalNotes} ghi chú`}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={chooseJsonFile}
            >
              Nhập deck
            </Button>
            <Button
              variant="secondary"
              onClick={chooseApkgFile}
            >
              Nhập .apkg
            </Button>
            {hasDecks ? <Button onClick={openCreate}>Tạo bộ thẻ</Button> : null}
          </>
        }
      />

      {importError ? <ErrorText role="alert">{importError}</ErrorText> : null}
      {apkgReport ? (
        <Report role="status">
          {`Đã nhập ${apkgReport.decks} bộ · ${apkgReport.notes} ghi chú · ${apkgReport.cards} card · bỏ qua ${apkgReport.skippedModels} model, ${apkgReport.skippedCards} card, ${apkgReport.mediaSkipped} media`}
        </Report>
      ) : null}

      <TodayPanel totals={totals} />

      <Section>
        <SectionHead>
          <h2>Bộ thẻ</h2>
          <Muted>{hasDecks ? `${decks.length} bộ` : 'chưa có'}</Muted>
        </SectionHead>

        {!hasDecks ? (
          <EmptyState
            title="Chưa có bộ thẻ."
            description="Tạo bộ thẻ đầu tiên để bắt đầu."
            action={<Button onClick={openCreate}>Tạo bộ thẻ</Button>}
          />
        ) : (
          <Grid>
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
          </Grid>
        )}
      </Section>

      <DataSection hasDecks={hasDecks} />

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
    </>
  );
}
