import styled from 'styled-components';
import type { LibraryTotals } from '../../db/types';
import { Card } from '../../ui/Card';

const Panel = styled(Card)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 24px;
  padding: 22px 24px;
  overflow: hidden;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
    padding: 20px;
  }
`;

const Eyebrow = styled.p`
  margin: 0 0 8px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .18em;
  text-transform: uppercase;
`;

const Title = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: clamp(28px, 4vw, 38px);
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -.02em;

  span {
    color: ${({ theme }) => theme.color.clay};
  }
`;

const Meta = styled.p`
  margin: 10px 0 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
`;

const Ring = styled.div<{ $p: number }>`
  display: grid;
  place-items: center;
  width: 116px;
  aspect-ratio: 1;
  border-radius: 50%;
  background: conic-gradient(
    ${({ theme }) => theme.color.clay} ${({ $p }) => $p}%,
    ${({ theme }) => theme.color.line} 0
  );
  position: relative;

  &::before {
    content: '';
    position: absolute;
    inset: 8px;
    border-radius: 50%;
    background: ${({ theme }) => theme.color.panel};
  }

  @media (max-width: 560px) {
    width: 92px;
  }
`;

const RingInner = styled.div`
  position: relative;
  display: grid;
  place-items: center;
  gap: 1px;
  text-align: center;

  strong {
    color: ${({ theme }) => theme.color.ink};
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 26px;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  span {
    color: ${({ theme }) => theme.color.muted};
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 8px;
    letter-spacing: .1em;
    text-transform: uppercase;
  }
`;

export function TodayPanel({ totals }: { totals: LibraryTotals }) {
  const progress = totals.totalNotes > 0
    ? Math.round((totals.dueCount / totals.totalNotes) * 100)
    : 0;

  return (
    <Panel>
      <div>
        <Eyebrow>hôm nay</Eyebrow>
        <Title>
          {totals.dueCount} thẻ đang chờ
          <span aria-hidden="true">.</span>
        </Title>
        <Meta>
          {totals.newCount} thẻ mới · {totals.totalNotes} ghi chú · {totals.deckCount} bộ thẻ
        </Meta>
      </div>
      <Ring $p={progress} aria-label={`${totals.dueCount} thẻ đến hạn`}>
        <RingInner>
          <strong>{totals.dueCount}</strong>
          <span>đến hạn</span>
        </RingInner>
      </Ring>
    </Panel>
  );
}
