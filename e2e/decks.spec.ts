import { expect, test } from '@playwright/test';

test('create and reload', async ({ page }) => {
  await page.goto('/');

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

  await expect(page.getByRole('article').filter({ hasText: 'Ôn thi JLPT N2' })).toBeVisible();

  await page.reload();

  await expect(page.getByRole('article').filter({ hasText: 'Ôn thi JLPT N2' })).toBeVisible();
});

test('nested decks', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  const stamp = Date.now().toString(36);
  const parent = `Bộ thẻ cha ${stamp}`;
  const child = `Bộ thẻ con ${stamp}`;
  const card = (name: string) => page.getByRole('article').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });

  async function createDeck(name: string, parentName?: string) {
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
  await createDeck(parent);
  await createDeck(child, parent);

  await expect(card(child)).toContainText(`trong ${parent}`);

  await page.reload();
  await expect(card(child)).toContainText(`trong ${parent}`);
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

  const card = (name: string) => page.getByRole('article').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });

  async function createDeck(name: string, description: string, parent?: string) {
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

  await page.goto('/');

  // Create → edit name/description → reload.
  await createDeck(names.editOld, 'Mô tả cũ');
  await card(names.editOld).getByRole('button', { name: 'Sửa', exact: true }).click();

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
  await expect(card(names.editNew)).toContainText('Mô tả mới');

  // Delete a deck with no children.
  await createDeck(names.plain, 'Bộ thẻ không có con');
  await card(names.plain).getByRole('button', { name: 'Xoá bộ thẻ' }).click();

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

  await card(names.promoteParent).getByRole('button', { name: 'Xoá bộ thẻ' }).click();
  await expect(deleteDialog.getByRole('button', { name: 'Chuyển deck con lên cấp trên' })).toBeVisible();
  await expect(deleteDialog.getByRole('button', { name: 'Xoá luôn deck con' })).toBeVisible();
  await deleteDialog.getByRole('button', { name: 'Chuyển deck con lên cấp trên' }).click();

  await expect(deleteDialog).toBeHidden();
  await expect(card(names.promoteParent)).toHaveCount(0);
  await expect(card(names.promoteChild)).toBeVisible();

  await page.reload();
  await expect(card(names.promoteChild)).toBeVisible();
  await expect(card(names.promoteParent)).toHaveCount(0);

  // Parent + child: delete parent and the whole subtree.
  await createDeck(names.cascadeParent, 'Cha cascade');
  await createDeck(names.cascadeChild, 'Con cascade', names.cascadeParent);

  await card(names.cascadeParent).getByRole('button', { name: 'Xoá bộ thẻ' }).click();
  await deleteDialog.getByRole('button', { name: 'Xoá luôn deck con' }).click();

  await expect(deleteDialog).toBeHidden();
  await expect(card(names.cascadeParent)).toHaveCount(0);
  await expect(card(names.cascadeChild)).toHaveCount(0);

  await page.reload();
  await expect(card(names.cascadeParent)).toHaveCount(0);
  await expect(card(names.cascadeChild)).toHaveCount(0);

  // Editing a parent must not offer itself or its child as the parent.
  await createDeck(names.guardParent, 'Cha guard');
  await createDeck(names.guardChild, 'Con guard', names.guardParent);

  await card(names.guardParent).getByRole('button', { name: 'Sửa', exact: true }).click();
  const guardDialog = page.getByRole('dialog');
  const parentSelect = guardDialog.getByRole('combobox', { name: 'Bộ thẻ cha' });

  await expect(parentSelect.getByRole('option', { name: names.guardParent, exact: true })).toHaveCount(0);
  await expect(parentSelect.getByRole('option', { name: names.guardChild, exact: true })).toHaveCount(0);
  await expect(parentSelect.getByRole('option', { name: 'Không có (bộ thẻ gốc)' })).toHaveCount(1);

  await guardDialog.getByRole('button', { name: 'Huỷ' }).click();
  await expect(guardDialog).toBeHidden();
});

test('persistence warning', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.storage.persist = () => Promise.resolve(false);
  });

  await page.goto('/');

  const warning = page.getByRole('status');
  await expect(warning).toContainText('không giữ dữ liệu lâu dài');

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
