import styled from 'styled-components';
import { repositoryLabel } from '../db';
import { Pill } from './Pill';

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
    min-height: calc(54px + env(safe-area-inset-top));
    padding: env(safe-area-inset-top) 16px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
    background: rgba(10, 11, 10, .88);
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
  width: 28px;
  height: 28px;
  border: 1.5px solid ${({ theme }) => theme.color.clay};
  border-radius: ${({ theme }) => theme.radius.md};
  color: ${({ theme }) => theme.color.clay};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 16px;
  line-height: 1;
  transform: rotate(-4deg);
`;

const Name = styled.span`
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 16px;
  font-weight: 600;
`;

export function MobileBar() {
  return (
    <Bar>
      <Brand>
        <Hanko aria-hidden="true">言</Hanko>
        <Name>Kotoba</Name>
      </Brand>
      <Pill tone="mint" title="Dữ liệu cục bộ trong OPFS">
        {repositoryLabel}
      </Pill>
    </Bar>
  );
}
