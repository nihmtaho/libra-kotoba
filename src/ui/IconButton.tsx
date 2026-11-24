import styled from 'styled-components';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

const Root = styled.button`
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: ${({ theme }) => theme.color.muted};
  transition:
    background ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    border-color ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    color ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease};

  &:hover {
    border-color: ${({ theme }) => theme.color.line2};
    background: ${({ theme }) => theme.color.panel2};
    color: ${({ theme }) => theme.color.ink};
  }

  @media (max-width: 900px) {
    width: 44px;
    height: 44px;
  }
`;

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

export function IconButton({ label, children, type = 'button', ...rest }: IconButtonProps) {
  return (
    <Root type={type} aria-label={label} {...rest}>
      {children}
    </Root>
  );
}
