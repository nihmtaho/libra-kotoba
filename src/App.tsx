import { Suspense } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import { DecksView } from './features/decks/DecksView';
import { ComingSoon } from './features/study/ComingSoon';
import { decksAtom, totalsOf } from './state/decks';
import { viewAtom } from './state/ui';
import { AppShell } from './ui/AppShell';

const LoadingScreen = styled.main`
  display: grid;
  place-items: center;
  min-height: 100vh;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
  letter-spacing: .14em;
  text-transform: uppercase;
`;

function AppContent() {
  const view = useAtomValue(viewAtom);
  const setView = useSetAtom(viewAtom);
  const decks = useAtomValue(decksAtom);

  return (
    <AppShell view={view} onNavigate={setView} totals={totalsOf(decks)}>
      {view === 'decks' ? <DecksView /> : <ComingSoon view={view} />}
    </AppShell>
  );
}

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen aria-busy="true">Đang mở Kotoba…</LoadingScreen>}>
      <AppContent />
    </Suspense>
  );
}
