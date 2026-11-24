import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { Language } from '../../db/types';
import { createDeckAtom } from '../../state/decks';
import { Button } from '../../ui/Button';
import { ErrorText, Field, Hint, Input, Label, Select, TextArea } from '../../ui/Field';
import { Icon } from '../../ui/icons';
import { IconButton } from '../../ui/IconButton';

const Dialog = styled.dialog`
  width: min(560px, calc(100vw - 32px));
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

const Head = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 22px 0;
`;

const Title = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 26px;
  font-weight: 600;
  line-height: 1.1;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 22px 22px;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 120px;
  gap: 12px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
`;

export interface DeckDialogProps {
  open: boolean;
  onClose: () => void;
}

export function DeckDialog({ open, onClose }: DeckDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const createDeck = useSetAtom(createDeckAtom);
  const [name, setName] = useState('');
  const [language, setLanguage] = useState<Language>('ja');
  const [glyph, setGlyph] = useState('会');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => nameRef.current?.focus());
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setName('');
    setLanguage('ja');
    setGlyph('会');
    setDescription('');
    setError(null);
  }, [open]);

  function changeLanguage(next: Language) {
    setLanguage(next);
    setGlyph((current) => (
      current === '' || current === '会' || current === 'EN'
        ? next === 'ja' ? '会' : 'EN'
        : current
    ));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError('Đặt tên cho bộ thẻ.');
      nameRef.current?.focus();
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await createDeck({
        name: trimmedName,
        language,
        glyph: glyph.trim() || (language === 'ja' ? '会' : 'EN'),
        description: description.trim(),
      });
      onClose();
    } catch {
      setError('Không tạo được bộ thẻ. Thử lại.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog ref={dialogRef} onClose={onClose} onCancel={onClose} aria-labelledby="deck-dialog-title">
      <Head>
        <Title id="deck-dialog-title">Tạo bộ thẻ</Title>
        <IconButton label="Đóng" onClick={onClose}>
          <Icon name="close" />
        </IconButton>
      </Head>
      <Form onSubmit={handleSubmit}>
        <Field>
          <Label htmlFor="deck-name">Tên bộ thẻ</Label>
          <Input
            ref={nameRef}
            id="deck-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Giao tiếp công sở"
            aria-required="true"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'deck-error' : undefined}
          />
        </Field>

        <Row>
          <Field>
            <Label htmlFor="deck-language">Ngôn ngữ</Label>
            <Select
              id="deck-language"
              value={language}
              onChange={(event) => changeLanguage(event.target.value as Language)}
            >
              <option value="ja">Tiếng Nhật</option>
              <option value="en">Tiếng Anh</option>
            </Select>
          </Field>
          <Field>
            <Label htmlFor="deck-glyph">Ký hiệu</Label>
            <Input
              id="deck-glyph"
              value={glyph}
              maxLength={2}
              onChange={(event) => setGlyph(event.target.value)}
              placeholder={language === 'ja' ? '会' : 'EN'}
              aria-describedby="deck-glyph-hint"
            />
            <Hint id="deck-glyph-hint">1–2 ký tự, hiện trên thẻ.</Hint>
          </Field>
        </Row>

        <Field>
          <Label htmlFor="deck-description">Mô tả</Label>
          <TextArea
            id="deck-description"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Câu lịch sự dùng trong họp, email và điện thoại."
          />
        </Field>

        {error ? <ErrorText id="deck-error" role="alert">{error}</ErrorText> : null}

        <Actions>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Đang tạo…' : 'Tạo bộ thẻ'}
          </Button>
        </Actions>
      </Form>
    </Dialog>
  );
}
