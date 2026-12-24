import { expect, test } from '@playwright/test';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { downloadBytes, pixels } from './helpers';

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain',
  '.wasm': 'application/wasm',
};
const FOLDER = '/some/folder/';
let server: Server;
const missing: string[] = [];

/** A plain host, like GitHub Pages: one folder of files, and no special headers. */
test.beforeAll(async () => {
  server = createServer((req, res) => {
    const path = new URL(req.url!, 'http://x').pathname;
    const file = join('dist', normalize(path.replace(FOLDER, '/')).replace(/\/$/, '/index.html'));
    if (!path.startsWith(FOLDER) || !existsSync(file) || !statSync(file).isFile()) {
      // Browsers ask for this by themselves when they show a bare text file.
      if (path !== '/favicon.ico') missing.push(path);
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  }).listen(0);
  await new Promise((done) => server.once('listening', done));
});
test.afterAll(() => void server.close());

test('works from a folder on a plain host, including the background remover', async ({ page, context }) => {
  test.setTimeout(300_000);
  await page.goto(`http://localhost:${(server.address() as AddressInfo).port}${FOLDER}`);
  await expect(page.getByText('Ready offline')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);

  // The licenses page has to win over the app once the service worker answers page visits.
  const link = await page.getByRole('link', { name: 'Licenses' }).evaluate((a: HTMLAnchorElement) => a.href);
  const other = await context.newPage();
  await other.goto(link);
  await expect(other.locator('body')).toContainText('SIL OPEN FONT LICENSE', { ignoreCase: true });
  await other.close();

  if (existsSync('dist/models/cutout.json')) {
    await page.getByLabel('Photo to cut out').setInputFiles('e2e/fixtures/coffee.jpg');
    await expect(page.getByRole('button', { name: 'Refine cutout' })).toBeVisible({ timeout: 150_000 });
    await expect(page.getByLabel('Design name')).toHaveValue('coffee');

    // A lone cutout is offered without a background.
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    await expect(page.getByLabel('Transparent background')).toBeChecked();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PNG' }).click();
    const [corner, cup] = await pixels(page, await downloadBytes(await download), [
      [0.02, 0.02],
      [0.45, 0.4],
    ]);
    expect(corner![3]).toBe(0);
    expect(cup![3]).toBe(255);
  }
  expect(missing).toEqual([]);

  // With the host gone, the app still opens.
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  await page.reload();
  await expect(page.getByRole('heading', { name: /what will you design/i })).toBeVisible();
});
