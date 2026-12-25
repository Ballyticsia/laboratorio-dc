/**
 * Contrarreloj: problemas uno tras otro, de menos a más difíciles, hasta que se
 * acaba el tiempo o fallas tres. Usa los ejercicios reales de las lecciones en los
 * que hay que jugar en el tablero (jugadas o casillas); la dificultad es el nivel
 * de la lección (0 a 7).
 */
import { LESSONS } from '../curriculum';
import type { Exercise, Lesson } from '../curriculum/types';
import type { Progress, RushRun } from './store';
import { markActive } from './learning';

export interface RushItem { ex: Exercise; lesson: Lesson; concept: string; key: string }

export const RUSH_MODES = [
  { id: '3', name: '3 minutos', minutes: 3, desc: 'Lo más rápido que puedas.' },
  { id: '5', name: '5 minutos', minutes: 5, desc: 'Con algo más de tiempo para pensar.' },
  { id: 'sup', name: 'Sin reloj', minutes: 0, desc: 'Hasta que falles tres. Piensa cada uno.' },
] as const;
export type RushMode = (typeof RUSH_MODES)[number]['id'];
export const MAX_STRIKES = 3;

/** Todos los problemas de tablero, agrupados por nivel. */
export function rushPool(): RushItem[][] {
  const byLevel: RushItem[][] = Array.from({ length: 8 }, () => []);
  const seen = new Set<string>();
  for (const l of LESSONS) for (const s of l.steps) {
    const exs = s.kind === 'exercise' ? [s.exercise] : s.kind === 'assessment' ? s.exercises : [];
    for (const ex of exs) {
      if (ex.type !== 'move' && ex.type !== 'squares') continue;
      const key = `${ex.type}|${ex.fen}|${ex.prompt}`;
      if (seen.has(key)) continue;
      seen.add(key);
      byLevel[l.level]?.push({ ex, lesson: l, concept: ex.concept ?? l.concept, key });
    }
  }
  return byLevel;
}

/**
 * Orden de una sesión: tandas de tres problemas por nivel, del 0 al 7, y vuelta a
 * empezar con los que quedan; así la dificultad sube enseguida y hay variedad.
 */
export function rushQueue(rnd: () => number = Math.random, per = 3): RushItem[] {
  const levels = rushPool().map((xs) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  });
  const out: RushItem[] = [];
  while (levels.some((l) => l.length)) for (const l of levels) out.push(...l.splice(0, per));
  return out;
}

/** Guarda el resultado de una sesión y dice si es un récord. */
export function saveRush(p: Progress, mode: string, score: number, tried: number): boolean {
  const prev = p.rush.best[mode] ?? 0;
  const record = score > prev;
  if (record) p.rush.best[mode] = score;
  const run: RushRun = { date: new Date().toISOString(), mode, score, tried };
  p.rush.runs = [run, ...p.rush.runs].slice(0, 50);
  if (tried > 0) markActive(p);
  return record && score > 0;
}
