import { useEffect } from 'react';
import styled from 'styled-components';
import type { StudyCard } from '../../db/types';
import type { StudyDirection, StudyPhase } from '../../state/study';
import { Button } from '../../ui/Button';
import { Pill } from '../../ui/Pill';
import { SpeakButton } from './SpeakButton';
import { TemplateText } from './TemplateText';

const Root = styled.section`
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 820px;
  margin: 0 auto;
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const Meta = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
  letter-spacing: .08em;
  text-transform: uppercase;
`;

const Stage = styled.div`
  perspective: 1400px;
`;

const Inner = styled.div<{ $flipped: boolean }>`
  position: relative;
  min-height: 340px;
  transform-style: preserve-3d;
  transform: rotateY(${({ $flipped }) => ($flipped ? '180deg' : '0deg')});
  transition: transform ${({ theme }) => theme.duration.flip} ${({ theme }) => theme.ease};

  @media (max-width: 560px) {
    min-height: 300px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Face = styled.div<{ $back?: boolean }>`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 20px;
  padding: 34px;
  overflow: auto;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.panel};
  backface-visibility: hidden;
  transform: ${({ $back }) => ($back ? 'rotateY(180deg)' : 'none')};

  @media (max-width: 560px) {
    padding: 24px 20px;
  }
`;

const Front = styled(Face)`
  cursor: pointer;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
`;

const Hint = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
`;

function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  if (element.isContentEditable) return true;
  const tag = element.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'BUTTON' || tag === 'A') {
    return !element.closest('[data-study-key]');
  }
  return false;
}

function primaryText(card: StudyCard): string {
  for (const key of ['expression', 'phrase', 'reading', 'ipa']) {
    const value = card.fields[key];
    if (typeof value === 'string' && value !== '') return value;
  }
  return '';
}

function audioId(card: StudyCard): number | undefined {
  const value = card.fields.audio;
  return typeof value === 'string' || value === undefined ? undefined : value.mediaId;
}

export interface FlashcardProps {
  card: StudyCard;
  phase: StudyPhase;
  direction: StudyDirection;
  onFlip: () => void;
  onToggleDirection: () => void;
}

export function Flashcard({
  card,
  phase,
  direction,
  onFlip,
  onToggleDirection,
}: FlashcardProps) {
  const reversed = direction === 'reverse';
  const front = reversed ? card.template.back : card.template.front;
  const back = reversed ? card.template.front : card.template.back;

  useEffect(() => {
    if (phase !== 'ask') return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.repeat || isTypingTarget(event.target)) return;
      event.preventDefault();
      onFlip();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, onFlip]);

  return (
    <Root aria-label="Thẻ đang học">
      <Top>
        <Meta>
          <span>{card.template.name}</span>
          {reversed ? <Pill tone="clay">đảo chiều</Pill> : null}
        </Meta>
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={reversed}
          data-study-key
          onClick={onToggleDirection}
        >
          Đổi chiều
        </Button>
      </Top>

      <Stage>
        <Inner $flipped={phase === 'show'}>
          <Front
            $back={false}
            role={phase === 'ask' ? 'button' : undefined}
            tabIndex={phase === 'ask' ? 0 : undefined}
            aria-label={phase === 'ask' ? 'Lật thẻ' : undefined}
            onClick={phase === 'ask' ? onFlip : undefined}
          >
            {phase === 'ask' ? <TemplateText value={front} fields={card.fields} /> : null}
          </Front>
          <Face $back>
            {phase === 'show' ? (
              <>
                <TemplateText value={back} fields={card.fields} />
                <Actions>
                  <SpeakButton
                    text={primaryText(card)}
                    language={card.language}
                    audioId={audioId(card)}
                  />
                </Actions>
              </>
            ) : null}
          </Face>
        </Inner>
      </Stage>

      <Hint>
        {phase === 'ask'
          ? 'Nhấn Space hoặc bấm thẻ để xem đáp án.'
          : 'Chấm mức độ nhớ của bạn bằng phím 1–4.'}
      </Hint>
    </Root>
  );
}
