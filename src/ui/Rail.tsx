import styled from 'styled-components';
import type { LibraryTotals } from '../db/types';
import type { View } from '../state/ui';
import { Icon } from './icons';
import { isNavActive, navItems } from './navItems';

const Aside = styled.aside`
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 26px 16px 22px;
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
  padding: 0 8px 28px;
`;

const Hanko = styled.span`
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1.5px solid ${({ theme }) => theme.color.sealLine};
  border-radius: 3px;
  color: ${({ theme }) => theme.color.seal};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 21px;
  line-height: 1;
  transform: rotate(-4deg);
`;

const Wordmark = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;

  strong {
    color: ${({ theme }) => theme.color.ink};
    font-family: ${({ theme }) => theme.font.serif};
    font-size: 21px;
    font-weight: 600;
    line-height: 1;
  }

  span {
    color: ${({ theme }) => theme.color.muted};
    font-family: ${({ theme }) => theme.font.sans};
    font-size: 9px;
    letter-spacing: .14em;
  }
`;

const Nav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const NavButton = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 42px;
  padding: 0 10px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ $active, theme }) => ($active ? theme.color.clayBg : 'transparent')};
  box-shadow: ${({ $active, theme }) => ($active ? `inset 2px 0 0 ${theme.color.clay}` : 'none')};
  color: ${({ $active, theme }) => ($active ? theme.color.ink : theme.color.ink2)};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 13px;
  font-weight: ${({ $active }) => ($active ? 500 : 400)};
  text-align: left;
  transition:
    background ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    color ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease};

  svg {
    color: ${({ $active, theme }) => ($active ? theme.color.clay : theme.color.muted)};
  }

  &:hover {
    background: ${({ theme }) => theme.color.panel2};
    color: ${({ theme }) => theme.color.ink};
  }
`;

const Count = styled.span`
  margin-left: auto;
  color: ${({ theme }) => theme.color.clay};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
`;

const Foot = styled.footer`
  margin-top: auto;
  padding: 20px 10px 0;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 13px;
  font-style: italic;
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
          const active = isNavActive(item, view);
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
              {item.view === 'today' && totals.dueCount > 0 ? (
                <Count aria-hidden="true">{totals.dueCount}</Count>
              ) : null}
            </NavButton>
          );
        })}
      </Nav>

      <Foot aria-hidden="true">mỗi ngày một chút.</Foot>
    </Aside>
  );
}
