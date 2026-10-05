import { test, expect } from '@playwright/test';

test('creates a design, adds elements, modifies layers, and performs undo/redo', async ({ page }) => {
  await page.goto('/');

  // Click Instagram Post preset to open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Verify TopBar title
  await expect(page.locator('input').first()).toHaveValue('Untitled Instagram Post');

  // Switch to Elements tab and add a shape element
  await page.getByRole('button', { name: /elements/i }).click();
  await page.getByRole('button', { name: /rectangle/i }).click();

  // Switch to Layers tab and check layer presence
  await page.getByRole('button', { name: /layers/i }).click();
  await expect(page.getByText('Rectangle')).toBeVisible();

  // Perform Undo via button
  await page.getByRole('button', { name: /undo/i }).click();
  await expect(page.getByText('Rectangle')).not.toBeVisible();

  // Perform Redo via button
  await page.getByRole('button', { name: /redo/i }).click();
  await expect(page.getByText('Rectangle')).toBeVisible();

  // Return Home
  await page.getByRole('button', { name: /← home/i }).click();
  await expect(page.getByRole('heading', { name: /what will you design/i })).toBeVisible();
});
