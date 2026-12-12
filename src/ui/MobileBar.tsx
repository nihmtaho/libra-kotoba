import styled from 'styled-components';

const Bar = styled.header`
  display: none;

  @media (max-width: 900px) {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: calc(56px + env(safe-area-inset-top));
    padding: env(safe-area-inset-top) 16px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
    background: ${({ theme }) => theme.color.glass};
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
  }
`;

const Brand = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
`;

const Hanko = styled.span`
  display: grid;
  place-items: center;
  width: 29px;
  height: 29px;
  border: 1.5px solid ${({ theme }) => theme.color.sealLine};
  border-radius: 3px;
  color: ${({ theme }) => theme.color.seal};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 16px;
  line-height: 1;
  transform: rotate(-4deg);
`;

const Name = styled.span`
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 18px;
  font-weight: 600;
`;

const Mark = styled.span`
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 13px;
  letter-spacing: .18em;
`;

export function MobileBar() {
  return (
    <Bar>
      <Brand>
        <Hanko aria-hidden="true">言</Hanko>
        <Name>Kotoba</Name>
      </Brand>
      <Mark aria-hidden="true">今日</Mark>
    </Bar>
  );
}
