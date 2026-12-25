/**
 * Problemas por tema con puntuación propia (al estilo de las webs de ajedrez).
 * Cada problema tiene una dificultad según el nivel de su lección; tu puntuación
 * sube si lo resuelves a la primera y sin pistas, y baja si no, más o menos según
 * la diferencia entre tu puntuación y la del problema.
 */
import type { ModuleId } from '../curriculum/types';
import { rushPool, type RushItem } from './rush';
import type { Progress, PuzzleLog } from './store';
import { markActive } from './learning';

export const PUZZLE_START = 800;

export const THEME_GROUPS: { id: ModuleId; name: string }[] = [
  { id: 'fundamentos', name: 'Fundamentos' },
  { id: 'pensar', name: 'Pensar antes de mover' },
  { id: 'aperturas', name: 'Aperturas' },
  { id: 'tacticas', name: 'Táctica' },
  { id: 'estrategia', name: 'Estrategia' },
  { id: 'mate', name: 'Jaque mate' },
  { id: 'finales', name: 'Finales' },
  { id: 'avanzado', name: 'Cálculo' },
];

export const allPuzzles = (): RushItem[] => rushPool().flat();

/** Dificultad del problema: del nivel 0 (≈ 600) al 7 (≈ 1650); las evaluaciones, algo más. */
export function puzzleRating(it: RushItem): number {
  const inAssessment = it.lesson.steps.some((s) => s.kind === 'assessment' && s.exercises.includes(it.ex));
  return 600 + 150 * it.lesson.level + (inAssessment ? 60 : 0);
}

/** Un tema es un concepto («tac-horquilla»), un grupo («g:tacticas») o todos («todos»). */
export function inTheme(it: RushItem, theme: string): boolean {
  if (theme === 'todos') return true;
  if (theme.startsWith('g:')) return it.lesson.module === theme.slice(2);
  return it.concept === theme;
}

/** El siguiente problema: de ese tema, no visto hace poco y cerca de tu puntuación. */
export function pickPuzzle(p: Progress, theme: string, rnd: () => number = Math.random, avoid?: string): RushItem | null {
  const pool = allPuzzles().filter((it) => inTheme(it, theme));
  if (!pool.length) return null;
  const recent = new Set(p.puzzles.log.slice(0, Math.min(pool.length - 1, 30)).map((l) => l.key));
  if (avoid) recent.add(avoid);
  const fresh = pool.filter((it) => !recent.has(it.key));
  const cands = (fresh.length ? fresh : pool.filter((it) => it.key !== avoid)).map((it) => ({ it, d: Math.abs(puzzleRating(it) - p.puzzles.rating) + rnd() * 120 }));
  if (!cands.length) return pool[0];
  cands.sort((a, b) => a.d - b.d);
  return cands[Math.floor(rnd() * Math.min(3, cands.length))].it;
}

/** Aplica el resultado y devuelve el cambio de puntuación. */
export function applyPuzzle(p: Progress, it: RushItem, ok: boolean): number {
  const pr = puzzleRating(it);
  const r = p.puzzles.rating;
  const expected = 1 / (1 + 10 ** ((pr - r) / 400));
  const k = p.puzzles.n < 20 ? 32 : 16;
  const delta = Math.round(k * ((ok ? 1 : 0) - expected));
  p.puzzles.rating = Math.max(100, r + delta);
  p.puzzles.n += 1;
  const entry: PuzzleLog = { key: it.key, concept: it.concept, ok, date: new Date().toISOString(), rating: p.puzzles.rating };
  p.puzzles.log = [entry, ...p.puzzles.log].slice(0, 300);
  markActive(p);
  return delta;
}

export interface ThemeStat { theme: string; tried: number; ok: number; total: number }

/** Aciertos por concepto, de los más flojos a los mejores (solo los que ya probaste). */
export function themeStats(p: Progress): ThemeStat[] {
  const total: Record<string, number> = {};
  for (const it of allPuzzles()) total[it.concept] = (total[it.concept] ?? 0) + 1;
  const m: Record<string, ThemeStat> = {};
  for (const l of p.puzzles.log) {
    const s = (m[l.concept] ??= { theme: l.concept, tried: 0, ok: 0, total: total[l.concept] ?? 0 });
    s.tried++; if (l.ok) s.ok++;
  }
  return Object.values(m).sort((a, b) => a.ok / a.tried - b.ok / b.tried || b.tried - a.tried);
}
