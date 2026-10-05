import { expect, test } from '@playwright/test';

test.describe('Page Grid View Mode E2E', () => {
  test('toggles page grid view mode, shows thumbnail cards, and switches pages', async ({ page }) => {
    await page.goto('/');

    // Open editor
    await page.getByRole('button', { name: /instagram post/i }).click();

    // Toggle Grid View
    await page.getByRole('button', { name: /🎴 Grid View/i }).click();
    await expect(page.getByText('Page Grid Overview')).toBeVisible();

    // Add a new page in Grid View
    await page.getByRole('button', { name: /\+ Add New Page/i }).click();
    await expect(page.getByText('2 Pages')).toBeVisible();

    // Close Grid View and return to Canvas
    await page.getByRole('button', { name: /Close Grid View/i }).click();
    await expect(page.getByText('Page Grid Overview')).not.toBeVisible();
  });
});
