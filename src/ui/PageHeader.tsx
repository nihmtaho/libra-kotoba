import styled from 'styled-components';
import type { ReactNode } from 'react';

const Root = styled.header`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 26px;

  @media (max-width: 560px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
`;

const Eyebrow = styled.p`
  margin: 0 0 8px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .18em;
  text-transform: uppercase;
`;

const Title = styled.h1`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 46px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -.025em;

  @media (max-width: 560px) {
    font-size: 32px;
  }
`;

const Dot = styled.span`
  color: ${({ theme }) => theme.color.clay};
`;

const Meta = styled.p`
  margin: 10px 0 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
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
        <Title>
          {title}
          <Dot aria-hidden="true">.</Dot>
        </Title>
        {meta ? <Meta>{meta}</Meta> : null}
      </div>
      {actions ? <Actions>{actions}</Actions> : null}
    </Root>
  );
}
