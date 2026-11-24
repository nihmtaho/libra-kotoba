import styled, { css } from 'styled-components';

const control = css`
  width: 100%;
  min-height: 40px;
  padding: 9px 11px;
  border: 1px solid ${({ theme }) => theme.color.line2};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.bg2};
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 13px;
  color-scheme: dark;

  &::placeholder {
    color: ${({ theme }) => theme.color.faint};
  }

  &:hover {
    border-color: ${({ theme }) => theme.color.line2};
  }

  @media (max-width: 900px) {
    min-height: 44px;
  }
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

export const Label = styled.label`
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .16em;
  text-transform: uppercase;
`;

export const Input = styled.input`
  ${control}
`;

export const Select = styled.select`
  ${control}
`;

export const TextArea = styled.textarea`
  ${control}
  min-height: 84px;
  resize: vertical;
`;

export const Hint = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
`;

export const ErrorText = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.shu};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
`;
