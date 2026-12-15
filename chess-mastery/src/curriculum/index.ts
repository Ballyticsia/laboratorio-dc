import type { Lesson, ModuleId } from './types';
import { LEVEL0 } from './level0';
import { LEVEL0B } from './level0b';
import { LEVEL1 } from './level1';

export interface LevelMeta { level: number; title: string; module: ModuleId; goal: string }

export const LEVELS: LevelMeta[] = [
  { level: 0, module: 'fundamentos', title: 'Diagnóstico y fundamentos', goal: 'Reglas completas, valor de las piezas y notación.' },
  { level: 1, module: 'pensar', title: 'Aprender a pensar antes de mover', goal: 'La rutina mental: amenazas, piezas desprotegidas, candidatas y jugadas seguras.' },
  { level: 2, module: 'aperturas', title: 'Aperturas y primeros movimientos', goal: 'Centro, desarrollo, seguridad del rey y las ideas de las aperturas principales.' },
  { level: 3, module: 'tacticas', title: 'Tácticas fundamentales', goal: 'Reconocer y ejecutar los golpes tácticos que ganan material.' },
  { level: 4, module: 'estrategia', title: 'Estrategia y medio juego', goal: 'Hacer planes, mejorar piezas y entender estructuras.' },
  { level: 5, module: 'mate', title: 'Academia de jaque mate', goal: 'Construir redes de mate y los mates básicos.' },
  { level: 6, module: 'finales', title: 'Finales', goal: 'Oposición, peones pasados y finales teóricos esenciales.' },
  { level: 7, module: 'avanzado', title: 'Pensamiento avanzado', goal: 'Cálculo, evaluación y decisiones bajo presión.' },
];

export const LESSONS: Lesson[] = [...LEVEL0, ...LEVEL0B, ...LEVEL1].sort((a, b) => a.level - b.level);

export const lessonsById: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

export function lessonsOfLevel(level: number): Lesson[] { return LESSONS.filter((l) => l.level === level); }
export function lessonsOfModule(mod: ModuleId): Lesson[] { return LESSONS.filter((l) => l.module === mod); }

export function nextLesson(id: string): Lesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i >= 0 ? LESSONS[i + 1] : undefined;
}

/** Nombre legible de cada concepto (para el panel de progreso y el historial de errores). */
export const CONCEPT_NAMES: Record<string, string> = {
  ...Object.fromEntries(LESSONS.map((l) => [l.concept, l.title])),
};
export const conceptName = (id: string) => CONCEPT_NAMES[id] ?? id;

/** Lección que enseña un concepto dado (para recomendar repasos). */
export function lessonForConcept(concept: string): Lesson | undefined {
  return LESSONS.find((l) => l.concept === concept) ?? LESSONS.find((l) => l.steps.some((s) =>
    (s.kind === 'exercise' && s.exercise.concept === concept) || (s.kind === 'assessment' && s.exercises.some((e) => e.concept === concept))));
}
