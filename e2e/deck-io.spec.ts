import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

function noteRow(page: Page, expression: string) {
  return page.getByRole('row').filter({ hasText: expression });
}

async function createDeck(page: Page, name: string) {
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

async function goDecks(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Bộ thẻ', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Bộ thẻ/ })).toBeVisible();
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
  await openDeck(page, page.getByRole('article').filter({ hasText: shareName }));
  await addNote(page, { expression, reading, meaning, example });

  const jsonDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất JSON' }).click();
  const jsonPath = testInfo.outputPath('chia-se.json');
  await (await jsonDownload).saveAs(jsonPath);

  await goDecks(page);
  const jsonChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập deck' }).click();
  await (await jsonChooser).setFiles(jsonPath);

  const shareArticles = page.getByRole('article').filter({ hasText: shareName });
  await expect(shareArticles).toHaveCount(2);
  await openDeck(page, shareArticles.last());
  await expect(noteRow(page, expression)).toContainText(meaning);

  await goDecks(page);
  await openDeck(page, shareArticles.first());
  const csvDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất CSV' }).click();
  const csvPath = testInfo.outputPath('chia-se.csv');
  await (await csvDownload).saveAs(csvPath);

  await goDecks(page);
  await createDeck(page, csvName);
  const csvArticle = page.getByRole('article').filter({ hasText: csvName });
  await openDeck(page, csvArticle);

  const csvChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập CSV' }).click();
  await (await csvChooser).setFiles(csvPath);
  await expect(noteRow(page, expression)).toContainText(meaning);

  await goDecks(page);
  await expect(csvArticle).toContainText('1 ghi chú');
  await expect(csvArticle).toContainText('3 mới');

  await page.reload();
  await expect(page.getByRole('article').filter({ hasText: shareName })).toHaveCount(2);
  await expect(page.getByRole('article').filter({ hasText: csvName })).toContainText('1 ghi chú');
  await openDeck(page, page.getByRole('article').filter({ hasText: csvName }));
  await expect(noteRow(page, expression)).toContainText(meaning);
});

test('deck: import errors', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deckName = `Lỗi ${stamp}`;

  await page.goto('/');
  await createDeck(page, deckName);
  await openDeck(page, page.getByRole('article').filter({ hasText: deckName }));
  await expect(page.getByText('Chưa có ghi chú.')).toBeVisible();

  const csv = [
    'Biểu thức,Cách đọc,Nghĩa (VI)',
    '準備,じゅんび,Chuẩn bị',
    '食べる,たべる,',
  ].join('\n');
  const csvChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập CSV' }).click();
  await (await csvChooser).setFiles({
    name: 'loi.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv),
  });

  await expect(page.getByRole('alert')).toContainText('Dòng lỗi: 3');
  await expect(page.getByText('Chưa có ghi chú.')).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(0);

  await goDecks(page);
  const articles = page.getByRole('article');
  await expect(articles).toHaveCount(1);

  const jsonChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập deck' }).click();
  await (await jsonChooser).setFiles({
    name: 'sai.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"format":"nope"}'),
  });

  await expect(page.getByRole('alert')).toContainText(
    'Tệp deck không hợp lệ hoặc khác phiên bản.',
  );
  await expect(articles).toHaveCount(1);
});

test('deck: export layout', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deckName = `Bố cục ${stamp}`;

  await page.goto('/');
  await createDeck(page, deckName);
  await openDeck(page, page.getByRole('article').filter({ hasText: deckName }));

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await expect(page.getByRole('button', { name: 'Xuất JSON' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xuất CSV' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nhập CSV' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Điều hướng di động' })
    .getByRole('button', { name: 'thẻ' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Bộ thẻ/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nhập deck' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
