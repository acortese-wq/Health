// Service Worker: App-Schale offline verfügbar machen. Gesundheitsdaten liegen im
// localStorage und werden hier nicht berührt.
//
// Die App startet immer aus dem Cache: sofort, auch bei schwachem oder hängendem Netz.
// Aktualisiert wird als Ganzes: Der Browser prüft sw.js bei jedem Öffnen; hat sich etwas
// geändert, lädt die neue Version alle Dateien in einen eigenen Cache und übernimmt erst,
// wenn alles da ist. So laufen nie Dateien verschiedener Versionen zusammen.
const VERSION = 'v3.26.0';
// Prüfsumme aller App-Dateien, geschrieben von «npm run sw» (ein Unit-Test wacht darüber).
const BUILD = 'd2be7d564199';
const CACHE = `cockpit-${VERSION}-${BUILD}`;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './fonts/OFL.txt',
  './fonts/barlow-semi-condensed-latin-500-normal.woff2',
  './fonts/barlow-semi-condensed-latin-600-normal.woff2',
  './fonts/barlow-semi-condensed-latin-700-normal.woff2',
  './fonts/ibm-plex-mono-latin-400-normal.woff2',
  './fonts/ibm-plex-mono-latin-500-normal.woff2',
  './fonts/source-sans-3-latin-400-normal.woff2',
  './fonts/source-sans-3-latin-600-normal.woff2',
  './fonts/source-sans-3-latin-700-normal.woff2',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './js/app.js',
  './js/demo.js',
  './js/showcase.js',
  './js/data/recipes.js',
  './js/data/supplements.js',
  './js/ui/slot.js',
  './js/photostore.js',
  './js/domain/savedmeals.js',
  './js/domain/mealscore.js',
  './js/domain/garmin.js',
  './js/views/garmindash.js',
  './js/garminlink.js',
  './js/domain/garminsync.js',
  './js/domain/craving.js',
  './js/views/sos.js',
  './js/data/cravingtips.js',
  './js/data/mindfulness.js',
  './js/views/mindful.js',
  './js/data/specificcraving.js',
  './js/views/lust.js',
  './js/data/cravingcauses.js',
  './js/domain/intuitive.js',
  './js/views/intuitive.js',
  './js/domain/replenish.js',
  './js/views/replenish.js',
  './js/data/lessons.js',
  './js/domain/program.js',
  './js/views/program.js',
  './js/domain/supplements.js',
  './js/views/supplements.js',
  './js/views/recipes.js',
  './js/views/planner.js',
  './js/domain/recipes.js',
  './js/domain/planner.js',
  './js/domain/units.js',
  './js/domain/behavior.js',
  './js/domain/emotional.js',
  './js/model.js',
  './js/vision.js',
  './js/store.js',
  './js/safety.js',
  './js/domain/entries.js',
  './js/domain/history.js',
  './js/domain/pyramidtips.js',
  './js/domain/caffeine.js',
  './js/domain/clinical.js',
  './js/domain/coach.js',
  './js/domain/energy.js',
  './js/domain/evidence.js',
  './js/domain/fasting.js',
  './js/domain/foodgroups.js',
  './js/domain/meals.js',
  './js/domain/mealplans.js',
  './js/domain/advice.js',
  './js/domain/cycle.js',
  './js/domain/bluezones.js',
  './js/domain/micros.js',
  './js/data/foods.js',
  './js/domain/review.js',
  './js/domain/foodvision.js',
  './js/domain/hydration.js',
  './js/domain/importers.js',
  './js/domain/longevity.js',
  './js/domain/training.js',
  './js/domain/trend.js',
  './js/domain/util.js',
  './js/ui/chart.js',
  './js/ui/dom.js',
  './js/ui/fold.js',
  './js/views/garmin.js',
  './js/views/health.js',
  './js/views/photo.js',
  './js/views/knowledge.js',
  './js/views/motivation.js',
  './js/views/nutrients.js',
  './js/views/report.js',
  './js/views/profile.js',
  './js/views/review.js',
  './js/views/today.js',
  './js/views/training.js',
  './js/views/weight.js',
  './vendor/anthropic-sdk.js',
  './vendor/openai-sdk.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // «reload»: am HTTP-Cache vorbei, sonst könnten alte Dateien in die neue Version geraten
      .then((c) => c.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cockpit-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith(respond(req));
});

/** @param {Request} req */
async function respond(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    return await fetch(req);
  } catch (err) {
    const shell = req.mode === 'navigate' ? await cache.match('./index.html') : undefined;
    if (shell) return shell;
    throw err;
  }
}
