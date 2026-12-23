// @ts-check
// Programm wie in einer begleiteten Ernährungstherapie: Lektionen, eigene Ziele
// (konkret, mit Häufigkeit pro Woche), Fragen für die Fachperson.
// Konkrete, messbare Ziele mit Selbstbeobachtung wirken besser als allgemeine Vorsätze
// (Michie S et al., Health Psychol 2009;28:690–701).

import { LESSONS } from '../data/lessons.js';
import { addDays } from './util.js';

/**
 * @typedef {{ id: string, text: string, perWeek: number, createdAt: string, lesson?: string, archived?: boolean }} Goal
 * @typedef {{ done: string, answer?: number }} LessonProgress
 * @typedef {{ id: string, text: string, createdAt: string, done?: boolean }} Question
 */

/** Höchstzahl gespeicherter Ziele (aktive und abgeschlossene). */
export const MAX_GOALS = 200;

/**
 * Montag der Woche (ISO-Woche) eines Datums.
 * @param {string} date YYYY-MM-DD
 */
export function weekStart(date) {
  const d = new Date(`${date}T12:00:00`);
  const dow = (d.getDay() + 6) % 7; // Montag = 0
  return addDays(date, -dow);
}

/**
 * Wie oft wurde ein Ziel in der Woche des Datums erfüllt?
 * @param {Goal} goal
 * @param {Record<string, { goals?: string[] }>} days
 * @param {string} date
 */
export function weekCount(goal, days, date) {
  const start = weekStart(date);
  let n = 0;
  for (let i = 0; i < 7; i++) if (days[addDays(start, i)]?.goals?.includes(goal.id)) n++;
  return n;
}

/**
 * Wochen in Folge (vor der laufenden), in denen das Ziel erreicht wurde. Die laufende Woche zählt
 * mit, sobald sie erreicht ist. Wochen vor dem Erstellen des Ziels zählen nicht.
 * @param {Goal} goal
 * @param {Record<string, { goals?: string[] }>} days
 * @param {string} date
 */
export function weekStreak(goal, days, date) {
  let streak = weekCount(goal, days, date) >= goal.perWeek ? 1 : 0;
  let ws = addDays(weekStart(date), -7);
  const created = weekStart(goal.createdAt);
  for (let i = 0; i < 104 && ws >= created; i++, ws = addDays(ws, -7)) {
    if (weekCount(goal, days, ws) >= goal.perWeek) streak++;
    else break;
  }
  return streak;
}

/**
 * Wochenbilanz über alle aktiven Ziele.
 * @param {Goal[]} goals
 * @param {Record<string, { goals?: string[] }>} days
 * @param {string} date
 */
export function goalSummary(goals, days, date) {
  const active = goals.filter((g) => !g.archived);
  const rows = active.map((g) => {
    const count = weekCount(g, days, date);
    return {
      goal: g,
      count,
      met: count >= g.perWeek,
      streak: weekStreak(g, days, date),
      doneToday: Boolean(days[date]?.goals?.includes(g.id)),
    };
  });
  return { rows, met: rows.filter((r) => r.met).length, total: rows.length };
}

/**
 * Nächste empfohlene Lektion: die erste noch nicht abgeschlossene.
 * @param {Record<string, LessonProgress>} learn
 */
export function nextLesson(learn) {
  return LESSONS.find((l) => !learn[l.id]) ?? null;
}

/**
 * Fortschritt im Lernprogramm.
 * @param {Record<string, LessonProgress>} learn
 */
export function learnProgress(learn) {
  const done = LESSONS.filter((l) => learn[l.id]);
  const correct = done.filter((l) => learn[l.id].answer === l.quiz.correct).length;
  return { done: done.length, total: LESSONS.length, correct };
}

/** Häufigkeit lesbar. @param {number} n */
export function perWeekText(n) {
  return n >= 7 ? 'täglich' : `${n}× pro Woche`;
}
