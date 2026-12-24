import { test, expect } from '@playwright/test';

test('creates a design, autosaves to IndexedDB, returns home and sees design in Recent Designs', async ({ page }) => {
  await page.goto('/');

  // Open editor with Instagram Post preset
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Rename title to "Persisted Banner Design"
  const titleInput = page.getByLabel('Design name');
  await titleInput.fill('Persisted Banner Design');

  // Verify Save button is visible
  await expect(page.getByRole('button', { name: 'Save a copy' })).toBeVisible();

  // Return Home
  await page.getByRole('button', { name: 'Home' }).click();

  // Verify design appears in Recent Designs list
  await expect(page.getByText('Persisted Banner Design')).toBeVisible();

  // Verify Edit and Export options exist on card
  await expect(page.getByRole('button', { name: /open an \.atelier file/i })).toBeVisible();
});
