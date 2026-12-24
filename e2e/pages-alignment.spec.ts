import { test, expect } from '@playwright/test';

test('manages multi-page document and tests position alignment toolbar', async ({ page }) => {
  await page.goto('/');

  // Open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Check PageBar initial state
  await expect(page.getByText('Page 1 of 1')).toBeVisible();

  // Add Page
  await page.getByRole('button', { name: 'Add page', exact: true }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();

  // Duplicate Page
  await page.getByTitle('Duplicate page').click();
  await expect(page.getByText('Page 3 of 3')).toBeVisible();

  // Delete Page
  await page.getByTitle('Delete page').click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();

  // Switch to Elements tab and add a shape element to test Position toolbar
  await page.getByRole('button', { name: /elements/i }).click();
  await page.getByRole('button', { name: /rectangle/i }).click();

  // Open Position menu
  await page.getByRole('button', { name: 'Position' }).click();
  await expect(page.getByRole('button', { name: /^Center$/i })).toBeVisible();

  // Click Align Center
  await page.getByRole('button', { name: /^Center$/i }).click();
});

test('resizes page using preset and pins/unpins layers menu', async ({ page }) => {
  await page.goto('/');

  // Open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Open Resize Modal via PageBar Resize button
  await page.getByTitle('Resize the page').click();
  await expect(page.getByRole('heading', { name: 'Resize the page' })).toBeVisible();

  // Select Poster preset (18×24 in) and apply
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /poster/i })
    .click();
  await page.getByRole('button', { name: 'Resize', exact: true }).click();
  await expect(page.getByText('1728 × 2304')).toBeVisible();

  // Open Layers panel and Pin it to dock on the right side
  await page.getByRole('button', { name: /layers/i }).click();
  await page.getByTitle('Pin layers to the right side').click();
  await expect(page.getByTitle('Unpin layers')).toBeVisible();

  // Switch to Text tab on left sidebar while Layers panel stays pinned/docked
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Add text' })).toBeVisible();
  await expect(page.getByTitle('Unpin layers')).toBeVisible();
});
