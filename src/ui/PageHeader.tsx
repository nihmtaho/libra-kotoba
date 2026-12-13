import styled from 'styled-components';
import type { ReactNode } from 'react';

const Root = styled.header`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 30px;
  padding-bottom: 18px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};

  @media (max-width: 560px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
`;

const Eyebrow = styled.p`
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 10px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;
  line-height: 1;

  &::before {
    content: '';
    width: 18px;
    height: 1px;
    background: ${({ theme }) => theme.color.clay};
  }
`;

const Title = styled.h1`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: clamp(38px, 5vw, 54px);
  font-weight: 500;
  line-height: .98;
  letter-spacing: -.025em;

  @media (max-width: 560px) {
    font-size: 34px;
  }
`;

const Meta = styled.p`
  margin: 10px 0 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 12px;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

export interface PageHeaderProps {
  eyebrow: string;
  title: string;
  meta?: string;
  actions?: ReactNode;
}

export function PageHeader({ eyebrow, title, meta, actions }: PageHeaderProps) {
  return (
    <Root>
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <Title>{title}</Title>
        {meta ? <Meta>{meta}</Meta> : null}
      </div>
      {actions ? <Actions>{actions}</Actions> : null}
    </Root>
  );
}
