import { useEffect, useRef, useState } from 'react';
import { useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { DeleteDeckStrategy, DeckWithStats } from '../../db/types';
import { deleteDeckAtom } from '../../state/decks';
import { Button } from '../../ui/Button';
import { ErrorText } from '../../ui/Field';

const Dialog = styled.dialog`
  width: min(430px, calc(100vw - 32px));
  padding: 0;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.panel};
  color: ${({ theme }) => theme.color.ink};
  box-shadow: ${({ theme }) => theme.shadow.dialog};

  &::backdrop {
    background: rgba(0, 0, 0, .62);
    -webkit-backdrop-filter: blur(5px);
    backdrop-filter: blur(5px);
  }
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 22px;
`;

const Eyebrow = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  letter-spacing: .16em;
  text-transform: uppercase;
`;

const Title = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 26px;
  font-weight: 600;
  line-height: 1.1;
`;

const Message = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.ink2};
  font-size: 13px;
  line-height: 1.55;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
`;

export interface DeleteDeckDialogProps {
  open: boolean;
  deck: DeckWithStats | null;
  childCount: number;
  onClose: () => void;
}

export function DeleteDeckDialog({ open, deck, childCount, onClose }: DeleteDeckDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteDeck = useSetAtom(deleteDeckAtom);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && deck && !dialog.open) {
      dialog.showModal();
    }

    if ((!open || !deck) && dialog.open) {
      dialog.close();
    }
  }, [open, deck]);

  useEffect(() => {
    if (!open) return;
    setSaving(false);
    setError(null);
  }, [open, deck]);

  async function confirm(strategy: DeleteDeckStrategy) {
    if (!deck) return;

    setSaving(true);
    setError(null);

    try {
      await deleteDeck(deck.id, strategy);
      onClose();
    } catch {
      setError('Không xoá được bộ thẻ. Thử lại.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="delete-deck-title"
      aria-describedby="delete-deck-message"
    >
      <Body>
        <Eyebrow>xác nhận</Eyebrow>
        <Title id="delete-deck-title">Xoá bộ thẻ?</Title>
        <Message id="delete-deck-message">
          {childCount > 0
            ? `“${deck?.name ?? ''}” có ${childCount} bộ thẻ con. Chuyển chúng lên cấp trên hoặc xoá luôn cả bộ thẻ con. Ghi chú của bộ thẻ này sẽ bị xoá. Không hoàn tác được.`
            : `“${deck?.name ?? ''}” và toàn bộ ghi chú sẽ bị xoá. Không hoàn tác được.`}
        </Message>

        {error ? <ErrorText role="alert">{error}</ErrorText> : null}

        <Actions>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Huỷ
          </Button>
          {childCount > 0 ? (
            <Button variant="secondary" onClick={() => void confirm('promote')} disabled={saving}>
              Chuyển deck con lên cấp trên
            </Button>
          ) : null}
          <Button
            variant="danger"
            onClick={() => void confirm('cascade')}
            disabled={saving}
          >
            {childCount > 0 ? 'Xoá luôn deck con' : 'Xoá bộ thẻ'}
          </Button>
        </Actions>
      </Body>
    </Dialog>
  );
}
