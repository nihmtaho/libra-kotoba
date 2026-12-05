import { useMemo, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { DeckWithStats } from '../../db/types';
import { decksAtom, totalsAtom } from '../../state/decks';
import { startSessionAtom } from '../../state/study';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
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

export function DecksView() {
  const decks = useAtomValue(decksAtom);
  const totals = useAtomValue(totalsAtom);
  const setView = useSetAtom(viewAtom);
  const setCurrentDeck = useSetAtom(currentDeckIdAtom);
  const startSession = useSetAtom(startSessionAtom);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeck, setEditingDeck] = useState<DeckWithStats | null>(null);
  const [deletingDeck, setDeletingDeck] = useState<DeckWithStats | null>(null);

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

  return (
    <>
      <PageHeader
        eyebrow="thư viện"
        title="Bộ thẻ"
        meta={`${decks.length} bộ thẻ · ${totals.totalNotes} ghi chú`}
        actions={hasDecks ? <Button onClick={openCreate}>Tạo bộ thẻ</Button> : undefined}
      />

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
