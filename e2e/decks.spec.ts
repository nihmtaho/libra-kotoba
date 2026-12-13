import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

function deckCard(page: Page, name: string) {
  return page.getByRole('listitem').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });
}

async function goLibrary(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Thư viện', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Tạo bộ thẻ' })).toBeVisible();
}

async function createQuickDeck(page: Page, name: string, language: 'ja' | 'en' = 'ja') {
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

async function addNote(
  page: Page,
  input: {
    expression: string;
    reading: string;
    meaning: string;
    example?: string;
  },
) {
  await page.getByRole('button', { name: 'Thêm ghi chú' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Ghi chú mới' })).toBeVisible();
  await dialog.getByLabel('Biểu thức', { exact: true }).fill(input.expression);
  await dialog.getByLabel('Cách đọc', { exact: true }).fill(input.reading);
  await dialog.getByLabel('Nghĩa (VI)', { exact: true }).fill(input.meaning);
  if (input.example) {
    await dialog.getByLabel('Ví dụ (JP)', { exact: true }).fill(input.example);
  }
  await dialog.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(dialog).toBeHidden();
}

async function goDecks(page: Page) {
  await goLibrary(page);
}

async function openDeckMenu(page: Page, deck: string) {
  await deckCard(page, deck).getByRole('button', { name: `Tuỳ chọn ${deck}` }).click();
}

test('create and reload', async ({ page }) => {
  await page.goto('/');
  await goLibrary(page);

  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Tên bộ thẻ')).toHaveValue('');
  await dialog.getByLabel('Tên bộ thẻ').fill('Ôn thi JLPT N2');
  await expect(dialog.getByLabel('Tên bộ thẻ')).toHaveValue('Ôn thi JLPT N2');
  await dialog.getByLabel('Ký hiệu').fill('試');
  await expect(dialog.getByLabel('Ký hiệu')).toHaveValue('試');
  await dialog.getByLabel('Mô tả').fill('Từ vựng và mẫu câu cho kỳ thi N2.');
  await expect(dialog.getByLabel('Mô tả')).toHaveValue('Từ vựng và mẫu câu cho kỳ thi N2.');
  await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();

  await expect(deckCard(page, 'Ôn thi JLPT N2')).toBeVisible();

  await page.reload();
  await goLibrary(page);

  await expect(deckCard(page, 'Ôn thi JLPT N2')).toBeVisible();
});

test('nested decks', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  const stamp = Date.now().toString(36);
  const parent = `Bộ thẻ cha ${stamp}`;
  const child = `Bộ thẻ con ${stamp}`;
  const card = (name: string) => page.getByRole('listitem').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });

  async function createDeck(name: string, parentName?: string) {
    await goLibrary(page);
    await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Tên bộ thẻ')).toHaveValue('');
    await dialog.getByLabel('Tên bộ thẻ').fill(name);
    await expect(dialog.getByLabel('Tên bộ thẻ')).toHaveValue(name);
    if (parentName) {
      await dialog.getByRole('combobox', { name: 'Bộ thẻ cha' }).selectOption({ label: parentName });
    }
    await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();
    await expect(dialog).toBeHidden();
  }

  await page.goto('/');
  await goLibrary(page);
  await createDeck(parent);
  await createDeck(child, parent);

  await expect(card(child)).toContainText(`thuộc ${parent}`);

  await page.reload();
  await goLibrary(page);
  await expect(card(child)).toContainText(`thuộc ${parent}`);
  await expect(card(parent)).toBeVisible();

  expect(consoleErrors).toEqual([]);
});

test('edit and delete', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const names = {
    editOld: `Bộ thẻ sửa ${stamp}`,
    editNew: `Bộ thẻ đã sửa ${stamp}`,
    plain: `Bộ thẻ xoá ${stamp}`,
    promoteParent: `Cha promote ${stamp}`,
    promoteChild: `Con promote ${stamp}`,
    cascadeParent: `Cha cascade ${stamp}`,
    cascadeChild: `Con cascade ${stamp}`,
    guardParent: `Cha guard ${stamp}`,
    guardChild: `Con guard ${stamp}`,
  };

  const card = (name: string) => page.getByRole('listitem').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });

  async function createDeck(name: string, description: string, parent?: string) {
    await goLibrary(page);
    await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Tên bộ thẻ')).toHaveValue('');
    await dialog.getByLabel('Tên bộ thẻ').fill(name);
    await expect(dialog.getByLabel('Tên bộ thẻ')).toHaveValue(name);
    await dialog.getByLabel('Mô tả').fill(description);
    await expect(dialog.getByLabel('Mô tả')).toHaveValue(description);
    if (parent) {
      await dialog.getByRole('combobox', { name: 'Bộ thẻ cha' }).selectOption({ label: parent });
    }
    await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();
    await expect(dialog).toBeHidden();
    await expect(card(name)).toBeVisible();
  }

  async function editDeck(name: string) {
    await openDeckMenu(page, name);
    await page.getByRole('menuitem', { name: 'Sửa bộ thẻ' }).click();
  }

  async function deleteDeck(name: string) {
    await openDeckMenu(page, name);
    await page.getByRole('menuitem', { name: 'Xoá bộ thẻ' }).click();
  }

  await page.goto('/');
  await goLibrary(page);

  // Create → edit name/description → reload.
  await createDeck(names.editOld, 'Mô tả cũ');
  await editDeck(names.editOld);

  const editDialog = page.getByRole('dialog');
  await expect(editDialog.getByRole('heading', { name: 'Sửa bộ thẻ' })).toBeVisible();
  await expect(editDialog.getByLabel('Tên bộ thẻ')).toHaveValue(names.editOld);
  await editDialog.getByLabel('Tên bộ thẻ').fill(names.editNew);
  await expect(editDialog.getByLabel('Tên bộ thẻ')).toHaveValue(names.editNew);
  await editDialog.getByLabel('Mô tả').fill('Mô tả mới');
  await expect(editDialog.getByLabel('Mô tả')).toHaveValue('Mô tả mới');
  await editDialog.getByRole('button', { name: 'Lưu thay đổi' }).click();

  await expect(editDialog).toBeHidden();
  await expect(card(names.editNew)).toContainText('Mô tả mới');
  await expect(card(names.editOld)).toHaveCount(0);

  await page.reload();
  await goLibrary(page);
  await expect(card(names.editNew)).toContainText('Mô tả mới');

  // Delete a deck with no children.
  await createDeck(names.plain, 'Bộ thẻ không có con');
  await deleteDeck(names.plain);

  const deleteDialog = page.getByRole('dialog');
  await expect(deleteDialog.getByRole('heading', { name: 'Xoá bộ thẻ?' })).toBeVisible();
  await expect(deleteDialog.getByRole('button', { name: 'Huỷ' })).toBeVisible();
  await expect(deleteDialog.getByRole('button', { name: 'Xoá luôn deck con' })).toHaveCount(0);
  await deleteDialog.getByRole('button', { name: 'Xoá bộ thẻ' }).click();

  await expect(deleteDialog).toBeHidden();
  await expect(card(names.plain)).toHaveCount(0);

  // Parent + child: delete parent, promote the child, reload.
  await createDeck(names.promoteParent, 'Cha promote');
  await createDeck(names.promoteChild, 'Con promote', names.promoteParent);

  await card(names.promoteParent).getByRole('button', { name: `Tuỳ chọn ${names.promoteParent}` }).click();
  await page.getByRole('menuitem', { name: 'Xoá bộ thẻ' }).click();
  await expect(deleteDialog.getByRole('button', { name: 'Chuyển deck con lên cấp trên' })).toBeVisible();
  await expect(deleteDialog.getByRole('button', { name: 'Xoá luôn deck con' })).toBeVisible();
  await deleteDialog.getByRole('button', { name: 'Chuyển deck con lên cấp trên' }).click();

  await expect(deleteDialog).toBeHidden();
  await expect(card(names.promoteParent)).toHaveCount(0);
  await expect(card(names.promoteChild)).toBeVisible();

  await page.reload();
  await goLibrary(page);
  await expect(card(names.promoteChild)).toBeVisible();
  await expect(card(names.promoteParent)).toHaveCount(0);

  // Parent + child: delete parent and the whole subtree.
  await createDeck(names.cascadeParent, 'Cha cascade');
  await createDeck(names.cascadeChild, 'Con cascade', names.cascadeParent);

  await deleteDeck(names.cascadeParent);
  await deleteDialog.getByRole('button', { name: 'Xoá luôn deck con' }).click();

  await expect(deleteDialog).toBeHidden();
  await expect(card(names.cascadeParent)).toHaveCount(0);
  await expect(card(names.cascadeChild)).toHaveCount(0);

  await page.reload();
  await goLibrary(page);
  await expect(card(names.cascadeParent)).toHaveCount(0);
  await expect(card(names.cascadeChild)).toHaveCount(0);

  // Editing a parent must not offer itself or its child as the parent.
  await createDeck(names.guardParent, 'Cha guard');
  await createDeck(names.guardChild, 'Con guard', names.guardParent);

  await editDeck(names.guardParent);
  const guardDialog = page.getByRole('dialog');
  const parentSelect = guardDialog.getByRole('combobox', { name: 'Bộ thẻ cha' });

  await expect(parentSelect.getByRole('option', { name: names.guardParent, exact: true })).toHaveCount(0);
  await expect(parentSelect.getByRole('option', { name: names.guardChild, exact: true })).toHaveCount(0);
  await expect(parentSelect.getByRole('option', { name: 'Không có (bộ thẻ gốc)' })).toHaveCount(1);

  await guardDialog.getByRole('button', { name: 'Huỷ' }).click();
  await expect(guardDialog).toBeHidden();
});

test('deck: quick study', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Học nhanh ${stamp}`;
  const expression = '準備';
  const reading = 'じゅんび';
  const meaning = 'Chuẩn bị';
  const example = '旅行の準備をします。';

  await page.goto('/');
  await createQuickDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, { expression, reading, meaning, example });

  await goDecks(page);
  await deckCard(page, deck)
    .getByRole('button', { name: `Học nhanh Flashcard: ${deck}` })
    .click();

  await expect(page.getByRole('heading', { level: 1, name: /Flashcard/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bắt đầu học' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Lật thẻ' })).toContainText(expression);

  await page.keyboard.press('Space');
  await expect(page.getByText(meaning)).toBeVisible();
  await page.getByRole('button', { name: /^Được / }).click();

  await goDecks(page);
  await expect(deckCard(page, deck)).toBeVisible();
});

test('deck: quick study updates stats', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Học nhanh ${stamp}`;
  const expression = '準備';
  const reading = 'じゅんび';
  const meaning = 'Chuẩn bị';
  const example = '旅行の準備をします。';

  await page.goto('/');
  await createQuickDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, { expression, reading, meaning, example });

  await goDecks(page);
  await deckCard(page, deck)
    .getByRole('button', { name: `Học nhanh Flashcard: ${deck}` })
    .click();

  await expect(page.getByRole('heading', { level: 1, name: /Flashcard/ })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByText(meaning)).toBeVisible();
  await page.getByRole('button', { name: /^Được / }).click();

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText(/2\s*mới/);

  await page.setViewportSize({ width: 390, height: 844 });
  const quick = deckCard(page, deck)
    .getByRole('button', { name: `Học nhanh Flashcard: ${deck}` });
  await expect(quick).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  const rightEdge = await quick.evaluate((button) => button.getBoundingClientRect().right);
  expect(rightEdge).toBeLessThanOrEqual(390);
});

test('persistence warning', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.storage.persist = () => Promise.resolve(false);
  });

  await page.goto('/');
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Cài đặt', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cài đặt' })).toBeVisible();

  const warning = page.getByRole('status');
  await expect(warning).toContainText('Trình duyệt có thể dọn dữ liệu');
  await expect(warning).toContainText('Hãy sao lưu định kỳ');

  await goLibrary(page);
  const create = page.getByRole('button', { name: 'Tạo bộ thẻ' }).first();
  await expect(create).toBeEnabled();
  await create.click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('storage error', async ({ page }) => {
  await page.route('**/worker.ts*', (route) => route.abort());

  await page.goto('/');

  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Không mở được dữ liệu cục bộ.');
  await expect(alert.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toBeVisible();
});
