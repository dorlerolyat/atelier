import { expect, test } from '@playwright/test';

test.describe('Template Library E2E', () => {
  test('browses template library, filters by category, and instantiates a template', async ({ page }) => {
    await page.goto('/');

    // Create a new design to enter editor
    await page.getByRole('button', { name: /Instagram Post/i }).click();

    // Verify left sidebar defaults to Templates tab
    await expect(page.getByRole('heading', { name: /Template Library/i })).toBeVisible();

    // Search input filtering
    const searchInput = page.getByPlaceholder('Search 50+ templates...');
    await searchInput.fill('Tech');

    // Should show matching templates like Modern Tech Sale
    await expect(page.getByText('Modern Tech Sale')).toBeVisible();

    // Clear search
    await searchInput.fill('');

    // Filter by category: Presentation
    await page.getByRole('button', { name: 'Presentation', exact: true }).click();
    await expect(page.getByText('Title Slide Dark')).toBeVisible();

    // Click "Use Template" on Title Slide Dark
    page.on('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Use Template' }).first().click();

    // Canvas should reflect template title and elements in Layers panel
    await expect(page.getByText('Presentation 16:9')).not.toBeVisible(); // document dimensions updated
    await page.getByRole('button', { name: 'Layers' }).click();
    await expect(page.getByText('Background Glow')).toBeVisible();
    await expect(page.getByText('Slide Title')).toBeVisible();
  });
});
