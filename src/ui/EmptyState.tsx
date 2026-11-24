import styled from 'styled-components';
import type { ReactNode } from 'react';

const Root = styled.section`
  padding: 42px 24px;
  border: 1px dashed ${({ theme }) => theme.color.line2};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.panel};
  text-align: center;
`;

const Title = styled.h2`
  margin: 0 0 8px;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 26px;
  font-weight: 600;
  line-height: 1.15;
`;

const Description = styled.p`
  max-width: 48ch;
  margin: 0 auto;
  color: ${({ theme }) => theme.color.ink2};
`;

const Action = styled.div`
  margin-top: 18px;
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
