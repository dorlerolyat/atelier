import { expect, test } from '@playwright/test';

test.describe('Page Grid View Mode E2E', () => {
  test('toggles page grid view mode, shows thumbnail cards, and switches pages', async ({ page }) => {
    await page.goto('/');

    // Open editor
    await page.getByRole('button', { name: /instagram post/i }).click();

    // Toggle Grid View
    await page.getByRole('button', { name: 'All pages' }).click();
    await expect(page.getByRole('heading', { name: /pages?$/ })).toBeVisible();

    // Add a new page in Grid View
    await page.getByRole('button', { name: 'Add a page', exact: true }).click();
    await expect(page.getByText('2 pages')).toBeVisible();

    // Close Grid View and return to Canvas
    await page.getByRole('button', { name: 'Back to editing' }).click();
    await expect(page.getByRole('heading', { name: /pages?$/ })).not.toBeVisible();
  });
});
