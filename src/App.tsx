import { Suspense } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import { DecksView } from './features/decks/DecksView';
import { ComingSoon } from './features/study/ComingSoon';
import { totalsAtom } from './state/decks';
import { viewAtom } from './state/ui';
import { AppShell } from './ui/AppShell';

const ViewLoading = styled.div`
  padding: 28px 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
  letter-spacing: .14em;
  text-transform: uppercase;
`;

export default function App() {
  const view = useAtomValue(viewAtom);
  const setView = useSetAtom(viewAtom);
  const totals = useAtomValue(totalsAtom);

  return (
    <AppShell view={view} onNavigate={setView} totals={totals}>
      <Suspense fallback={<ViewLoading aria-busy="true">Đang mở Kotoba…</ViewLoading>}>
        {view === 'decks' ? <DecksView /> : <ComingSoon view={view} />}
      </Suspense>
    </AppShell>
  );
}
