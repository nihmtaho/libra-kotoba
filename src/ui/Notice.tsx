import styled, { css } from 'styled-components';
import type { ReactNode } from 'react';

export type NoticeTone = 'amber' | 'shu' | 'mint';

const tones = {
  amber: css`
    background: ${({ theme }) => theme.color.amberBg};
    border-left-color: ${({ theme }) => theme.color.amber};
    color: ${({ theme }) => theme.color.amber};
  `,
  shu: css`
    background: ${({ theme }) => theme.color.shuBg};
    border-left-color: ${({ theme }) => theme.color.shu};
    color: ${({ theme }) => theme.color.shu};
  `,
  mint: css`
    background: ${({ theme }) => theme.color.mintBg};
    border-left-color: ${({ theme }) => theme.color.mint};
    color: ${({ theme }) => theme.color.mint};
  `,
};

const Root = styled.div<{ $tone: NoticeTone }>`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 10px 16px;
  min-width: 0;
  margin-bottom: 20px;
  padding: 12px 16px;
  border: 1px solid ${({ theme }) => theme.color.line2};
  border-left: 3px solid;
  border-radius: ${({ theme }) => theme.radius.md};
  ${({ $tone }) => tones[$tone]}
`;

const Body = styled.div`
  flex: 1 1 260px;
  min-width: 0;
`;

const Title = styled.strong`
  display: block;
  color: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
`;

const Text = styled.div`
  margin-top: 3px;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.color.ink2};
  font-size: 12px;
  line-height: 1.5;
`;

const Action = styled.div`
  flex: 0 0 auto;
  margin-left: auto;
`;

export interface NoticeProps {
  tone?: NoticeTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  role?: 'status' | 'alert';
}

export function Notice({ tone = 'amber', title, children, action, role }: NoticeProps) {
  return (
    <Root role={role} $tone={tone}>
      <Body>
        <Title>{title}</Title>
        {children ? <Text>{children}</Text> : null}
      </Body>
      {action ? <Action>{action}</Action> : null}
    </Root>
  );
}
