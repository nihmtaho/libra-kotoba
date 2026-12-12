import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSetAtom } from 'jotai';
import styled from 'styled-components';
import type { DeckWithStats, Language } from '../../db/types';
import { DEFAULT_DECK_CONFIG } from '../../lib/srs';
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
    background: ${({ theme }) => theme.color.overlay};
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

const ConfigGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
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
  decks: DeckWithStats[];
  deck?: DeckWithStats | null;
  onClose: () => void;
}

export function DeckDialog({ decks, deck, onClose }: DeckDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const createDeck = useSetAtom(createDeckAtom);
  const updateDeck = useSetAtom(updateDeckAtom);
  const [name, setName] = useState(deck?.name ?? '');
  const [language, setLanguage] = useState<Language>(deck?.language ?? 'ja');
  const [glyph, setGlyph] = useState(deck?.glyph ?? '会');
  const [description, setDescription] = useState(deck?.description ?? '');
  const [parentId, setParentId] = useState<number | null>(deck?.parentId ?? null);
  const [newPerDay, setNewPerDay] = useState(String(
    deck?.config.newPerDay ?? DEFAULT_DECK_CONFIG.newPerDay,
  ));
  const [reviewsPerDay, setReviewsPerDay] = useState(String(
    deck?.config.reviewsPerDay ?? DEFAULT_DECK_CONFIG.reviewsPerDay,
  ));
  const [desiredRetention, setDesiredRetention] = useState(String(
    deck?.config.desiredRetention ?? DEFAULT_DECK_CONFIG.desiredRetention,
  ));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = Boolean(deck);
  const forbiddenParents = deck ? subtreeIds(decks, deck.id) : new Set<number>();
  const parentOptions = decks.filter((candidate) => !forbiddenParents.has(candidate.id));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    requestAnimationFrame(() => nameRef.current?.focus());
  }, []);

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

    const config = {
      newPerDay: Number(newPerDay),
      reviewsPerDay: Number(reviewsPerDay),
      desiredRetention: Number(desiredRetention),
    };

    if (!Number.isInteger(config.newPerDay) || config.newPerDay < 0) {
      setError('Thẻ mới mỗi ngày phải là số nguyên không âm.');
      return;
    }

    if (!Number.isInteger(config.reviewsPerDay) || config.reviewsPerDay < 0) {
      setError('Lượt ôn mỗi ngày phải là số nguyên không âm.');
      return;
    }

    if (
      !Number.isFinite(config.desiredRetention)
      || config.desiredRetention < 0.5
      || config.desiredRetention > 0.99
    ) {
      setError('Tỉ lệ nhớ phải từ 0.5 đến 0.99.');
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
        config,
      };

      const result = deck ? await updateDeck(deck.id, input) : await createDeck(input);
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

        <ConfigGrid>
          <Field>
            <Label htmlFor="deck-new-per-day">Thẻ mới mỗi ngày</Label>
            <Input
              id="deck-new-per-day"
              type="number"
              min={0}
              step={1}
              value={newPerDay}
              onChange={(event) => setNewPerDay(event.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor="deck-reviews-per-day">Lượt ôn mỗi ngày</Label>
            <Input
              id="deck-reviews-per-day"
              type="number"
              min={0}
              step={1}
              value={reviewsPerDay}
              onChange={(event) => setReviewsPerDay(event.target.value)}
            />
          </Field>
          <Field>
            <Label htmlFor="deck-retention">Tỉ lệ nhớ</Label>
            <Input
              id="deck-retention"
              type="number"
              min={0.5}
              max={0.99}
              step={0.01}
              value={desiredRetention}
              onChange={(event) => setDesiredRetention(event.target.value)}
            />
            <Hint>0.5–0.99</Hint>
          </Field>
        </ConfigGrid>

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
