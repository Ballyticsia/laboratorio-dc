import type { Progress } from '../types';

export interface Achievement { id: string; title: string; description: string; test: (p: Progress) => boolean }

const n = (o: Record<string, unknown>) => Object.keys(o).length;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primer-paso', title: 'Primer paso', description: 'Resolviste tu primer ejercicio.', test: (p) => n(p.solved) >= 1 },
  { id: 'diagnostico', title: 'Punto de partida', description: 'Completaste la evaluación diagnóstica.', test: (p) => p.diagnosticDone },
  { id: 'leccion-1', title: 'Primera lección', description: 'Completaste una lección entera.', test: (p) => n(p.lessonsDone) >= 1 },
  { id: 'fase0', title: 'Cimientos', description: 'Completaste todas las lecciones de la Fase 0.', test: (p) => ['f0-computador', 'f0-binario', 'f0-archivos'].every((l) => p.lessonsDone[l]) },
  { id: 'terminal', title: 'Habitante de la terminal', description: 'Completaste la Misión 1.', test: (p) => !!p.missionsDone.m1 },
  { id: 'programa', title: 'Hola, Python', description: 'Completaste la Misión 2.', test: (p) => !!p.missionsDone.m2 },
  { id: 'red', title: 'Arquitecta/o de redes', description: 'Completaste la Misión 3.', test: (p) => !!p.missionsDone.m3 },
  { id: 'detective', title: 'Detective digital', description: 'Resolviste el incidente de la Misión 4.', test: (p) => !!p.missionsDone.m4 },
  { id: 'parche', title: 'Parche aplicado', description: 'Corregiste la inyección SQL de la Misión 5.', test: (p) => !!p.missionsDone.m5 },
  { id: 'informe', title: 'Evaluador/a profesional', description: 'Entregaste el informe de la Misión 6.', test: (p) => !!p.missionsDone.m6 },
  { id: 'sin-pistas', title: 'Por mi cuenta', description: '10 ejercicios resueltos al primer intento sin pistas.', test: (p) => Object.values(p.solved).filter((s) => s.firstTry && s.hintsUsed === 0).length >= 10 },
  { id: 'persistencia', title: 'Aprender del error', description: 'Resolviste 5 ejercicios en los que antes te habías equivocado.', test: (p) => Object.entries(p.solved).filter(([id]) => p.errors.some((e) => e.exerciseId === id)).length >= 5 },
  { id: 'ctf', title: 'Primera bandera', description: 'Resolviste un desafío CTF.', test: (p) => n(p.ctfSolved) >= 1 },
  { id: 'constancia', title: 'Constancia', description: 'Estudiaste en 5 días distintos.', test: (p) => Object.values(p.studySeconds).filter((s) => s >= 300).length >= 5 },
];
