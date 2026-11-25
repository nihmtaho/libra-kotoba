import styled from 'styled-components';
import { repositoryLabel } from '../db';
import type { LibraryTotals } from '../db/types';

const Bar = styled.footer`
  position: sticky;
  bottom: 0;
  z-index: 25;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: ${({ theme }) => theme.layout.statusBar};
  margin-top: 32px;
  padding: 0 2px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  background: linear-gradient(to top, ${({ theme }) => theme.color.bg} 72%, transparent);
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .08em;

  @media (max-width: 900px) {
    display: none;
  }
`;

export function StatusBar({ totals }: { totals: LibraryTotals }) {
  return (
    <Bar>
      <span>
        {totals.deckCount} bộ thẻ · {totals.totalNotes} ghi chú · {totals.dueCount} đến hạn
      </span>
      <span>{repositoryLabel} · v0.1.0</span>
    </Bar>
  );
}
