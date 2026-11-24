import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { DeckWithStats, Language } from '../../db/types';
import { createDeckAtom, updateDeckAtom } from '../../state/decks';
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

function subtreeIds(decks: DeckWithStats[], rootId: number): Set<number> {
  const ids = new Set([rootId]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const deck of decks) {
      if (deck.parentId !== null && ids.has(deck.parentId) && !ids.has(deck.id)) {
        ids.add(deck.id);
        changed = true;
      }
    }
  }

  return ids;
}

export interface DeckDialogProps {
  open: boolean;
  decks: DeckWithStats[];
  deck?: DeckWithStats | null;
  onClose: () => void;
}

export function DeckDialog({ open, decks, deck, onClose }: DeckDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const createDeck = useSetAtom(createDeckAtom);
  const updateDeck = useSetAtom(updateDeckAtom);
  const [name, setName] = useState('');
  const [language, setLanguage] = useState<Language>('ja');
  const [glyph, setGlyph] = useState('会');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = Boolean(deck);
  const forbiddenParents = deck ? subtreeIds(decks, deck.id) : new Set<number>();
  const parentOptions = decks.filter((candidate) => !forbiddenParents.has(candidate.id));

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
    setName(deck?.name ?? '');
    setLanguage(deck?.language ?? 'ja');
    setGlyph(deck?.glyph ?? '会');
    setDescription(deck?.description ?? '');
    setParentId(deck?.parentId ?? null);
    setError(null);
  }, [open, deck]);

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

    if (parentId !== null && forbiddenParents.has(parentId)) {
      setError('Không thể chọn chính bộ thẻ hoặc bộ thẻ con làm bộ thẻ cha.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const input = {
        name: trimmedName,
        language,
        glyph: glyph.trim() || (language === 'ja' ? '会' : 'EN'),
        description: description.trim(),
        parentId,
      };

      if (deck) await updateDeck(deck.id, input);
      else await createDeck(input);
      onClose();
    } catch {
      setError('Không lưu được bộ thẻ. Thử lại.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog ref={dialogRef} onClose={onClose} onCancel={onClose} aria-labelledby="deck-dialog-title">
      <Head>
        <Title id="deck-dialog-title">{isEdit ? 'Sửa bộ thẻ' : 'Tạo bộ thẻ'}</Title>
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

        <Field>
          <Label htmlFor="deck-parent">Bộ thẻ cha</Label>
          <Select
            id="deck-parent"
            value={parentId === null ? '' : String(parentId)}
            onChange={(event) => {
              const value = event.target.value;
              setParentId(value === '' ? null : Number(value));
            }}
          >
            <option value="">Không có (bộ thẻ gốc)</option>
            {parentOptions.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>{candidate.name}</option>
            ))}
          </Select>
        </Field>

        {error ? <ErrorText id="deck-error" role="alert">{error}</ErrorText> : null}

        <Actions>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" disabled={saving}>
            {saving
              ? (isEdit ? 'Đang lưu…' : 'Đang tạo…')
              : (isEdit ? 'Lưu thay đổi' : 'Tạo bộ thẻ')}
          </Button>
        </Actions>
      </Form>
    </Dialog>
  );
}
