import styled, { css } from 'styled-components';
import type { HTMLAttributes } from 'react';

type Tone = 'mint' | 'clay' | 'blue' | 'amber' | 'shu' | 'muted';

const tones = {
  mint: css`
    background: ${({ theme }) => theme.color.mintBg};
    border-color: ${({ theme }) => theme.color.mintLine};
    color: ${({ theme }) => theme.color.mint};
  `,
  clay: css`
    background: ${({ theme }) => theme.color.clayBg};
    border-color: ${({ theme }) => theme.color.clayLine};
    color: ${({ theme }) => theme.color.clayHi};
  `,
  blue: css`
    background: ${({ theme }) => theme.color.blueBg};
    border-color: ${({ theme }) => theme.color.blueLine};
    color: ${({ theme }) => theme.color.blue};
  `,
  amber: css`
    background: ${({ theme }) => theme.color.amberBg};
    border-color: ${({ theme }) => theme.color.amberLine};
    color: ${({ theme }) => theme.color.amber};
  `,
  shu: css`
    background: ${({ theme }) => theme.color.shuBg};
    border-color: ${({ theme }) => theme.color.shuLine};
    color: ${({ theme }) => theme.color.shu};
  `,
  muted: css`
    background: transparent;
    border-color: ${({ theme }) => theme.color.line};
    color: ${({ theme }) => theme.color.muted};
  `,
};

const Root = styled.span<{ $tone: Tone }>`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 24px;
  padding: 0 10px;
  border: 1px solid;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 10px;
  line-height: 1;
  letter-spacing: .02em;
  white-space: nowrap;

  &::before {
    content: '';
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: currentColor;
  }

  ${({ $tone }) => tones[$tone]}
`;

export interface PillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Pill({ tone = 'muted', ...rest }: PillProps) {
  return <Root $tone={tone} {...rest} />;
}
