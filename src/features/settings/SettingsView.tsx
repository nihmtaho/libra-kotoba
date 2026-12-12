import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import { decksAtom, persistenceAtom, requestPersistAtom } from '../../state/decks';
import { themeModeAtom } from '../../state/ui';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Notice } from '../../ui/Notice';
import { PageHeader } from '../../ui/PageHeader';
import { DataSection } from '../data/DataSection';

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const Panel = styled(Card)`
  max-width: 620px;
  padding: 22px 24px;
`;

const PanelTitle = styled.h2`
  margin: 0 0 16px;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 24px;
  font-weight: 500;
`;

const Rows = styled.dl`
  display: flex;
  flex-direction: column;
  gap: 0;
  margin: 0;
`;

const Row = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  padding: 10px 0;
  border-top: 1px solid ${({ theme }) => theme.color.line};

  dt {
    color: ${({ theme }) => theme.color.muted};
    font-size: 12px;
  }

  dd {
    margin: 0;
    color: ${({ theme }) => theme.color.ink};
    font-size: 12px;
    text-align: right;
  }
`;

const PanelFoot = styled.div`
  margin-top: 18px;
`;

const ThemeRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding-top: 14px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
`;

const ThemeCopy = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;

  strong {
    color: ${({ theme }) => theme.color.ink};
    font-size: 13px;
    font-weight: 500;
  }

  span {
    color: ${({ theme }) => theme.color.muted};
    font-size: 12px;
  }
`;

const Segmented = styled.div`
  display: inline-flex;
  flex: 0 0 auto;
  overflow: hidden;
  border: 1px solid ${({ theme }) => theme.color.line2};
  border-radius: ${({ theme }) => theme.radius.md};
`;

const ThemeOption = styled.button<{ $active: boolean }>`
  min-height: 34px;
  padding: 0 14px;
  border: 0;
  background: ${({ $active, theme }) => ($active ? theme.color.clay : 'transparent')};
  color: ${({ $active, theme }) => ($active ? theme.color.onAccent : theme.color.ink2)};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 12px;

  &:hover {
    background: ${({ $active, theme }) => ($active ? theme.color.clayHi : theme.color.clayBg)};
    color: ${({ $active, theme }) => ($active ? theme.color.onAccent : theme.color.ink)};
  }
`;

export function SettingsView() {
  const decks = useAtomValue(decksAtom);
  const persistence = useAtomValue(persistenceAtom);
  const requestPersist = useSetAtom(requestPersistAtom);
  const themeMode = useAtomValue(themeModeAtom);
  const setThemeMode = useSetAtom(themeModeAtom);

  const persisted = persistence === 'granted'
    ? 'Đã bật'
    : persistence === 'denied'
      ? 'Chưa được cấp'
      : 'Đang kiểm tra';

  return (
    <Page>
      <PageHeader
        eyebrow="hệ thống"
        title="Cài đặt"
        meta="Dữ liệu nằm trên thiết bị này, không gửi đi đâu."
      />

      {persistence === 'denied' ? (
        <Notice
          role="status"
          tone="amber"
          title="Trình duyệt có thể dọn dữ liệu khi thiếu bộ nhớ."
          action={
            <Button onClick={() => void requestPersist()}>
              Yêu cầu giữ dữ liệu
            </Button>
          }
        >
          Hãy sao lưu định kỳ để không mất bộ thẻ và lịch sử ôn.
        </Notice>
      ) : null}

      <Panel>
        <PanelTitle>Giao diện</PanelTitle>
        <ThemeRow>
          <ThemeCopy>
            <strong>Chế độ hiển thị</strong>
            <span>Nền washi sáng hoặc nền mực tối.</span>
          </ThemeCopy>
          <Segmented role="group" aria-label="Giao diện">
            <ThemeOption
              type="button"
              $active={themeMode === 'light'}
              aria-pressed={themeMode === 'light'}
              onClick={() => setThemeMode('light')}
            >
              Sáng
            </ThemeOption>
            <ThemeOption
              type="button"
              $active={themeMode === 'dark'}
              aria-pressed={themeMode === 'dark'}
              onClick={() => setThemeMode('dark')}
            >
              Tối
            </ThemeOption>
          </Segmented>
        </ThemeRow>
      </Panel>

      <Panel>
        <PanelTitle>Lưu trữ</PanelTitle>
        <Rows>
          <Row>
            <dt>Nơi lưu</dt>
            <dd>SQLite trên OPFS</dd>
          </Row>
          <Row>
            <dt>Giữ dữ liệu lâu dài</dt>
            <dd>{persisted}</dd>
          </Row>
          <Row>
            <dt>Phiên bản</dt>
            <dd>0.1.0</dd>
          </Row>
        </Rows>
        {persistence === 'unknown' ? (
          <PanelFoot>
            <Button variant="secondary" onClick={() => void requestPersist()}>
              Kiểm tra quyền lưu trữ
            </Button>
          </PanelFoot>
        ) : null}
      </Panel>

      <DataSection hasDecks={decks.length > 0} />
    </Page>
  );
}
