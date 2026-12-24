import { LESSONS } from '../curriculum';
import type { Exercise, Lesson } from '../curriculum/types';
import { today, type Progress } from './store';

export interface DailyPick { ex: Exercise; lesson: Lesson; concept: string; key: string }

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const keyOf = (l: Lesson, ex: Exercise) => `${l.id}|${ex.type}|${'fen' in ex ? ex.fen : ''}|${ex.prompt}`;

function collect(ls: Lesson[]): DailyPick[] {
  return ls.flatMap((l) => l.steps.flatMap((s) => (s.kind === 'exercise' ? [s.exercise] : s.kind === 'assessment' ? s.exercises : []))
    .filter((ex) => ex.type === 'move' || ex.type === 'squares')
    .map((ex) => ({ ex, lesson: l, concept: ex.concept ?? l.concept, key: keyOf(l, ex) })));
}

/**
 * Ejercicio del día: uno real del banco de ejercicios de tus lecciones empezadas
 * (o de los fundamentos si aún no empiezas ninguna), el mismo durante todo el día.
 * Se prefieren los de jugada sobre el tablero.
 */
export function dailyExercise(p: Progress, date = today()): DailyPick | null {
  const done = p.daily.date === date ? p.daily.puzzle : undefined;
  if (done) {
    const all = collect(LESSONS);
    const same = all.find((x) => x.key === done.key);
    if (same) return same;
  }
  const started = LESSONS.filter((l) => p.lessons[l.id]);
  let pool = collect(started.length ? started : LESSONS.filter((l) => l.level === 0));
  const moves = pool.filter((x) => x.ex.type === 'move');
  if (moves.length >= 3) pool = moves;
  if (!pool.length) pool = collect(LESSONS);
  if (!pool.length) return null;
  return pool[hash(date) % pool.length];
}
