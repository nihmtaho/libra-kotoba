import { useEffect, useRef, useState } from 'react';
import { useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { Note } from '../../db/types';
import { deleteNoteAtom } from '../../state/notes';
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
    background: ${({ theme }) => theme.color.overlay};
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
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
`;
export interface DeleteNoteDialogProps {
  note: Note;
  expression: string;
  onClose: () => void;
}
export function DeleteNoteDialog({ note, expression, onClose }: DeleteNoteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteNote = useSetAtom(deleteNoteAtom);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);
  async function confirm() {
    setSaving(true);
    setError(null);
    try {
      const result = await deleteNote(note.id);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="delete-note-title"
      aria-describedby="delete-note-message"
    >
      <Body>
        <Eyebrow>xác nhận</Eyebrow>
        <Title id="delete-note-title">Xoá ghi chú?</Title>
        <Message id="delete-note-message">
          “{expression}” và các card của nó sẽ bị xoá. Không hoàn tác được.
        </Message>
        {error ? <ErrorText role="alert">{error}</ErrorText> : null}
        <Actions>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Huỷ
          </Button>
          <Button variant="danger" onClick={() => void confirm()} disabled={saving}>
            Xoá ghi chú
          </Button>
        </Actions>
      </Body>
    </Dialog>
  );
}
