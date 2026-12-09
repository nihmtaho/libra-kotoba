import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import styled from 'styled-components';
import type { StudyCard } from '../../db/types';
import { checkCloze, clozeRating, parseCloze, renderCloze } from '../../lib/cloze';
import type { ClozeParts } from '../../lib/cloze';
import type { Grade } from '../../lib/srs';
import type { ClozeMode } from '../../state/study';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Field';
import { ClozeChoices } from './ClozeChoices';
import { SpeakButton } from './SpeakButton';

const Root = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 820px;
  margin: 0 auto;
`;

const PromptText = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: clamp(22px, 3.2vw, 32px);
  line-height: 1.5;
  text-align: center;
`;

const Translation = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 14px;
  text-align: center;
`;

const Row = styled.div`
  display: flex;
  gap: 10px;
`;

const SpeakRow = styled.div`
  display: flex;
  justify-content: center;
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

function text(card: StudyCard, key: string): string {
  const value = card.fields[key];
  return typeof value === 'string' ? value : '';
}

export function clozePartsFor(card: StudyCard): ClozeParts | null {
  return parseCloze(text(card, 'cloze'));
}

export interface ClozePromptProps {
  card: StudyCard;
  mode: ClozeMode;
  choices: readonly string[] | null;
  onGrade: (rating: Grade, elapsedMs: number) => Promise<boolean>;
}

export function ClozePrompt({ card, mode, choices, onGrade }: ClozePromptProps) {
  const parts = clozePartsFor(card);
  const [value, setValue] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const startedAt = useRef(0);
  const submitted = useRef(false);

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

  if (!parts) return null;

  const reading = text(card, 'reading');
  const correct = checkCloze(value, parts.answer, reading, card.language);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (revealed || submitted.current || !value.trim()) return;
    setRevealed(true);
    if (correct) {
      void submit(clozeRating(true));
    } else {
      setWrong(true);
    }
  }

  function handlePick(choice: string) {
    if (!parts || submitted.current || busy || picked !== null) return;
    setPicked(choice);
    setRevealed(true);
    if (choice === parts.answer) {
      void submit(clozeRating(true));
    } else {
      setWrong(true);
    }
  }

  const translation = text(card, 'exampleVi') || text(card, 'meaning');

  return (
    <Root>
      <PromptText aria-label="Câu cloze">{renderCloze(parts, revealed)}</PromptText>
      {translation ? <Translation aria-label="Bản dịch">{translation}</Translation> : null}

      <SpeakRow>
        <SpeakButton text={renderCloze(parts, true)} language={card.language} />
      </SpeakRow>

      {mode === 'choice' && choices ? (
        <ClozeChoices
          choices={choices}
          answer={parts.answer}
          picked={picked}
          onPick={handlePick}
        />
      ) : (
        <Row>
          <Input
            ref={inputRef}
            aria-label="Gõ đáp án cloze"
            autoComplete="off"
            spellCheck={false}
            placeholder={card.language === 'ja' ? 'Gõ kana hoặc kanji…' : 'Gõ cụm từ…'}
            value={value}
            disabled={revealed || busy}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleKeyDown}
          />
        </Row>
      )}

      {wrong ? (
        <Reveal role="status">
          <Button onClick={() => void submit(clozeRating(false))}>Tiếp tục</Button>
        </Reveal>
      ) : null}
    </Root>
  );
}
