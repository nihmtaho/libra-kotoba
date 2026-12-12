import styled from 'styled-components';
import type { ReactNode } from 'react';
import type { View } from '../../state/ui';

const Root = styled.header`
  margin-bottom: 28px;
  padding-bottom: 18px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
`;

const HiddenTitle = styled.h1`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
`;

const Eyebrow = styled.p`
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 14px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;
  line-height: 1;

  &::before {
    content: '';
    width: 18px;
    height: 1px;
    background: ${({ theme }) => theme.color.clay};
  }
`;

const Top = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;

  @media (max-width: 720px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
  }
`;

const Tabs = styled.nav`
  display: flex;
  align-items: baseline;
  gap: 30px;
  min-width: 0;

  @media (max-width: 560px) {
    gap: 20px;
  }
`;

const Tab = styled.button<{ $active: boolean }>`
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  padding: 0 0 7px;
  border: 0;
  border-bottom: 2px solid ${({ $active, theme }) => ($active ? theme.color.clay : 'transparent')};
  background: transparent;
  color: ${({ $active, theme }) => ($active ? theme.color.ink : theme.color.muted)};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: clamp(30px, 4vw, 44px);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -.025em;
  white-space: nowrap;

  &:hover {
    color: ${({ theme }) => theme.color.ink};
  }
`;

const Count = styled.span<{ $active: boolean }>`
  color: ${({ $active, theme }) => ($active ? theme.color.clay : theme.color.faint)};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;

  @media (max-width: 720px) {
    justify-content: flex-start;
  }
`;

const Meta = styled.p`
  margin: 12px 0 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 12px;
`;

export interface LibraryHeaderProps {
  current: Extract<View, 'decks' | 'notes'>;
  onNavigate: (view: View) => void;
  meta: string;
  counts?: { decks?: number; notes?: number };
  actions?: ReactNode;
}

export function LibraryHeader({
  current,
  onNavigate,
  meta,
  counts,
  actions,
}: LibraryHeaderProps) {
  return (
    <Root>
      <HiddenTitle>{current === 'decks' ? 'Bộ thẻ' : 'Ghi chú'}</HiddenTitle>
      <Eyebrow>thư viện</Eyebrow>
      <Top>
        <Tabs aria-label="Thư viện">
          <Tab
            type="button"
            $active={current === 'decks'}
            aria-current={current === 'decks' ? 'page' : undefined}
            aria-label="Bộ thẻ"
            onClick={() => onNavigate('decks')}
          >
            Bộ thẻ
            {counts?.decks !== undefined ? (
              <Count $active={current === 'decks'} aria-hidden="true">{counts.decks}</Count>
            ) : null}
          </Tab>
          <Tab
            type="button"
            $active={current === 'notes'}
            aria-current={current === 'notes' ? 'page' : undefined}
            aria-label="Ghi chú"
            onClick={() => onNavigate('notes')}
          >
            Ghi chú
            {counts?.notes !== undefined ? (
              <Count $active={current === 'notes'} aria-hidden="true">{counts.notes}</Count>
            ) : null}
          </Tab>
        </Tabs>
        {actions ? <Actions>{actions}</Actions> : null}
      </Top>
      <Meta>{meta}</Meta>
    </Root>
  );
}
