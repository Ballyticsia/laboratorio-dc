import type { Exercise, Lesson } from '../../types';
import { F0_LESSONS } from './f0';
import { F1_LESSONS } from './f1';
import { F2_LESSONS } from './f2';
import { F2_PY2_LESSONS } from './f2-python';
import { F3F4_LESSONS } from './f3f4';
import { F5_LESSONS } from './f5';
import { REMEDIATION } from '../remediation';

// Bucles y funciones van justo después de condicionales (antes de SQL) en el orden de la ruta.
const F2_ORDERED: Lesson[] = (() => {
  const i = F2_LESSONS.findIndex((l) => l.id === 'f2-condicionales') + 1;
  return [...F2_LESSONS.slice(0, i), ...F2_PY2_LESSONS, ...F2_LESSONS.slice(i)];
})();

export const LESSONS: Lesson[] = [...F0_LESSONS, ...F1_LESSONS, ...F2_ORDERED, ...F3F4_LESSONS, ...F5_LESSONS];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);

export const lessonsOfPhase = (phase: string) => LESSONS.filter((l) => l.phase === phase);

/** Índice de todos los ejercicios (lecciones + banco de refuerzo) por id. */
export const ALL_EXERCISES: Map<string, { exercise: Exercise; lessonId?: string }> = (() => {
  const m = new Map<string, { exercise: Exercise; lessonId?: string }>();
  for (const l of LESSONS) for (const s of l.sections) for (const e of s.exercises ?? []) m.set(e.id, { exercise: e, lessonId: l.id });
  for (const e of REMEDIATION) m.set(e.id, { exercise: e });
  return m;
})();
