// @ts-check
// Foto-Erfassung bei schlechter Verbindung: Abbruch mitten in der Antwort, KI-Modul nicht
// ladbar, Foto später auswerten.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const IMAGE = fileURLToPath(new URL('../../app/icons/icon-192.png', import.meta.url));
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };
const KEYS = { anthropic: 'sk-ant-test-0123456789abcdefghijklmnop', openai: 'sk-test0123456789abcdefghijklmnop' };

const ESTIMATE = JSON.stringify({
  is_food: true,
  dish: 'Älplermagronen',
  items: [
    {
      name: 'Älplermagronen',
      portion: '1 Teller',
      grams: 350,
      kcal: 650,
      kcal_low: 520,
      kcal_high: 800,
      protein_g: 24,
      carbs_g: 70,
      fat_g: 30,
    },
  ],
  assumptions: [],
  confidence: 'mittel',
  tip: '',
});

/** @param {any[]} events */
const sse = (events) => events.map((d) => `event: ${d.type}\ndata: ${JSON.stringify(d)}\n\n`).join('');

/** Ereignisse der beiden Anbieter; `cut` = Verbindung reisst mitten in der Antwort ab. */
const STREAMS = {
  /** @param {boolean} cut */
  anthropic(cut) {
    const message = { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: null };
    const start = [
      { type: 'message_start', message: { ...message, usage: { input_tokens: 1, output_tokens: 0 } } },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: cut ? ESTIMATE.slice(0, 40) : ESTIMATE } },
    ];
    if (cut) return sse(start);
    return sse([
      ...start,
      { type: 'content_block_stop', index: 0 },
      { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } },
      { type: 'message_stop' },
    ]);
  },
  /** @param {boolean} cut */
  openai(cut) {
    const response = { id: 'resp_1', object: 'response', created_at: 0, model: 'gpt-5.5', output: [] };
    const start = [
      { type: 'response.created', sequence_number: 0, response: { ...response, status: 'in_progress' } },
      {
        type: 'response.output_text.delta',
        sequence_number: 1,
        item_id: 'm',
        output_index: 0,
        content_index: 0,
        delta: cut ? ESTIMATE.slice(0, 40) : ESTIMATE,
      },
    ];
    return sse(
      cut ? start : [...start, { type: 'response.completed', sequence_number: 2, response: { ...response, status: 'completed' } }],
    );
  },
};

/**
 * @param {import('@playwright/test').Page} page
 * @param {'anthropic' | 'openai'} provider
 * @param {{ mode: 'ok' | 'cut' | 'block' | 'cut-once' }} net veränderbar während des Tests
 */
async function setup(page, provider, net) {
  const count = { posts: 0 };
  await page.route(`https://api.${provider}.com/**`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    count.posts++;
    if (net.mode === 'block') return route.abort('connectionrefused');
    const cut = net.mode === 'cut' || (net.mode === 'cut-once' && count.posts === 1);
    return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'text/event-stream' }, body: STREAMS[provider](cut) });
  });
  await page.goto('/');
  await page.fill('#p-birth', '1977-03-15');
  await page.fill('#p-height', '172');
  await page.fill('#p-startkg', '95');
  await page.fill('#p-goalkg', '80');
  await page.fill('#p-goaldate', '2027-03-31');
  await page.click('#profile-save');
  await expect(page).toHaveURL(/#heute$/);
  await page.evaluate(
    ([p, key]) => localStorage.setItem('gesundheitscockpit.ki', JSON.stringify({ provider: p, models: {}, keys: { [p]: key } })),
    [provider, KEYS[provider]],
  );
  await page.goto('/#ernaehrung');
  return count;
}

for (const provider of /** @type {const} */ (['anthropic', 'openai'])) {
  test(`Antwort reisst ab (${provider}): einmal automatisch wiederholen`, async ({ page }) => {
    const count = await setup(page, provider, { mode: 'cut-once' });
    await page.setInputFiles('#photo-input', IMAGE);
    await expect(page.locator('#photo-dish')).toHaveText('Älplermagronen');
    expect(count.posts).toBe(2);
  });

  test(`Antwort reisst zweimal ab (${provider}): klare Meldung, Foto gesichert`, async ({ page }) => {
    const count = await setup(page, provider, { mode: 'cut' });
    await page.setInputFiles('#photo-input', IMAGE);
    await expect(page.locator('#photo-error')).toContainText(`Die Verbindung zu api.${provider}.com ist während der Antwort abgebrochen`);
    await expect(page.locator('#photo-kept')).toBeVisible();
    expect(count.posts).toBe(2);
  });
}

test('Foto später auswerten: übersteht Neustart, landet am richtigen Tag zur richtigen Zeit', async ({ page }) => {
  /** @type {{ mode: 'ok' | 'block' }} */
  const net = { mode: 'block' };
  await setup(page, 'openai', net);
  // Gestern, Mittagessen: Tag und Mahlzeit müssen erhalten bleiben
  await page.click('#date-prev');
  const day = await page.locator('#date-pick').inputValue();
  await page
    .getByRole('button', { name: /Mittag/ })
    .first()
    .click();
  await page.setInputFiles('#photo-input', IMAGE);
  await expect(page.locator('#photo-error')).toContainText('Keine Verbindung zu api.openai.com');
  await page.click('#photo-later');
  await expect(page.locator('#photo-waiting')).toContainText('1 Foto wartet');

  await page.goto('/#heute');
  await page.reload();
  await expect(page.locator('#photo-waiting')).toContainText('1 Foto wartet');
  await expect(page.locator('#photo-waiting')).toContainText('12:30');
  net.mode = 'ok';
  await page.locator('[id^="waiting-go-"]').click();
  await expect(page.locator('#photo-dish')).toHaveText('Älplermagronen');
  await expect(page.locator('#date-pick')).toHaveValue(day);
  await expect(page.locator('#photo-resumed')).toContainText('12:30');
  await page.click('#photo-save');
  await expect(page.locator('#toast')).toContainText('Älplermagronen erfasst');
  await expect(page.locator('#photo-waiting')).toHaveCount(0);

  const food = await page.evaluate((d) => JSON.parse(localStorage.getItem('gesundheitscockpit') ?? '{}').days[d].food, day);
  expect(food).toHaveLength(1);
  expect(food[0]).toMatchObject({ name: 'Älplermagronen', time: '12:30', source: 'foto' });
  await page.goto('/#heute');
  await page.reload();
  await expect(page.locator('#day-status')).toBeVisible();
  await expect(page.locator('#photo-waiting')).toHaveCount(0);
});

test('App während der Auswertung beendet: Foto ist noch da; Verwerfen und × löschen es', async ({ page }) => {
  await setup(page, 'openai', { mode: 'block' });
  await page.setInputFiles('#photo-input', IMAGE);
  await expect(page.locator('#photo-kept')).toBeVisible();
  await page.reload();
  await expect(page.locator('#photo-waiting')).toContainText('1 Foto wartet');
  // Zweites Foto aus der Mediathek, bewusst verworfen: kommt nicht in die Liste
  await page.setInputFiles('#photo-library', IMAGE);
  await expect(page.locator('#photo-kept')).toBeVisible();
  await page.click('#photo-cancel');
  await expect(page.locator('#photo-waiting')).toContainText('1 Foto wartet');
  await page.locator('[id^="waiting-del-"]').click();
  await expect(page.locator('#photo-waiting')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#photo-trigger')).toBeVisible();
  await expect(page.locator('#photo-waiting')).toHaveCount(0);
});

test.describe('ohne Service Worker', () => {
  test.use({ serviceWorkers: 'block' });
  test('KI-Modul lässt sich nicht laden: verständliche Meldung, zweiter Versuch klappt ohne Neustart', async ({ page }) => {
    let block = true;
    await page.route('**/vendor/openai-sdk.js*', (route) => (block ? route.abort('connectionreset') : route.continue()));
    await setup(page, 'openai', { mode: 'ok' });
    await page.setInputFiles('#photo-input', IMAGE);
    await expect(page.locator('#photo-error')).toContainText('Das KI-Modul der App konnte nicht geladen werden');
    block = false;
    await page.click('#photo-again');
    await expect(page.locator('#photo-dish')).toHaveText('Älplermagronen');
  });
});
