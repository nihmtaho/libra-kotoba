import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { Button } from './Button';
import type { IconName } from './icons';
import { Icon } from './icons';

export interface MenuItem {
  label: string;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}

export interface MenuProps {
  items: MenuItem[];
  label?: string;
  icon?: IconName;
  ariaLabel?: string;
  align?: 'left' | 'right';
}

const Wrap = styled.div`
  position: relative;
  display: inline-flex;
`;

const List = styled.div<{ $align: 'left' | 'right' }>`
  position: absolute;
  top: calc(100% + 6px);
  ${({ $align }) => ($align === 'left' ? 'left: 0;' : 'right: 0;')}
  z-index: 40;
  min-width: 200px;
  padding: 4px;
  border: 1px solid ${({ theme }) => theme.color.line2};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.panel};
  box-shadow: ${({ theme }) => theme.shadow.card};
`;

const Item = styled.button<{ $danger: boolean }>`
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.sm};
  background: transparent;
  color: ${({ $danger, theme }) => ($danger ? theme.color.shu : theme.color.ink2)};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 12px;
  text-align: left;

  &:hover {
    background: ${({ $danger, theme }) => ($danger ? theme.color.shuBg : theme.color.panel2)};
    color: ${({ $danger, theme }) => ($danger ? theme.color.shu : theme.color.ink)};
  }

  &:disabled {
    opacity: .42;
    cursor: not-allowed;
    background: transparent;
  }
`;

const IconTrigger = styled.button`
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: ${({ theme }) => theme.color.ink2};

  &:hover {
    border-color: ${({ theme }) => theme.color.line2};
    background: ${({ theme }) => theme.color.panel2};
    color: ${({ theme }) => theme.color.ink};
  }
`;

export function Menu({
  items,
  label,
  icon,
  ariaLabel,
  align = 'right',
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      wrapRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    }

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    listRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function choose(item: MenuItem) {
    setOpen(false);
    item.onSelect();
    wrapRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }

  return (
    <Wrap ref={wrapRef}>
      {icon ? (
        <IconTrigger
          type="button"
          aria-label={ariaLabel}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={icon} size={19} />
        </IconTrigger>
      ) : (
        <Button
          variant="secondary"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {label}
          <Icon name="chevron" size={14} />
        </Button>
      )}
      {open ? (
        <List ref={listRef} role="menu" $align={align}>
          {items.map((item) => (
            <Item
              key={item.label}
              type="button"
              role="menuitem"
              $danger={item.tone === 'danger'}
              disabled={item.disabled}
              onClick={() => choose(item)}
            >
              {item.label}
            </Item>
          ))}
        </List>
      ) : null}
    </Wrap>
  );
}
