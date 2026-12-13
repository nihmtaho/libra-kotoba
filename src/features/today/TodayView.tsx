import { useMemo, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import styled, { keyframes } from 'styled-components';
import { decksAtom } from '../../state/decks';
import { addSampleDeckAtom } from '../../state/onboarding';
import { sessionOwnerAtom, startSessionAtom } from '../../state/study';
import type { SessionOwner } from '../../state/study';
import { currentDeckIdAtom, viewAtom } from '../../state/ui';
import { Button } from '../../ui/Button';
import { ErrorText, Select } from '../../ui/Field';
import { Icon } from '../../ui/icons';

const MODES: ReadonlyArray<{
  owner: SessionOwner;
  kanji: string;
  label: string;
  hint: string;
}> = [
  { owner: 'flash', kanji: '札', label: 'Flashcard', hint: 'Lật thẻ và tự chấm mức nhớ' },
  { owner: 'type', kanji: '打', label: 'Gõ từ', hint: 'Gõ cách đọc hoặc nghĩa' },
  { owner: 'cloze', kanji: '穴', label: 'Cloze', hint: 'Điền từ còn thiếu trong câu' },
  { owner: 'dialogue', kanji: '話', label: 'Hội thoại', hint: 'Đọc đoạn hội thoại và trả lời' },
];

// shortcut: date fixed at page load, refresh after midnight.
const TODAY = (() => {
  const text = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
  return text.charAt(0).toUpperCase() + text.slice(1);
})();

const inkRise = keyframes`
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const Page = styled.div`
  max-width: 1060px;
`;

const Top = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 34px;
`;

const DateLine = styled.p`
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 12px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 12px;

  span {
    color: ${({ theme }) => theme.color.clay};
    font-family: ${({ theme }) => theme.font.jp};
    font-size: 13px;
    letter-spacing: .08em;
  }
`;

const Title = styled.h1`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: clamp(40px, 5vw, 58px);
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.03em;
`;

const Hero = styled.section`
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 356px;
  border-top: 1px solid ${({ theme }) => theme.color.line2};
  border-bottom: 1px solid ${({ theme }) => theme.color.line};

  @media (max-width: 860px) {
    grid-template-columns: 1fr;
  }
`;

const HeroMain = styled.div`
  min-width: 0;
  padding: 40px 44px 40px 0;

  @media (max-width: 860px) {
    padding: 32px 0 30px;
  }
`;

const DueRow = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 20px;

  @media (max-width: 560px) {
    gap: 14px;
  }
`;

const DueNumber = styled.p`
  margin: 0 0 -8px;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: clamp(96px, 14vw, 168px);
  font-weight: 500;
  line-height: .78;
  letter-spacing: -.055em;
  font-variant-numeric: tabular-nums;
  animation: ${inkRise} 700ms ${({ theme }) => theme.ease} both;

  @media (max-width: 560px) {
    font-size: 92px;
  }
`;

const DueCopy = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: 4px;

  strong {
    color: ${({ theme }) => theme.color.ink};
    font-family: ${({ theme }) => theme.font.serif};
    font-size: 24px;
    font-weight: 500;
    line-height: 1.1;
  }

  span {
    color: ${({ theme }) => theme.color.muted};
    font-family: ${({ theme }) => theme.font.sans};
    font-size: 12px;
  }
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 20px;
  margin-top: 34px;
`;

const StartButton = styled(Button)`
  gap: 14px;
  min-height: 56px;
  padding: 0 26px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.clay};
  color: ${({ theme }) => theme.color.onAccent};
  font-size: 14px;
  font-weight: 600;

  svg {
    transition: transform ${({ theme }) => theme.duration.base} ${({ theme }) => theme.ease};
  }

  &:hover {
    background: ${({ theme }) => theme.color.clayHi};
    border-color: ${({ theme }) => theme.color.clayHi};

    svg {
      transform: translateX(3px);
    }
  }

  @media (max-width: 560px) {
    width: 100%;
    min-height: 52px;
  }
`;

const SecondaryButton = styled(StartButton)`
  border-color: ${({ theme }) => theme.color.line2};
  background: transparent;
  color: ${({ theme }) => theme.color.ink};

  &:hover {
    border-color: ${({ theme }) => theme.color.clayLine};
    background: ${({ theme }) => theme.color.clayBg};
  }
`;

const DeckField = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 12px;
`;

const DeckSelect = styled(Select)`
  width: auto;
  max-width: 240px;
  min-height: 36px;
  padding: 5px 9px;
  border-color: transparent;
  border-bottom-color: ${({ theme }) => theme.color.line2};
  border-radius: 0;
  background: transparent;
  color: ${({ theme }) => theme.color.ink};
  font-size: 12px;
`;

const DeckName = styled.span`
  overflow: hidden;
  max-width: 260px;
  color: ${({ theme }) => theme.color.ink2};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Quiet = styled.p`
  margin: 20px 0 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 15px;
  font-style: italic;
`;

const Modes = styled.div`
  padding: 30px 0 30px 34px;
  border-left: 1px solid ${({ theme }) => theme.color.line};

  @media (max-width: 860px) {
    padding: 22px 0 26px;
    border-top: 1px solid ${({ theme }) => theme.color.line};
    border-left: 0;
  }
`;

const ModesTitle = styled.h2`
  margin: 0 0 12px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;
  font-weight: 400;
`;

const ModeButton = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 13px;
  width: 100%;
  padding: 11px 10px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ $active, theme }) => ($active ? theme.color.clayBg : 'transparent')};
  box-shadow: ${({ $active, theme }) => ($active ? `inset 2px 0 0 ${theme.color.clay}` : 'none')};
  color: ${({ theme }) => theme.color.ink2};
  text-align: left;
  transition:
    background ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    color ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease};

  &:hover {
    background: ${({ theme }) => theme.color.panel2};
    color: ${({ theme }) => theme.color.ink};
  }
`;

const ModeGlyph = styled.span<{ $active: boolean }>`
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  border: 1px solid ${({ $active, theme }) => ($active ? theme.color.clayLine : theme.color.line)};
  border-radius: ${({ theme }) => theme.radius.sm};
  color: ${({ $active, theme }) => ($active ? theme.color.clay : theme.color.muted)};
  font-family: ${({ theme }) => theme.font.jp};
  font-size: 16px;
  line-height: 1;
`;

const ModeText = styled.span`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  strong {
    color: inherit;
    font-family: ${({ theme }) => theme.font.sans};
    font-size: 13px;
    font-weight: 500;
  }

  span {
    overflow: hidden;
    color: ${({ theme }) => theme.color.muted};
    font-family: ${({ theme }) => theme.font.sans};
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const EmptyHero = styled.section`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 40px 0 46px;
  border-top: 1px solid ${({ theme }) => theme.color.line2};
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
`;

const EmptyNumber = styled.p`
  margin: 0 0 -8px;
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: clamp(96px, 14vw, 168px);
  font-weight: 500;
  line-height: .78;
  letter-spacing: -.055em;
  font-variant-numeric: tabular-nums;

  @media (max-width: 560px) {
    font-size: 92px;
  }
`;

export function TodayView() {
  const decks = useAtomValue(decksAtom);
  const currentDeckId = useAtomValue(currentDeckIdAtom);
  const setCurrentDeck = useSetAtom(currentDeckIdAtom);
  const setView = useSetAtom(viewAtom);
  const startSession = useSetAtom(startSessionAtom);
  const lastOwner = useAtomValue(sessionOwnerAtom);
  const [mode, setMode] = useState<SessionOwner>(lastOwner ?? 'flash');
  const [sampleState, setSampleState] = useState<'idle' | 'loading'>('idle');
  const [sampleError, setSampleError] = useState<string | null>(null);
  const addSampleDeck = useSetAtom(addSampleDeckAtom);

  const deck = useMemo(() => (
    decks.find((item) => item.id === currentDeckId)
    ?? [...decks].sort((a, b) => b.stats.dueCount - a.stats.dueCount)[0]
    ?? null
  ), [currentDeckId, decks]);

  async function addSample() {
    setSampleState('loading');
    setSampleError(null);
    const result = await addSampleDeck();
    if (!result.ok) setSampleError(result.error.message);
    setSampleState('idle');
  }

  function start() {
    if (!deck) {
      setView('decks');
      return;
    }
    setCurrentDeck(deck.id);
    startSession(mode);
    setView(mode);
  }

  return (
    <Page>
      <Top>
        <div>
          <DateLine>
            <span aria-hidden="true">今日</span>
            {TODAY}
          </DateLine>
          <Title>Hôm nay</Title>
        </div>
      </Top>

      {deck ? (
        <Hero>
          <HeroMain>
            <DueRow>
              <DueNumber>{deck.stats.dueCount}</DueNumber>
              <DueCopy>
                <strong>thẻ đang chờ</strong>
                <span>
                  {deck.stats.newCount} thẻ mới · {deck.stats.totalNotes} ghi chú
                </span>
              </DueCopy>
            </DueRow>

            <Actions>
              <StartButton onClick={start}>
                Ôn ngay
                <Icon name="arrow" size={18} />
              </StartButton>
              {decks.length > 1 ? (
                <DeckField>
                  Bộ thẻ
                  <DeckSelect
                    aria-label="Bộ thẻ"
                    value={deck.id}
                    onChange={(event) => setCurrentDeck(Number(event.target.value))}
                  >
                    {decks.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </DeckSelect>
                </DeckField>
              ) : (
                <DeckName>{deck.name}</DeckName>
              )}
            </Actions>

            {deck.stats.dueCount === 0 ? (
              <Quiet>
                {deck.stats.newCount > 0
                  ? 'Hôm nay không còn thẻ cũ. Có thể học thêm thẻ mới.'
                  : 'Hôm nay đã sạch. Mai quay lại nhé.'}
              </Quiet>
            ) : null}
          </HeroMain>

          <Modes role="group" aria-label="Chọn chế độ học">
            <ModesTitle>Chế độ học</ModesTitle>
            {MODES.map((item) => {
              const active = item.owner === mode;
              return (
                <ModeButton
                  key={item.owner}
                  type="button"
                  $active={active}
                  aria-pressed={active}
                  aria-label={item.label}
                  onClick={() => setMode(item.owner)}
                >
                  <ModeGlyph $active={active} aria-hidden="true">{item.kanji}</ModeGlyph>
                  <ModeText>
                    <strong>{item.label}</strong>
                    <span>{item.hint}</span>
                  </ModeText>
                </ModeButton>
              );
            })}
          </Modes>
        </Hero>
      ) : (
        <EmptyHero>
          <DueRow>
            <EmptyNumber aria-hidden="true">0</EmptyNumber>
            <DueCopy>
              <strong>thẻ đang chờ</strong>
              <span>Chưa có bộ thẻ nào</span>
            </DueCopy>
          </DueRow>
          <Actions>
            <StartButton onClick={() => void addSample()} disabled={sampleState === 'loading'}>
              {sampleState === 'loading' ? 'Đang tạo…' : 'Dùng bộ thẻ mẫu'}
            </StartButton>
            <SecondaryButton onClick={() => setView('decks')}>
              Đến thư viện
              <Icon name="arrow" size={18} />
            </SecondaryButton>
          </Actions>
          {sampleError ? <ErrorText role="alert">{sampleError}</ErrorText> : null}
          <Quiet>Bắt đầu với 12 câu giao tiếp có sẵn, hoặc tự tạo bộ thẻ đầu tiên.</Quiet>
        </EmptyHero>
      )}
    </Page>
  );
}
