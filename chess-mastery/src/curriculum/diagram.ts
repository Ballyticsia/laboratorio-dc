import type { Arrow, Mark } from '../board/Board';
import type { Lesson } from './types';

export interface Diagram { fen: string; marks: Mark[]; arrows: Arrow[]; orientation: 'w' | 'b' }

/**
 * El diagrama que resume una lección: la primera posición que enseña la lección
 * (explicación, demostración o ejercicio), con sus marcas y flechas.
 */
export function lessonDiagram(l: Lesson): Diagram | null {
  for (const s of l.steps) {
    if (s.kind === 'explain' && s.fen) return { fen: s.fen, marks: s.marks ?? [], arrows: s.arrows ?? [], orientation: s.orientation ?? 'w' };
    if (s.kind === 'demo') return { fen: s.fen, marks: s.marks ?? [], arrows: s.arrows ?? [], orientation: s.fen.split(' ')[1] === 'b' ? 'b' : 'w' };
    if (s.kind === 'exercise' && 'fen' in s.exercise && s.exercise.fen) {
      const ex = s.exercise;
      return { fen: ex.fen!, marks: ('marks' in ex && ex.marks) || [], arrows: ('arrows' in ex && ex.arrows) || [], orientation: ('orientation' in ex && ex.orientation) || (ex.fen!.split(' ')[1] === 'b' ? 'b' : 'w') };
    }
  }
  return null;
}

/** Cuántos ejercicios tiene una lección (incluida la evaluación). */
export function exerciseCount(l: Lesson): number {
  return l.steps.reduce((n, s) => n + (s.kind === 'exercise' ? 1 : s.kind === 'assessment' ? s.exercises.length : 0), 0);
}
