import { test, expect } from '@playwright/test';

test('inserts SVG vector icons and tests shape border controls', async ({ page }) => {
  await page.goto('/');

  // Open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Switch to Icons tab
  await page.getByRole('button', { name: 'Icons' }).click();

  // Add Star icon
  await page.getByRole('button', { name: 'Add star icon' }).click();

  // Switch to Layers tab and check SVG icon layer presence
  await page.getByRole('button', { name: /layers/i }).click();
  await expect(page.getByText('star', { exact: true })).toBeVisible();

  // Switch back to Elements tab and add a Rectangle shape
  await page.getByRole('button', { name: /elements/i }).click();
  await page.getByRole('button', { name: /rectangle/i }).click();

  // Verify shape border controls in the property bar
  await expect(page.getByTitle('Border Color')).toBeVisible();
});
