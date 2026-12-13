import styled from 'styled-components';
import type { DeckWithStats } from '../../db/types';
import { Button } from '../../ui/Button';
import { Menu } from '../../ui/Menu';

const Row = styled.li`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 28px;
  padding: 18px 10px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  transition:
    background ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease},
    box-shadow ${({ theme }) => theme.duration.micro} ${({ theme }) => theme.ease};

  &:first-child {
    border-top: 1px solid ${({ theme }) => theme.color.line2};
  }

  &:hover {
    background: ${({ theme }) => theme.color.panel2};
    box-shadow: inset 2px 0 0 ${({ theme }) => theme.color.clay};
  }

  @media (max-width: 820px) {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'main actions'
      'counts counts';
    gap: 12px;
  }
`;

const Main = styled.button`
  display: flex;
  align-items: flex-start;
  gap: 14px;
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;

  @media (max-width: 820px) {
    grid-area: main;
  }
`;

const Glyph = styled.span<{ $lang: 'ja' | 'en' }>`
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  border: 1px solid ${({ $lang, theme }) => ($lang === 'ja' ? theme.color.clayLine : theme.color.blueLine)};
  border-radius: ${({ theme }) => theme.radius.card};
  background: ${({ $lang, theme }) => ($lang === 'ja' ? theme.color.clayBg : theme.color.blueBg)};
  color: ${({ $lang, theme }) => ($lang === 'ja' ? theme.color.clayHi : theme.color.blue)};
  font-family: ${({ $lang, theme }) => ($lang === 'ja' ? theme.font.jp : theme.font.mono)};
  font-size: ${({ $lang }) => ($lang === 'ja' ? '18px' : '12px')};
  line-height: 1;
`;

const Text = styled.span`
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
`;

const Name = styled.span`
  display: block;
  overflow: hidden;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 22px;
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -.01em;
  text-overflow: ellipsis;
  white-space: nowrap;

  ${Main}:hover & {
    color: ${({ theme }) => theme.color.clayHi};
  }

  @media (max-width: 820px) {
    overflow: visible;
    white-space: normal;
  }
`;

const Sub = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 0 10px;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: 11px;
`;

const Description = styled.span`
  display: -webkit-box;
  max-width: 62ch;
  overflow: hidden;
  color: ${({ theme }) => theme.color.ink2};
  font-size: 13px;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
`;

const Counts = styled.div`
  display: flex;
  align-items: baseline;
  gap: 20px;

  @media (max-width: 820px) {
    grid-area: counts;
    justify-content: flex-start;
    padding-left: 56px;
  }
`;

const Stat = styled.span<{ $strong?: boolean }>`
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  white-space: nowrap;

  strong {
    color: ${({ $strong, theme }) => ($strong ? theme.color.clay : theme.color.ink2)};
    font-family: ${({ theme }) => theme.font.serif};
    font-size: 19px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  span {
    color: ${({ theme }) => theme.color.muted};
    font-family: ${({ theme }) => theme.font.sans};
    font-size: 10px;
  }
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;

  @media (max-width: 820px) {
    grid-area: actions;
    align-self: start;
  }
`;

export interface DeckCardProps {
  deck: DeckWithStats;
  parentName?: string;
  onOpen: (id: number) => void;
  onEdit: (deck: DeckWithStats) => void;
  onDelete: (deck: DeckWithStats) => void;
  onStudy: (deck: DeckWithStats) => void;
}

export function DeckCard({
  deck,
  parentName,
  onOpen,
  onEdit,
  onDelete,
  onStudy,
}: DeckCardProps) {
  return (
    <Row>
      <Main
        type="button"
        onClick={() => onOpen(deck.id)}
        aria-label={`Mở ghi chú: ${deck.name}`}
      >
        <Glyph $lang={deck.language} aria-hidden="true">{deck.glyph}</Glyph>
        <Text>
          <Name>{deck.name}</Name>
          <Sub>
            <span>{deck.language === 'ja' ? 'tiếng Nhật' : 'tiếng Anh'}</span>
            {parentName ? <span>thuộc {parentName}</span> : null}
          </Sub>
          {deck.description ? <Description>{deck.description}</Description> : null}
        </Text>
      </Main>

      <Counts>
        <Stat $strong={deck.stats.dueCount > 0}>
          <strong>{deck.stats.dueCount}</strong>
          <span>đến hạn</span>
        </Stat>
        <Stat>
          <strong>{deck.stats.newCount}</strong>
          <span>mới</span>
        </Stat>
        <Stat>
          <strong>{deck.stats.totalNotes}</strong>
          <span>ghi chú</span>
        </Stat>
      </Counts>

      <Actions>
        <Button
          size="sm"
          variant="secondary"
          aria-label={`Học nhanh Flashcard: ${deck.name}`}
          onClick={() => onStudy(deck)}
        >
          Học
        </Button>
        <Menu
          icon="more"
          ariaLabel={`Tuỳ chọn ${deck.name}`}
          items={[
            { label: 'Sửa bộ thẻ', onSelect: () => onEdit(deck) },
            { label: 'Xoá bộ thẻ', onSelect: () => onDelete(deck), tone: 'danger' },
          ]}
        />
      </Actions>
    </Row>
  );
}
