import { useEffect, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { Result, StudyCard } from '../../db/types';
import type { Grade } from '../../lib/srs';
import { decksAtom } from '../../state/decks';
import {
  gradeCardAtom,
  sessionAtom,
  sessionDirectionAtom,
  sessionIndexAtom,
  sessionPhaseAtom,
  sessionOwnerAtom,
  sessionResultsAtom,
  sessionReviewNowAtom,
  startSessionAtom,
  toggleDirectionAtom,
} from '../../state/study';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { Select } from '../../ui/Field';
import { Notice } from '../../ui/Notice';
import { PageHeader } from '../../ui/PageHeader';
import { Flashcard } from './Flashcard';
import { GradeBar } from './GradeBar';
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

export function FlashcardsView() {
  const decks = useAtomValue(decksAtom);
  const currentDeckId = useAtomValue(currentDeckIdAtom);
  const setCurrentDeck = useSetAtom(currentDeckIdAtom);
  const setView = useSetAtom(viewAtom);
  const session = useAtomValue(sessionAtom);
  const owner = useAtomValue(sessionOwnerAtom);
  const index = useAtomValue(sessionIndexAtom);
  const phase = useAtomValue(sessionPhaseAtom);
  const direction = useAtomValue(sessionDirectionAtom);
  const results = useAtomValue(sessionResultsAtom);
  const reviewNow = useAtomValue(sessionReviewNowAtom);
  const startSession = useSetAtom(startSessionAtom);
  const toggleDirection = useSetAtom(toggleDirectionAtom);
  const gradeCard = useSetAtom(gradeCardAtom);
  const setPhase = useSetAtom(sessionPhaseAtom);
  const setReviewNow = useSetAtom(sessionReviewNowAtom);
  const [error, setError] = useState<string | null>(null);

  const deck = decks.find((item) => item.id === currentDeckId) ?? decks[0] ?? null;

  useEffect(() => {
    if (deck && currentDeckId !== deck.id) setCurrentDeck(deck.id);
  }, [currentDeckId, deck, setCurrentDeck]);

  if (!deck) {
    return (
      <>
        <PageHeader eyebrow="học" title="Flashcard" />
        <EmptyState
          title="Chưa có bộ thẻ."
          description="Tạo bộ thẻ và ghi chú trước khi học."
          action={<Button onClick={() => setView('decks')}>Bộ thẻ</Button>}
        />
      </>
    );
  }

  const current: StudyCard | undefined = session[index];
  const started = owner === 'flash';

  async function handleGrade(rating: Grade, elapsedMs: number, card: StudyCard) {
    setError(null);
    const result: Result<unknown> = await gradeCard({
      cardId: card.card.id,
      rating,
      elapsedMs,
    });
    if (!result.ok) setError(result.error.message);
  }

  function handleRestart() {
    setError(null);
    startSession('flash');
  }

  return (
    <>
      <PageHeader
        eyebrow="học"
        title="Flashcard"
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
      ) : !started ? (
        <StudyStart
          title={deck.name}
          meta={`${session.length} thẻ sẵn sàng`}
          onStart={() => startSession('flash')}
        />
      ) : !current ? (
        <SessionSummary
          correct={results.correct}
          total={session.length}
          again={results.again}
          hard={results.hard}
          onRestart={handleRestart}
          onBack={() => setView('decks')}
        />
      ) : (
        <>
          <Progress aria-label="Tiến độ">
            {index + 1} / {session.length}
          </Progress>
          <Flashcard
            key={current.card.id}
            card={current}
            phase={phase}
            direction={direction}
            onFlip={() => {
              setReviewNow(Date.now());
              setPhase('show');
            }}
            onToggleDirection={toggleDirection}
          />
          {phase === 'show' ? (
            <GradeBar
              card={current}
              now={reviewNow}
              retention={deck.config.desiredRetention}
              onGrade={(rating, elapsedMs) => {
                void handleGrade(rating, elapsedMs, current);
              }}
            />
          ) : null}
        </>
      )}
    </>
  );
}
