import { useEffect, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { NoteFields, Result, StudyCard } from '../../db/types';
import { buildChoices, parseCloze } from '../../lib/cloze';
import type { Grade } from '../../lib/srs';
import { decksAtom } from '../../state/decks';
import { notesAtom } from '../../state/notes';
import {
  clozeModeAtom,
  clozeSessionAtom,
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
import { ClozePrompt, clozePartsFor } from './ClozePrompt';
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

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  max-width: 820px;
  margin: 0 auto 16px;
`;

const Modes = styled.div`
  display: flex;
  gap: 8px;
`;

const ChoiceHint = styled.p`
  max-width: 820px;
  margin: 0 auto 16px;
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
  text-align: center;
`;

function clozeAnswer(fields: NoteFields): string | null {
  const value = fields.cloze;
  if (typeof value !== 'string') return null;
  return parseCloze(value)?.answer ?? null;
}

export function ClozeView() {
  const decks = useAtomValue(decksAtom);
  const currentDeckId = useAtomValue(currentDeckIdAtom);
  const setCurrentDeck = useSetAtom(currentDeckIdAtom);
  const setView = useSetAtom(viewAtom);
  const session = useAtomValue(clozeSessionAtom);
  const notes = useAtomValue(notesAtom);
  const owner = useAtomValue(sessionOwnerAtom);
  const index = useAtomValue(sessionIndexAtom);
  const results = useAtomValue(sessionResultsAtom);
  const mode = useAtomValue(clozeModeAtom);
  const setMode = useSetAtom(clozeModeAtom);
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
        <PageHeader eyebrow="học" title="Cloze" />
        <EmptyState
          title="Chưa có bộ thẻ."
          description="Tạo bộ thẻ và ghi chú trước khi học."
          action={<Button onClick={() => setView('decks')}>Bộ thẻ</Button>}
        />
      </>
    );
  }

  const cards = session.filter((card) => clozePartsFor(card) !== null);
  const current: StudyCard | undefined = cards[index];
  const started = owner === 'cloze';
  const currentParts = current ? clozePartsFor(current) : null;
  const choicePool = notes
    .filter((note) => note.id !== current?.noteId)
    .map((note) => clozeAnswer(note.fields))
    .filter((answer): answer is string => answer !== null);
  const choices = current && currentParts
    ? buildChoices(currentParts.answer, choicePool, current.card.id, current.language)
    : null;

  async function handleGrade(rating: Grade, elapsedMs: number): Promise<boolean> {
    if (!current) return false;
    setError(null);
    const result: Result<unknown> = await gradeCard({
      cardId: current.card.id,
      rating,
      elapsedMs,
      mode: 'cloze',
    });
    if (!result.ok) {
      setError(result.error.message);
      return false;
    }
    return true;
  }

  function handleRestart() {
    setError(null);
    startSession('cloze');
  }

  return (
    <>
      <PageHeader
        eyebrow="học"
        title="Cloze"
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

      <Toolbar>
        <Modes role="group" aria-label="Chế độ cloze">
          <Button
            variant={mode === 'type' ? 'primary' : 'secondary'}
            aria-pressed={mode === 'type'}
            onClick={() => setMode('type')}
          >
            Tự gõ
          </Button>
          <Button
            variant={mode === 'choice' ? 'primary' : 'secondary'}
            aria-pressed={mode === 'choice'}
            disabled={choices === null}
            onClick={() => setMode('choice')}
          >
            Trắc nghiệm
          </Button>
        </Modes>
        {started && current ? (
          <Progress aria-label="Tiến độ">{index + 1} / {cards.length}</Progress>
        ) : null}
      </Toolbar>

      {started && current && choices === null ? (
        <ChoiceHint>Cần ít nhất 3 ghi chú cloze khác trong bộ thẻ.</ChoiceHint>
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
          title="Chưa có câu cloze hợp lệ."
          description="Thêm câu cloze dạng {{c1::...}} cho ghi chú trong bộ thẻ này."
        />
      ) : !started ? (
        <StudyStart
          title={deck.name}
          meta={`${cards.length} thẻ sẵn sàng`}
          onStart={() => startSession('cloze')}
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
        <ClozePrompt
          key={`${current.card.id}-${mode}`}
          card={current}
          mode={mode}
          choices={choices}
          onGrade={handleGrade}
        />
      )}
    </>
  );
}
