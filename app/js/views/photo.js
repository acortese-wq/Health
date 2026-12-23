// @ts-check
// KI-Erfassung: Mahlzeit fotografieren, beschreiben oder Packung scannen (Nährwerttabelle /
// Barcode) → prüfen, Mengen anpassen → übernehmen.

import { h, badge, fmt, fmtDate, num, str, nowTime } from '../ui/dom.js';
import { uid, addFood } from '../store.js';
import {
  totals,
  macrosConsistent,
  isHighProtein,
  scaleItem,
  productPortion,
  isValidGtin,
  itemFromFood,
  gramStep,
} from '../domain/foodvision.js';
import { scaleMicros, searchFoods } from '../domain/micros.js';
import { FOODS } from '../data/foods.js';
import { savePhoto, prunePhotos, KEEP_DAYS, QUEUE_DAYS, waitingPhotos, keepWaiting, dropWaiting } from '../photostore.js';
import { addDays } from '../domain/util.js';
import {
  activeProvider,
  analyzeMeal,
  blobToBase64,
  detectBarcode,
  isConnectionError,
  lookupBarcode,
  prepareImage,
  readLabel,
  PROVIDERS,
} from '../vision.js';
import { pyramidTipsFor, pyramidTipList, dayContextFor } from './nutrients.js';
import { activeSlot, captureTime, setSlot } from '../ui/slot.js';

/** @typedef {import('../app.js').Ctx} Ctx */
/** @typedef {import('../domain/foodvision.js').MealEstimate} MealEstimate */
/** @typedef {import('../domain/foodvision.js').Product} Product */
/** @typedef {import('../domain/foodvision.js').Nutrients} Nutrients */

const FACTORS = [
  { v: 0.5, label: '½' },
  { v: 0.75, label: '¾' },
  { v: 1, label: '1' },
  { v: 1.25, label: '1¼' },
  { v: 1.5, label: '1½' },
];

const MODES = /** @type {const} */ ([
  ['foto', 'Foto'],
  ['text', 'Beschreiben'],
  ['packung', 'Packung'],
]);

/**
 * Zustand des laufenden Vorgangs (überlebt das Neuzeichnen der Ansicht).
 * @type {{
 *   mode: 'foto' | 'text' | 'packung',
 *   status: 'idle' | 'loading' | 'done' | 'error',
 *   previewUrl: string, base64: string, hint: string, description: string, error: string,
 *   result: MealEstimate | null, excluded: Set<number>, factor: number,
 *   product: Product | null, productGrams: number, barcode: string,
 *   controller: AbortController | null, date: string, loadingText: string, blob: Blob | null, addQuery: string,
 *   offline: boolean, photoId: string, photoTime: string, kept: boolean, resumed: boolean,
 * }}
 */
const st = {
  mode: 'foto',
  status: 'idle',
  previewUrl: '',
  base64: '',
  hint: '',
  description: '',
  error: '',
  result: null,
  excluded: new Set(),
  factor: 1,
  product: null,
  productGrams: 100,
  barcode: '',
  controller: null,
  date: '',
  loadingText: '',
  blob: null,
  addQuery: '',
  /** Letzter Versuch an der Verbindung gescheitert */
  offline: false,
  /** Kennung und Aufnahmezeit des gesicherten Fotos (Warteschlange) */
  photoId: '',
  photoTime: '',
  kept: false,
  /** Foto stammt aus der Warteschlange */
  resumed: false,
};

/** Wartendes Foto, das beim nächsten Zeichnen (mit dem richtigen Tag) ausgewertet wird. */
let resumeId = '';

/** Alte Vorschaubilder einmal pro Sitzung aufräumen. */
let pruned = false;

/** @param {boolean} [keepMode] */
function reset(keepMode = true) {
  st.controller?.abort();
  if (st.previewUrl) URL.revokeObjectURL(st.previewUrl);
  Object.assign(st, {
    mode: keepMode ? st.mode : 'foto',
    status: 'idle',
    previewUrl: '',
    base64: '',
    hint: '',
    description: '',
    error: '',
    result: null,
    excluded: new Set(),
    factor: 1,
    product: null,
    productGrams: 100,
    barcode: '',
    controller: null,
    date: '',
    loadingText: '',
    blob: null,
    addQuery: '',
    offline: false,
    photoId: '',
    photoTime: '',
    kept: false,
    resumed: false,
  });
}

/** Vorgang bewusst beenden: Auch das gesicherte Foto wird gelöscht. */
function discard() {
  if (st.photoId) dropWaiting(st.photoId);
  reset();
}

/**
 * Bildschirm während der Auswertung anlassen: Sperrt er sich, kappt iOS die Verbindung.
 * @returns {Promise<() => void>}
 */
async function keepAwake() {
  try {
    const lock = await navigator.wakeLock.request('screen');
    return () => void lock.release().catch(() => undefined);
  } catch {
    return () => undefined; // nicht unterstützt oder Stromsparmodus
  }
}

/** @param {Ctx} ctx */
const redraw = (ctx) => ctx.go('ernaehrung');

/**
 * Lauf mit Ladeanzeige, Abbruch und Fehlertext.
 * @param {Ctx} ctx
 * @param {string} loadingText
 * @param {(signal: AbortSignal) => Promise<void>} job
 */
async function run(ctx, loadingText, job) {
  st.controller?.abort();
  const controller = new AbortController();
  Object.assign(st, { status: 'loading', error: '', offline: false, loadingText, controller, date: ctx.date });
  redraw(ctx);
  const awake = keepAwake();
  try {
    await job(controller.signal);
    if (controller.signal.aborted) return;
    Object.assign(st, { status: 'done', controller: null });
  } catch (err) {
    if (controller.signal.aborted) return;
    Object.assign(st, {
      status: 'error',
      error: err instanceof Error ? err.message : String(err),
      offline: isConnectionError(err),
      controller: null,
    });
  } finally {
    awake.then((release) => release());
  }
  redraw(ctx);
}

/** Verbindung riss ab, der zweite Versuch läuft: anzeigen, damit die Wartezeit erklärbar ist. @param {Ctx} ctx */
function retrying(ctx) {
  st.loadingText = 'Verbindung unterbrochen. Zweiter Versuch …';
  redraw(ctx);
}

/**
 * Neues Mahlzeit-Foto sichern, bevor es verschickt wird: Scheitert die Auswertung oder beendet
 * iOS die App, geht es nicht verloren.
 * @param {Ctx} ctx
 * @param {Blob} blob
 */
async function keepPhoto(ctx, blob) {
  if (ctx.showcase.active) return;
  const id = uid();
  Object.assign(st, { photoId: id, photoTime: captureTime(ctx), kept: false });
  const ok = await keepWaiting({ id, date: ctx.date, time: st.photoTime, hint: st.hint, savedAt: Date.now(), blob });
  if (st.photoId === id) st.kept = ok;
}

/**
 * Wartendes Foto auswerten: zuerst zum Tag der Aufnahme wechseln, dann startet photoBlock.
 * @param {Ctx} ctx
 * @param {import('../photostore.js').Waiting} w
 */
function resume(ctx, w) {
  reset();
  setSlot('', '');
  st.mode = 'foto';
  resumeId = w.id;
  if (ctx.date !== w.date) ctx.setDate(w.date);
  ctx.go('ernaehrung/erfassen');
}

/**
 * @param {Ctx} ctx
 * @param {NonNullable<Ctx['snap']>} snap
 * @param {import('../photostore.js').Waiting} w
 */
async function startWaiting(ctx, snap, w) {
  reset();
  Object.assign(st, {
    mode: 'foto',
    date: ctx.date,
    blob: w.blob,
    previewUrl: URL.createObjectURL(w.blob),
    hint: w.hint,
    photoId: w.id,
    photoTime: w.time,
    kept: true,
    resumed: true,
  });
  if (!activeProvider()) {
    Object.assign(st, { status: 'error', error: 'noKey' });
    return redraw(ctx);
  }
  st.status = 'loading';
  st.base64 = await blobToBase64(w.blob);
  if (st.photoId === w.id) await estimate(ctx, snap);
}

/**
 * Fotos, deren Auswertung noch aussteht. Auf «Heute» als Karte, beim Erfassen als Liste.
 * @param {Ctx} ctx
 * @param {boolean} [card]
 */
export function waitingList(ctx, card = false) {
  if (ctx.showcase.active) return null;
  // Das gerade bearbeitete Foto nicht doppelt zeigen; auf «Heute» zählt ein gescheitertes mit.
  const busy = card && st.status === 'error' ? '' : st.photoId;
  const list = waitingPhotos().filter((w) => w.id !== busy);
  if (!list.length) return null;
  const title = list.length === 1 ? '1 Foto wartet auf die Auswertung' : `${list.length} Fotos warten auf die Auswertung`;
  const items = h(
    'ul',
    { class: 'waiting-list' },
    ...list.map((w) => {
      const when = `${w.date === ctx.today ? 'Heute' : fmtDate(w.date, 'dm')}, ${w.time}`;
      return h(
        'li',
        {},
        h('img', { src: w.url, alt: '', class: 'waiting-thumb' }),
        h('span', { class: 'waiting-text' }, when, w.hint ? h('small', { class: 'muted' }, w.hint) : null),
        h(
          'button',
          {
            type: 'button',
            class: 'btn',
            id: `waiting-go-${w.id}`,
            'aria-label': `Foto auswerten (${when})`,
            on: { click: () => resume(ctx, w) },
          },
          'Auswerten',
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'icon-btn',
            id: `waiting-del-${w.id}`,
            'aria-label': `Foto löschen (${when})`,
            on: {
              click: () => {
                if (st.photoId === w.id) reset();
                dropWaiting(w.id);
                ctx.toast('Foto gelöscht');
                ctx.go(card ? 'heute' : 'ernaehrung');
              },
            },
          },
          '×',
        ),
      );
    }),
  );
  return card
    ? h(
        'section',
        { class: 'card stack-sm', id: 'photo-waiting', 'aria-labelledby': 'waiting-h' },
        h('h2', { id: 'waiting-h' }, title),
        items,
      )
    : h('div', { class: 'stack-sm', id: 'photo-waiting' }, h('h3', { class: 'eyebrow' }, title), items);
}

/**
 * @param {Ctx} ctx
 * @param {NonNullable<Ctx['snap']>} snap
 */
function estimate(ctx, snap) {
  // Ergänzung beim gesicherten Foto nachführen
  const kept = waitingPhotos().find((w) => w.id === st.photoId);
  if (kept && kept.hint !== st.hint) keepWaiting({ ...kept, hint: st.hint });
  return run(ctx, st.mode === 'text' ? 'Schätze die Mahlzeit …' : 'Analysiere Foto …', async (signal) => {
    const result = await analyzeMeal({
      imageBase64: st.mode === 'foto' ? st.base64 : undefined,
      description: st.mode === 'text' ? st.description : undefined,
      hint: st.hint,
      kcalLeft: snap.kcalTarget - snap.kcal,
      proteinLeft: snap.protein.grams - snap.proteinG,
      dayContext: dayContextFor(ctx, snap),
      signal,
      onRetry: () => retrying(ctx),
    });
    Object.assign(st, { result, excluded: new Set(), factor: 1 });
  });
}

/**
 * Packungsfoto: zuerst Barcode im Browser, sonst KI liest Tabelle und Barcode; mit Barcode
 * zusätzlich Open Food Facts befragen.
 * @param {Ctx} ctx
 * @param {Blob} blob
 */
function scanPackage(ctx, blob) {
  return run(ctx, 'Lese Packung …', async (signal) => {
    // 1. Barcode direkt im Browser (schnell, kostenlos) → Open Food Facts.
    let barcode = await detectBarcode(blob);
    /** @type {Product | null} */
    let product = barcode ? await lookupBarcode(barcode, signal).catch(() => null) : null;
    // 2. Sonst liest die KI Nährwerttabelle und Barcode-Ziffern vom Foto.
    if (!product && activeProvider()) {
      const label = await readLabel({ imageBase64: st.base64, signal, onRetry: () => retrying(ctx) });
      if (label.readable) product = label.product;
      if (!barcode && label.product.barcode) {
        barcode = label.product.barcode;
        const off = await lookupBarcode(barcode, signal).catch(() => null);
        // Die abgelesene Tabelle hat Vorrang; Open Food Facts ergänzt nur Name und Marke.
        if (off && !product) product = off;
        else if (off && product)
          product = { ...product, name: product.name === 'Produkt' ? off.name : product.name, brand: product.brand || off.brand };
      }
    }
    if (!product) {
      if (!activeProvider() && !barcode)
        throw new Error(
          'Kein Barcode erkannt. Gib die Ziffern ein oder hinterlege einen KI-Schlüssel, damit die Nährwerttabelle gelesen werden kann.',
        );
      throw new Error(
        barcode
          ? `Produkt ${barcode} nicht gefunden. Fotografiere die Nährwerttabelle.`
          : 'Weder Nährwerttabelle noch Barcode lesbar. Bitte näher und scharf fotografieren.',
      );
    }
    Object.assign(st, { product: { ...product, barcode: barcode || product.barcode }, productGrams: product.servingG || 100, barcode });
  });
}

/**
 * @param {Ctx} ctx
 * @param {string} code
 */
function lookupTyped(ctx, code) {
  return run(ctx, 'Suche Produkt …', async (signal) => {
    const p = await lookupBarcode(code, signal);
    if (!p) throw new Error(`Produkt ${code} ist in Open Food Facts nicht erfasst. Fotografiere die Nährwerttabelle.`);
    Object.assign(st, { product: p, productGrams: p.servingG || 100, barcode: code });
  });
}

/**
 * Eintrag speichern.
 * @param {Ctx} ctx
 * @param {{ name: string, values: Nutrients, grams?: number, source: import('../store.js').FoodSource, asPreset: boolean }} e
 */
function save(ctx, e) {
  const date = ctx.date;
  const v = e.values;
  // Foto für das Tagebuch (nur Mahlzeit-Fotos, nicht in der Vorführung)
  const photo = st.mode === 'foto' && e.source === 'foto' && !ctx.showcase.active ? st.blob : null;
  /** @type {string} */
  let addedId = '';
  const nutrients = { carbs: v.carbs, fat: v.fat, sugar: v.sugar, satFat: v.satFat, fiber: v.fiber, salt: v.salt };
  const micros = v.micros && Object.keys(v.micros).length ? { micros: v.micros, microSrc: v.microSrc ?? 'ki' } : {};
  // Es gilt die gewählte Mahlzeit, sonst der Zeitpunkt der Aufnahme, nicht der der Auswertung
  const time = activeSlot(date)?.time ?? (st.photoTime || captureTime({ date, today: ctx.today }));
  const wait = waitingPhotos().find((w) => w.id === st.photoId);
  discard();
  const ok = ctx.commit((s) => {
    const added = addFood(s, date, {
      name: e.name,
      kcal: Math.round(v.kcal),
      protein: Math.round(v.protein),
      time,
      ...nutrients,
      ...micros,
      ...(v.groups && Object.keys(v.groups).length ? { groups: v.groups } : {}),
      ...(v.nova ? { nova: v.nova } : {}),
      ...(e.grams ? { grams: e.grams } : {}),
      source: e.source,
    });
    if (!added) return false;
    addedId = added.id;
    if (e.asPreset)
      s.presets.food = [
        ...s.presets.food,
        { id: uid(), name: e.name, kcal: Math.round(v.kcal), protein: Math.round(v.protein), ...nutrients },
      ];
    return true;
  }, `${e.name} erfasst`);
  // Speicher voll: Der Eintrag ist nicht gesichert, also das Foto behalten
  if (!ok && wait) keepWaiting({ ...wait, id: uid() });
  if (photo && addedId) savePhoto(addedId, photo, date).then((ok) => ok && redraw(ctx));
}

/**
 * @param {Ctx} ctx
 * @param {NonNullable<Ctx['snap']>} snap
 */
export function photoBlock(ctx, snap) {
  // Ein Ergebnis gehört zum Tag, an dem es erstellt wurde.
  if (st.status !== 'idle' && st.date && st.date !== ctx.date) reset();
  const next = resumeId ? waitingPhotos().find((w) => w.id === resumeId) : null;
  if (next && next.date === ctx.date) {
    resumeId = '';
    window.setTimeout(() => startWaiting(ctx, snap, next), 0);
  }
  if (!pruned && !ctx.showcase.active) {
    pruned = true;
    const ids = new Set(Object.values(ctx.state.days).flatMap((d) => (d.food ?? []).filter((f) => f.source === 'foto').map((f) => f.id)));
    window.setTimeout(() => prunePhotos(ids, addDays(ctx.today, -KEEP_DAYS)), 2000);
  }

  /** @param {Event} e */
  const picked = async (e) => {
    const el = /** @type {HTMLInputElement} */ (e.target);
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    try {
      const img = await prepareImage(file);
      // Ein geprüftes Foto wird ersetzt; eines, das noch auf die Auswertung wartet, bleibt gesichert
      if (st.status === 'done') discard();
      else if (st.status === 'error') reset();
      if (st.previewUrl) URL.revokeObjectURL(st.previewUrl);
      Object.assign(st, { previewUrl: img.previewUrl, base64: img.base64, blob: img.blob, result: null, product: null });
      if (st.mode === 'packung') return await scanPackage(ctx, img.blob);
      const kept = keepPhoto(ctx, img.blob);
      if (!activeProvider()) {
        await kept;
        Object.assign(st, { status: 'error', error: 'noKey', date: ctx.date });
        redraw(ctx);
      } else await estimate(ctx, snap);
    } catch (err) {
      Object.assign(st, { status: 'error', error: err instanceof Error ? err.message : String(err) });
      redraw(ctx);
    }
  };
  // Zwei Felder: Mit «capture» öffnet das iPhone direkt die Kamera, ohne die Fotomediathek.
  const fileInput = [
    h('input', {
      type: 'file',
      id: 'photo-input',
      accept: 'image/*',
      capture: 'environment',
      class: 'sr-only',
      tabindex: '-1',
      'aria-label': 'Foto aufnehmen',
      on: { change: picked },
    }),
    h('input', {
      type: 'file',
      id: 'photo-library',
      accept: 'image/*',
      class: 'sr-only',
      tabindex: '-1',
      'aria-label': 'Foto auswählen',
      on: { change: picked },
    }),
  ];

  const modeTabs = h(
    'div',
    { class: 'segmented', role: 'group', 'aria-label': 'Art der Erfassung' },
    ...MODES.map(([id, label]) =>
      h(
        'button',
        {
          type: 'button',
          id: `capture-${id}`,
          'aria-pressed': String(st.mode === id),
          on: {
            click: () => {
              reset();
              st.mode = id;
              redraw(ctx);
            },
          },
        },
        label,
      ),
    ),
  );

  return h(
    'div',
    { class: `photo ${st.status === 'idle' ? '' : 'photo-active'}`, 'aria-live': 'polite' },
    h('div', { class: 'capture-head' }, h('span', { class: 'eyebrow' }, 'Erfassen mit KI'), modeTabs),
    ...fileInput,
    st.resumed && st.status !== 'idle'
      ? h('p', { class: 'small muted', id: 'photo-resumed' }, `Foto vom ${fmtDate(ctx.date, 'long')}, ${st.photoTime}`)
      : null,
    st.status === 'idle' ? idleBody(ctx, snap) : null,
    st.status === 'loading' ? loadingBody() : null,
    st.status === 'error' ? errorBody(ctx, snap) : null,
    st.status === 'done' && st.result ? mealBody(ctx, snap, st.result) : null,
    st.status === 'done' && st.product ? productBody(ctx, st.product) : null,
    st.status !== 'idle' ? actions(ctx) : null,
  );
}

/**
 * @param {Ctx} ctx
 * @param {NonNullable<Ctx['snap']>} snap
 */
function idleBody(ctx, snap) {
  if (st.mode === 'text') {
    return h(
      'form',
      {
        class: 'stack-sm',
        on: {
          submit: (e) => {
            e.preventDefault();
            st.description = str(new FormData(/** @type {HTMLFormElement} */ (e.target)), 'meal-text');
            if (st.description.length < 3) return ctx.toast('Bitte beschreiben, was du gegessen hast.', 'error');
            if (!activeProvider()) return (Object.assign(st, { status: 'error', error: 'noKey' }), redraw(ctx));
            estimate(ctx, snap);
          },
        },
      },
      h('label', { for: 'meal-text', class: 'sr-only' }, 'Mahlzeit beschreiben'),
      h('textarea', {
        id: 'meal-text',
        name: 'meal-text',
        rows: '2',
        placeholder: 'z. B. 2 Scheiben Ruchbrot mit Butter und Konfitüre, 1 Café crème',
      }),
      h('button', { type: 'submit', class: 'btn photo-btn', id: 'meal-text-go' }, 'Schätzen'),
      h('p', { class: 'hint' }, 'Tipp: Mit dem Mikrofon der iPhone-Tastatur kannst du einfach diktieren.'),
    );
  }
  if (st.mode === 'packung') {
    return h(
      'div',
      { class: 'stack-sm' },
      photoButtons('Packung fotografieren'),
      h(
        'p',
        { class: 'hint' },
        'Nährwerttabelle oder Barcode fotografieren. Bei Fertigprodukten ist das deutlich genauer als ein Foto vom Teller.',
      ),
      h(
        'form',
        {
          class: 'inline-form',
          on: {
            submit: (e) => {
              e.preventDefault();
              const code = str(new FormData(/** @type {HTMLFormElement} */ (e.target)), 'barcode').replace(/\D/g, '');
              if (!isValidGtin(code)) return ctx.toast('Ungültiger Barcode. Bitte alle 8 oder 13 Ziffern eingeben.', 'error');
              lookupTyped(ctx, code);
            },
          },
        },
        h(
          'div',
          { class: 'field' },
          h('label', { for: 'barcode' }, 'oder Barcode-Ziffern'),
          h('input', { id: 'barcode', name: 'barcode', inputmode: 'numeric', placeholder: '7610…' }),
        ),
        h('button', { type: 'submit', class: 'btn', id: 'barcode-go' }, 'Suchen'),
      ),
    );
  }
  return h(
    'div',
    { class: 'stack-sm' },
    photoButtons('Mahlzeit fotografieren'),
    waitingList(ctx),
    h('p', { class: 'hint' }, 'Die KI erkennt das Gericht und schätzt Kalorien und Nährwerte. Du prüfst alles, bevor es gespeichert wird.'),
  );
}

/** Kamera oder vorhandenes Bild. @param {string} label */
function photoButtons(label) {
  return h('div', { class: 'btn-row' }, trigger(label), trigger('Aus Fotos wählen', 'photo-library'));
}

/**
 * @param {string} label
 * @param {'photo-input' | 'photo-library'} [input]
 */
function trigger(label, input = 'photo-input') {
  const camera = input === 'photo-input';
  const t = h(
    'label',
    {
      for: input,
      class: camera ? 'btn photo-btn' : 'btn',
      id: camera ? 'photo-trigger' : 'photo-library-trigger',
      role: 'button',
      tabindex: '0',
    },
    camera ? cameraIcon() : null,
    label,
  );
  t.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      document.getElementById(input)?.click();
    }
  });
  return t;
}

function loadingBody() {
  return h(
    'div',
    { class: 'photo-head' },
    st.previewUrl ? h('img', { src: st.previewUrl, alt: 'Foto', class: 'photo-thumb' }) : null,
    h(
      'div',
      { class: 'photo-meta' },
      h('strong', {}, st.loadingText),
      h('span', { class: 'hint' }, 'Das dauert meist 10–30 Sekunden. Bitte so lange in der App bleiben.'),
    ),
  );
}

/**
 * @param {Ctx} ctx
 * @param {NonNullable<Ctx['snap']>} snap
 */
function errorBody(ctx, snap) {
  if (st.error === 'noKey') {
    return h(
      'div',
      { class: 'photo-meta' },
      h('strong', {}, 'KI-Schlüssel fehlt'),
      h(
        'span',
        { class: 'small', id: 'photo-error' },
        'Für Foto und Beschreibung braucht es einen API-Schlüssel von Anthropic (Claude) oder OpenAI (GPT). Barcodes funktionieren auch ohne.',
      ),
      st.kept
        ? h(
            'span',
            { class: 'small', id: 'photo-kept' },
            'Das Foto ist gesichert. Du kannst es auswerten, sobald der Schlüssel hinterlegt ist.',
          )
        : null,
      h('a', { href: '#profil', class: 'btn primary' }, 'Schlüssel hinterlegen'),
    );
  }
  const message = h('p', { class: 'small', id: 'photo-error' }, st.error);
  const buttons = h(
    'div',
    { class: 'btn-row' },
    canRetry()
      ? h(
          'button',
          {
            type: 'button',
            class: 'btn primary',
            id: 'photo-again',
            on: { click: () => (st.mode === 'packung' && st.blob ? scanPackage(ctx, st.blob) : estimate(ctx, snap)) },
          },
          'Erneut versuchen',
        )
      : null,
    st.kept
      ? h(
          'button',
          {
            type: 'button',
            class: 'btn',
            id: 'photo-later',
            on: {
              click: () => {
                reset();
                redraw(ctx);
                ctx.toast('Foto gesichert. Du findest es hier und auf «Heute».');
              },
            },
          },
          'Später auswerten',
        )
      : null,
  );
  return h(
    'div',
    { class: 'stack-sm' },
    h(
      'div',
      { class: 'photo-head' },
      st.previewUrl ? h('img', { src: st.previewUrl, alt: 'Foto', class: 'photo-thumb' }) : null,
      h(
        'div',
        { class: 'photo-meta' },
        h('strong', {}, st.offline ? 'Keine Verbindung zur KI' : 'Keine Schätzung möglich'),
        // Verbindungsfehler: Das Wichtige zuerst (Foto ist sicher, was tun), die Erklärung darunter
        st.offline ? null : message,
        st.kept
          ? h(
              'span',
              { class: 'small', id: 'photo-kept' },
              `Dein Foto ist gesichert (nur auf diesem Gerät, ${QUEUE_DAYS} Tage). Du kannst es jederzeit später auswerten.`,
            )
          : null,
      ),
    ),
    buttons,
    st.offline ? message : null,
  );
}

/** Dasselbe Foto bzw. dieselbe Beschreibung nochmals schicken, ohne neu zu fotografieren. */
function canRetry() {
  if (!activeProvider()) return false;
  // Unlesbare Packung: Dasselbe Bild hilft nicht weiter, nur bei Verbindungsfehlern wiederholen
  if (st.mode === 'packung') return st.offline && Boolean(st.blob);
  return st.mode === 'text' ? st.description.length >= 3 : Boolean(st.base64);
}

/**
 * Mahlzeit: Bestandteile mit Grammangaben, Portion, Nährwerte, Übernehmen.
 * @param {Ctx} ctx
 * @param {NonNullable<Ctx['snap']>} snap
 * @param {MealEstimate} r
 */
function mealBody(ctx, snap, r) {
  const head = h(
    'div',
    { class: 'photo-head' },
    st.previewUrl ? h('img', { src: st.previewUrl, alt: 'Foto der Mahlzeit', class: 'photo-thumb' }) : null,
    h(
      'div',
      { class: 'photo-meta' },
      r.isFood
        ? [
            h('strong', { class: 'photo-dish', id: 'photo-dish' }, r.dish),
            r.confidence === 'hoch'
              ? badge('ok', 'Sicherheit hoch')
              : r.confidence === 'mittel'
                ? badge('info', 'Sicherheit mittel')
                : badge('warn', 'Sicherheit niedrig'),
          ]
        : [
            h('strong', {}, 'Kein Essen erkannt'),
            h('span', { class: 'small' }, 'Bitte die Mahlzeit von schräg oben und gut beleuchtet fotografieren oder beschreiben.'),
          ],
    ),
  );
  if (!r.isFood || !r.items.length) return head;

  const chosen = r.items.filter((_, i) => !st.excluded.has(i));
  const t = totals(chosen, st.factor);
  const source = st.mode === 'text' ? 'text' : 'foto';

  return h(
    'div',
    { class: 'stack-sm' },
    head,
    h(
      'ul',
      { class: 'photo-items' },
      ...r.items.map((it, i) =>
        h(
          'li',
          {},
          h(
            'label',
            { class: 'check' },
            h('input', {
              type: 'checkbox',
              id: `photo-item-${i}`,
              checked: !st.excluded.has(i),
              on: {
                change: (e) => {
                  if (/** @type {HTMLInputElement} */ (e.target).checked) st.excluded.delete(i);
                  else st.excluded.add(i);
                  redraw(ctx);
                },
              },
            }),
            h('span', {}, it.name, it.portion ? h('small', {}, it.portion) : null),
          ),
          itemAdjust(ctx, r, it, i),
          h(
            'span',
            { class: 'entry-num' },
            `${fmt(it.kcal)} kcal`,
            h('small', { class: 'muted' }, ` (${fmt(it.kcalLow)}–${fmt(it.kcalHigh)})`),
            ` · ${fmt(it.protein)} g P`,
          ),
        ),
      ),
    ),
    addItemForm(ctx, r),
    h(
      'div',
      { class: 'portion' },
      h('span', { class: 'small muted', id: 'portion-label' }, 'Ganze Mahlzeit'),
      h(
        'div',
        { class: 'segmented', role: 'group', 'aria-labelledby': 'portion-label' },
        ...FACTORS.map((f) =>
          h(
            'button',
            {
              type: 'button',
              id: `portion-${String(f.v).replace('.', '_')}`,
              'aria-pressed': String(st.factor === f.v),
              'aria-label': `${f.label} Portion`,
              on: {
                click: () => {
                  st.factor = f.v;
                  redraw(ctx);
                },
              },
            },
            f.label,
          ),
        ),
      ),
    ),
    totalsView(t, `Spanne ${fmt(t.kcalLow)}–${fmt(t.kcalHigh)}`),
    !macrosConsistent(t)
      ? h('p', { class: 'note warn small' }, 'Kalorien und Nährstoffe passen nicht ganz zusammen. Werte bitte prüfen.')
      : null,
    r.assumptions.length
      ? h(
          'div',
          { class: 'small' },
          h('p', { class: 'eyebrow' }, 'Annahmen'),
          h('ul', { class: 'assumptions' }, ...r.assumptions.map((a) => h('li', {}, a))),
        )
      : null,
    r.tip ? h('p', { class: 'note info small', id: 'meal-tip' }, r.tip) : null,
    saveForm(ctx, r.dish, t, source),
    h(
      'details',
      { class: 'pyr-after', id: 'pyr-after', open: true },
      h('summary', {}, 'Nach dieser Mahlzeit: so erreichst du die Pyramide'),
      pyramidTipList(ctx, pyramidTipsFor(ctx, snap, { kcal: t.kcal, protein: t.protein, groups: t.groups }), {
        id: 'pyr-after-tips',
        title: 'Passende Ergänzungen für den Rest des Tages',
        add: false,
      }),
    ),
    h(
      'p',
      { class: 'hint' },
      'Schätzungen liegen oft 20–40 % daneben, vor allem wegen Öl, Butter und Saucen. Im Zweifel den oberen Wert nehmen.',
    ),
    st.mode === 'foto' ? hintForm(ctx, snap) : null,
  );
}

/**
 * Menge eines Bestandteils: − / + in Viertel-Schritten, Eingabefeld und Schieberegler
 * (wie in Foto-Apps: ohne Tastatur anpassbar). Ohne Grammangabe der KI nicht änderbar.
 * @param {Ctx} ctx
 * @param {MealEstimate} r
 * @param {import('../domain/foodvision.js').MealItem} it
 * @param {number} i
 */
function itemAdjust(ctx, r, it, i) {
  const off = !it.baseGrams;
  const step = off ? 5 : gramStep(it);
  const max = Math.max(Math.round((it.baseGrams * 2.5) / 5) * 5, it.grams);
  /** @param {number} g */
  const set = (g) => {
    r.items[i] = scaleItem(it, Math.max(0, Math.min(5000, Math.round(g))));
    redraw(ctx);
  };
  const range = h('input', {
    type: 'range',
    id: `photo-range-${i}`,
    class: 'item-range',
    min: '0',
    max: String(max),
    step: '5',
    value: String(it.grams),
    disabled: off,
    'aria-label': `Menge ${it.name} in Gramm`,
    on: {
      // Während des Ziehens nur die Zahl nachführen; neu gerechnet wird beim Loslassen
      input: (e) => {
        const v = /** @type {HTMLInputElement} */ (e.target).value;
        const box = /** @type {HTMLInputElement | null} */ (document.getElementById(`photo-grams-${i}`));
        if (box) box.value = v;
      },
      change: (e) => set(Number(/** @type {HTMLInputElement} */ (e.target).value)),
    },
  });
  return h(
    'div',
    { class: 'item-adjust' },
    h(
      'div',
      { class: 'item-grams' },
      h(
        'button',
        {
          type: 'button',
          class: 'icon-btn step-btn',
          id: `photo-minus-${i}`,
          disabled: off || it.grams <= 0,
          'aria-label': `${it.name}: ${step} g weniger`,
          on: { click: () => set(it.grams - step) },
        },
        '−',
      ),
      h('label', { for: `photo-grams-${i}`, class: 'sr-only' }, `Gramm ${it.name}`),
      h('input', {
        id: `photo-grams-${i}`,
        inputmode: 'numeric',
        value: String(it.grams),
        disabled: off,
        on: {
          change: (e) => {
            const v = Number(/** @type {HTMLInputElement} */ (e.target).value.replace(',', '.'));
            if (!Number.isFinite(v) || v < 0) return;
            set(v);
          },
        },
      }),
      h('span', { class: 'suffix-inline' }, 'g'),
      h(
        'button',
        {
          type: 'button',
          class: 'icon-btn step-btn',
          id: `photo-plus-${i}`,
          disabled: off,
          'aria-label': `${it.name}: ${step} g mehr`,
          on: { click: () => set(it.grams + step) },
        },
        '+',
      ),
    ),
    range,
    off ? h('small', { class: 'muted' }, 'Ohne Grammangabe: nur über «Ganze Mahlzeit» anpassbar.') : null,
  );
}

/**
 * Vergessenen Bestandteil (Sauce, Brot, Getränk) aus der Nährwertdatenbank ergänzen.
 * @param {Ctx} ctx
 * @param {MealEstimate} r
 */
function addItemForm(ctx, r) {
  const results = st.addQuery.trim().length >= 2 ? searchFoods(FOODS, st.addQuery).slice(0, 5) : [];
  const list = h(
    'div',
    { class: 'chips', id: 'photo-add-results' },
    ...results.map((f, k) =>
      h(
        'button',
        {
          type: 'button',
          class: 'chip',
          id: `photo-add-res-${k}`,
          on: {
            click: () => {
              r.items.push(itemFromFood(f));
              st.addQuery = '';
              redraw(ctx);
            },
          },
        },
        f.n,
        h('small', {}, `${f.p} · ${fmt(((f.v.kcal ?? 0) * f.g) / 100)} kcal`),
      ),
    ),
  );
  return h(
    'details',
    { class: 'photo-add', id: 'photo-add', open: Boolean(st.addQuery) },
    h('summary', {}, '+ Bestandteil ergänzen (z. B. Sauce, Brot, Getränk)'),
    h(
      'form',
      {
        class: 'stack-sm',
        on: {
          submit: (e) => {
            e.preventDefault();
            redraw(ctx);
          },
        },
      },
      h('label', { for: 'photo-add-q', class: 'sr-only' }, 'Lebensmittel suchen'),
      h('input', {
        id: 'photo-add-q',
        type: 'search',
        value: st.addQuery,
        placeholder: 'Lebensmittel suchen, z. B. Rahmsauce',
        autocomplete: 'off',
        on: {
          input: (e) => {
            st.addQuery = /** @type {HTMLInputElement} */ (e.target).value;
            // Nur die Trefferliste erneuern, damit die Tastatur offen bleibt
            const fresh = addItemForm(ctx, r).querySelector('#photo-add-results');
            if (fresh) document.getElementById('photo-add-results')?.replaceWith(fresh);
          },
        },
      }),
      list,
      h('p', { class: 'hint' }, 'Werte aus der Schweizer Nährwertdatenbank; Menge danach mit − / + anpassen.'),
    ),
  );
}

/**
 * Packung: Nährwerte pro 100 g, gegessene Menge, Übernehmen.
 * @param {Ctx} ctx
 * @param {Product} p
 */
function productBody(ctx, p) {
  const v = productPortion(p, st.productGrams);
  const quick = [
    p.servingG ? { g: p.servingG, label: `1 Portion (${fmt(p.servingG)} ${p.unit})` } : null,
    { g: 100, label: `100 ${p.unit}` },
  ].filter(Boolean);
  return h(
    'div',
    { class: 'stack-sm' },
    h(
      'div',
      { class: 'photo-head' },
      st.previewUrl ? h('img', { src: st.previewUrl, alt: 'Foto der Packung', class: 'photo-thumb' }) : null,
      h(
        'div',
        { class: 'photo-meta' },
        h('strong', { class: 'photo-dish', id: 'photo-dish' }, p.name),
        p.brand ? h('span', { class: 'small muted' }, p.brand) : null,
        badge(p.source === 'etikett' ? 'ok' : 'info', p.source === 'etikett' ? 'Von der Nährwerttabelle' : 'Open Food Facts'),
        st.barcode ? h('span', { class: 'small muted' }, `Barcode ${st.barcode}`) : null,
      ),
    ),
    h(
      'p',
      { class: 'small muted' },
      `Pro 100 ${p.unit}: ${fmt(p.per100.kcal)} kcal · ${fmt(p.per100.protein, 1)} g Protein · ${fmt(p.per100.carbs, 1)} g KH (Zucker ${fmt(p.per100.sugar, 1)} g) · ${fmt(p.per100.fat, 1)} g Fett · ${fmt(p.per100.fiber, 1)} g Ballaststoffe · ${fmt(p.per100.salt, 2)} g Salz`,
    ),
    h(
      'div',
      { class: 'inline-form' },
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'product-grams' }, 'Gegessene Menge'),
        h(
          'div',
          { class: 'with-suffix' },
          h('input', {
            id: 'product-grams',
            inputmode: 'numeric',
            value: String(st.productGrams),
            on: {
              change: (e) => {
                const g = Number(/** @type {HTMLInputElement} */ (e.target).value.replace(',', '.'));
                if (Number.isFinite(g) && g >= 0 && g <= 5000) st.productGrams = Math.round(g);
                redraw(ctx);
              },
            },
          }),
          h('span', { class: 'suffix' }, p.unit),
        ),
      ),
      ...quick.map((q) =>
        h(
          'button',
          {
            type: 'button',
            class: 'btn',
            on: {
              click: () => {
                st.productGrams = /** @type {{ g: number }} */ (q).g;
                redraw(ctx);
              },
            },
          },
          /** @type {{ label: string }} */ (q).label,
        ),
      ),
    ),
    totalsView(v, ''),
    saveForm(ctx, p.brand && !p.name.includes(p.brand) ? `${p.name} (${p.brand})` : p.name, v, p.source, st.productGrams),
    p.source === 'barcode'
      ? h('p', { class: 'hint' }, 'Daten aus Open Food Facts (Community-Datenbank). Bei Abweichungen gilt die Packung.')
      : null,
  );
}

/**
 * @param {Nutrients} t
 * @param {string} extra
 */
function totalsView(t, extra) {
  return h(
    'div',
    { class: 'stack-sm' },
    h(
      'p',
      { class: 'photo-total' },
      h('strong', { id: 'photo-total-kcal' }, `${fmt(t.kcal)} kcal`),
      extra ? h('span', { class: 'muted' }, ` ${extra}`) : null,
      isHighProtein(t) ? [' ', badge('ok', 'proteinreich')] : null,
    ),
    h(
      'dl',
      { class: 'nutri' },
      ...[
        ['Protein', t.protein, 'g'],
        ['Kohlenhydrate', t.carbs, 'g'],
        ['davon Zucker', t.sugar, 'g'],
        ['Fett', t.fat, 'g'],
        ['davon gesättigt', t.satFat, 'g'],
        ['Ballaststoffe', t.fiber, 'g'],
        ['Salz', t.salt, 'g'],
      ].map(([label, value, unit]) =>
        h('div', {}, h('dt', {}, String(label)), h('dd', {}, `${fmt(Number(value), Number(value) < 10 ? 1 : 0)} ${unit}`)),
      ),
    ),
  );
}

/**
 * @param {Ctx} ctx
 * @param {string} name
 * @param {Nutrients} t
 * @param {import('../store.js').FoodSource} source
 * @param {number} [grams]
 */
function saveForm(ctx, name, t, source, grams) {
  return h(
    'form',
    {
      class: 'stack-sm',
      on: {
        submit: (e) => {
          e.preventDefault();
          const fd = new FormData(/** @type {HTMLFormElement} */ (e.target));
          const kcal = num(fd, 'photo-kcal');
          const protein = num(fd, 'photo-protein') ?? 0;
          if (kcal === null || kcal < 0 || kcal > 5000) return ctx.toast('Bitte Kalorien zwischen 0 und 5000 eingeben.', 'error');
          // Wer kcal von Hand korrigiert, korrigiert die übrigen Nährwerte proportional mit.
          const f = t.kcal > 0 ? kcal / t.kcal : 1;
          /** @param {number} v */
          const sc = (v) => Math.round(v * f * 10) / 10;
          save(ctx, {
            name: str(fd, 'photo-name') || name,
            values: {
              kcal,
              protein,
              carbs: sc(t.carbs),
              fat: sc(t.fat),
              sugar: sc(t.sugar),
              satFat: sc(t.satFat),
              fiber: sc(t.fiber),
              salt: sc(t.salt),
              ...(t.micros ? { micros: scaleMicros(t.micros, f), microSrc: t.microSrc } : {}),
              ...(t.groups ? { groups: t.groups } : {}),
              ...(t.nova ? { nova: t.nova } : {}),
            },
            grams,
            source,
            asPreset: fd.get('photo-preset') === 'on',
          });
        },
      },
    },
    h(
      'div',
      { class: 'mini-form' },
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'photo-name' }, 'Eintrag'),
        h('input', { id: 'photo-name', name: 'photo-name', value: name }),
      ),
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'photo-kcal' }, 'kcal'),
        h('input', { id: 'photo-kcal', name: 'photo-kcal', inputmode: 'numeric', value: String(Math.round(t.kcal)) }),
      ),
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'photo-protein' }, 'Protein g'),
        h('input', { id: 'photo-protein', name: 'photo-protein', inputmode: 'numeric', value: String(Math.round(t.protein)) }),
      ),
    ),
    h(
      'label',
      { class: 'check' },
      h('input', { type: 'checkbox', id: 'photo-preset', name: 'photo-preset' }),
      h('span', {}, 'Zusätzlich als Schnellknopf speichern'),
    ),
    h('button', { type: 'submit', class: 'btn primary', id: 'photo-save' }, 'Übernehmen'),
  );
}

/**
 * Zusatzangabe und erneute Schätzung (nur Foto).
 * @param {Ctx} ctx
 * @param {NonNullable<Ctx['snap']>} snap
 */
function hintForm(ctx, snap) {
  return h(
    'form',
    {
      class: 'inline-form',
      on: {
        submit: (e) => {
          e.preventDefault();
          st.hint = str(new FormData(/** @type {HTMLFormElement} */ (e.target)), 'photo-hint');
          estimate(ctx, snap);
        },
      },
    },
    h(
      'div',
      { class: 'field' },
      h('label', { for: 'photo-hint' }, 'Ergänzung (optional)'),
      h('input', { id: 'photo-hint', name: 'photo-hint', value: st.hint, placeholder: 'z. B. mit Rahmsauce, halbe Portion gegessen' }),
    ),
    h('button', { type: 'submit', class: 'btn', id: 'photo-retry' }, 'Neu schätzen'),
  );
}

/** @param {Ctx} ctx */
function actions(ctx) {
  const ai = activeProvider();
  return h(
    'div',
    { class: 'btn-row' },
    st.status !== 'loading' && st.mode !== 'text' ? trigger('Neues Foto') : null,
    h(
      'button',
      {
        type: 'button',
        class: 'btn',
        id: 'photo-cancel',
        on: {
          click: () => {
            discard();
            redraw(ctx);
          },
        },
      },
      st.status === 'loading' ? 'Abbrechen' : 'Verwerfen',
    ),
    ai && st.status === 'done' && st.mode !== 'packung'
      ? h('span', { class: 'hint provider-note' }, `geschätzt mit ${PROVIDERS[ai.provider].label}`)
      : null,
  );
}

function cameraIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'btn-icon');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z');
  svg.append(path);
  return svg;
}
