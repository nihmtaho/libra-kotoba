import { expect, test, type Page } from '@playwright/test';

test('pwa: installable and offline', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toBeVisible();

  const manifest = await page.evaluate(() =>
    fetch('/manifest.webmanifest').then((response) => response.json()),
  );
  expect(manifest.name).toBe('Kotoba Deck Studio');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons).toHaveLength(3);
  for (const icon of manifest.icons) {
    const response = await page.request.get(icon.src);
    expect(response.status()).toBe(200);
  }
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest',
  );

  await goLibrary(page);
  const deck = `PWA ${Date.now().toString(36)}`;
  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên bộ thẻ').fill(deck);
  await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();
  await expect(dialog).toBeHidden();
  const deckCard = page.getByRole('listitem').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${deck}` }),
  });
  await expect(deckCard).toBeVisible();

  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload({ waitUntil: 'domcontentloaded' });
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toBeVisible();
  await goLibrary(page);
  await expect(deckCard).toBeVisible();

  expect(errors).toEqual([]);
});

async function goLibrary(page: Page) {
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Thư viện', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Tạo bộ thẻ' }).first()).toBeVisible();
}
