import { test, expect } from '@playwright/test';

test('opens export modal and selects export options', async ({ page }) => {
  await page.goto('/');

  // Open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Click Export button in TopBar
  await page.getByRole('button', { name: /Export ⤓/i }).click();

  // Verify Export Modal is visible
  await expect(page.getByRole('heading', { name: 'Export Design' })).toBeVisible();

  // Switch format tab to JPG
  await page.getByRole('button', { name: /^JPG$/i }).click();
  await expect(page.getByText('JPG Quality')).toBeVisible();

  // Switch format tab to PDF
  await page.getByRole('button', { name: /^PDF$/i }).click();
  await expect(page.getByRole('button', { name: /Download PDF/i })).toBeVisible();

  // Close modal
  await page.getByRole('button', { name: '✕' }).click();
  await expect(page.getByRole('heading', { name: 'Export Design' })).not.toBeVisible();
});
