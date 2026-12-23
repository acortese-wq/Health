// @ts-check
// Karten einklappen: Die Überschrift wird zur Zeile zum Antippen, daneben der wichtigste Stand.
// Der Klappzustand ist reiner Bedienkomfort und bleibt pro Gerät gespeichert.

import { h } from './dom.js';

const FOLD_KEY = 'gesundheitscockpit.offen';
/** Kennzeichen für Karten, die normalerweise offen sind und zugeklappt wurden. */
const CLOSED = 'zu:';

/** Klappzustände, die nicht gespeichert werden (nur solange die App offen ist). */
const session = new Set();

/** @returns {Set<string>} */
function stored() {
  try {
    const v = JSON.parse(localStorage.getItem(FOLD_KEY) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

/**
 * Karte einklappbar machen. Erwartet eine h2 als direktes Kind der Karte.
 * @param {string} id
 * @param {HTMLElement} section
 * @param {{ remember?: boolean, startOpen?: boolean, forceOpen?: boolean, closedInfo?: string }} [opts]
 *   remember: Klappzustand merken (Standard ja) · startOpen: ohne Eingriff offen ·
 *   forceOpen: jetzt offen, ohne es zu merken (z. B. Suchtreffer) · closedInfo: Stand, der nur zugeklappt erscheint
 */
export function fold(id, section, { remember = true, startOpen = false, forceOpen = false, closedInfo = '' } = {}) {
  const head = section.querySelector('h2');
  if (!head) return section;
  const key = startOpen ? CLOSED + id : id;
  const status = remember && !startOpen ? section.querySelector('.badge') : null;
  const body = [...section.childNodes].filter((n) => n !== head);
  const toggled = (remember ? stored() : session).has(key);
  const details = h(
    'details',
    {
      class: 'fold',
      open: forceOpen || toggled !== startOpen,
      on: {
        toggle: (e) => {
          if (forceOpen) return;
          const isOpen = /** @type {HTMLDetailsElement} */ (e.currentTarget).open;
          const set = remember ? stored() : session;
          if (isOpen !== startOpen) set.add(key);
          else set.delete(key);
          if (!remember) return;
          try {
            localStorage.setItem(FOLD_KEY, JSON.stringify([...set]));
          } catch {
            /* ohne Speicher bleibt nur der Zustand dieser Ansicht */
          }
        },
      },
    },
    h(
      'summary',
      { class: 'fold-summary' },
      head,
      status ? h('span', { class: 'fold-status' }, status.cloneNode(true)) : null,
      closedInfo ? h('span', { class: 'fold-closed-info' }, closedInfo) : null,
    ),
    h('div', { class: 'fold-body stack-sm' }, ...body),
  );
  section.replaceChildren(details);
  section.classList.add('folded');
  if (!section.id) section.id = `fold-${id}`;
  return section;
}
