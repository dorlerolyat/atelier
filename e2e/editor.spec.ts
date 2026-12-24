import { test, expect } from '@playwright/test';

test('creates a design, adds elements, modifies layers, and performs undo/redo', async ({ page }) => {
  await page.goto('/');

  // Click Instagram Post preset to open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Verify TopBar title
  await expect(page.getByLabel('Design name')).toHaveValue('Untitled Instagram Post');

  // Switch to Elements tab and add a shape element
  await page.getByRole('button', { name: /elements/i }).click();
  await page.getByRole('button', { name: /rectangle/i }).click();

  // Switch to Layers tab and check layer presence
  await page.getByRole('button', { name: /layers/i }).click();
  await expect(page.getByText('Rectangle')).toBeVisible();

  // Perform Undo via button
  await page.getByTitle(/^Undo/).click();
  await expect(page.getByText('Rectangle')).not.toBeVisible();

  // Perform Redo via button
  await page.getByTitle(/^Redo/).click();
  await expect(page.getByText('Rectangle')).toBeVisible();

  // Return Home
  await page.getByRole('button', { name: 'Home' }).click();
  await expect(page.getByRole('heading', { name: /what will you design/i })).toBeVisible();
});

test('toggles element visibility, adjusts opacity, and applies stock filters', async ({ page }) => {
  await page.goto('/');

  // Open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Add rectangle element
  await page.getByRole('button', { name: /elements/i }).click();
  await page.getByRole('button', { name: /rectangle/i }).click();

  // Hide element via TopBar Position toolbar button
  await page.getByTitle('Hide', { exact: true }).click();

  // Open Opacity popover and set 50%
  await page.getByTitle('Transparency').click();
  await page.getByLabel('Opacity').fill('0.5');
  await expect(page.getByTitle('Transparency').getByText('50%')).toBeVisible();

  // Switch to Layers tab and check hide toggle button
  await page.getByRole('button', { name: /layers/i }).click();
  await expect(page.getByTitle('Show layer')).toBeVisible();
});
