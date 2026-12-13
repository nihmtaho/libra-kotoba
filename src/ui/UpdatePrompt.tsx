import styled from 'styled-components';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from './Button';

const Root = styled.aside`
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 80;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  max-width: min(420px, calc(100vw - 32px));
  padding: 14px 16px;
  border: 1px solid ${({ theme }) => theme.color.line2};
  border-left: 3px solid ${({ theme }) => theme.color.clay};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.panel};
  box-shadow: ${({ theme }) => theme.shadow.card};
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.sans};

  @media (max-width: 900px) {
    right: 12px;
    bottom: calc(76px + env(safe-area-inset-bottom));
    left: 12px;
    max-width: none;
  }
`;

const Copy = styled.div`
  flex: 1 1 200px;
  min-width: 0;
`;

const Title = styled.strong`
  display: block;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
`;

const Text = styled.p`
  margin: 3px 0 0;
  color: ${({ theme }) => theme.color.muted};
  font-size: 12px;
  line-height: 1.5;
`;

const Actions = styled.div`
  display: flex;
  flex: 0 0 auto;
  gap: 8px;
  margin-left: auto;
`;

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <Root role="status" aria-live="polite">
      <Copy>
        <Title>Có bản cập nhật</Title>
        <Text>Bản mới đã tải xong. Cập nhật ngay, hoặc để sau để giữ phiên đang học.</Text>
      </Copy>
      <Actions>
        <Button size="sm" onClick={() => void updateServiceWorker(true)}>
          Cập nhật
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setNeedRefresh(false)}>
          Để sau
        </Button>
      </Actions>
    </Root>
  );
}
