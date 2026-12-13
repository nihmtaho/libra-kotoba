import { expect, test, type Page } from '@playwright/test';

test('onboarding: sample deck from library', async ({ page }) => {
  await page.goto('/');
  await goLibrary(page);
  await expect(page.getByText('Chưa có bộ thẻ.')).toBeVisible();

  await page.getByRole('button', { name: 'Dùng bộ thẻ mẫu' }).click();
  const deck = deckCard(page, 'Nhập môn giao tiếp');
  await expect(deck).toBeVisible();
  await expect(deck).toContainText(/12\s*ghi chú/);
  await expect(deck).toContainText(/36\s*mới/);

  await page.reload();
  await goLibrary(page);
  await expect(deck).toBeVisible();

  await deck.getByRole('button', { name: 'Tuỳ chọn Nhập môn giao tiếp' }).click();
  await page.getByRole('menuitem', { name: 'Xoá bộ thẻ' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Xoá bộ thẻ?' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Xoá bộ thẻ' }).click();
  await expect(deck).toHaveCount(0);
  await expect(page.getByText('Chưa có bộ thẻ.')).toBeVisible();
});

test('onboarding: sample deck from today', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByText('Chưa có bộ thẻ nào')).toBeVisible();

  await page.getByRole('button', { name: 'Dùng bộ thẻ mẫu' }).click();
  await expect(page.getByRole('button', { name: 'Ôn ngay' })).toBeVisible();
  await page.getByRole('button', { name: 'Ôn ngay' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Flashcard' })).toBeVisible();
  await expect(page.getByLabel('Tiến độ')).toHaveText(/1 \/ \d+/);
  await expect(page.getByRole('button', { name: 'Lật thẻ' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

async function goLibrary(page: Page) {
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Thư viện', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Tạo bộ thẻ' })).toBeVisible();
}

function deckCard(page: Page, name: string) {
  return page.getByRole('listitem').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });
}
