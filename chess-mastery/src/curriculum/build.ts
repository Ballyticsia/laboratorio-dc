import type { Arrow, Mark } from '../board/Board';
import type { DemoMove, Exercise, Lesson, ModuleId } from './types';

interface Explain { text: string; fen?: string; marks?: Mark[]; arrows?: Arrow[]; terms?: Record<string, string>; title?: string }
interface Demo { fen: string; intro: string; moves: DemoMove[]; title?: string; marks?: Mark[]; arrows?: Arrow[] }

export interface LessonSpec {
  id: string; level: number; module: ModuleId; title: string; concept: string; summary: string; requires?: string[];
  intuitive: Explain;
  technical: Explain;
  demo: Demo;
  example: Demo;
  guided: Exercise;
  independent: Exercise;
  transfer: Exercise;
  assessment: Exercise[];
  pass?: number;
}

/**
 * Construye una lección con la secuencia pedagógica obligatoria:
 * idea sencilla → explicación técnica → demostración → ejemplo paso a paso →
 * ejercicio guiado → ejercicio independiente → (corrección razonada en cada ejercicio) →
 * nueva posición → evaluación del dominio.
 */
export function lesson(s: LessonSpec): Lesson {
  return {
    id: s.id, level: s.level, module: s.module, title: s.title, concept: s.concept, summary: s.summary, requires: s.requires,
    steps: [
      { kind: 'explain', phase: 'intuitiva', title: s.intuitive.title ?? 'La idea, en sencillo', ...s.intuitive },
      { kind: 'explain', phase: 'tecnica', title: s.technical.title ?? 'La explicación técnica', ...s.technical },
      { kind: 'demo', phase: 'demostracion', title: s.demo.title ?? 'Demostración en el tablero', ...s.demo },
      { kind: 'demo', phase: 'ejemplo', title: s.example.title ?? 'Ejemplo movimiento a movimiento', ...s.example },
      { kind: 'exercise', phase: 'guiado', title: 'Ejercicio guiado: te acompaño', exercise: s.guided },
      { kind: 'exercise', phase: 'independiente', title: 'Ahora tú solo', exercise: s.independent },
      { kind: 'exercise', phase: 'transferencia', title: 'Una posición distinta', exercise: s.transfer },
      { kind: 'assessment', phase: 'evaluacion', title: 'Evaluación del dominio', exercises: s.assessment, pass: s.pass ?? 0.75 },
    ],
  };
}

export const sq = (s: string) => s as import('../chess/util').Square;
export const m = (square: string, kind: Mark['kind'], label?: string): Mark => ({ square: sq(square), kind, label });
export const a = (from: string, to: string, kind: Arrow['kind'] = 'main'): Arrow => ({ from: sq(from), to: sq(to), kind });
