import { Suspense, useEffect } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import { DecksView } from './features/decks/DecksView';
import { NotesView } from './features/notes/NotesView';
import { SettingsView } from './features/settings/SettingsView';
import { ClozeView } from './features/study/ClozeView';
import { DialogueView } from './features/study/DialogueView';
import { FlashcardsView } from './features/study/FlashcardsView';
import { TypingView } from './features/study/TypingView';
import { StatsView } from './features/stats/StatsView';
import { TodayView } from './features/today/TodayView';
import {
  requestPersistAtom,
  retryDecksAtom,
  totalsAtom,
} from './state/decks';
import type { View } from './state/ui';
import { viewAtom } from './state/ui';
import { AppShell } from './ui/AppShell';
import { Button } from './ui/Button';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { Notice } from './ui/Notice';
import { UpdatePrompt } from './ui/UpdatePrompt';

const ViewLoading = styled.div`
  padding: 28px 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 16px;
  font-style: italic;
`;

const Detail = styled.code`
  display: block;
  margin-top: 8px;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
`;

function RoutedView({ view }: { view: View }) {
  switch (view) {
    case 'today':
      return <TodayView />;
    case 'decks':
      return <DecksView />;
    case 'notes':
      return <NotesView />;
    case 'flash':
      return <FlashcardsView />;
    case 'type':
      return <TypingView />;
    case 'cloze':
      return <ClozeView />;
    case 'dialogue':
      return <DialogueView />;
    case 'stats':
      return <StatsView />;
    case 'settings':
      return <SettingsView />;
  }
}

export default function App() {
  const view = useAtomValue(viewAtom);
  const setView = useSetAtom(viewAtom);
  const totals = useAtomValue(totalsAtom);
  const requestPersist = useSetAtom(requestPersistAtom);
  const retryDecks = useSetAtom(retryDecksAtom);

  useEffect(() => {
    void requestPersist();
  }, [requestPersist]);

  return (
    <AppShell view={view} onNavigate={setView} totals={totals}>
      <ErrorBoundary
        fallback={(error, reset) => (
          <Notice
            role="alert"
            tone="shu"
            title="Không mở được dữ liệu cục bộ."
            action={
              <Button
                onClick={() => {
                  retryDecks();
                  reset();
                }}
              >
                Thử lại
              </Button>
            }
          >
            SQLite/OPFS không khởi động được. Hãy kiểm tra quyền lưu trữ của trình duyệt rồi thử lại.
            <Detail>{error.message}</Detail>
          </Notice>
        )}
      >
        <Suspense fallback={<ViewLoading aria-busy="true">Đang mở Kotoba…</ViewLoading>}>
          <RoutedView view={view} />
        </Suspense>
      </ErrorBoundary>
      <UpdatePrompt />
    </AppShell>
  );
}
