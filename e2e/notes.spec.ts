import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

function deckCard(page: Page, name: string) {
  return page.getByRole('listitem').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });
}

function noteRow(page: Page, expression: string) {
  return page.getByRole('row').filter({ hasText: expression });
}

async function goLibrary(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Thư viện', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Tạo bộ thẻ' })).toBeVisible();
}

async function createDeck(page: Page, name: string, language: 'ja' | 'en' = 'ja') {
  await goLibrary(page);
  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên bộ thẻ').fill(name);
  if (language === 'en') {
    await dialog.getByLabel('Ngôn ngữ').selectOption({ label: 'Tiếng Anh' });
  }
  await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();
  await expect(dialog).toBeHidden();
  await expect(deckCard(page, name)).toBeVisible();
}

async function openNotes(page: Page, deck: string) {
  await page.getByRole('button', { name: `Mở ghi chú: ${deck}` }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Ghi chú/ })).toBeVisible();
}

async function goDecks(page: Page) {
  await goLibrary(page);
}

async function editDeck(page: Page, deck: string) {
  await deckCard(page, deck).getByRole('button', { name: `Tuỳ chọn ${deck}` }).click();
  await page.getByRole('menuitem', { name: 'Sửa bộ thẻ' }).click();
}

async function editNote(page: Page, expression: string) {
  await page.getByRole('button', { name: `Tuỳ chọn ${expression}` }).click();
  await page.getByRole('menuitem', { name: 'Sửa ghi chú' }).click();
}

async function deleteNote(page: Page, expression: string) {
  await page.getByRole('button', { name: `Tuỳ chọn ${expression}` }).click();
  await page.getByRole('menuitem', { name: 'Xoá ghi chú' }).click();
}

async function openNewNote(page: Page) {
  await page.getByRole('button', { name: 'Thêm ghi chú' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Ghi chú mới' })).toBeVisible();
  return dialog;
}

interface NoteInput {
  expression: string;
  reading: string;
  meaning: string;
  example?: string;
  tags?: string;
}

async function addNote(page: Page, input: NoteInput) {
  const dialog = await openNewNote(page);
  await dialog.getByLabel('Biểu thức', { exact: true }).fill(input.expression);
  await dialog.getByLabel('Cách đọc', { exact: true }).fill(input.reading);
  await dialog.getByLabel('Nghĩa (VI)', { exact: true }).fill(input.meaning);
  if (input.example) {
    await dialog.getByLabel('Ví dụ (JP)', { exact: true }).fill(input.example);
  }
  if (input.tags) {
    await dialog.getByLabel('Tag', { exact: true }).fill(input.tags);
  }
  await dialog.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(dialog).toBeHidden();
}

test('notes: add and reload', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  const stamp = Date.now().toString(36);
  const deck = `Ghi chú ${stamp}`;
  const expression = '準備';
  const reading = 'じゅんび';
  const example = '旅行の準備をします。';

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);

  await expect(page.getByText('Chưa có ghi chú.')).toBeVisible();
  await expect(page.getByText('Thêm ghi chú đầu tiên cho bộ thẻ này.')).toBeVisible();

  await addNote(page, {
    expression,
    reading,
    meaning: 'Chuẩn bị',
    example,
    tags: 'N5, giao tiếp',
  });

  const row = noteRow(page, expression);
  await expect(row).toBeVisible();
  await expect(row.locator('ruby')).toContainText(expression);
  await expect(row.locator('rt')).toHaveText(reading);
  await expect(row).toContainText('Chuẩn bị');
  await expect(row).toContainText('#n5');

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText(/1\s*ghi chú/);
  await expect(deckCard(page, deck)).toContainText(/3\s*mới/);

  await page.reload();
  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText(/1\s*ghi chú/);
  await openNotes(page, deck);
  await expect(noteRow(page, expression)).toContainText('Chuẩn bị');

  expect(consoleErrors).toEqual([]);
});

test('notes: search and filter', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Tìm ghi chú ${stamp}`;
  const first = { expression: '準備', reading: 'じゅんび', meaning: 'Chuẩn bị' };
  const second = { expression: '会議', reading: 'かいぎ', meaning: 'Cuộc họp' };

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);

  await addNote(page, { ...first, tags: 'N5, giao tiếp' });
  await addNote(page, { ...second, tags: 'công việc' });

  const search = page.getByLabel('Tìm ghi chú');
  await search.fill('CHUẨN BỊ');
  await expect(noteRow(page, first.expression)).toBeVisible();
  await expect(noteRow(page, second.expression)).toHaveCount(0);

  await search.fill('準備。');
  await expect(noteRow(page, first.expression)).toBeVisible();
  await expect(noteRow(page, second.expression)).toHaveCount(0);

  await search.fill('');
  await expect(noteRow(page, first.expression)).toBeVisible();
  await expect(noteRow(page, second.expression)).toBeVisible();

  const tag = page.getByRole('button', { name: 'Lọc theo tag n5' });
  await tag.click();
  await expect(tag).toHaveAttribute('aria-pressed', 'true');
  await expect(noteRow(page, first.expression)).toBeVisible();
  await expect(noteRow(page, second.expression)).toHaveCount(0);

  await tag.click();
  await expect(tag).toHaveAttribute('aria-pressed', 'false');
  await expect(noteRow(page, second.expression)).toBeVisible();

  const status = page.getByLabel('Trạng thái');
  await status.selectOption({ label: 'Ôn tập' });
  await expect(page.getByText('Không có ghi chú nào khớp.')).toBeVisible();

  await status.selectOption({ label: 'Mới' });
  await expect(noteRow(page, first.expression)).toBeVisible();
  await expect(noteRow(page, second.expression)).toBeVisible();

  await status.selectOption({ label: 'Tất cả trạng thái' });
  await page.getByRole('button', { name: 'Ghi chú', exact: true }).click();
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
});

test('notes: edit and delete', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Sửa ghi chú ${stamp}`;
  const expression = '準備';
  const example = '旅行の準備をします。';

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, {
    expression,
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
    example,
    tags: 'n5',
  });

  await editNote(page, expression);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Sửa ghi chú' })).toBeVisible();
  await expect(dialog.getByLabel('Biểu thức', { exact: true })).toHaveValue(expression);
  await expect(dialog.getByLabel('Câu cloze', { exact: true })).toHaveValue('旅行の{{c1::準備}}をします。');

  await dialog.getByLabel('Nghĩa (VI)', { exact: true }).fill('Sửa nghĩa');
  await dialog.getByRole('button', { name: 'Lưu ghi chú' }).click();
  await expect(dialog).toBeHidden();
  await expect(noteRow(page, expression)).toContainText('Sửa nghĩa');

  await page.reload();
  await goDecks(page);
  await openNotes(page, deck);
  await expect(noteRow(page, expression)).toContainText('Sửa nghĩa');

  await deleteNote(page, expression);
  const confirm = page.getByRole('dialog');
  await expect(confirm.getByRole('heading', { name: 'Xoá ghi chú?' })).toBeVisible();
  await expect(confirm).toContainText(expression);
  await confirm.getByRole('button', { name: 'Xoá ghi chú' }).click();

  await expect(confirm).toBeHidden();
  await expect(noteRow(page, expression)).toHaveCount(0);
  await expect(page.getByText('Chưa có ghi chú.')).toBeVisible();

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText(/0\s*ghi chú/);
  await expect(deckCard(page, deck)).toContainText(/0\s*mới/);
});

test('notes: language guard', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Đổi ngôn ngữ ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, {
    expression: '準備',
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
  });

  await goDecks(page);
  await editDeck(page, deck);

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Ngôn ngữ').selectOption({ label: 'Tiếng Anh' });
  await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();

  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText('Bộ thẻ đã có ghi chú');

  await dialog.getByRole('button', { name: 'Huỷ' }).click();
  await expect(dialog).toBeHidden();
  await expect(deckCard(page, deck)).toContainText('tiếng Nhật');
});

test('notes: reading suggestion', async ({ page }) => {
  test.setTimeout(120_000);

  const stamp = Date.now().toString(36);
  const deck = `Furigana ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);

  const dialog = await openNewNote(page);
  await dialog.getByLabel('Biểu thức', { exact: true }).fill('準備');

  const furigana = dialog.getByLabel('Furigana', { exact: true });
  const suggest = dialog.getByRole('button', { name: 'Gợi ý cách đọc' });
  await suggest.click();
  await expect(furigana).toHaveValue(/準備\[[ぁ-ん]+\]/, { timeout: 50_000 });
  await expect(suggest).toBeDisabled();

  await furigana.fill('準備[じゅんび]');
  await expect(furigana).toHaveValue('準備[じゅんび]');
});

test('notes: media', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Media ${stamp}`;
  const expression = '準備';
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=',
    'base64',
  );

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);

  const dialog = await openNewNote(page);
  await dialog.getByLabel('Biểu thức', { exact: true }).fill(expression);
  await dialog.getByLabel('Cách đọc', { exact: true }).fill('じゅんび');
  await dialog.getByLabel('Nghĩa (VI)', { exact: true }).fill('Chuẩn bị');
  await dialog.getByLabel('Chọn ảnh').setInputFiles({
    name: 'anh.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(dialog.getByRole('img', { name: `Minh hoạ cho ${expression}` })).toBeVisible();
  await dialog.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(dialog).toBeHidden();

  await page.reload();
  await goDecks(page);
  await openNotes(page, deck);
  await editNote(page, expression);

  const edit = page.getByRole('dialog');
  await expect(edit.getByRole('img', { name: `Minh hoạ cho ${expression}` })).toBeVisible();
  await edit.getByRole('button', { name: 'Huỷ' }).click();
  await expect(edit).toBeHidden();

  await deleteNote(page, expression);
  const confirm = page.getByRole('dialog');
  await confirm.getByRole('button', { name: 'Xoá ghi chú' }).click();
  await expect(page.getByText('Chưa có ghi chú.')).toBeVisible();
});
