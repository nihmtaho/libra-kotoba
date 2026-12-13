import { useEffect, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { NoteFields, NoteType, Result, StudyCard } from '../../db/types';
import type { Grade } from '../../lib/srs';
import type { TypingAnswer } from '../../lib/typing';
import { decksAtom } from '../../state/decks';
import { noteTypesAtom } from '../../state/notes';
import {
  gradeCardAtom,
  sessionAtom,
  sessionIndexAtom,
  sessionOwnerAtom,
  sessionResultsAtom,
  startSessionAtom,
  typeModeAtom,
} from '../../state/study';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { Select } from '../../ui/Field';
import { Notice } from '../../ui/Notice';
import { PageHeader } from '../../ui/PageHeader';
import { CellsInput } from './CellsInput';
import { FreeInput } from './FreeInput';
import { SessionSummary } from './SessionSummary';
import { StudyStart } from './StudyStart';

const DeckPicker = styled(Select)`
  width: auto;
  min-width: 180px;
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

const Progress = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  letter-spacing: .08em;
`;

const Prompt = styled.section`
  max-width: 820px;
  margin: 0 auto 20px;
  padding: 28px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.panel};
  text-align: center;

  @media (max-width: 560px) {
    padding: 22px 18px;
  }
`;

const Meaning = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: clamp(24px, 3.4vw, 36px);
  font-weight: 600;
  line-height: 1.2;
`;

const Example = styled.p`
  margin: 12px 0 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 14px;
`;

function text(fields: NoteFields, key: string): string {
  const value = fields[key];
  return typeof value === 'string' ? value : '';
}

function firstTextField(fields: NoteFields): string {
  for (const value of Object.values(fields)) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return '';
}

function answerFor(card: StudyCard, noteTypes: readonly NoteType[]): TypingAnswer {
  // shortcut: StudyCard carries no note type id, so match by template key; upgrade if two models share name and ord.
  const noteType = noteTypes.find((type) => (
    type.language === card.language
    && type.templates.some((template) => template.key === card.template.key)
  ));
  const fields = noteType?.fields ?? [];
  const primary = fields.find((field) => field.role === 'primary')
    ?? fields.find((field) => field.kind === 'text');
  const reading = fields.find((field) => field.role === 'reading');
  const expression = (primary ? text(card.fields, primary.key) : '') || firstTextField(card.fields);
  const readingText = reading ? text(card.fields, reading.key) : '';
  return { expression, reading: readingText || expression };
}

export function TypingView() {
  const decks = useAtomValue(decksAtom);
  const noteTypes = useAtomValue(noteTypesAtom);
  const currentDeckId = useAtomValue(currentDeckIdAtom);
  const setCurrentDeck = useSetAtom(currentDeckIdAtom);
  const setView = useSetAtom(viewAtom);
  const session = useAtomValue(sessionAtom);
  const owner = useAtomValue(sessionOwnerAtom);
  const index = useAtomValue(sessionIndexAtom);
  const results = useAtomValue(sessionResultsAtom);
  const mode = useAtomValue(typeModeAtom);
  const setMode = useSetAtom(typeModeAtom);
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
        <PageHeader eyebrow="học" title="Gõ từ" />
        <EmptyState
          title="Chưa có bộ thẻ."
          description="Tạo bộ thẻ và ghi chú trước khi học."
          action={<Button onClick={() => setView('decks')}>Bộ thẻ</Button>}
        />
      </>
    );
  }

  const current: StudyCard | undefined = session[index];
  const started = owner === 'type';
  const answer = current ? answerFor(current, noteTypes) : null;

  async function handleGrade(rating: Grade, elapsedMs: number): Promise<boolean> {
    if (!current) return false;
    setError(null);
    const result: Result<unknown> = await gradeCard({
      cardId: current.card.id,
      rating,
      elapsedMs,
      mode: mode === 'cells' ? 'type_cells' : 'type_free',
    });
    if (!result.ok) {
      setError(result.error.message);
      return false;
    }
    return true;
  }

  function handleRestart() {
    setError(null);
    startSession('type');
  }

  return (
    <>
      <PageHeader
        eyebrow="học"
        title="Gõ từ"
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
        <Modes role="group" aria-label="Chế độ gõ">
          <Button
            variant={mode === 'cells' ? 'primary' : 'secondary'}
            aria-pressed={mode === 'cells'}
            onClick={() => setMode('cells')}
          >
            Ô ký tự
          </Button>
          <Button
            variant={mode === 'free' ? 'primary' : 'secondary'}
            aria-pressed={mode === 'free'}
            onClick={() => setMode('free')}
          >
            Tự do
          </Button>
        </Modes>
        {started && current ? (
          <Progress aria-label="Tiến độ">{index + 1} / {session.length}</Progress>
        ) : null}
      </Toolbar>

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
          onStart={() => startSession('type')}
        />
      ) : !current || !answer ? (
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
          <Prompt>
            <Meaning>{text(current.fields, 'meaning') || answer.expression}</Meaning>
            {text(current.fields, 'exampleVi') ? (
              <Example>{text(current.fields, 'exampleVi')}</Example>
            ) : null}
          </Prompt>
          {mode === 'cells' ? (
            <CellsInput
              key={`${current.card.id}-cells`}
              card={current}
              answer={answer}
              onGrade={handleGrade}
            />
          ) : (
            <FreeInput
              key={`${current.card.id}-free`}
              card={current}
              answer={answer}
              onGrade={handleGrade}
            />
          )}
        </>
      )}
    </>
  );
}
