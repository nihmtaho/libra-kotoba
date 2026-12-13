import { useEffect, useMemo } from 'react';
import styled from 'styled-components';
import { Rating } from 'ts-fsrs';
import type { StudyCard } from '../../db/types';
import type { Grade } from '../../lib/srs';
import { previewGrades } from '../../lib/srs';
import { Button } from '../../ui/Button';

const Root = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  max-width: 820px;
  margin: 18px auto 0;

  @media (max-width: 560px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const Label = styled.span`
  display: block;
  font-size: 12px;
  font-weight: 600;
`;

const Interval = styled.span`
  display: block;
  margin-top: 2px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  font-weight: 500;
  letter-spacing: .04em;
  opacity: .75;
`;

const GRADES: { rating: Grade; label: string }[] = [
  { rating: Rating.Again, label: 'Lại' },
  { rating: Rating.Hard, label: 'Khó' },
  { rating: Rating.Good, label: 'Được' },
  { rating: Rating.Easy, label: 'Dễ' },
];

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

export interface GradeBarProps {
  card: StudyCard;
  now: number;
  retention: number;
  onGrade: (rating: Grade, elapsedMs: number) => void;
}

export function GradeBar({ card, now, retention, onGrade }: GradeBarProps) {
  const previews = useMemo(
    () => previewGrades(card.card, now, retention),
    [card, now, retention],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (isTypingTarget(event.target)) return;
      const index = ['1', '2', '3', '4'].indexOf(event.key);
      if (index < 0) return;
      event.preventDefault();
      onGrade(GRADES[index].rating, Date.now() - now);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [now, onGrade]);

  return (
    <Root data-study-key>
      {GRADES.map(({ rating, label }) => {
        const preview = previews.find((item) => item.rating === rating);
        return (
          <Button
            key={rating}
            variant={rating === Rating.Good ? 'primary' : 'secondary'}
            onClick={() => onGrade(rating, Date.now() - now)}
          >
            <span>
              <Label>{label}</Label>
              <Interval>{preview?.label ?? ''}</Interval>
            </span>
          </Button>
        );
      })}
    </Root>
  );
}
