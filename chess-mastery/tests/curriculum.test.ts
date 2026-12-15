/**
 * Valida TODO el contenido del currículo: posiciones legales, soluciones legales,
 * intenciones verificables (mate, horquilla, clavada…), demostraciones jugables y
 * respuestas calculadas no vacías. Si alguien escribe mal una posición, esta prueba falla.
 */
import { Chess } from 'chess.js';
import { LESSONS } from '../src/curriculum';
import type { Exercise, Lesson } from '../src/curriculum/types';
import { resolveSquares, verifyIntent } from '../src/exercises/resolve';

function checkExercise(ex: Exercise, where: string) {
  if (ex.type !== 'choice' || ex.fen) {
    const fen = (ex as { fen: string }).fen;
    expect(() => new Chess(fen), `${where}: FEN ilegal ${fen}`).not.toThrow();
  }
  switch (ex.type) {
    case 'move': {
      expect(ex.solutions.length, where).toBeGreaterThan(0);
      const err = verifyIntent(ex);
      expect(err, `${where}: ${err}`).toBeNull();
      break;
    }
    case 'squares': {
      const ans = resolveSquares(ex);
      expect(ans.length, `${where}: respuesta vacía (${ex.answer})`).toBeGreaterThan(0);
      break;
    }
    case 'choice':
      expect(ex.options.filter((o) => o.correct).length, `${where}: debe haber una opción correcta`).toBe(1);
      break;
    case 'goal': {
      const c = new Chess(ex.fen);
      expect(c.moves().length, where).toBeGreaterThan(0);
      expect(c.isGameOver(), where).toBe(false);
      break;
    }
  }
}

describe('currículo', () => {
  test('ids únicos', () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  test('requisitos existentes', () => {
    const ids = new Set(LESSONS.map((l) => l.id));
    for (const l of LESSONS) for (const r of l.requires ?? []) expect(ids.has(r), `${l.id} requiere ${r}`).toBe(true);
  });
  for (const l of LESSONS as Lesson[]) {
    test(`lección ${l.id}`, () => {
      const phases = l.steps.map((s) => s.phase);
      for (const ph of ['intuitiva', 'tecnica', 'demostracion', 'ejemplo', 'guiado', 'independiente', 'transferencia', 'evaluacion'])
        expect(phases, `${l.id} sin fase ${ph}`).toContain(ph);
      l.steps.forEach((s, i) => {
        const where = `${l.id}#${i}`;
        if (s.kind === 'explain' && s.fen) expect(() => new Chess(s.fen!), where).not.toThrow();
        if (s.kind === 'demo') {
          const c = new Chess(s.fen);
          for (const mv of s.moves) {
            expect(() => c.move(mv.san), `${where}: jugada ilegal ${mv.san} en ${c.fen()}`).not.toThrow();
            if (mv.san.endsWith('#')) expect(c.isCheckmate(), `${where}: ${mv.san} no es mate`).toBe(true);
            else if (mv.san.endsWith('+')) expect(c.inCheck(), `${where}: ${mv.san} no es jaque`).toBe(true);
          }
        }
        if (s.kind === 'exercise') checkExercise(s.exercise, where);
        if (s.kind === 'assessment') {
          expect(s.exercises.length, where).toBeGreaterThanOrEqual(3);
          s.exercises.forEach((e, j) => checkExercise(e, `${where}.${j}`));
        }
      });
    });
  }
});
