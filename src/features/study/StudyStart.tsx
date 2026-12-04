import styled from 'styled-components';
import { Button } from '../../ui/Button';

const Root = styled.section`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  max-width: 560px;
  margin: 0 auto;
  padding: 46px 24px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.panel};
  text-align: center;
`;

const Title = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 28px;
  font-weight: 600;
`;

const Meta = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 11px;
`;

export interface StudyStartProps {
  title: string;
  meta: string;
  onStart: () => void;
  startLabel?: string;
}

export function StudyStart({
  title,
  meta,
  onStart,
  startLabel = 'Bắt đầu học',
}: StudyStartProps) {
  return (
    <Root>
      <Title>{title}</Title>
      <Meta>{meta}</Meta>
      <Button onClick={onStart}>{startLabel}</Button>
    </Root>
  );
}
