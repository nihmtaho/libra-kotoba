import { expect, test } from '@playwright/test';

test('create and reload', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên bộ thẻ').fill('Ôn thi JLPT N2');
  await dialog.getByLabel('Ký hiệu').fill('試');
  await dialog.getByLabel('Mô tả').fill('Từ vựng và mẫu câu cho kỳ thi N2.');
  await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();

  await expect(page.getByText('Ôn thi JLPT N2', { exact: true })).toBeVisible();

  await page.reload();

  await expect(page.getByText('Ôn thi JLPT N2', { exact: true })).toBeVisible();
});
