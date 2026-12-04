import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

function deckCard(page: Page, name: string) {
  return page.getByRole('article').filter({
    has: page.getByRole('button', { name: `Mở ghi chú: ${name}` }),
  });
}

async function createDeck(
  page: Page,
  name: string,
  language: 'ja' | 'en' = 'ja',
  newPerDay?: number,
  parent?: string,
) {
  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên bộ thẻ').fill(name);
  if (language === 'en') {
    await dialog.getByLabel('Ngôn ngữ').selectOption({ label: 'Tiếng Anh' });
  }
  if (parent) {
    await dialog.getByRole('combobox', { name: 'Bộ thẻ cha' }).selectOption({ label: parent });
  }
  if (newPerDay !== undefined) {
    await dialog.getByLabel('Thẻ mới mỗi ngày').fill(String(newPerDay));
  }
  await dialog.getByRole('button', { name: 'Tạo bộ thẻ' }).click();
  await expect(dialog).toBeHidden();
  await expect(deckCard(page, name)).toBeVisible();
}

async function openNotes(page: Page, deck: string) {
  await page.getByRole('button', { name: `Mở ghi chú: ${deck}` }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Ghi chú/ })).toBeVisible();
}

async function addNote(
  page: Page,
  input: {
    expression: string;
    reading: string;
    meaning: string;
    example?: string;
    exampleVi?: string;
  },
) {
  await page.getByRole('button', { name: 'Thêm ghi chú' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Ghi chú mới' })).toBeVisible();
  await dialog.getByLabel('Biểu thức', { exact: true }).fill(input.expression);
  await dialog.getByLabel('Cách đọc', { exact: true }).fill(input.reading);
  await dialog.getByLabel('Nghĩa (VI)', { exact: true }).fill(input.meaning);
  if (input.example) {
    await dialog.getByLabel('Ví dụ (JP)', { exact: true }).fill(input.example);
  }
  if (input.exampleVi) {
    await dialog.getByLabel('Dịch ví dụ', { exact: true }).fill(input.exampleVi);
  }
  await dialog.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(dialog).toBeHidden();
}

async function goFlash(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Flashcard', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Flashcard/ })).toBeVisible();
}

async function goDecks(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Bộ thẻ', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Bộ thẻ/ })).toBeVisible();
}

async function goType(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Gõ từ', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Gõ từ/ })).toBeVisible();
}

async function goCloze(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Cloze', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Cloze/ })).toBeVisible();
}

async function goDialogue(page: Page) {
  await page.getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('button', { name: 'Hội thoại', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: /Hội thoại/ })).toBeVisible();
}

async function addEnglishNote(
  page: Page,
  input: { phrase: string; ipa: string; meaning: string; dialogue?: string },
) {
  await page.getByRole('button', { name: 'Thêm ghi chú' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Ghi chú mới' })).toBeVisible();
  await dialog.getByLabel('Cụm từ', { exact: true }).fill(input.phrase);
  await dialog.getByLabel('IPA', { exact: true }).fill(input.ipa);
  await dialog.getByLabel('Nghĩa (VI)', { exact: true }).fill(input.meaning);
  if (input.dialogue) {
    await dialog.getByLabel('Đoạn hội thoại', { exact: true }).fill(input.dialogue);
  }
  await dialog.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(dialog).toBeHidden();
}

test('study: review flashcard', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  const stamp = Date.now().toString(36);
  const deck = `Flashcard ${stamp}`;
  const expression = '準備';
  const reading = 'じゅんび';
  const meaning = 'Chuẩn bị';
  const example = '旅行の準備をします。';

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, { expression, reading, meaning, example });

  await goFlash(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();

  await expect(page.getByRole('button', { name: 'Lật thẻ' })).toContainText(expression);

  await page.keyboard.press('Space');
  await expect(page.getByText(meaning)).toBeVisible();
  await expect(page.getByText(example)).toBeVisible();

  for (const label of ['Lại', 'Khó', 'Được', 'Dễ']) {
    const button = page.getByRole('button', { name: new RegExp(`^${label} `) });
    await expect(button).toBeVisible();
    await expect(button).toContainText(/(phút|giờ|ngày|tháng)/);
  }

  await page.getByRole('button', { name: 'Đổi chiều' }).click();
  await expect(page.getByRole('button', { name: 'Lật thẻ' })).toContainText(meaning);

  await page.keyboard.press('Space');
  await page.getByRole('button', { name: /^Được / }).click();

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText('2 mới');

  await page.reload();
  await goFlash(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await expect(page.getByText('1 / 2')).toBeVisible();

  expect(consoleErrors).toEqual([]);
});

test('study: parent deck merges children', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const parent = `Cha ${stamp}`;
  const child = `Con ${stamp}`;

  await page.goto('/');
  await createDeck(page, parent);
  await createDeck(page, child, 'ja', undefined, parent);

  await openNotes(page, parent);
  await addNote(page, {
    expression: '準備',
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
    example: '旅行の準備をします。',
  });
  await goDecks(page);
  await openNotes(page, child);
  await addNote(page, {
    expression: '会議',
    reading: 'かいぎ',
    meaning: 'Cuộc họp',
    example: '会議は三時からです。',
  });

  await goFlash(page);
  await page.getByLabel('Chọn bộ thẻ').selectOption({ label: parent });
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await expect(page.getByLabel('Tiến độ')).toHaveText('1 / 6');
  await expect(page.getByRole('button', { name: 'Lật thẻ' })).toContainText('準備');

  await goDecks(page);
  await page.reload();
  await goFlash(page);
  await page.getByLabel('Chọn bộ thẻ').selectOption({ label: child });
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await expect(page.getByLabel('Tiến độ')).toHaveText('1 / 3');
  await expect(page.getByRole('button', { name: 'Lật thẻ' })).toContainText('会議');
});

test('study: type cells', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Gõ ô ${stamp}`;
  const expression = '準備';
  const reading = 'じゅんび';
  const meaning = 'Chuẩn bị';

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, { expression, reading, meaning, example: '旅行の準備をします。' });

  await goType(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();

  await expect(page.getByTestId('typing-cell')).toHaveCount(4);
  await expect(page.getByText(meaning)).toBeVisible();

  await page.keyboard.type('junbi');
  await expect(page.getByLabel('Tiến độ')).toHaveText('2 / 3');

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText('2 mới');
});

test('study: type free', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Gõ tự do ${stamp}`;
  const expression = '準備';
  const reading = 'じゅんび';
  const meaning = 'Chuẩn bị';

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, { expression, reading, meaning, example: '旅行の準備をします。' });

  await goType(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await page.getByRole('button', { name: 'Tự do' }).click();
  await expect(page.getByRole('button', { name: 'Tự do' })).toHaveAttribute('aria-pressed', 'true');

  const input = page.getByLabel('Gõ cả biểu thức');
  await input.fill(expression);
  await input.press('Enter');
  await expect(page.getByLabel('Tiến độ')).toHaveText('2 / 3');

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText('2 mới');
});

test('study: limits and summary', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Giới hạn ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck);

  await deckCard(page, deck).getByRole('button', { name: 'Sửa', exact: true }).click();
  const editDialog = page.getByRole('dialog');
  await expect(editDialog.getByRole('heading', { name: 'Sửa bộ thẻ' })).toBeVisible();
  await editDialog.getByLabel('Thẻ mới mỗi ngày').fill('1');
  await editDialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(editDialog).toBeHidden();

  await openNotes(page, deck);
  await addNote(page, {
    expression: '準備',
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
    example: '旅行の準備をします。',
  });

  await goFlash(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await expect(page.getByLabel('Tiến độ')).toHaveText('1 / 1');

  await page.keyboard.press('Space');
  await page.getByRole('button', { name: /^Được / }).click();
  await expect(page.getByText(/Đúng 1\s*\/\s*1/)).toBeVisible();
  await expect(page.getByText('0 lần chấm Lại')).toBeVisible();

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText('2 mới');

  await page.reload();
  await deckCard(page, deck).getByRole('button', { name: 'Sửa', exact: true }).click();
  const reloadedDialog = page.getByRole('dialog');
  await expect(reloadedDialog.getByLabel('Thẻ mới mỗi ngày')).toHaveValue('1');
  await expect(reloadedDialog.getByLabel('Tỉ lệ nhớ')).toHaveValue('0.9');
});

test('study: type hints and english', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Gợi ý ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck, 'ja', 1);
  await openNotes(page, deck);
  await addNote(page, {
    expression: '準備',
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
    example: '準備はいいですか。',
  });

  await goType(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await page.getByRole('button', { name: 'Gợi ý' }).click();
  await expect(page.getByTestId('typing-cell').first()).toHaveText('じ');

  await page.keyboard.type('junbi');
  await expect(page.getByText(/Đúng 1\s*\/\s*1/)).toBeVisible();
  await expect(page.getByText('1 thẻ mức Khó')).toBeVisible();

  await goDecks(page);
  const enDeck = `English ${stamp}`;
  await createDeck(page, enDeck, 'en', 1);
  await openNotes(page, enDeck);
  await addEnglishNote(page, {
    phrase: 'Good morning!',
    ipa: '/ɡʊd ˈmɔːnɪŋ/',
    meaning: 'Chào buổi sáng',
  });

  await page.reload();
  await goType(page);
  await page.getByLabel('Chọn bộ thẻ').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await page.getByLabel('Gõ cụm từ').pressSequentially('goodmorning');
  await expect(page.getByText(/Đúng 1\s*\/\s*1/)).toBeVisible();
});

test('study: cloze typing', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Cloze ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, {
    expression: '準備',
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
    example: '旅行の準備をします。',
    exampleVi: 'Dự định chuyến đi.',
  });

  await goCloze(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();

  await expect(page.getByText('____')).toBeVisible();
  await expect(page.getByText('旅行の')).toBeVisible();
  await expect(page.getByText('Dự định chuyến đi.')).toBeVisible();

  const input = page.getByLabel('Gõ đáp án cloze');
  await input.fill('準備');
  await input.press('Enter');
  await expect(page.getByText(/Đúng 1\s*\/\s*1/)).toBeVisible();

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText('2 mới');
});

test('study: cloze choice', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Cloze chọn ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck, 'ja', 1);
  await openNotes(page, deck);
  for (const item of [
    { expression: '準備', reading: 'じゅんび', meaning: 'Chuẩn bị', example: '旅行の準備をします。' },
    { expression: '会議', reading: 'かいぎ', meaning: 'Cuộc họp', example: '会議は三時からです。' },
    { expression: '旅行', reading: 'りょこう', meaning: 'Du lịch', example: '夏に旅行します。' },
    { expression: '勉強', reading: 'べんきょう', meaning: 'Học tập', example: '毎日勉強します。' },
  ]) {
    await addNote(page, item);
  }

  await goCloze(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  await page.getByRole('button', { name: 'Trắc nghiệm' }).click();

  const group = page.getByRole('group', { name: 'Chọn đáp án cloze' });
  await expect(group.getByRole('button')).toHaveCount(4);
  await group.getByRole('button', { name: '準備', exact: true }).click();
  await expect(page.getByText(/Đúng 1\s*\/\s*1/)).toBeVisible();
});

test('study: cloze choice needs distractors', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Cloze thiếu nhiễu ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck);
  await openNotes(page, deck);
  await addNote(page, {
    expression: '準備',
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
    example: '旅行の準備をします。',
  });

  await goCloze(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();

  await expect(page.getByRole('button', { name: 'Trắc nghiệm' })).toBeDisabled();
  await expect(
    page.getByText('Cần ít nhất 3 ghi chú cloze khác trong bộ thẻ.'),
  ).toBeVisible();
});

test('study: dialogue', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Hội thoại ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck, 'en');
  await openNotes(page, deck);
  await addEnglishNote(page, {
    phrase: 'Good morning!',
    ipa: '/ɡʊd ˈmɔːnɪŋ/',
    meaning: 'Chào buổi sáng',
    dialogue: "A: Good morning!\nB: Good morning! How are you?\nA: I'm fine, thanks.",
  });

  await goDialogue(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();

  await expect(page.getByText('A: Good morning!', { exact: true })).toBeVisible();
  await expect(page.getByText('B: Good morning! How are you?', { exact: true })).toBeVisible();
  await expect(page.getByText("A: I'm fine, thanks.", { exact: true })).toHaveCount(0);

  const reveal = page.getByRole('button', { name: 'Hiện lượt cuối' });
  await expect(reveal).toBeDisabled();
  await page.getByLabel('Câu trả lời của bạn').fill('   ');
  await expect(reveal).toBeDisabled();
  await page.getByLabel('Câu trả lời của bạn').fill("I'm fine, thanks.");
  await expect(reveal).toBeEnabled();
  await reveal.click();

  await expect(page.getByText("A: I'm fine, thanks.", { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Đúng', exact: true }).click();
  await expect(page.getByText(/Đúng 1\s*\/\s*1/)).toBeVisible();

  await goDecks(page);
  await expect(deckCard(page, deck)).toContainText('2 mới');
});

test('study: type wrong answer', async ({ page }) => {
  const stamp = Date.now().toString(36);
  const deck = `Sai ${stamp}`;

  await page.goto('/');
  await createDeck(page, deck, 'ja', 1);
  await openNotes(page, deck);
  await addNote(page, {
    expression: '準備',
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
    example: '準備はいいですか。',
  });

  await goType(page);
  await page.getByRole('button', { name: 'Bắt đầu học' }).click();
  const input = page.getByLabel('Gõ romaji');
  await input.pressSequentially('gakko');

  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await expect(page.getByText(/Đáp án:/)).toHaveCount(0);

  await page.keyboard.press('Enter');
  await expect(page.getByText('Đáp án: 準備 (じゅんび)')).toBeVisible();

  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByText(/Đúng 0\s*\/\s*1/)).toBeVisible();
  await expect(page.getByText('1 lần chấm Lại')).toBeVisible();
});
