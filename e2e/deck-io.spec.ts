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
