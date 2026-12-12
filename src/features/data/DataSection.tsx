import type { ChangeEvent } from 'react';
import { useRef, useState } from 'react';
import { atom, useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import { repository } from '../../db';
import type { BackupData } from '../../db/types';
import { backupFileName, shouldRemind, validateBackup } from '../../lib/backup';
import { dbVersionAtom } from '../../state/decks';
import { Button } from '../../ui/Button';
import { ErrorText } from '../../ui/Field';
import { Notice } from '../../ui/Notice';
import { RestoreDialog } from './RestoreDialog';

const Section = styled.section`
  max-width: 620px;
  margin-top: 32px;
`;

const Head = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;

  h2 {
    margin: 0;
    color: ${({ theme }) => theme.color.ink};
    font-family: ${({ theme }) => theme.font.serif};
    font-size: 26px;
    font-weight: 600;
    line-height: 1.1;
  }
`;

const Hint = styled.p`
  margin: 0 0 14px;
  color: ${({ theme }) => theme.color.muted};
  font-size: 12px;
  line-height: 1.5;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

const HiddenInput = styled.input`
  display: none;
`;

async function gunzip(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([bytes.buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const lastBackupAtAtom = atom(async (get) => {
  get(dbVersionAtom);
  const value = await repository.getMeta('last_backup_at');
  const timestamp = value === null ? Number.NaN : Number(value);
  return Number.isFinite(timestamp) ? timestamp : null;
});

export interface DataSectionProps {
  hasDecks: boolean;
}

export function DataSection({ hasDecks }: DataSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const setDbVersion = useSetAtom(dbVersionAtom);
  const lastBackupAt = useAtomValue(lastBackupAtAtom);
  const [now] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<BackupData | null>(null);
  const remind = hasDecks && shouldRemind(lastBackupAt, now);

  async function exportData() {
    setError(null);
    if (typeof CompressionStream === 'undefined') {
      setError('Trình duyệt này không hỗ trợ nén gzip.');
      return;
    }
    setBusy(true);
    try {
      const data = await repository.exportBackup();
      const stream = new Blob([JSON.stringify(data)], { type: 'application/json' })
        .stream()
        .pipeThrough(new CompressionStream('gzip'));
      const blob = await new Response(stream).blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = backupFileName(Date.now());
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      const result = await repository.setMeta('last_backup_at', String(Date.now()));
      if (result.ok) setDbVersion((version) => version + 1);
      else setError(result.error.message);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Không sao lưu được dữ liệu.');
    } finally {
      setBusy(false);
    }
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let text: string;
      if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
        if (typeof DecompressionStream === 'undefined') {
          setError('Trình duyệt này không hỗ trợ giải nén gzip.');
          return;
        }
        text = new TextDecoder().decode(await gunzip(bytes));
      } else {
        text = new TextDecoder().decode(bytes);
      }
      const backup = validateBackup(JSON.parse(text) as unknown);
      if (!backup) {
        setError('Tệp sao lưu không hợp lệ hoặc khác phiên bản.');
        return;
      }
      setPending(backup);
    } catch {
      setError('Không đọc được tệp sao lưu.');
    }
  }

  return (
    <>
      <Section>
        {remind ? (
          <Notice
            role="status"
            tone="amber"
            title={lastBackupAt === null ? 'Chưa sao lưu dữ liệu.' : 'Đã lâu chưa sao lưu.'}
            action={
              <Button onClick={() => void exportData()} disabled={busy}>
                Sao lưu ngay
              </Button>
            }
          />
        ) : null}
        <Head>
          <h2>Dữ liệu</h2>
        </Head>
        <Hint>
          Sao lưu toàn bộ bộ thẻ, ghi chú, lịch sử ôn và media thành một tệp .json.gz.
          Khôi phục sẽ thay thế toàn bộ dữ liệu hiện tại.
        </Hint>
        <Actions>
          <Button onClick={() => void exportData()} disabled={busy}>
            {busy ? 'Đang sao lưu…' : 'Sao lưu dữ liệu'}
          </Button>
          <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={busy}>
            Khôi phục dữ liệu
          </Button>
        </Actions>
        {error ? <ErrorText role="alert">{error}</ErrorText> : null}
        <HiddenInput
          ref={inputRef}
          type="file"
          accept=".gz,.json,application/gzip,application/json"
          aria-label="Chọn tệp sao lưu"
          onChange={(event) => void chooseFile(event)}
        />
      </Section>
      {pending ? (
        <RestoreDialog data={pending} onClose={() => setPending(null)} />
      ) : null}
    </>
  );
}
