/**
 * Práctica rápida: una sesión corta (3-10 minutos) pensada para el celular.
 * Mezcla, por este orden de prioridad:
 *  1. errores de tus partidas cuyo repaso toca hoy (vuelves a la posición y buscas algo mejor),
 *  2. conceptos con repaso pendiente o que fallas a menudo (repetición espaciada),
 *  3. ejercicios de las lecciones que estás estudiando (o de los fundamentos si empiezas).
 * Se excluyen los desafíos contra el motor (son largos para una sesión rápida).
 */
import type { Exercise } from '../curriculum/types';
import { LESSONS } from '../curriculum';
import { exercisesForConcept, reviewQueue } from './stats';
import { today, type ErrorEntry, type Progress } from './store';

export type PracticeItem =
  | { kind: 'error'; error: ErrorEntry; why: string }
  | { kind: 'exercise'; ex: Exercise; concept: string; why: string };

const keyOf = (ex: Exercise) => `${ex.type}|${'fen' in ex ? ex.fen : ''}|${ex.prompt}`;

export function buildPractice(p: Progress, n = 10, rnd: () => number = Math.random): PracticeItem[] {
  const out: PracticeItem[] = [];
  const seen = new Set<string>();
  const add = (ex: Exercise, concept: string, why: string) => {
    if (out.length >= n || ex.type === 'goal') return;
    const k = keyOf(ex);
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ kind: 'exercise', ex, concept, why });
  };

  const due = p.errors.filter((e) => !e.resolved && e.srs.due <= today()).slice(0, Math.min(3, Math.ceil(n / 3)));
  for (const e of due) out.push({ kind: 'error', error: e, why: 'Un error de tus partidas: busca una jugada mejor' });

  for (const q of reviewQueue(p, n)) add(q.ex, q.concept, q.why);

  if (out.length < n) {
    const started = LESSONS.filter((l) => p.lessons[l.id]);
    const base = started.length ? started : LESSONS.filter((l) => l.level <= 1).slice(0, 4);
    const pool = base.flatMap((l) => exercisesForConcept(l.concept).map((x) => ({ ...x, concept: l.concept })));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    for (const x of pool) add(x.ex, x.concept, started.length ? `De tu lección «${x.lesson.title}»` : 'Fundamentos');
  }
  return out.slice(0, n);
}
