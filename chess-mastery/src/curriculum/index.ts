import type { Lesson, ModuleId } from './types';
import { LEVEL0 } from './level0';
import { LEVEL0B } from './level0b';
import { LEVEL1 } from './level1';
import { LEVEL2, LEVEL3 } from './level2';
import { LEVEL3B } from './level3b';
import { LEVEL4, LEVEL5, LEVEL6, LEVEL7 } from './level4';
import { LEVEL4B } from './level4b';
import { LEVEL7B } from './level7b';
import { LEVEL5B } from './level5b';
import { LEVEL6B } from './level6b';
import { OPENINGS } from './openings';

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

export const LESSONS: Lesson[] = [...LEVEL0, ...LEVEL0B, ...LEVEL1, ...LEVEL2, ...LEVEL3, ...LEVEL3B, ...LEVEL4, ...LEVEL4B, ...LEVEL5, ...LEVEL5B, ...LEVEL6, ...LEVEL6B, ...LEVEL7, ...LEVEL7B].sort((a, b) => a.level - b.level);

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
  'pensar-amenazas': 'Atender las amenazas del rival',
  'fin-conversion': 'Técnica de finales y conversión de la ventaja',
  'mate-torre': 'Mate con torre y rey',
  'mate-escalera': 'Mate de la escalera',
  'vis-coordenadas': 'Visualización: coordenadas',
  'vis-caballo': 'Visualización: rutas del caballo',
  'vis-memoria': 'Visualización: memoria de posiciones',
  'vis-calculo': 'Visualización: seguir jugadas a ciegas',
  'desafio': 'Desafíos',
  ...Object.fromEntries(OPENINGS.map((o) => [`ape-${o.id}`, `Apertura: ${o.name}`])),
};

/** Conceptos sin lección propia que se repasan en la lección más cercana. */
const CONCEPT_ALIAS: Record<string, string> = {
  'pensar-amenazas': 'pensar-intenciones',
  'fin-conversion': 'fin-oposicion',
  'mate-torre': 'mate-dama',
  'mate-escalera': 'mate-escape',
};
export const conceptName = (id: string) => CONCEPT_NAMES[id] ?? id;

/** Lección que enseña un concepto dado (para recomendar repasos). */
export function lessonForConcept(concept: string): Lesson | undefined {
  if (CONCEPT_ALIAS[concept]) concept = CONCEPT_ALIAS[concept];
  if (concept.startsWith('ape-') && !LESSONS.some((l) => l.concept === concept)) concept = 'ape-principios';
  return LESSONS.find((l) => l.concept === concept) ?? LESSONS.find((l) => l.steps.some((s) =>
    (s.kind === 'exercise' && s.exercise.concept === concept) || (s.kind === 'assessment' && s.exercises.some((e) => e.concept === concept))));
}
