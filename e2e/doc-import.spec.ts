import { expect, test } from '@playwright/test';

test.describe('Document Import E2E', () => {
  test('imports a Markdown document into project pages', async ({ page }) => {
    await page.goto('/');

    // Open editor
    await page.getByRole('button', { name: /instagram post/i }).click();

    // Click Uploads tab
    await page.getByRole('button', { name: /uploads/i }).click();
    await expect(page.getByText('Import a document')).toBeVisible();

    // Set file payload for input[accept*=".md"]
    const filePayload = {
      name: 'sample-doc.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from('# Hello World Document\n\nThis is an imported document page in Atelier.'),
    };

    const docInput = page.locator('input[accept*=".md"]');
    await docInput.setInputFiles(filePayload);

    // Modal pops up
    await expect(page.getByText('How would you like to import this document?')).toBeVisible();

    // Select Extract as Editable Text Pages option
    await page.getByText(/Extract as Editable Text Pages/).click();

    // Click Import Document button in modal
    await page.getByRole('button', { name: 'Import Document' }).click();

    // Wait for modal to close
    await expect(page.getByText('How would you like to import this document?')).not.toBeVisible();

    // Switch to Layers tab and verify imported layer exists
    await page.getByRole('button', { name: /layers/i }).click();
    await expect(page.getByText(/Text Frame/)).toBeVisible();
  });
});
