import { useAtomValue, useSetAtom } from 'jotai';
import { decksAtom } from '../../state/decks';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import type { View } from '../../state/ui';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { PageHeader } from '../../ui/PageHeader';
import { Pill } from '../../ui/Pill';

type StudyView = Exclude<View, 'decks' | 'stats'>;

const copy: Record<StudyView, { eyebrow: string; title: string; body: string }> = {
  notes: {
    eyebrow: 'thư viện',
    title: 'Ghi chú',
    body: 'Ghi chú, tag và note type sẽ được xây ở giai đoạn Deck + Notes.',
  },
  flash: {
    eyebrow: 'học',
    title: 'Flashcard',
    body: 'Chế độ flashcard sẽ được xây sau khi có note và FSRS.',
  },
  type: {
    eyebrow: 'học',
    title: 'Gõ từ',
    body: 'Chế độ gõ từ sẽ được xây sau khi có note.',
  },
  cloze: {
    eyebrow: 'học',
    title: 'Cloze',
    body: 'Chế độ cloze sẽ được xây sau khi có note.',
  },
  dialogue: {
    eyebrow: 'học',
    title: 'Hội thoại',
    body: 'Chế độ hội thoại sẽ được xây sau khi có note.',
  },
};

export function ComingSoon({ view }: { view: StudyView }) {
  const decks = useAtomValue(decksAtom);
  const currentDeckId = useAtomValue(currentDeckIdAtom);
  const setView = useSetAtom(viewAtom);

  const deck = decks.find((candidate) => candidate.id === currentDeckId);
  const content = copy[view];
  const body = view === 'notes' && deck
    ? `Bộ thẻ “${deck.name}” đã sẵn sàng. ${content.body}`
    : content.body;

  return (
    <>
      <PageHeader
        eyebrow={content.eyebrow}
        title={content.title}
        meta={view === 'notes' && deck ? deck.name : 'giai đoạn tiếp theo'}
        actions={<Pill tone="amber">sắp có</Pill>}
      />
      <EmptyState
        title="Màn hình này đang được dựng."
        description={body}
        action={<Button variant="secondary" onClick={() => setView('decks')}>Về Bộ thẻ</Button>}
      />
    </>
  );
}
