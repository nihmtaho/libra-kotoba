import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

function noteRow(page: Page, expression: string) {
  return page.getByRole('row').filter({ hasText: expression });
}

async function goLibrary(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Thư viện', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Tạo bộ thẻ' })).toBeVisible();
}

async function createDeck(page: Page, name: string) {
  await goLibrary(page);
  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên bộ thẻ').fill(name);
  await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();
  await expect(dialog).toBeHidden();
}

async function openDeck(page: Page, deck: Locator) {
  await deck.getByRole('button', { name: /^Mở ghi chú:/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Ghi chú/ })).toBeVisible();
}

async function importDeckJson(page: Page, file: string) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Tệp deck (.json)' }).click();
  await (await chooser).setFiles(file);
}

async function exportFromNotes(page: Page, item: 'Xuất JSON' | 'Xuất CSV') {
  await page.getByRole('button', { name: 'Nhập / xuất' }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

async function addNote(
  page: Page,
  input: { expression: string; reading: string; meaning: string; example: string },
) {
  await page.getByRole('button', { name: 'Thêm ghi chú' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Ghi chú mới' })).toBeVisible();
  await dialog.getByLabel('Biểu thức', { exact: true }).fill(input.expression);
  await dialog.getByLabel('Cách đọc', { exact: true }).fill(input.reading);
  await dialog.getByLabel('Nghĩa (VI)', { exact: true }).fill(input.meaning);
  await dialog.getByLabel('Ví dụ (JP)', { exact: true }).fill(input.example);
  await dialog.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(dialog).toBeHidden();
}

test('deck: export and import', async ({ page }, testInfo) => {
  const stamp = Date.now().toString(36);
  const shareName = `Chia sẻ ${stamp}`;
  const csvName = `CSV ${stamp}`;
  const expression = '準備';
  const reading = 'じゅんび';
  const meaning = 'Chuẩn bị';
  const example = '旅行の準備をします。';

  await page.goto('/');
  await createDeck(page, shareName);
  await openDeck(page, page.getByRole('listitem').filter({ hasText: shareName }));
  await addNote(page, { expression, reading, meaning, example });

  const jsonDownload = page.waitForEvent('download');
  await exportFromNotes(page, 'Xuất JSON');
  const jsonPath = testInfo.outputPath('chia-se.json');
  await (await jsonDownload).saveAs(jsonPath);

  await goLibrary(page);
  await importDeckJson(page, jsonPath);

  const shareRows = page.getByRole('listitem').filter({ hasText: shareName });
  await expect(shareRows).toHaveCount(2);
  await openDeck(page, shareRows.last());
  await expect(noteRow(page, expression)).toContainText(meaning);

  await goLibrary(page);
  await openDeck(page, shareRows.first());
  const csvDownload = page.waitForEvent('download');
  await exportFromNotes(page, 'Xuất CSV');
  const csvPath = testInfo.outputPath('chia-se.csv');
  await (await csvDownload).saveAs(csvPath);

  await goLibrary(page);
  await createDeck(page, csvName);
  const csvRow = page.getByRole('listitem').filter({ hasText: csvName });
  await openDeck(page, csvRow);

  const csvChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập / xuất' }).click();
  await page.getByRole('menuitem', { name: 'Nhập CSV' }).click();
  await (await csvChooser).setFiles(csvPath);
  await expect(noteRow(page, expression)).toContainText(meaning);

  await goLibrary(page);
  await expect(csvRow).toContainText(/1\s*ghi chú/);
  await expect(csvRow).toContainText(/3\s*mới/);

  await page.reload();
  await goLibrary(page);
  await expect(page.getByRole('listitem').filter({ hasText: shareName })).toHaveCount(2);
  await expect(page.getByRole('listitem').filter({ hasText: csvName })).toContainText(/1\s*ghi chú/);
  await openDeck(page, page.getByRole('listitem').filter({ hasText: csvName }));
  await expect(noteRow(page, expression)).toContainText(meaning);
});

test('deck: import errors', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deckName = `Lỗi ${stamp}`;

  await page.goto('/');
  await createDeck(page, deckName);
  await openDeck(page, page.getByRole('listitem').filter({ hasText: deckName }));
  await expect(page.getByText('Chưa có ghi chú.')).toBeVisible();

  const csv = [
    'Biểu thức,Cách đọc,Nghĩa (VI)',
    '準備,じゅんび,Chuẩn bị',
    '食べる,たべる,',
  ].join('\n');
  const csvChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập / xuất' }).click();
  await page.getByRole('menuitem', { name: 'Nhập CSV' }).click();
  await (await csvChooser).setFiles({
    name: 'loi.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv),
  });

  await expect(page.getByRole('alert')).toContainText('Dòng lỗi: 3');
  await expect(page.getByText('Chưa có ghi chú.')).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(0);

  await goLibrary(page);
  const rows = page.getByRole('listitem');
  await expect(rows).toHaveCount(1);

  const jsonChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Tệp deck (.json)' }).click();
  await (await jsonChooser).setFiles({
    name: 'sai.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"format":"nope"}'),
  });

  await expect(page.getByRole('alert')).toContainText(
    'Tệp deck không hợp lệ hoặc khác phiên bản.',
  );
  await expect(rows).toHaveCount(1);
});

test('deck: export layout', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deckName = `Bố cục ${stamp}`;

  await page.goto('/');
  await createDeck(page, deckName);
  await openDeck(page, page.getByRole('listitem').filter({ hasText: deckName }));

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.getByRole('button', { name: 'Nhập / xuất' }).click();
  await expect(page.getByRole('menuitem', { name: 'Xuất JSON' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Xuất CSV' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Nhập CSV' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('navigation', { name: 'Điều hướng di động' })
    .getByRole('button', { name: 'Thư viện' })
    .click();
  await expect(page.getByRole('button', { name: 'Nhập', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
