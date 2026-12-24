import { describe, expect, test } from 'vitest';
import { Chess } from 'chess.js';
import { PERSONAS, personaOf, rivalLine, styleBonus } from '../src/engine/personas';
import { chooseMove, LEVELS } from '../src/engine';

describe('rivales con personalidad', () => {
  test('hay un rival por nivel, con frase de saludo', () => {
    expect(PERSONAS).toHaveLength(LEVELS.length);
    PERSONAS.forEach((p, i) => { expect(p.level).toBe(i + 1); expect(rivalLine(p, 'hello', () => 0)).toBeTruthy(); });
    expect(personaOf(99).level).toBe(10);
  });
  test('el agresivo prefiere capturas y jaques; el sólido, enrocar', () => {
    const fen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 1';
    const c = new Chess(fen);
    const mv = (san: string) => c.moves({ verbose: true }).find((m) => m.san === san)!;
    expect(styleBonus(fen, mv('Bxf7+'), 'agresivo')).toBeGreaterThan(styleBonus(fen, mv('h3'), 'agresivo'));
    expect(styleBonus(fen, mv('O-O'), 'solido')).toBeGreaterThan(styleBonus(fen, mv('Bxf7+'), 'solido'));
  });
  test('con estilo, la computadora sigue jugando jugadas legales', async () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    for (const lv of [1, 2, 4]) {
      const uci = await chooseMove(fen, lv, Math.random, personaOf(lv).style);
      expect(() => new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })).not.toThrow();
    }
  }, 30000);
});
