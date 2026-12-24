import { expect, test, type Page } from '@playwright/test';
import { savedElements } from './helpers';

const names = async (page: Page) => (await savedElements(page)).map((e) => e.name);

test('places a template over the page, and undo brings the page back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByRole('button', { name: 'Elements' }).click();
  await page.getByRole('button', { name: 'Star', exact: true }).click();
  await page.getByRole('button', { name: 'Templates' }).click();

  await page.getByPlaceholder('Search templates').fill('real estate');
  await expect(page.getByRole('button', { name: /^Use template/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Use template Open house' }).click();
  await expect(page.getByText('Undo brings your page back')).toBeVisible();
  await expect(page.getByLabel('Design name')).toHaveValue('Open house');
  expect(await names(page)).toContain('3 bedrooms');

  await page.getByTitle(/^Undo/).click();
  expect(await names(page)).toEqual(['Star']);
});

test('adds every page of a multi-page template after the current one', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByRole('button', { name: 'Presentation', exact: true }).click();
  await page.getByRole('button', { name: 'Use template Clear pitch' }).hover();
  await page.getByRole('button', { name: 'Add Clear pitch as a new page' }).click();
  await expect(page.getByText('Page 2 of 6')).toBeVisible();
  // Pages keep their own size.
  await expect(page.getByTitle('Resize the page')).toContainText('1920 × 1080');
});

test('starts a design from a template on the home screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Use template Jazz night' }).click();
  await expect(page.getByLabel('Design name')).toHaveValue('Jazz night');
  await expect(page.getByTitle('Resize the page')).toContainText('1728 × 2304');
});
