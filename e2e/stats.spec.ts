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

async function goFlash(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Hôm nay', exact: true })
    .click();
  await page.getByRole('group', { name: 'Chọn chế độ học' })
    .getByRole('button', { name: 'Flashcard', exact: true })
    .click();
  await page.getByRole('button', { name: 'Ôn ngay' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Flashcard' })).toBeVisible();
}

async function createDeck(page: Page, name: string) {
  await goLibrary(page);
  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên bộ thẻ').fill(name);
  await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();
  await expect(dialog).toBeHidden();
  await expect(deckCard(page, name)).toBeVisible();
}

async function addNote(page: Page, deck: string) {
  await page.getByRole('button', { name: `Mở ghi chú: ${deck}` }).click();
  await page.getByRole('button', { name: 'Thêm ghi chú' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Biểu thức', { exact: true }).fill('準備');
  await dialog.getByLabel('Cách đọc', { exact: true }).fill('じゅんび');
  await dialog.getByLabel('Nghĩa (VI)', { exact: true }).fill('Chuẩn bị');
  await dialog.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(dialog).toBeHidden();
}

async function goStats(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Thống kê', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Thống kê/ })).toBeVisible();
}

function todayKey(): string {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

test('stats: heatmap, streak, retention and forecast', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  const stamp = Date.now().toString(36);
  const deck = `Thống kê ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck);
  await addNote(page, deck);

  await goFlash(page);
  await expect(page.getByRole('button', { name: 'Lật thẻ' })).toContainText('準備');
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: /^Được / }).click();

  await goStats(page);
  await expect(page.getByText('1 ngày liên tiếp')).toBeVisible();
  await expect(page.getByRole('img', { name: `${todayKey()}: 1 lượt ôn` })).toBeVisible();
  await expect(page.getByText('100%')).toBeVisible();
  await expect(page.getByText('1/1 lượt nhớ')).toBeVisible();
  await expect(page.getByText('1 thẻ đến hạn')).toBeVisible();

  await page.getByLabel('Bộ thẻ').selectOption({ label: deck });
  await expect(page.getByText('100%')).toBeVisible();
  await page.getByRole('button', { name: '30 ngày' }).click();
  await expect(page.getByText('1/1 lượt nhớ')).toBeVisible();

  await page.reload();
  await goStats(page);
  await expect(page.getByText('1 ngày liên tiếp')).toBeVisible();
  await expect(page.getByText('100%')).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('navigation', { name: 'Điều hướng di động' })
    .getByRole('button', { name: 'Thống kê' })).toBeVisible();
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(390);

  expect(consoleErrors).toEqual([]);
});
