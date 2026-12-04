import { useEffect, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { Result, StudyCard } from '../../db/types';
import type { Grade } from '../../lib/srs';
import { decksAtom } from '../../state/decks';
import {
  dialogueSessionAtom,
  gradeCardAtom,
  sessionIndexAtom,
  sessionOwnerAtom,
  sessionResultsAtom,
  startSessionAtom,
} from '../../state/study';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { Select } from '../../ui/Field';
import { Notice } from '../../ui/Notice';
import { PageHeader } from '../../ui/PageHeader';
import { DialoguePrompt, dialoguePartsFor } from './DialoguePrompt';
import { SessionSummary } from './SessionSummary';
import { StudyStart } from './StudyStart';

const DeckPicker = styled(Select)`
  width: auto;
  min-width: 180px;
`;

const Progress = styled.p`
  max-width: 820px;
  margin: 0 auto 12px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  letter-spacing: .08em;
  text-align: right;
`;

export function DialogueView() {
  const decks = useAtomValue(decksAtom);
  const currentDeckId = useAtomValue(currentDeckIdAtom);
  const setCurrentDeck = useSetAtom(currentDeckIdAtom);
  const setView = useSetAtom(viewAtom);
  const session = useAtomValue(dialogueSessionAtom);
  const owner = useAtomValue(sessionOwnerAtom);
  const index = useAtomValue(sessionIndexAtom);
  const results = useAtomValue(sessionResultsAtom);
  const startSession = useSetAtom(startSessionAtom);
  const gradeCard = useSetAtom(gradeCardAtom);
  const [error, setError] = useState<string | null>(null);

  const deck = decks.find((item) => item.id === currentDeckId) ?? decks[0] ?? null;

  useEffect(() => {
    if (deck && currentDeckId !== deck.id) setCurrentDeck(deck.id);
  }, [currentDeckId, deck, setCurrentDeck]);

  if (!deck) {
    return (
      <>
        <PageHeader eyebrow="học" title="Hội thoại" />
        <EmptyState
          title="Chưa có bộ thẻ."
          description="Tạo bộ thẻ và ghi chú trước khi học."
          action={<Button onClick={() => setView('decks')}>Bộ thẻ</Button>}
        />
      </>
    );
  }

  const cards = session.filter((card) => dialoguePartsFor(card) !== null);
  const current: StudyCard | undefined = cards[index];
  const started = owner === 'dialogue';

  async function handleGrade(rating: Grade, elapsedMs: number): Promise<boolean> {
    if (!current) return false;
    setError(null);
    const result: Result<unknown> = await gradeCard({
      cardId: current.card.id,
      rating,
      elapsedMs,
      mode: 'dialogue',
    });
    if (!result.ok) {
      setError(result.error.message);
      return false;
    }
    return true;
  }

  function handleRestart() {
    setError(null);
    startSession('dialogue');
  }

  return (
    <>
      <PageHeader
        eyebrow="học"
        title="Hội thoại"
        meta={`${deck.name} · ${deck.stats.newCount} mới · ${deck.stats.dueCount} đến hạn`}
        actions={
          <DeckPicker
            aria-label="Chọn bộ thẻ"
            value={deck.id}
            onChange={(event) => setCurrentDeck(Number(event.target.value))}
          >
            {decks.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </DeckPicker>
        }
      />

      {started && current ? (
        <Progress aria-label="Tiến độ">{index + 1} / {cards.length}</Progress>
      ) : null}

      {error ? (
        <Notice role="alert" tone="shu" title="Không chấm được thẻ.">
          {error}
        </Notice>
      ) : null}

      {session.length === 0 ? (
        <EmptyState
          title="Hết thẻ hôm nay."
          description="Mọi thẻ trong bộ đã được lên lịch cho ngày mai hoặc muộn hơn."
        />
      ) : cards.length === 0 ? (
        <EmptyState
          title="Chưa có đoạn hội thoại hợp lệ."
          description="Thêm đoạn hội thoại ít nhất 2 lượt cho ghi chú trong bộ thẻ này."
        />
      ) : !started ? (
        <StudyStart
          title={deck.name}
          meta={`${cards.length} thẻ sẵn sàng`}
          onStart={() => startSession('dialogue')}
        />
      ) : !current ? (
        <SessionSummary
          correct={results.correct}
          total={cards.length}
          again={results.again}
          hard={results.hard}
          onRestart={handleRestart}
          onBack={() => setView('decks')}
        />
      ) : (
        <DialoguePrompt
          key={current.card.id}
          card={current}
          onGrade={handleGrade}
        />
      )}
    </>
  );
}
