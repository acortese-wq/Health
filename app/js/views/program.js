// @ts-check
// Programm wie in einer begleiteten Ernährungstherapie (z. B. digitale Angebote mit
// Fachperson): Lernprogramm (#lernen), eigene Ziele (#ziele), Ernährungsberatung mit
// Fragenliste und Kostenübernahme (#beratung), dazu eine kompakte Karte auf «Heute».

import { h, meter, fmtDate } from '../ui/dom.js';
import { LESSONS } from '../data/lessons.js';
import { MAX_GOALS, goalSummary, learnProgress, nextLesson, perWeekText } from '../domain/program.js';
import { uid } from '../store.js';

/** @typedef {import('../app.js').Ctx} Ctx */
/** @typedef {import('../data/lessons.js').Lesson} Lesson */

/**
 * Ziel anlegen (gemeinsam für Formular und «Als Ziel übernehmen»).
 * @param {Ctx} ctx
 * @param {string} text
 * @param {number} perWeek
 * @param {string} [lesson]
 */
function addGoal(ctx, text, perWeek, lesson) {
  const t = text.trim();
  if (t.length < 3) return ctx.toast('Bitte das Ziel kurz beschreiben.', 'error');
  if (ctx.state.goals.some((g) => !g.archived && g.text.toLowerCase() === t.toLowerCase())) {
    return ctx.toast('Dieses Ziel gibt es schon.', 'error');
  }
  ctx.commit((s) => {
    // Obergrenze erreicht: das älteste abgeschlossene Ziel weicht, nie das neue
    if (s.goals.length >= MAX_GOALS) {
      const oldest = s.goals.findIndex((g) => g.archived);
      s.goals.splice(Math.max(0, oldest), 1);
    }
    s.goals.push({ id: uid(), text: t.slice(0, 140), perWeek, createdAt: ctx.today, ...(lesson ? { lesson } : {}) });
  }, 'Ziel hinzugefügt');
}

/**
 * Ziel für einen Tag abhaken oder zurücknehmen.
 * @param {Ctx} ctx
 * @param {string} id
 */
function toggleGoal(ctx, id) {
  ctx.commit((s) => {
    const day = (s.days[ctx.date] ??= {});
    const list = day.goals ?? [];
    day.goals = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    if (!day.goals.length) delete day.goals;
  });
}

/**
 * Knopf zum Abhaken eines Ziels am gewählten Tag.
 * @param {Ctx} ctx
 * @param {import('../domain/program.js').Goal} g
 * @param {boolean} done
 * @param {string} idPrefix
 */
function goalToggle(ctx, g, done, idPrefix) {
  return h(
    'button',
    {
      type: 'button',
      class: `chip${done ? ' chip-done' : ''}`,
      id: `${idPrefix}-${g.id}`,
      'aria-pressed': String(done),
      on: { click: () => toggleGoal(ctx, g.id) },
    },
    `${done ? '✓' : '○'} ${g.text}`,
  );
}

/**
 * Kompakte Karte auf «Heute»: Ziele abhaken, nächste Lektion.
 * @param {Ctx} ctx
 */
export function programTodayCard(ctx) {
  const sum = goalSummary(ctx.state.goals, ctx.state.days, ctx.date);
  const next = nextLesson(ctx.state.learn);
  if (!sum.total && !next) return null;
  return h(
    'section',
    { class: 'card', id: 'program-today', 'aria-labelledby': 'program-today-h' },
    h(
      'div',
      { class: 'card-head' },
      h('h2', { id: 'program-today-h' }, 'Meine Ziele'),
      sum.total ? h('span', { class: 'small', id: 'program-week' }, `Diese Woche ${sum.met} von ${sum.total} erreicht`) : null,
    ),
    sum.total
      ? h('div', { class: 'chips' }, ...sum.rows.map((r) => goalToggle(ctx, r.goal, r.doneToday, 'pt-goal')))
      : h('p', { class: 'small' }, 'Noch keine eigenen Ziele. Konkrete Ziele mit Häufigkeit pro Woche helfen beim Dranbleiben.'),
    h(
      'div',
      { class: 'btn-row' },
      h('a', { href: '#ziele', class: 'link-btn small', id: 'pt-goals' }, sum.total ? 'Ziele verwalten' : 'Ziel festlegen'),
      next
        ? h(
            'a',
            { href: `#lernen/${next.id}`, class: 'link-btn small', id: 'pt-lesson' },
            `Lektion ${next.week}: ${next.title} (${next.minutes} Min.)`,
          )
        : null,
    ),
  );
}

/* ---------------------------------------------------------------- Lernprogramm */

/** @param {Ctx} ctx */
export function viewLearn(ctx) {
  const lesson = LESSONS.find((l) => l.id === ctx.sub);
  return lesson ? lessonView(ctx, lesson) : lessonList(ctx);
}

/** @param {Ctx} ctx */
function lessonList(ctx) {
  const prog = learnProgress(ctx.state.learn);
  const next = nextLesson(ctx.state.learn);
  return h(
    'div',
    { class: 'stack' },
    h('h1', {}, 'Lernprogramm'),
    h(
      'p',
      { class: 'lead' },
      '12 kurze Lektionen zu Essen, Gewohnheiten und Dranbleiben, empfohlen ist eine pro Woche. Jede endet mit einem Wochenexperiment, das du als eigenes Ziel übernehmen kannst.',
    ),
    h(
      'section',
      { class: 'card' },
      meter({ value: prog.done, target: prog.total, label: 'Abgeschlossen', unit: 'Lektionen', over: 'good' }),
      prog.done
        ? h('p', { class: 'small', id: 'learn-quiz' }, `Verständnisfragen: ${prog.correct} von ${prog.done} auf Anhieb richtig`)
        : null,
      next
        ? h('a', { href: `#lernen/${next.id}`, class: 'btn primary', id: 'learn-next' }, `Weiter mit Lektion ${next.week}`)
        : h('p', { id: 'learn-all' }, 'Alle Lektionen abgeschlossen. Stark!'),
    ),
    h(
      'ol',
      { class: 'lesson-list', id: 'lesson-list' },
      ...LESSONS.map((l) => {
        const done = ctx.state.learn[l.id];
        return h(
          'li',
          {},
          h(
            'a',
            { href: `#lernen/${l.id}`, id: `lesson-${l.id}`, class: `lesson-item${done ? ' done' : ''}` },
            h('span', { class: 'lesson-num', 'aria-hidden': 'true' }, done ? '✓' : String(l.week)),
            h(
              'span',
              { class: 'lesson-text' },
              h('strong', {}, l.title),
              h('small', {}, done ? `abgeschlossen ${fmtDate(done.done)}` : `${l.minutes} Min. · ${l.intro}`),
            ),
          ),
        );
      }),
    ),
  );
}

/**
 * @param {Ctx} ctx
 * @param {Lesson} l
 */
function lessonView(ctx, l) {
  const progress = ctx.state.learn[l.id];
  const idx = LESSONS.indexOf(l);
  const following = LESSONS[idx + 1];
  const hasGoal = ctx.state.goals.some((g) => !g.archived && (g.lesson === l.id || g.text === l.experiment.text));
  return h(
    'div',
    { class: 'stack' },
    h('a', { href: '#lernen', class: 'link-btn small', id: 'lesson-back' }, '‹ Alle Lektionen'),
    h('h1', {}, `Lektion ${l.week}: ${l.title}`),
    h('p', { class: 'lead' }, l.intro),
    h(
      'section',
      { class: 'card' },
      h('h2', {}, 'Das Wichtigste'),
      h('ul', { class: 'lesson-points' }, ...l.points.map((p) => h('li', {}, p))),
    ),
    h(
      'section',
      { class: 'card', id: 'lesson-quiz', 'aria-labelledby': 'lesson-quiz-h' },
      h('h2', { id: 'lesson-quiz-h' }, 'Kurze Frage'),
      h('p', {}, l.quiz.q),
      h(
        'div',
        { class: 'stack-sm' },
        ...l.quiz.options.map((o, i) => {
          const chosen = progress?.answer === i;
          const cls = progress ? (i === l.quiz.correct ? ' quiz-right' : chosen ? ' quiz-wrong' : '') : '';
          return h(
            'button',
            {
              type: 'button',
              class: `btn quiz-option${cls}`,
              id: `quiz-${i}`,
              'aria-pressed': String(chosen),
              disabled: Boolean(progress),
              on: {
                click: () =>
                  ctx.commit(
                    (s) => {
                      s.learn[l.id] = { done: ctx.today, answer: i };
                    },
                    i === l.quiz.correct ? 'Richtig! Lektion abgeschlossen' : 'Lektion abgeschlossen',
                  ),
              },
            },
            o,
          );
        }),
      ),
      progress
        ? h(
            'p',
            { class: `note ${progress.answer === l.quiz.correct ? 'info' : 'warn'}`, id: 'quiz-explain', role: 'status' },
            h('strong', {}, progress.answer === l.quiz.correct ? 'Richtig. ' : `Richtig wäre: ${l.quiz.options[l.quiz.correct]}. `),
            l.quiz.explain,
          )
        : h('p', { class: 'hint' }, 'Mit der Antwort ist die Lektion abgeschlossen.'),
    ),
    h(
      'section',
      { class: 'card', id: 'lesson-exp' },
      h('h2', {}, 'Wochenexperiment'),
      h('p', {}, h('strong', {}, l.experiment.text), ` (${perWeekText(l.experiment.perWeek)})`),
      hasGoal
        ? h('p', { class: 'small', id: 'lesson-goal-set' }, '✓ Ist bei deinen Zielen. Abhaken auf «Heute».')
        : h(
            'button',
            {
              type: 'button',
              class: 'btn primary',
              id: 'lesson-goal',
              on: { click: () => addGoal(ctx, l.experiment.text, l.experiment.perWeek, l.id) },
            },
            'Als Ziel übernehmen',
          ),
    ),
    l.refs.length ? h('p', { class: 'hint lesson-refs' }, `Quellen: ${l.refs.join('; ')}`) : null,
    following
      ? h('a', { href: `#lernen/${following.id}`, class: 'btn', id: 'lesson-following' }, `Nächste Lektion: ${following.title}`)
      : null,
  );
}

/* ---------------------------------------------------------------- Ziele */

/** @param {Ctx} ctx */
export function viewGoals(ctx) {
  const sum = goalSummary(ctx.state.goals, ctx.state.days, ctx.date);
  const archived = ctx.state.goals.filter((g) => g.archived);
  const suggestions = LESSONS.filter((l) => !ctx.state.goals.some((g) => !g.archived && g.text === l.experiment.text)).slice(0, 6);
  return h(
    'div',
    { class: 'stack' },
    h('h1', {}, 'Meine Ziele'),
    h(
      'p',
      { class: 'lead' },
      'Wenige, konkrete Ziele mit einer Häufigkeit pro Woche wirken besser als allgemeine Vorsätze. Am besten zwei bis drei gleichzeitig.',
    ),
    h(
      'section',
      { class: 'card', id: 'goal-list' },
      h('h2', {}, sum.total ? `Diese Woche: ${sum.met} von ${sum.total} Zielen erreicht` : 'Noch keine Ziele'),
      ...sum.rows.map((r) =>
        h(
          'div',
          { class: 'goal-row', id: `goal-${r.goal.id}` },
          meter({
            value: r.count,
            target: r.goal.perWeek,
            label: r.goal.text,
            unit: `Tage (${perWeekText(r.goal.perWeek)})`,
            over: 'good',
          }),
          h(
            'div',
            { class: 'btn-row' },
            goalToggle(ctx, r.goal, r.doneToday, 'goal-toggle'),
            r.streak >= 2 ? h('span', { class: 'small' }, `${r.streak} Wochen in Folge erreicht`) : null,
            h(
              'button',
              {
                type: 'button',
                class: 'link-btn small',
                id: `goal-archive-${r.goal.id}`,
                on: {
                  click: () =>
                    ctx.commit((s) => {
                      const g = s.goals.find((x) => x.id === r.goal.id);
                      if (g) g.archived = true;
                    }, 'Ziel abgeschlossen'),
                },
              },
              'Abschliessen',
            ),
          ),
        ),
      ),
      sum.total ? h('p', { class: 'hint' }, `Abhaken gilt für den gewählten Tag (${fmtDate(ctx.date)}).`) : null,
    ),
    h(
      'form',
      {
        class: 'card',
        id: 'goal-form',
        on: {
          submit: (e) => {
            e.preventDefault();
            const fd = new FormData(/** @type {HTMLFormElement} */ (e.target));
            addGoal(ctx, String(fd.get('goal-text') ?? ''), Number(fd.get('goal-per') ?? 7));
          },
        },
      },
      h('h2', {}, 'Neues Ziel'),
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'goal-text' }, 'Was genau willst du tun?'),
        h('input', { id: 'goal-text', name: 'goal-text', maxlength: '140', placeholder: 'z. B. Zum Zmittag immer einen Salat dazu' }),
        h(
          'p',
          { class: 'hint' },
          'Konkret und machbar formulieren: eine Handlung, kein Ergebnis («Treppe statt Lift» statt «fitter werden»).',
        ),
      ),
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'goal-per' }, 'Wie oft pro Woche?'),
        h(
          'select',
          { id: 'goal-per', name: 'goal-per' },
          ...[7, 6, 5, 4, 3, 2, 1].map((n) => h('option', { value: String(n), selected: n === 5 }, perWeekText(n))),
        ),
      ),
      h('button', { type: 'submit', class: 'btn primary', id: 'goal-add' }, 'Ziel hinzufügen'),
    ),
    suggestions.length
      ? h(
          'section',
          { class: 'card', id: 'goal-suggest' },
          h('h2', {}, 'Vorschläge aus dem Lernprogramm'),
          h(
            'div',
            { class: 'chips' },
            ...suggestions.map((l) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'chip',
                  id: `goal-sug-${l.id}`,
                  on: { click: () => addGoal(ctx, l.experiment.text, l.experiment.perWeek, l.id) },
                },
                `+ ${l.experiment.text}`,
                h('small', {}, ` ${perWeekText(l.experiment.perWeek)}`),
              ),
            ),
          ),
        )
      : null,
    archived.length
      ? h(
          'details',
          { class: 'card', id: 'goal-archived' },
          h('summary', {}, `Abgeschlossene Ziele (${archived.length})`),
          h(
            'ul',
            {},
            ...archived.map((g) =>
              h(
                'li',
                {},
                `${g.text} (seit ${fmtDate(g.createdAt)}) `,
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'link-btn small',
                    id: `goal-revive-${g.id}`,
                    on: {
                      click: () =>
                        ctx.commit((s) => {
                          const x = s.goals.find((y) => y.id === g.id);
                          if (x) delete x.archived;
                        }, 'Ziel wieder aktiv'),
                    },
                  },
                  'Wieder aufnehmen',
                ),
              ),
            ),
          ),
        )
      : null,
  );
}

/* ---------------------------------------------------------------- Ernährungsberatung */

/** @param {Ctx} ctx */
export function viewCounsel(ctx) {
  const snap = ctx.snap;
  const bmiNow = snap?.bmi.value ?? null;
  const open = ctx.state.questions.filter((q) => !q.done);
  const answered = ctx.state.questions.filter((q) => q.done);
  return h(
    'div',
    { class: 'stack' },
    h('h1', {}, 'Ernährungsberatung'),
    h(
      'p',
      { class: 'lead' },
      'Die App ersetzt keine Fachperson. Eine Ernährungsberatung (vor Ort oder digital mit Chat und Video) passt die Empfehlungen an dich an. Hier bereitest du sie vor.',
    ),
    h(
      'section',
      { class: 'card', id: 'counsel-cost' },
      h('h2', {}, 'Wann zahlt die Krankenkasse?'),
      h(
        'ul',
        {},
        h(
          'li',
          {},
          'Die Grundversicherung übernimmt Ernährungsberatung durch zugelassene Fachpersonen (dipl. Ernährungsberater/in HF/FH, SVDE) auf ärztliche Verordnung (KLV Art. 9b), Franchise und Selbstbehalt vorbehalten.',
        ),
        h(
          'li',
          {},
          'Anerkannt sind unter anderem Adipositas (BMI ab 30), seit 2024 auch Übergewicht (BMI ab 25) mit einer Folgeerkrankung, die sich durch Abnehmen bessert, dazu Stoffwechsel-, Herz-Kreislauf-, Nieren- und Verdauungskrankheiten sowie Nahrungsmittelallergien.',
        ),
        h(
          'li',
          {},
          'Bis zu sechs Sitzungen pro Verordnung; sie kann wiederholt werden. Nach zwölf Sitzungen begründet die Ärztin oder der Arzt den weiteren Bedarf gegenüber der Kasse. Auch digitale Angebote mit zugelassenen Fachpersonen rechnen so ab.',
        ),
        h('li', {}, 'Vorher bei der Krankenkasse nachfragen. Manche Zusatzversicherungen zahlen auch ohne Verordnung einen Teil.'),
      ),
      bmiNow !== null
        ? h(
            'p',
            { class: `note ${bmiNow >= 30 ? 'info' : 'warn'}`, id: 'counsel-bmi' },
            bmiNow >= 30
              ? `Dein BMI liegt bei ${bmiNow.toFixed(1)}. Damit erfüllst du in der Regel die Voraussetzung: Sprich deine Hausärztin oder deinen Hausarzt auf eine Verordnung an.`
              : bmiNow >= 25
                ? `Dein BMI liegt bei ${bmiNow.toFixed(1)}. Zwischen 25 und 30 zahlt die Grundversicherung, wenn eine Folgeerkrankung besteht (z. B. Diabetes, Bluthochdruck, Schlafapnoe). Frag in der Hausarztpraxis nach.`
                : `Dein BMI liegt bei ${bmiNow.toFixed(1)}. Unter 25 zahlt die Grundversicherung nur bei einer anerkannten Erkrankung (z. B. Diabetes, Nahrungsmittelallergie). Frag in der Hausarztpraxis nach.`,
          )
        : null,
      h(
        'p',
        { class: 'hint' },
        'Fachpersonen in deiner Nähe findest du über den Schweizerischen Verband der Ernährungsberater/innen (svde-asdd.ch). Stand der Regeln: 2026, ohne Gewähr.',
      ),
    ),
    h(
      'section',
      { class: 'card', id: 'counsel-prepare' },
      h('h2', {}, 'Mitnehmen'),
      h(
        'p',
        {},
        'Der Bericht fasst die letzten 4 Wochen zusammen: Gewicht, Energie, Essverhalten, Ziele, Lernfortschritt und deine Fragen.',
      ),
      h('a', { href: '#bericht', class: 'btn primary', id: 'counsel-report' }, 'Bericht öffnen'),
    ),
    h(
      'section',
      { class: 'card', id: 'counsel-questions' },
      h('h2', {}, 'Meine Fragen für die Beratung'),
      h('p', { class: 'small' }, 'Notiere Fragen, sobald sie auftauchen. In der Sitzung vergisst man sie sonst leicht.'),
      h(
        'form',
        {
          class: 'inline-form',
          on: {
            submit: (e) => {
              e.preventDefault();
              const form = /** @type {HTMLFormElement} */ (e.target);
              const text = String(new FormData(form).get('q-text') ?? '').trim();
              if (text.length < 3) return ctx.toast('Bitte die Frage eingeben.', 'error');
              ctx.commit((s) => {
                s.questions.push({ id: uid(), text: text.slice(0, 500), createdAt: ctx.today });
              }, 'Frage notiert');
            },
          },
        },
        h('label', { for: 'q-text', class: 'sr-only' }, 'Neue Frage'),
        h('input', {
          id: 'q-text',
          name: 'q-text',
          maxlength: '500',
          placeholder: 'z. B. Wie viel Protein brauche ich beim Krafttraining?',
        }),
        h('button', { type: 'submit', class: 'btn', id: 'q-add' }, 'Notieren'),
      ),
      open.length
        ? h('ul', { class: 'question-list', id: 'q-open' }, ...open.map((q) => questionItem(ctx, q)))
        : h('p', { class: 'small', id: 'q-none' }, 'Noch keine offenen Fragen.'),
      answered.length
        ? h(
            'details',
            { id: 'q-done' },
            h('summary', {}, `Geklärt (${answered.length})`),
            h('ul', { class: 'question-list' }, ...answered.map((q) => questionItem(ctx, q))),
          )
        : null,
    ),
  );
}

/**
 * @param {Ctx} ctx
 * @param {import('../domain/program.js').Question} q
 */
function questionItem(ctx, q) {
  return h(
    'li',
    { id: `q-${q.id}` },
    h(
      'label',
      { class: 'check' },
      h('input', {
        type: 'checkbox',
        id: `q-check-${q.id}`,
        checked: Boolean(q.done),
        on: {
          change: () =>
            ctx.commit((s) => {
              const x = s.questions.find((y) => y.id === q.id);
              if (!x) return false;
              if (x.done) delete x.done;
              else x.done = true;
              return true;
            }),
        },
      }),
      h('span', {}, q.text, h('small', { class: 'hint' }, ` ${fmtDate(q.createdAt)}`)),
    ),
    h(
      'button',
      {
        type: 'button',
        class: 'chip-remove',
        id: `q-del-${q.id}`,
        'aria-label': `Frage löschen: ${q.text}`,
        on: {
          click: () =>
            ctx.commit((s) => {
              s.questions = s.questions.filter((y) => y.id !== q.id);
            }, 'Frage gelöscht'),
        },
      },
      '×',
    ),
  );
}
