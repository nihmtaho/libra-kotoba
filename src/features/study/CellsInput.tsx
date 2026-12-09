import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import styled, { css, keyframes } from 'styled-components';
import { Rating } from 'ts-fsrs';
import type { StudyCard } from '../../db/types';
import type { Grade } from '../../lib/srs';
import {
  buildCells,
  checkTyping,
  matchCells,
  nextHint,
  romajiToKana,
  typingRating,
} from '../../lib/typing';
import type { CellState, TypingAnswer } from '../../lib/typing';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Field';

const shake = keyframes`
  25% { transform: translateX(-3px); }
  75% { transform: translateX(3px); }
`;

const Root = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 820px;
  margin: 0 auto;
`;

const Cells = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  padding: 8px 0;
`;

const Cell = styled.span<{ $state: CellState; $revealed: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 54px;
  padding: 0 8px;
  border: 1px solid ${({ theme, $state }) => (
    $state === 'correct'
      ? theme.color.mint
      : $state === 'wrong'
        ? theme.color.shu
        : $state === 'typing'
          ? theme.color.amber
          : theme.color.line2
  )};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme, $state }) => (
    $state === 'correct'
      ? theme.color.mintBg
      : $state === 'wrong'
        ? theme.color.shuBg
        : 'transparent'
  )};
  color: ${({ theme, $state }) => {
    if ($state === 'correct') return theme.color.mint;
    if ($state === 'wrong') return theme.color.shu;
    return theme.color.ink;
  }};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 26px;
  line-height: 1;
  ${({ $state }) => ($state === 'wrong' ? css`animation: ${shake} 160ms ease 2;` : '')}
  ${({ $revealed }) => ($revealed ? 'border-style: dashed;' : '')}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
`;

const Reveal = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card};
  background: ${({ theme }) => theme.color.panel};
`;

const Answer = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 20px;
`;

export interface CellsInputProps {
  card: StudyCard;
  answer: TypingAnswer;
  onGrade: (rating: Grade, elapsedMs: number) => Promise<boolean>;
}

export function CellsInput({ card, answer, onGrade }: CellsInputProps) {
  const cells = useMemo(
    () => buildCells(answer, card.language, 'cells'),
    [answer, card.language],
  );
  const prefilled = useMemo(
    () => new Set(cells.filter((cell) => !cell.typeable).map((cell) => cell.char)),
    [cells],
  );
  const [buffer, setBuffer] = useState('');
  const [revealed, setRevealed] = useState(0);
  const [showingAnswer, setShowingAnswer] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const startedAt = useRef(0);
  const submitted = useRef(false);

  const kana = card.language === 'ja' ? romajiToKana(buffer) : buffer;
  const states = useMemo(() => matchCells(cells, kana), [cells, kana]);
  const typed = useMemo(
    () => Array.from(kana.normalize('NFKC')).filter((char) => !prefilled.has(char)),
    [kana, prefilled],
  );
  const correct = checkTyping(buffer, answer, null, card.language, 'cells');
  const hintUsed = revealed > 0;
  const hintIndex = nextHint(cells, revealed);

  useEffect(() => {
    startedAt.current = Date.now();
    inputRef.current?.focus();
  }, []);

  const submit = useCallback(async (rating: Grade) => {
    if (submitted.current) return;
    submitted.current = true;
    setBusy(true);
    const ok = await onGrade(rating, Date.now() - startedAt.current);
    if (!ok) {
      submitted.current = false;
      setBusy(false);
    }
  }, [onGrade]);

  useEffect(() => {
    if (!correct || showingAnswer || submitted.current) return;
    void submit(typingRating(true, hintUsed));
  }, [correct, hintUsed, showingAnswer, submit]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    if (showingAnswer || submitted.current || !buffer.trim()) return;
    event.preventDefault();
    if (correct) {
      void submit(typingRating(true, hintUsed));
    } else {
      setShowingAnswer(true);
    }
  }

  function handleHint() {
    if (hintIndex === null) return;
    setRevealed((count) => count + 1);
    inputRef.current?.focus();
  }

  function handleContinue() {
    void submit(Rating.Again);
  }

  function typeableRank(index: number): number {
    let rank = 0;
    for (let cursor = 0; cursor < index; cursor += 1) {
      if (cells[cursor].typeable) rank += 1;
    }
    return rank;
  }

  function display(index: number): string {
    const cell = cells[index];
    if (!cell.typeable || states[index] === 'correct') return cell.char;
    if (typeableRank(index) < revealed) return cell.char;
    return typed[typeableRank(index)] ?? '';
  }

  const answerText = answer.expression === answer.reading
    ? answer.expression
    : `${answer.expression} (${answer.reading})`;

  return (
    <Root>
      <Cells aria-label="Ô ký tự">
        {cells.map((cell, index) => (
          <Cell
            key={index}
            data-testid="typing-cell"
            data-state={states[index]}
            $state={states[index]}
            $revealed={cell.typeable && typeableRank(index) < revealed}
          >
            {display(index)}
          </Cell>
        ))}
      </Cells>

      <Row>
        <Input
          ref={inputRef}
          aria-label={card.language === 'ja' ? 'Gõ romaji' : 'Gõ cụm từ'}
          autoComplete="off"
          spellCheck={false}
          placeholder={card.language === 'ja' ? 'Gõ romaji…' : 'Gõ cụm từ…'}
          value={buffer}
          disabled={showingAnswer || busy}
          onChange={(event) => setBuffer(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button
          variant="secondary"
          onClick={handleHint}
          disabled={showingAnswer || busy || hintIndex === null}
        >
          Gợi ý
        </Button>
      </Row>

      {showingAnswer ? (
        <Reveal role="status">
          <Answer>Đáp án: {answerText}</Answer>
          <Button onClick={handleContinue}>Tiếp tục</Button>
        </Reveal>
      ) : null}
    </Root>
  );
}
