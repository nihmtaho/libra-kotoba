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
  font-size: 30px;
  font-weight: 600;
`;

const Score = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.mint};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 22px;
  font-variant-numeric: tabular-nums;
`;

const Detail = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 11px;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 8px;
`;

export interface SessionSummaryProps {
  correct: number;
  total: number;
  again: number;
  hard?: number;
  onRestart: () => void;
  onBack: () => void;
}

export function SessionSummary({
  correct,
  total,
  again,
  hard = 0,
  onRestart,
  onBack,
}: SessionSummaryProps) {
  return (
    <Root aria-labelledby="session-summary-title">
      <Title id="session-summary-title">Xong phiên học.</Title>
      <Score>Đúng {correct} / {total}</Score>
      <Detail>{again} lần chấm Lại</Detail>
      {hard > 0 ? <Detail>{hard} thẻ mức Khó</Detail> : null}
      <Actions>
        <Button onClick={onRestart}>Học tiếp</Button>
        <Button variant="secondary" onClick={onBack}>Về Bộ thẻ</Button>
      </Actions>
    </Root>
  );
}
