import { test, expect } from '@playwright/test';

test('manages multi-page document and tests position alignment toolbar', async ({ page }) => {
  await page.goto('/');

  // Open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Check PageBar initial state
  await expect(page.getByText('Page 1 of 1')).toBeVisible();

  // Add Page
  await page.getByRole('button', { name: /\+ Add Page/i }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();

  // Duplicate Page
  await page.getByRole('button', { name: /📋 Duplicate/i }).click();
  await expect(page.getByText('Page 3 of 3')).toBeVisible();

  // Delete Page
  await page.getByRole('button', { name: /🗑️ Delete/i }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();

  // Switch to Elements tab and add a shape element to test Position toolbar
  await page.getByRole('button', { name: /elements/i }).click();
  await page.getByRole('button', { name: /rectangle/i }).click();

  // Open Position menu
  await page.getByRole('button', { name: /📐 Position/i }).click();
  await expect(page.getByRole('button', { name: /^Center$/i })).toBeVisible();

  // Click Align Center
  await page.getByRole('button', { name: /^Center$/i }).click();
});
