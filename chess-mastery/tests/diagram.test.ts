import { describe, expect, test } from 'vitest';
import { Chess } from 'chess.js';
import { LESSONS } from '../src/curriculum';
import { exerciseCount, lessonDiagram } from '../src/curriculum/diagram';

describe('diagramas de las lecciones', () => {
  test('todas las lecciones tienen un diagrama con una posición válida', () => {
    for (const l of LESSONS) {
      const d = lessonDiagram(l);
      expect(d, l.id).not.toBeNull();
      expect(() => new Chess(d!.fen), l.id).not.toThrow();
    }
  });
  test('cuenta los ejercicios de cada lección', () => {
    for (const l of LESSONS) expect(exerciseCount(l), l.id).toBeGreaterThan(0);
  });
});
