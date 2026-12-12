import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

function deckCard(page: Page, name: string) {
  return page.getByRole('listitem').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });
}

function deckLink(page: Page, name: string) {
  return page.getByRole('button', { name: `Mở ghi chú: ${name}` });
}

async function goLibrary(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Thư viện', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Tạo bộ thẻ' })).toBeVisible();
}

async function goSettings(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Cài đặt', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cài đặt' })).toBeVisible();
}

async function createDeck(page: Page, name: string) {
  await goLibrary(page);
  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên bộ thẻ').fill(name);
  await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();
  await expect(dialog).toBeHidden();
  await expect(deckLink(page, name)).toBeVisible();
}

async function openNotes(page: Page, deck: string) {
  await deckLink(page, deck).click();
  await expect(page.getByRole('heading', { level: 1, name: /Ghi chú/ })).toBeVisible();
}

test('backup: export and restore', async ({ page }, testInfo) => {
  const stamp = Date.now().toString(36);
  const firstDeck = `Sao lưu ${stamp}`;
  const secondDeck = `Tạm ${stamp}`;
  const expression = '準備';
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=',
    'base64',
  );

  await page.goto('/');
  await createDeck(page, firstDeck);
  await openNotes(page, firstDeck);

  await page.getByRole('button', { name: 'Thêm ghi chú' }).click();
  const noteDialog = page.getByRole('dialog');
  await expect(noteDialog.getByRole('heading', { name: 'Ghi chú mới' })).toBeVisible();
  await noteDialog.getByLabel('Biểu thức', { exact: true }).fill(expression);
  await noteDialog.getByLabel('Cách đọc', { exact: true }).fill('じゅんび');
  await noteDialog.getByLabel('Nghĩa (VI)', { exact: true }).fill('Chuẩn bị');
  await noteDialog.getByLabel('Ví dụ (JP)', { exact: true }).fill('旅行の準備をします。');
  await noteDialog.getByLabel('Chọn ảnh').setInputFiles({
    name: 'anh.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(noteDialog.getByRole('img', { name: `Minh hoạ cho ${expression}` })).toBeVisible();
  await noteDialog.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(noteDialog).toBeHidden();

  await goLibrary(page);
  await deckCard(page, firstDeck)
    .getByRole('button', { name: `Học nhanh Flashcard: ${firstDeck}` })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Flashcard/ })).toBeVisible();
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: /^Được / }).click();
  await goLibrary(page);
  await expect(deckCard(page, firstDeck)).toContainText(/2\s*mới/);

  await goSettings(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Sao lưu dữ liệu' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^kotoba-\d{4}-\d{2}-\d{2}\.json\.gz$/);
  const backupPath = testInfo.outputPath('backup.json.gz');
  await download.saveAs(backupPath);

  await goLibrary(page);
  await createDeck(page, secondDeck);
  await expect(deckLink(page, secondDeck)).toBeVisible();

  await goSettings(page);
  await page.getByLabel('Chọn tệp sao lưu').setInputFiles(backupPath);
  const restoreDialog = page.getByRole('dialog');
  await expect(restoreDialog.getByRole('heading', { name: 'Khôi phục dữ liệu?' })).toBeVisible();

  const reloaded = page.waitForEvent('load');
  await restoreDialog.getByRole('button', { name: 'Khôi phục' }).click();
  await reloaded;
  await goLibrary(page);

  await expect(deckLink(page, firstDeck)).toBeVisible();
  await expect(deckLink(page, secondDeck)).toHaveCount(0);
  await expect(deckCard(page, firstDeck)).toContainText(/2\s*mới/);

  await openNotes(page, firstDeck);
  await page.getByRole('button', { name: `Tuỳ chọn ${expression}` }).click();
  await page.getByRole('menuitem', { name: 'Sửa ghi chú' }).click();
  const edit = page.getByRole('dialog');
  await expect(edit.getByRole('img', { name: `Minh hoạ cho ${expression}` })).toBeVisible();
  await edit.getByRole('button', { name: 'Huỷ' }).click();
  await expect(edit).toBeHidden();
});

test('backup: reminder', async ({ page }) => {
  const stamp = Date.now().toString(36);

  await page.goto('/');
  await goSettings(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Cài đặt' })).toBeVisible();
  await expect(page.getByText('Chưa sao lưu dữ liệu.')).toHaveCount(0);

  await createDeck(page, `Nhắc ${stamp}`);
  await goSettings(page);
  await expect(page.getByText('Chưa sao lưu dữ liệu.')).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Sao lưu ngay' }).click();
  await downloadPromise;
  await expect(page.getByText('Chưa sao lưu dữ liệu.')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: 'Sao lưu dữ liệu' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Khôi phục dữ liệu' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('backup: invalid file', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Lỗi ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck);
  await goSettings(page);

  await page.getByLabel('Chọn tệp sao lưu').setInputFiles({
    name: 'khong-hop-le.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"format":"khac","version":9}'),
  });
  await expect(page.getByRole('alert')).toContainText('Tệp sao lưu không hợp lệ hoặc khác phiên bản.');
  await goLibrary(page);
  await expect(deckLink(page, deck)).toBeVisible();

  await goSettings(page);
  await page.getByLabel('Chọn tệp sao lưu').setInputFiles({
    name: 'khong-phai-json.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('không phải JSON'),
  });
  await expect(page.getByRole('alert')).toContainText('Không đọc được tệp sao lưu.');
  await goLibrary(page);
  await expect(deckLink(page, deck)).toBeVisible();

  await goSettings(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: 'Sao lưu dữ liệu' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Khôi phục dữ liệu' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
