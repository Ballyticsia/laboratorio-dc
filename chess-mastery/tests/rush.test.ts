import { describe, expect, test } from 'vitest';
import { Chess } from 'chess.js';
import { rushPool, rushQueue, saveRush } from '../src/progress/rush';
import { defaultProgress } from '../src/progress/store';
import { mergeProgress } from '../src/progress/merge';

describe('contrarreloj', () => {
  test('usa problemas de tablero reales y válidos de los ocho niveles', () => {
    const pool = rushPool();
    expect(pool).toHaveLength(8);
    const all = pool.flat();
    expect(all.length).toBeGreaterThan(80);
    for (const it of all) {
      expect(['move', 'squares']).toContain(it.ex.type);
      if (it.ex.type === 'move') { const c = new Chess(it.ex.fen); expect(() => c.move(it.ex.type === 'move' ? it.ex.solutions[0] : ''), it.key).not.toThrow(); }
    }
  });

  test('la dificultad sube: los primeros son del nivel 0 y luego avanza', () => {
    const q = rushQueue(() => 0.5);
    expect(q.slice(0, 3).every((x) => x.lesson.level === 0)).toBe(true);
    expect(q[3].lesson.level).toBe(1);
    expect(new Set(q.map((x) => x.key)).size).toBe(q.length);
    expect(q.length).toBe(rushPool().flat().length);
  });

  test('guarda el récord y lo conserva al sincronizar', () => {
    const a = defaultProgress(), b = defaultProgress();
    expect(saveRush(a, '3', 12, 15)).toBe(true);
    expect(saveRush(a, '3', 9, 12)).toBe(false);
    saveRush(b, '3', 15, 18);
    const m = mergeProgress(a, b);
    expect(m.rush.best['3']).toBe(15);
    expect(m.rush.runs.length).toBe(3);
  });
});
