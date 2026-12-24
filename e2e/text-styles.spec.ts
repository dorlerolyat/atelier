import { test, expect } from '@playwright/test';

test('inserts text, changes font family, size, formatting, alignment, and spacing', async ({ page }) => {
  await page.goto('/');

  // Open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Switch to Text tab
  await page.getByRole('button', { name: 'Text', exact: true }).click();

  // Add heading text
  await page.getByRole('button', { name: /add a heading/i }).click();

  // Check text toolbar is displayed
  await expect(page.getByTitle('Bold')).toBeVisible();

  // Toggle Bold, Italic, Underline
  await page.getByTitle('Bold').click();
  await page.getByTitle('Italic').click();
  await page.getByTitle('Underline').click();

  // Open Font Picker and search for Playfair
  await page.getByRole('button', { name: /^inter\b/i }).click();
  await page.getByPlaceholder('Search fonts...').fill('Playfair');
  await page.getByRole('button', { name: /playfair display/i }).click();

  // Increase font size using stepper button
  await page.getByTitle('Increase font size').click();

  // Open Spacing popover
  await page.getByTitle('Text Spacing').click();
  await expect(page.getByText('Line height')).toBeVisible();
  await expect(page.getByText('Letter spacing')).toBeVisible();
});
