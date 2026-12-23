// @ts-check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../../app/js/data/lessons.js';
import { weekStart, weekCount, weekStreak, goalSummary, nextLesson, learnProgress, perWeekText } from '../../app/js/domain/program.js';
import { emptyState, sanitize, SCHEMA_VERSION } from '../../app/js/store.js';

test('Lektionen: 12 Stück, eindeutige IDs, Quiz gültig, Experiment mit Häufigkeit', () => {
  assert.equal(LESSONS.length, 12);
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, 12);
  LESSONS.forEach((l, i) => {
    assert.equal(l.week, i + 1);
    assert.ok(l.points.length >= 3, l.id);
    assert.ok(l.quiz.correct >= 0 && l.quiz.correct < l.quiz.options.length, l.id);
    assert.ok(l.quiz.explain.length > 20, l.id);
    assert.ok(l.experiment.perWeek >= 1 && l.experiment.perWeek <= 7, l.id);
  });
});

test('Woche beginnt am Montag', () => {
  assert.equal(weekStart('2026-12-17'), '2026-12-14'); // Donnerstag
  assert.equal(weekStart('2026-12-14'), '2026-12-14'); // Montag
  assert.equal(weekStart('2026-12-20'), '2026-12-14'); // Sonntag
});

test('Ziele: Zählung pro Woche, Wochen in Folge, Zusammenfassung', () => {
  const goal = { id: 'g1', text: 'Salat zum Zmittag', perWeek: 2, createdAt: '2026-11-30' };
  /** @type {Record<string, { goals?: string[] }>} */
  const days = {
    '2026-12-01': { goals: ['g1'] },
    '2026-12-03': { goals: ['g1'] },
    '2026-12-08': { goals: ['g1'] },
    '2026-12-09': { goals: ['g1'] },
    '2026-12-15': { goals: ['g1'] },
  };
  assert.equal(weekCount(goal, days, '2026-12-17'), 1);
  // laufende Woche noch offen, die zwei Wochen davor erreicht
  assert.equal(weekStreak(goal, days, '2026-12-17'), 2);
  days['2026-12-16'] = { goals: ['g1'] };
  assert.equal(weekStreak(goal, days, '2026-12-17'), 3);
  const sum = goalSummary([goal, { ...goal, id: 'g2', archived: true }], days, '2026-12-16');
  assert.equal(sum.total, 1);
  assert.equal(sum.met, 1);
  assert.equal(sum.rows[0].doneToday, true);
  assert.equal(perWeekText(7), 'täglich');
  assert.equal(perWeekText(3), '3× pro Woche');
});

test('Lernfortschritt und nächste Lektion', () => {
  assert.equal(nextLesson({})?.id, 'start');
  const learn = { start: { done: '2026-12-01', answer: LESSONS[0].quiz.correct }, protein: { done: '2026-12-08', answer: 9 } };
  assert.equal(nextLesson(learn)?.id, 'teller');
  assert.deepEqual(learnProgress(learn), { done: 2, total: 12, correct: 1 });
});

test('Speicher: Ziele, Lernstand und Fragen werden bereinigt und bleiben erhalten', () => {
  assert.ok(SCHEMA_VERSION >= 8);
  const raw = {
    ...emptyState(),
    goals: [
      { id: 'g1', text: '  Treppe statt Lift ', perWeek: 5, createdAt: '2026-12-01', lesson: 'bewegung' },
      { id: 'g1', text: 'Doppelte ID', perWeek: 99, createdAt: 'gestern' },
      { text: '' },
    ],
    learn: { start: { done: '2026-12-01', answer: 1 }, 'bad key!': { done: '2026-12-01' }, protein: { done: 'nie' } },
    questions: [{ id: 'q1', text: 'Wie viel Protein?', createdAt: '2026-12-02', done: true }, { text: '  ' }],
    days: { '2026-12-01': { goals: ['g1', 'g1', 5] } },
  };
  const s = sanitize(raw);
  assert.equal(s.goals.length, 2);
  assert.equal(s.goals[0].text, 'Treppe statt Lift');
  assert.equal(s.goals[0].lesson, 'bewegung');
  assert.notEqual(s.goals[1].id, 'g1');
  assert.equal(s.goals[1].perWeek, 7);
  assert.deepEqual(Object.keys(s.learn), ['start']);
  assert.equal(s.learn.start.answer, 1);
  assert.equal(s.questions.length, 1);
  assert.equal(s.questions[0].done, true);
  assert.deepEqual(s.days['2026-12-01'].goals, ['g1']);
  // Ältere Daten ohne die Felder: leere Sammlungen
  const old = sanitize({ ...emptyState(), schema: 7, goals: undefined, learn: undefined, questions: undefined });
  assert.deepEqual([old.goals, old.learn, old.questions], [[], {}, []]);
});

test('Ziele: auch das 60. Ziel übersteht Speichern und Laden', () => {
  const goals = Array.from({ length: 60 }, (_, i) => ({
    id: `g${i}`,
    text: `Ziel ${i}`,
    perWeek: 3,
    createdAt: '2026-12-01',
    ...(i < 55 ? { archived: true } : {}),
  }));
  const s = sanitize({ ...emptyState(), goals });
  assert.equal(s.goals.length, 60);
  assert.equal(s.goals[59].text, 'Ziel 59');
});
