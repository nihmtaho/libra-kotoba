import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { repository } from '../../db';
import type { BackupData } from '../../db/types';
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
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
`;

export interface RestoreDialogProps {
  data: BackupData;
  onClose: () => void;
}

export function RestoreDialog({ data, onClose }: RestoreDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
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
      const result = await repository.restoreBackup(data);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      window.location.reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Không khôi phục được dữ liệu.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="restore-dialog-title"
      aria-describedby="restore-dialog-message"
    >
      <Body>
        <Eyebrow>xác nhận</Eyebrow>
        <Title id="restore-dialog-title">Khôi phục dữ liệu?</Title>
        <Message id="restore-dialog-message">
          Toàn bộ dữ liệu hiện tại sẽ bị thay thế bằng bản sao lưu này
          ({data.decks.length} bộ thẻ, {data.notes.length} ghi chú). Không hoàn tác được.
        </Message>
        {error ? <ErrorText role="alert">{error}</ErrorText> : null}
        <Actions>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Huỷ
          </Button>
          <Button variant="danger" onClick={() => void confirm()} disabled={saving}>
            Khôi phục
          </Button>
        </Actions>
      </Body>
    </Dialog>
  );
}
