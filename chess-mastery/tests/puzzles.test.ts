import { describe, expect, test } from 'vitest';
import { allPuzzles, applyPuzzle, inTheme, pickPuzzle, puzzleRating, themeStats } from '../src/progress/puzzles';
import { defaultProgress } from '../src/progress/store';
import { mergeProgress } from '../src/progress/merge';

describe('problemas por tema', () => {
  test('cada tema da problemas de ese tema y no repite el anterior', () => {
    const p = defaultProgress();
    for (const theme of ['tac-horquilla', 'g:mate', 'todos']) {
      const a = pickPuzzle(p, theme, () => 0.3)!;
      expect(inTheme(a, theme)).toBe(true);
      const b = pickPuzzle(p, theme, () => 0.3, a.key)!;
      expect(b.key).not.toBe(a.key);
    }
  });
  test('elige cerca de tu puntuación', () => {
    const p = defaultProgress();
    p.puzzles.rating = 1500;
    const r = puzzleRating(pickPuzzle(p, 'todos', () => 0)!);
    expect(Math.abs(r - 1500)).toBeLessThanOrEqual(200);
  });
  test('acertar sube, fallar baja, y un problema difícil sube más', () => {
    const it = allPuzzles();
    const facil = it.find((x) => x.lesson.level === 0)!, dificil = it.find((x) => x.lesson.level === 7)!;
    const a = defaultProgress(), b = defaultProgress(), c = defaultProgress();
    const dFacil = applyPuzzle(a, facil, true), dDificil = applyPuzzle(b, dificil, true), dFallo = applyPuzzle(c, facil, false);
    expect(dDificil).toBeGreaterThan(dFacil);
    expect(dFacil).toBeGreaterThan(0);
    expect(dFallo).toBeLessThan(0);
    expect(c.puzzles.rating).toBe(800 + dFallo);
    expect(themeStats(c)[0]).toMatchObject({ theme: facil.concept, tried: 1, ok: 0 });
  });
  test('al sincronizar gana el dispositivo con más problemas y se une el historial', () => {
    const a = defaultProgress(), b = defaultProgress();
    const it = allPuzzles()[0];
    applyPuzzle(a, it, true);
    applyPuzzle(b, it, false); applyPuzzle(b, allPuzzles()[1], false);
    const m = mergeProgress(a, b);
    expect(m.puzzles.n).toBe(2);
    expect(m.puzzles.rating).toBe(b.puzzles.rating);
  });
});
