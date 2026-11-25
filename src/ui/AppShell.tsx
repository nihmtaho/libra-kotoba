import styled from 'styled-components';
import type { ReactNode } from 'react';
import type { LibraryTotals } from '../db/types';
import type { View } from '../state/ui';
import { Dock } from './Dock';
import { MobileBar } from './MobileBar';
import { Rail } from './Rail';
import { StatusBar } from './StatusBar';

const SkipLink = styled.a`
  position: absolute;
  top: -48px;
  left: 12px;
  z-index: 1000;
  padding: 8px 12px;
  border-radius: ${({ theme }) => theme.radius.button};
  background: ${({ theme }) => theme.color.clay};
  color: #180d08;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;

  &:focus {
    top: 12px;
  }
`;

const Shell = styled.div`
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: ${({ theme }) => theme.layout.rail} minmax(0, 1fr);
  min-height: 100vh;

  @media (max-width: 1240px) {
    grid-template-columns: ${({ theme }) => theme.layout.railNarrow} minmax(0, 1fr);
  }

  @media (max-width: 900px) {
    display: block;
  }
`;

const Main = styled.main`
  width: 100%;
  max-width: ${({ theme }) => theme.layout.mainMax};
  min-width: 0;
  margin: 0 auto;
  padding: 30px 44px 56px;

  @media (max-width: 1240px) {
    padding: 30px 32px 56px;
  }

  @media (max-width: 900px) {
    padding: 16px 16px 96px;
  }
`;

export interface AppShellProps {
  view: View;
  onNavigate: (view: View) => void;
  totals: LibraryTotals;
  children: ReactNode;
}

export function AppShell({ view, onNavigate, totals, children }: AppShellProps) {
  return (
    <Shell>
      <SkipLink href="#main">Bỏ qua điều hướng</SkipLink>
      <Rail view={view} onNavigate={onNavigate} totals={totals} />
      <MobileBar />
      <Main id="main" tabIndex={-1}>
        {children}
        <StatusBar totals={totals} />
      </Main>
      <Dock view={view} onNavigate={onNavigate} />
    </Shell>
  );
}
