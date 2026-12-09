import { Suspense, useEffect } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import { DecksView } from './features/decks/DecksView';
import { NotesView } from './features/notes/NotesView';
import { ClozeView } from './features/study/ClozeView';
import { ComingSoon } from './features/study/ComingSoon';
import { DialogueView } from './features/study/DialogueView';
import { FlashcardsView } from './features/study/FlashcardsView';
import { TypingView } from './features/study/TypingView';
import { StatsView } from './features/stats/StatsView';
import {
  persistenceAtom,
  requestPersistAtom,
  retryDecksAtom,
  totalsAtom,
} from './state/decks';
import { viewAtom } from './state/ui';
import { AppShell } from './ui/AppShell';
import { Button } from './ui/Button';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { Notice } from './ui/Notice';

const ViewLoading = styled.div`
  padding: 28px 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
  letter-spacing: .14em;
  text-transform: uppercase;
`;

const Detail = styled.code`
  display: block;
  margin-top: 8px;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
`;

export default function App() {
  const view = useAtomValue(viewAtom);
  const setView = useSetAtom(viewAtom);
  const totals = useAtomValue(totalsAtom);
  const persistence = useAtomValue(persistenceAtom);
  const requestPersist = useSetAtom(requestPersistAtom);
  const retryDecks = useSetAtom(retryDecksAtom);

  useEffect(() => {
    void requestPersist();
  }, [requestPersist]);

  return (
    <AppShell view={view} onNavigate={setView} totals={totals}>
      {persistence === 'denied' ? (
        <Notice role="status" tone="amber" title="Trình duyệt không giữ dữ liệu lâu dài.">
          Dữ liệu có thể bị mất khi trình duyệt dọn bộ nhớ. Hãy sao lưu thường xuyên.
        </Notice>
      ) : null}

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
          {view === 'decks'
            ? <DecksView />
            : view === 'notes'
              ? <NotesView />
              : view === 'flash'
                ? <FlashcardsView />
                : view === 'type'
                  ? <TypingView />
                  : view === 'cloze'
                    ? <ClozeView />
                    : view === 'dialogue'
                      ? <DialogueView />
                      : view === 'stats'
                        ? <StatsView />
                        : <ComingSoon view={view} />}
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  );
}
