// @ts-check
import { test, expect } from '@playwright/test';

/** @param {import('@playwright/test').Page} page */
async function createProfile(page) {
  await page.goto('/');
  await page.fill('#p-birth', '1977-03-15');
  await page.fill('#p-height', '172');
  await page.fill('#p-startkg', '95');
  await page.fill('#p-goalkg', '80');
  await page.fill('#p-goaldate', '2027-06-30');
  await page.click('#profile-save');
  await expect(page).toHaveURL(/#heute$/);
}

/** @param {import('@playwright/test').Page} page */
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('gesundheitscockpit') ?? '{}'));

test('Lernprogramm: Lektion lesen, Frage beantworten, Experiment als Ziel, auf «Heute» abhaken', async ({ page }) => {
  await createProfile(page);
  // Heute: Hinweis auf die erste Lektion
  await expect(page.locator('#pt-lesson')).toContainText('Lektion 1: Realistisch starten');
  await page.click('#pt-lesson');
  await expect(page).toHaveURL(/#lernen\/start$/);
  await expect(page.locator('h1')).toHaveText('Lektion 1: Realistisch starten');

  // Falsche Antwort: Erklärung mit der richtigen Lösung, Lektion gilt trotzdem als abgeschlossen
  await page.click('#quiz-0');
  await expect(page.locator('#quiz-explain')).toContainText('Richtig wäre: Wasser- und Salzschwankung');
  await expect(page.locator('#quiz-1')).toBeDisabled();

  // Wochenexperiment als Ziel übernehmen
  await page.click('#lesson-goal');
  await expect(page.locator('#lesson-goal-set')).toBeVisible();
  let st = await stored(page);
  expect(st.schema).toBeGreaterThanOrEqual(8);
  expect(st.learn.start.answer).toBe(0);
  expect(st.goals).toHaveLength(1);
  expect(st.goals[0]).toMatchObject({ perWeek: 7, lesson: 'start' });

  // Übersicht: 1 von 12, nächste Lektion
  await page.click('#lesson-back');
  await expect(page.locator('#learn-quiz')).toContainText('0 von 1');
  await expect(page.locator('#learn-next')).toContainText('Lektion 2');
  await expect(page.locator('#lesson-start')).toContainText('abgeschlossen');

  // Heute: Ziel abhaken
  await page.goto('/#heute');
  const goalId = st.goals[0].id;
  await page.click(`#pt-goal-${goalId}`);
  await expect(page.locator(`#pt-goal-${goalId}`)).toHaveAttribute('aria-pressed', 'true');
  st = await stored(page);
  expect(Object.values(st.days).some((/** @type {any} */ d) => d.goals?.includes(goalId))).toBeTruthy();
  await expect(page.locator('#pt-lesson')).toContainText('Lektion 2');
});

test('Ziele: eigenes Ziel und Vorschlag anlegen, Fortschritt, abschliessen und wieder aufnehmen', async ({ page }) => {
  await createProfile(page);
  await page.goto('/#ziele');
  await page.fill('#goal-text', 'Zum Zmittag immer Salat');
  await page.selectOption('#goal-per', '3');
  await page.click('#goal-add');
  // Doppelt wird abgelehnt
  await page.fill('#goal-text', 'zum zmittag immer salat');
  await page.click('#goal-add');
  await page.click('#goal-sug-protein');
  let st = await stored(page);
  expect(st.goals.map((/** @type {any} */ g) => g.text)).toEqual([
    'Zum Zmittag immer Salat',
    'Zu jeder Hauptmahlzeit eine Proteinquelle (Handfläche)',
  ]);
  const salat = st.goals[0].id;
  await page.click(`#goal-toggle-${salat}`);
  await expect(page.locator(`#goal-${salat} .meter-value`)).toContainText('1');
  await expect(page.locator('#goal-list h2')).toContainText('0 von 2');
  // Abschliessen → Archiv → wieder aufnehmen
  await page.click(`#goal-archive-${salat}`);
  await expect(page.locator(`#goal-${salat}`)).toHaveCount(0);
  await page.locator('#goal-archived summary').click();
  await page.click(`#goal-revive-${salat}`);
  await expect(page.locator(`#goal-${salat}`)).toBeVisible();
  st = await stored(page);
  expect(st.goals[0].archived).toBeUndefined();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('Ernährungsberatung: Kostenübernahme, Fragen notieren und abhaken, im Bericht', async ({ page }) => {
  await createProfile(page);
  await page.goto('/#ernaehrung/coach');
  await page.click('#coach-counsel');
  await expect(page).toHaveURL(/#beratung$/);
  await expect(page.locator('#counsel-cost')).toContainText('KLV Art. 9b');
  // BMI 95 kg / 1.72 m ≈ 32.1
  await expect(page.locator('#counsel-bmi')).toContainText('32.1');
  await page.fill('#q-text', 'Wie viel Protein beim Krafttraining?');
  await page.click('#q-add');
  await page.fill('#q-text', 'Darf ich abends Früchte essen?');
  await page.click('#q-add');
  await expect(page.locator('#q-open li')).toHaveCount(2);
  const st = await stored(page);
  const first = st.questions[0].id;
  await page.check(`#q-check-${first}`);
  await expect(page.locator('#q-open li')).toHaveCount(1);
  await expect(page.locator('#q-done summary')).toContainText('Geklärt (1)');

  await page.click('#counsel-report');
  await expect(page).toHaveURL(/#bericht$/);
  await expect(page.locator('#report-questions')).toContainText('Darf ich abends Früchte essen?');
  await expect(page.locator('#report-questions')).not.toContainText('Krafttraining');
});
