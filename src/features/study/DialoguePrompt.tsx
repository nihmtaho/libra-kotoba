import { useEffect, useRef, useState } from 'react';
import { Rating } from 'ts-fsrs';
import styled from 'styled-components';
import type { StudyCard } from '../../db/types';
import { parseDialogue } from '../../lib/dialogue';
import type { DialogueParts } from '../../lib/dialogue';
import type { Grade } from '../../lib/srs';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Field';

const Root = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 820px;
  margin: 0 auto;
`;

const Context = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Turn = styled.li`
  padding-left: 12px;
  border-left: 2px solid ${({ theme }) => theme.color.line2};
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: clamp(17px, 2.6vw, 22px);
  line-height: 1.5;
`;

const Answer = styled.p`
  margin: 0;
  padding: 12px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card};
  background: ${({ theme }) => theme.color.panel};
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: clamp(17px, 2.6vw, 22px);
  line-height: 1.5;
`;

const Translation = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 14px;
`;

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

function text(card: StudyCard, key: string): string {
  const value = card.fields[key];
  return typeof value === 'string' ? value : '';
}

export function dialoguePartsFor(card: StudyCard): DialogueParts | null {
  return parseDialogue(text(card, 'dialogue'));
}

export interface DialoguePromptProps {
  card: StudyCard;
  onGrade: (rating: Grade, elapsedMs: number) => Promise<boolean>;
}

export function DialoguePrompt({ card, onGrade }: DialoguePromptProps) {
  const parts = dialoguePartsFor(card);
  const [value, setValue] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const startedAt = useRef(0);
  const submitted = useRef(false);

  useEffect(() => {
    startedAt.current = Date.now();
    inputRef.current?.focus();
  }, []);

  if (!parts) return null;

  async function submit(rating: Grade) {
    if (submitted.current) return;
    submitted.current = true;
    setBusy(true);
    const ok = await onGrade(rating, Date.now() - startedAt.current);
    if (!ok) {
      submitted.current = false;
      setBusy(false);
    }
  }

  const translation = text(card, 'exampleVi') || text(card, 'meaning');

  return (
    <Root>
      <Context aria-label="Các lượt trước">
        {parts.context.map((line, index) => (
          <Turn key={index}>{line}</Turn>
        ))}
      </Context>
      {translation ? <Translation aria-label="Bản dịch">{translation}</Translation> : null}

      <Input
        ref={inputRef}
        aria-label="Câu trả lời của bạn"
        autoComplete="off"
        spellCheck={false}
        placeholder="Gõ lượt thoại còn thiếu…"
        value={value}
        disabled={revealed || busy}
        onChange={(event) => setValue(event.target.value)}
      />

      {revealed ? (
        <Answer aria-label="Lượt cuối">{parts.answer}</Answer>
      ) : (
        <Row>
          <Button onClick={() => setRevealed(true)}>Hiện lượt cuối</Button>
        </Row>
      )}

      {revealed ? (
        <Row>
          <Button disabled={busy} onClick={() => void submit(Rating.Good)}>Đúng</Button>
          <Button variant="secondary" disabled={busy} onClick={() => void submit(Rating.Again)}>
            Cần ôn
          </Button>
        </Row>
      ) : null}
    </Root>
  );
}
