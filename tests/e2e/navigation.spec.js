// @ts-check
// Bedienung auf dem Telefon: Rückweg auf Unterseiten, einklappbare Karten, Suche im Wissen,
// Sprungmarken im Profil, Sicherungen löschen.
import { test, expect } from '@playwright/test';

/** @param {import('@playwright/test').Page} page */
async function demo(page) {
  await page.goto('/');
  await page.click('#load-demo');
  await expect(page.locator('main')).toBeVisible();
}

test('Zurück: Unterseiten führen dorthin zurück, wo man war, samt Leseposition', async ({ page }) => {
  await demo(page);
  await page.goto('/#ernaehrung/coach');
  await expect(page.locator('#coach-menu .menu-tile')).toHaveCount(8);
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.click('#coach-learn');
  await expect(page.locator('main h1')).toHaveText('Lernprogramm');
  await page.click('#lesson-protein');
  await expect(page.locator('main h1')).toContainText('Protein');
  await page.click('#page-back');
  await expect(page.locator('main h1')).toHaveText('Lernprogramm');
  await page.click('#page-back');
  await expect(page).toHaveURL(/#ernaehrung\/coach$/);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(200);
  // Direkter Einstieg (z. B. Lesezeichen): Rückweg zur übergeordneten Seite
  await page.goto('about:blank');
  await page.goto('/#beratung');
  await page.click('#page-back');
  await expect(page).toHaveURL(/#ernaehrung\/coach$/);
  await expect(page.locator('#page-back')).toHaveCount(0);
});

test('Heute: Karten zuklappen, Zustand bleibt, Schnellaktion öffnet wieder', async ({ page }) => {
  await demo(page);
  await page.goto('/#heute');
  const water = page.locator('.fold', { has: page.locator('#water-h') });
  await expect(water).toHaveAttribute('open', '');
  await expect(water.locator('.fold-closed-info')).toBeHidden();
  await water.locator('.fold-summary').click();
  await expect(water.locator('.fold-closed-info')).toContainText('ml');
  await page.locator('.fold-summary', { hasText: 'Gewicht' }).click();
  await expect(page.locator('#weight')).toBeHidden();
  await page.reload();
  await expect(water).not.toHaveAttribute('open', '');
  await expect(page.locator('#weight')).toBeHidden();
  await page.click('#cta-weight');
  await expect(page.locator('#weight')).toBeVisible();
  await expect(page.locator('#weight')).toBeFocused();
});

test('Wissen: Themen zuklappbar, Suche zeigt Treffer direkt', async ({ page }) => {
  await demo(page);
  await page.goto('/#wissen');
  const first = page.locator('#know-list .evidence li').first();
  await expect(first).toBeHidden();
  await page.fill('#know-q', 'protein');
  await expect(first).toBeVisible();
  await expect(page.locator('#know-q')).toBeFocused();
  await page.fill('#know-q', 'xyzxyz');
  await expect(page.locator('#know-none')).toBeVisible();
});

test('Profil: Sprungmarke zur KI-Erfassung; Sicherungen lassen sich endgültig löschen', async ({ page }) => {
  await demo(page);
  await page.goto('/#profil');
  await page.click('#jump-vision-h');
  await expect(page.locator('#vision-h')).toBeInViewport();
  await page.locator('#safety summary').click();
  await expect(page.locator('#snapshot-list li')).toHaveCount(1);
  await page.click('#snapshots-clear');
  await expect(page.locator('#snapshot-list li')).toHaveCount(1);
  await page.click('#snapshots-clear');
  await expect(page.locator('#toast')).toContainText('Sicherungen gelöscht');
  expect(await page.evaluate(() => localStorage.getItem('gesundheitscockpit.sicherungen'))).toBeNull();
});
