import styled from 'styled-components';
import type { ReactNode } from 'react';

const Root = styled.section`
  padding: 46px 24px;
  border-top: 1px solid ${({ theme }) => theme.color.line2};
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  background: transparent;
  text-align: center;
`;

const Title = styled.h2`
  margin: 0 0 8px;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 28px;
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -.015em;
`;

const Description = styled.p`
  max-width: 46ch;
  margin: 0 auto;
  color: ${({ theme }) => theme.color.muted};
  font-size: 13px;
  line-height: 1.6;
`;

const Action = styled.div`
  margin-top: 20px;
`;

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Root>
      <Title>{title}</Title>
      {description ? <Description>{description}</Description> : null}
      {action ? <Action>{action}</Action> : null}
    </Root>
  );
}
