// @ts-check
import { h } from '../ui/dom.js';
import { fold } from '../ui/fold.js';
import { EVIDENCE, LEVELS } from '../domain/evidence.js';

/** @typedef {import('../app.js').Ctx} Ctx */

/** @type {string} */
let filter = 'alle';
/** Suchbegriff (nur solange die App offen ist). */
let query = '';

const LEVEL_CLASS = /** @type {Record<string, string>} */ ({
  'gut belegt': 'lvl-strong',
  'wahrscheinlich sinnvoll': 'lvl-likely',
  unsicher: 'lvl-unsure',
  unbelegt: 'lvl-none',
});

/** @param {Ctx} ctx */
export function viewKnowledge(ctx) {
  return h(
    'div',
    { class: 'stack' },
    h('h1', {}, 'Wissen'),
    h(
      'p',
      { class: 'lead' },
      'Was ist belegt, und was ist ein Mythos? Jede Aussage hat einen Evidenzgrad und, wo vorhanden, die Originalquelle.',
    ),
    h(
      'div',
      { class: 'field' },
      h('label', { for: 'know-q' }, 'Suchen'),
      h('input', {
        id: 'know-q',
        type: 'search',
        value: query,
        placeholder: 'z. B. Kaffee, Schlaf, Protein',
        autocomplete: 'off',
        on: {
          input: (e) => {
            query = /** @type {HTMLInputElement} */ (e.target).value;
            // Nur die Trefferliste erneuern, damit die Tastatur offen bleibt
            document.getElementById('know-list')?.replaceWith(topicList());
          },
        },
      }),
    ),
    h(
      'div',
      { class: 'segmented wrap', role: 'group', 'aria-label': 'Nach Evidenzgrad filtern' },
      ...['alle', ...LEVELS].map((l) =>
        h(
          'button',
          {
            type: 'button',
            id: `lvl-${l.replace(/\s+/g, '-')}`,
            'aria-pressed': String(l === filter),
            on: {
              click: () => {
                filter = l;
                ctx.go('wissen');
              },
            },
          },
          l === 'alle' ? 'Alle' : l,
        ),
      ),
    ),
    topicList(),
  );
}

function topicList() {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const items = EVIDENCE.filter((e) => {
    if (filter !== 'alle' && e.level !== filter) return false;
    const text = `${e.topic} ${e.claim} ${e.detail} ${e.refs.join(' ')}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const topics = [...new Set(items.map((e) => e.topic))];
  // Gesucht oder gefiltert: Treffer direkt zeigen. Sonst zuerst die Themen zur Wahl.
  const forceOpen = words.length > 0 || filter !== 'alle';
  return h(
    'div',
    { class: 'stack', id: 'know-list', 'aria-live': 'polite' },
    items.length ? null : h('p', { class: 'muted', id: 'know-none' }, 'Dazu gibt es noch keinen Eintrag. Versuche einen anderen Begriff.'),
    ...topics.map((t) => {
      const own = items.filter((e) => e.topic === t);
      return fold(
        `wissen-${t}`,
        h(
          'section',
          { class: 'card', 'aria-labelledby': `topic-${t}` },
          h('h2', { id: `topic-${t}` }, t),
          h(
            'ul',
            { class: 'evidence' },
            ...own.map((e) =>
              h(
                'li',
                {},
                h('span', { class: `level ${LEVEL_CLASS[e.level]}` }, e.level),
                h('h3', {}, e.claim),
                h('p', {}, e.detail),
                e.refs.length ? h('p', { class: 'refs' }, e.refs.join(' · ')) : null,
              ),
            ),
          ),
        ),
        { remember: false, forceOpen, closedInfo: String(own.length) },
      );
    }),
  );
}
