// @ts-check
// Start aus dem Cache und Aktualisierung als Ganzes. Eigener Server, damit sich Netzausfall und
// neue Version auch für den Service Worker simulieren lassen.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const APP = new URL('../../app/', import.meta.url);
const TYPES = /** @type {Record<string, string>} */ ({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
});

test('App startet ohne Antwort aus dem Netz und meldet eine neue Version', async ({ page }) => {
  let hang = false;
  let version = '';
  const server = createServer(async (req, res) => {
    if (hang) return; // Anfrage bleibt unbeantwortet, wie in einem Netz ohne Durchgang
    const path = new URL(req.url ?? '/', 'http://x').pathname.slice(1) || 'index.html';
    try {
      let body = await readFile(new URL(path, APP));
      if (version && path === 'sw.js')
        body = Buffer.from(body.toString().replace(/const VERSION = '[^']+'/, `const VERSION = '${version}'`));
      if (version && path === 'index.html') body = Buffer.from(body.toString().replace('<body>', '<body data-neu="ja">'));
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, () => resolve(undefined)));
  const url = `http://localhost:${/** @type {import('node:net').AddressInfo} */ (server.address()).port}/`;
  try {
    await page.goto(url);
    await page.click('#load-demo');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r));
    });
    // Erstinstallation ist keine «neue Version»
    await expect(page.locator('#update-banner')).toHaveCount(0);

    hang = true;
    await page.reload();
    await expect(page.locator('#day-status')).toBeVisible({ timeout: 5000 });
    await page.goto(`${url}#ernaehrung`);
    await expect(page.locator('#photo-trigger')).toBeVisible();

    hang = false;
    version = 'v99.0.0';
    server.closeAllConnections();
    await page.reload();
    await expect(page.locator('#update-banner')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('body')).not.toHaveAttribute('data-neu', 'ja');
    await page.click('#update-now');
    await expect(page.locator('body')).toHaveAttribute('data-neu', 'ja');
    await expect(page.locator('#update-banner')).toHaveCount(0);
    expect(await page.evaluate(() => caches.keys())).toHaveLength(1);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
