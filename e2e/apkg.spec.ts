import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const fixture = fileURLToPath(new URL('./fixtures/minimal.apkg', import.meta.url));

function deckCard(page: Page, name: string) {
  return page.getByRole('article').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });
}

async function goDecks(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Bộ thẻ', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Bộ thẻ/ })).toBeVisible();
}

async function importFile(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập .apkg' }).click();
  await (await chooser).setFiles(file);
}

test('apkg: import', async ({ page }) => {
  await page.goto('/');
  await importFile(page, fixture);

  const report = page.getByRole('status').filter({ hasText: 'Đã nhập' });
  await expect(report).toContainText('1 ghi chú');
  await expect(report).toContainText('1 card');

  await expect(deckCard(page, 'Vocab')).toBeVisible();
  await page.getByRole('button', { name: 'Mở ghi chú: Vocab' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Ghi chú/ })).toBeVisible();

  const note = page.getByRole('row').filter({ hasText: '日本語' });
  await expect(note).toContainText('hello');
  await expect(note).toContainText('#a');

  await goDecks(page);
  await expect(deckCard(page, 'Vocab')).toContainText('1 mới');

  await page.reload();
  await expect(deckCard(page, 'Vocab')).toContainText('1 mới');
  await page.getByRole('button', { name: 'Mở ghi chú: Vocab' }).click();
  await expect(page.getByRole('row').filter({ hasText: '日本語' })).toContainText('#a');
});

test('apkg: typing', async ({ page }) => {
  await page.goto('/');
  await importFile(page, fixture);
  await expect(deckCard(page, 'Vocab')).toBeVisible();

  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Gõ từ', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Gõ từ/ })).toBeVisible();
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await page.getByRole('button', { name: 'Tự do' }).click();

  const input = page.getByLabel('Gõ cả biểu thức');
  await input.fill('日本語');
  await input.press('Enter');
  await expect(page.getByText(/Đúng 1\s*\/\s*1/)).toBeVisible();
});

test('apkg: invalid file', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(0);

  await importFile(page, {
    name: 'hong.apkg',
    mimeType: 'application/zip',
    buffer: Buffer.from('not a zip file'),
  });

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Mở ghi chú: Vocab' })).toHaveCount(0);
});

test('apkg: mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Nhập .apkg' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
