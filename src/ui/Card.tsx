import styled, { css } from 'styled-components';

export const cardStyles = css`
  background: ${({ theme }) => theme.color.panel};
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card};
`;

export const Card = styled.div`
  ${cardStyles}
`;
