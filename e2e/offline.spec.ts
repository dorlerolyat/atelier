import { test, expect } from '@playwright/test';

test('app installs a service worker and works fully offline', async ({ page, context, browserName }) => {
  test.skip(
    browserName === 'webkit',
    "Playwright can't take WebKit offline; subfolder.spec.ts stops the server instead",
  );
  const externalRequests: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.hostname !== 'localhost') externalRequests.push(req.url());
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /what will you design/i })).toBeVisible();

  // Wait until the service worker has taken control and precached the app.
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).active, undefined, {
    timeout: 15_000,
  });
  await expect(page.getByText('Ready offline')).toBeVisible({ timeout: 15_000 });

  // Cut the network and reload: everything must come from the cache.
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: /what will you design/i })).toBeVisible();
  await expect(page.getByText('No internet, no problem')).toBeVisible();
  await expect(page.getByRole('button', { name: /instagram post/i })).toBeVisible();

  expect(externalRequests, 'app must never contact external origins').toEqual([]);
});

test('production build ships a strict CSP', async ({ page }) => {
  await page.goto('/');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("connect-src 'self'");
});
