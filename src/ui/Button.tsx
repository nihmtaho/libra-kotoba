import styled, { css } from 'styled-components';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
type Size = 'sm' | 'md';

const variants = {
  primary: css`
    background: ${({ theme }) => theme.color.clay};
    border-color: ${({ theme }) => theme.color.clay};
    color: ${({ theme }) => theme.color.onAccent};

    &:hover {
      background: ${({ theme }) => theme.color.clayHi};
      border-color: ${({ theme }) => theme.color.clayHi};
    }
  `,
  secondary: css`
    background: transparent;
    border-color: ${({ theme }) => theme.color.line2};
    color: ${({ theme }) => theme.color.ink};

    &:hover {
      background: ${({ theme }) => theme.color.clayBg};
      border-color: ${({ theme }) => theme.color.clayLine};
    }
  `,
  danger: css`
    background: ${({ theme }) => theme.color.shu};
    border-color: ${({ theme }) => theme.color.shu};
    color: ${({ theme }) => theme.color.onAccent};

    &:hover {
      filter: brightness(1.06);
    }
  `,
  ghost: css`
    background: transparent;
    border-color: transparent;
    color: ${({ theme }) => theme.color.clayHi};
    padding-left: 0;
    padding-right: 0;
    text-decoration: underline;
    text-underline-offset: 3px;

    &:hover {
      color: ${({ theme }) => theme.color.ink};
    }
  `,
};

const Root = styled.button<{ $variant: Variant; $size: Size }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: ${({ $size }) => ($size === 'sm' ? '32px' : '40px')};
  padding: 0 ${({ $size }) => ($size === 'sm' ? '10px' : '16px')};
  border: 1px solid transparent;
  border-radius: ${({ theme }) => theme.radius.button};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: ${({ $size }) => ($size === 'sm' ? '11px' : '12px')};
  font-weight: 600;
  letter-spacing: .01em;
  transition:
    background ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    border-color ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    color ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    transform ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease};
  ${({ $variant }) => variants[$variant]}

  &:hover {
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0) scale(.99);
  }

  &:disabled {
    opacity: .45;
    cursor: not-allowed;
    transform: none;
  }

  @media (max-width: 900px) {
    min-height: 44px;
  }
`;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({ variant = 'primary', size = 'md', type = 'button', ...rest }: ButtonProps) {
  return <Root type={type} $variant={variant} $size={size} {...rest} />;
}
