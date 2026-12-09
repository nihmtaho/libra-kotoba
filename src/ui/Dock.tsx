import styled from 'styled-components';
import type { View } from '../state/ui';
import { Icon } from './icons';
import { navItems } from './navItems';

const Nav = styled.nav`
  display: none;

  @media (max-width: 900px) {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 60;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
    border-top: 1px solid ${({ theme }) => theme.color.line};
    background: rgba(10, 11, 10, .93);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
  }
`;

const Item = styled.button<{ $active: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 52px;
  padding: 4px 2px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: ${({ $active, theme }) => ($active ? theme.color.clay : theme.color.muted)};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 8px;
  letter-spacing: .06em;
  text-transform: lowercase;

  &:hover {
    color: ${({ theme }) => theme.color.ink};
    background: ${({ theme }) => theme.color.panel2};
  }
`;

export interface DockProps {
  view: View;
  onNavigate: (view: View) => void;
}

export function Dock({ view, onNavigate }: DockProps) {
  return (
    <Nav aria-label="Điều hướng di động">
      {navItems.map((item) => {
        const active = item.view === view;
        return (
          <Item
            key={item.view}
            type="button"
            $active={active}
            aria-current={active ? 'page' : undefined}
            onClick={() => onNavigate(item.view)}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.shortLabel}</span>
          </Item>
        );
      })}
    </Nav>
  );
}
