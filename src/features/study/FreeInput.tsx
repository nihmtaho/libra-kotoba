import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import styled from 'styled-components';
import { Rating } from 'ts-fsrs';
import type { StudyCard } from '../../db/types';
import type { Grade } from '../../lib/srs';
import { checkTyping, typingRating } from '../../lib/typing';
import type { TypingAnswer } from '../../lib/typing';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Field';

const Root = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 820px;
  margin: 0 auto;
`;

const Row = styled.div`
  display: flex;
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

export interface FreeInputProps {
  card: StudyCard;
  answer: TypingAnswer;
  onGrade: (rating: Grade, elapsedMs: number) => Promise<boolean>;
}

export function FreeInput({ card, answer, onGrade }: FreeInputProps) {
  const [value, setValue] = useState('');
  const [showingAnswer, setShowingAnswer] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const startedAt = useRef(0);
  const submitted = useRef(false);

  const correct = checkTyping(value, answer, null, card.language, 'free');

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

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (showingAnswer || submitted.current || !value.trim()) return;
    if (correct) {
      void submit(typingRating(true, false));
    } else {
      setShowingAnswer(true);
    }
  }

  const answerText = answer.expression === answer.reading
    ? answer.expression
    : `${answer.expression} (${answer.reading})`;

  return (
    <Root>
      <Row>
        <Input
          ref={inputRef}
          aria-label="Gõ cả biểu thức"
          autoComplete="off"
          spellCheck={false}
          placeholder={card.language === 'ja' ? 'Gõ kana hoặc kanji…' : 'Gõ cụm từ…'}
          value={value}
          disabled={showingAnswer || busy}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      </Row>

      {showingAnswer ? (
        <Reveal role="status">
          <Answer>Đáp án: {answerText}</Answer>
          <Button onClick={() => void submit(Rating.Again)}>Tiếp tục</Button>
        </Reveal>
      ) : null}
    </Root>
  );
}
