import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const fixture = fileURLToPath(new URL('./fixtures/minimal.apkg', import.meta.url));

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

async function goType(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Hôm nay', exact: true })
    .click();
  await page.getByRole('group', { name: 'Chọn chế độ học' })
    .getByRole('button', { name: 'Gõ từ', exact: true })
    .click();
  await page.getByRole('button', { name: 'Ôn ngay' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Gõ từ' })).toBeVisible();
}

async function importFile(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  await goLibrary(page);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Anki (.apkg)' }).click();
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

  await goLibrary(page);
  await expect(deckCard(page, 'Vocab')).toContainText(/1\s*mới/);

  await page.reload();
  await goLibrary(page);
  await expect(deckCard(page, 'Vocab')).toContainText(/1\s*mới/);
  await page.getByRole('button', { name: 'Mở ghi chú: Vocab' }).click();
  await expect(page.getByRole('row').filter({ hasText: '日本語' })).toContainText('#a');
});

test('apkg: typing', async ({ page }) => {
  await page.goto('/');
  await importFile(page, fixture);
  await expect(deckCard(page, 'Vocab')).toBeVisible();

  await goType(page);
  await page.getByRole('button', { name: 'Tự do' }).click();

  const input = page.getByLabel('Gõ cả biểu thức');
  await input.fill('日本語');
  await input.press('Enter');
  await expect(page.getByText(/Đúng 1\s*\/\s*1/)).toBeVisible();
});

test('apkg: invalid file', async ({ page }) => {
  await page.goto('/');
  await goLibrary(page);
  await expect(page.getByRole('listitem')).toHaveCount(0);

  await importFile(page, {
    name: 'hong.apkg',
    mimeType: 'application/zip',
    buffer: Buffer.from('not a zip file'),
  });

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Mở ghi chú: Vocab' })).toHaveCount(0);
});

test('apkg: mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await page.getByRole('navigation', { name: 'Điều hướng di động' })
    .getByRole('button', { name: 'Thư viện' })
    .click();
  await expect(page.getByRole('button', { name: 'Nhập', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
