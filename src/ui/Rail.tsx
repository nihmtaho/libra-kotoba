import styled from 'styled-components';
import { repositoryLabel } from '../db';
import type { LibraryTotals } from '../db/types';
import type { View } from '../state/ui';
import { Icon } from './icons';
import { navItems } from './navItems';
import { Pill } from './Pill';

const Aside = styled.aside`
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 26px;
  height: 100vh;
  padding: 24px 18px 18px;
  border-right: 1px solid ${({ theme }) => theme.color.line};
  overflow-y: auto;

  @media (max-width: 900px) {
    display: none;
  }
`;

const Brand = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px;
`;

const Hanko = styled.span`
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1.5px solid ${({ theme }) => theme.color.clay};
  border-radius: ${({ theme }) => theme.radius.card};
  color: ${({ theme }) => theme.color.clay};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 20px;
  line-height: 1;
  transform: rotate(-4deg);
`;

const Wordmark = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    color: ${({ theme }) => theme.color.ink};
    font-family: ${({ theme }) => theme.font.serif};
    font-size: 18px;
    font-weight: 600;
    line-height: 1;
  }

  span {
    color: ${({ theme }) => theme.color.muted};
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 9px;
    letter-spacing: .19em;
    text-transform: uppercase;
  }
`;

const Nav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: 3px;
`;

const NavButton = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 38px;
  padding: 0 10px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ $active, theme }) => ($active ? theme.color.clayBg : 'transparent')};
  box-shadow: ${({ $active, theme }) => ($active ? `inset 2px 0 0 ${theme.color.clay}` : 'none')};
  color: ${({ $active, theme }) => ($active ? theme.color.ink : theme.color.ink2)};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 12px;
  text-align: left;
  transition:
    background ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    color ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease};

  &:hover {
    background: ${({ theme }) => theme.color.panel2};
    color: ${({ theme }) => theme.color.ink};
  }
`;

const Count = styled.span`
  margin-left: auto;
  color: ${({ theme }) => theme.color.clay};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
`;

const Foot = styled.footer`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: auto;
  padding: 0 8px;
`;

const FootRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const Version = styled.span`
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .08em;
`;

export interface RailProps {
  view: View;
  onNavigate: (view: View) => void;
  totals: LibraryTotals;
}

export function Rail({ view, onNavigate, totals }: RailProps) {
  return (
    <Aside>
      <Brand>
        <Hanko aria-hidden="true">言</Hanko>
        <Wordmark>
          <strong>Kotoba</strong>
          <span>deck studio</span>
        </Wordmark>
      </Brand>

      <Nav aria-label="Điều hướng chính">
        {navItems.map((item) => {
          const active = item.view === view;
          return (
            <NavButton
              key={item.view}
              type="button"
              $active={active}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(item.view)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.view === 'decks' && totals.dueCount > 0 ? <Count>{totals.dueCount}</Count> : null}
            </NavButton>
          );
        })}
      </Nav>

      <Foot>
        <Pill tone="mint" title="Dữ liệu cục bộ trong OPFS">
          {repositoryLabel}
        </Pill>
        <FootRow>
          <Version>v0.1.0</Version>
          <Version>local-first</Version>
        </FootRow>
      </Foot>
    </Aside>
  );
}
