import styled from 'styled-components';
import type { DeckWithStats } from '../../db/types';
import { Button } from '../../ui/Button';
import { cardStyles } from '../../ui/Card';
import { Icon } from '../../ui/icons';
import { IconButton } from '../../ui/IconButton';

const Root = styled.article`
  ${cardStyles}
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  color: inherit;
  transition:
    border-color ${({ theme }) => theme.duration.base} ${({ theme }) => theme.ease},
    transform ${({ theme }) => theme.duration.base} ${({ theme }) => theme.ease};

  &:hover {
    border-color: ${({ theme }) => theme.color.clayLine};
    transform: translateY(-2px);
  }
`;

const Open = styled.button`
  display: block;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
`;

const Top = styled.span`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Glyph = styled.span<{ $lang: 'ja' | 'en' }>`
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  border: 1px solid ${({ $lang, theme }) => ($lang === 'ja' ? theme.color.clayLine : 'rgba(158, 193, 217, .3)')};
  border-radius: ${({ theme }) => theme.radius.card};
  background: ${({ $lang, theme }) => ($lang === 'ja' ? theme.color.clayBg : theme.color.blueBg)};
  color: ${({ $lang, theme }) => ($lang === 'ja' ? theme.color.clayHi : theme.color.blue)};
  font-family: ${({ $lang, theme }) => ($lang === 'ja' ? theme.font.jp : theme.font.mono)};
  font-size: ${({ $lang }) => ($lang === 'ja' ? '18px' : '12px')};
  letter-spacing: .02em;
`;

const Heading = styled.span`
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
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Lang = styled.span`
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .12em;
  text-transform: uppercase;
`;

const Parent = styled.span`
  overflow: hidden;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .04em;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Description = styled.span`
  display: -webkit-box;
  min-height: 38px;
  overflow: hidden;
  color: ${({ theme }) => theme.color.ink2};
  font-size: 13px;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
`;

const Stats = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: auto;
`;

const Stat = styled.span<{ $tone: 'blue' | 'clay' | 'muted' }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: ${({ $tone, theme }) => (
    $tone === 'blue' ? theme.color.blue : $tone === 'clay' ? theme.color.clay : theme.color.muted
  )};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  font-variant-numeric: tabular-nums;

  &::before {
    content: '';
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: currentColor;
  }
`;

const Quick = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 12px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
`;

export type QuickStudyOwner = 'flash' | 'type' | 'cloze';

const QUICK_ACTIONS: ReadonlyArray<{ owner: QuickStudyOwner; label: string }> = [
  { owner: 'flash', label: 'Flashcard' },
  { owner: 'type', label: 'Gõ từ' },
  { owner: 'cloze', label: 'Cloze' },
];

export interface DeckCardProps {
  deck: DeckWithStats;
  parentName?: string;
  onOpen: (id: number) => void;
  onEdit: (deck: DeckWithStats) => void;
  onDelete: (deck: DeckWithStats) => void;
  onStudy: (deck: DeckWithStats, owner: QuickStudyOwner) => void;
}

export function DeckCard({ deck, parentName, onOpen, onEdit, onDelete, onStudy }: DeckCardProps) {
  return (
    <Root>
      <Top>
        <Glyph $lang={deck.language} aria-hidden="true">
          {deck.glyph}
        </Glyph>
        <Heading>
          <Open
            type="button"
            onClick={() => onOpen(deck.id)}
            aria-label={`Mở ghi chú: ${deck.name}`}
          >
            <Name>{deck.name}</Name>
          </Open>
          <Lang>{deck.language === 'ja' ? 'tiếng Nhật' : 'tiếng Anh'}</Lang>
          {parentName ? <Parent>trong {parentName}</Parent> : null}
        </Heading>
      </Top>
      <Description>{deck.description}</Description>
      <Stats>
        <Stat $tone="blue">{deck.stats.newCount} mới</Stat>
        <Stat $tone="clay">{deck.stats.dueCount} đến hạn</Stat>
        <Stat $tone="muted">{deck.stats.totalNotes} ghi chú</Stat>
      </Stats>
      <Quick role="group" aria-label={`Học nhanh: ${deck.name}`}>
        {QUICK_ACTIONS.map((action) => (
          <Button
            key={action.owner}
            size="sm"
            variant="secondary"
            aria-label={`Học nhanh ${action.label}: ${deck.name}`}
            onClick={() => onStudy(deck, action.owner)}
          >
            {action.label}
          </Button>
        ))}
      </Quick>
      <Actions>
        <Button size="sm" variant="ghost" onClick={() => onEdit(deck)}>
          Sửa
        </Button>
        <IconButton label="Xoá bộ thẻ" onClick={() => onDelete(deck)}>
          <Icon name="trash" />
        </IconButton>
      </Actions>
    </Root>
  );
}
