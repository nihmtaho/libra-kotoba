import styled from 'styled-components';
import type { View } from '../state/ui';
import { Icon } from './icons';
import { isNavActive, navItems } from './navItems';

const Nav = styled.nav`
  display: none;

  @media (max-width: 900px) {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 60;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    padding: 7px 8px calc(7px + env(safe-area-inset-bottom));
    border-top: 1px solid ${({ theme }) => theme.color.line};
    background: ${({ theme }) => theme.color.glass};
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
  }
`;

const Item = styled.button<{ $active: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 52px;
  padding: 4px 2px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: ${({ $active, theme }) => ($active ? theme.color.clay : theme.color.muted)};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 10px;
  letter-spacing: .01em;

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
        const active = isNavActive(item, view);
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
