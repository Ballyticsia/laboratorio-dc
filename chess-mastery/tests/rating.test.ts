import { describe, expect, test } from 'vitest';
import { computeRating, levelElo, START_RATING } from '../src/progress/rating';
import type { GameRecord } from '../src/progress/store';
import { START_FEN } from '../src/chess/util';

const game = (i: number, level: number, result: string, extra: Partial<GameRecord> = {}): GameRecord => ({
  id: 'g' + i, date: `2026-12-${String(10 + i).padStart(2, '0')}T10:00:00Z`, pgn: '', startFen: START_FEN, sans: [], playerColor: 'w', mode: 'independiente', level, result, reason: '', ...extra,
});

describe('puntuación estimada', () => {
  test('empieza en la puntuación inicial y sin partidas es provisional', () => {
    const r = computeRating([]);
    expect(r.rating).toBe(START_RATING);
    expect(r.provisional).toBe(true);
  });
  test('ganar a un rival más fuerte sube más que ganar a uno más débil', () => {
    const fuerte = computeRating([game(1, 5, '1-0')]).rating - START_RATING;
    const debil = computeRating([game(1, 1, '1-0')]).rating - START_RATING;
    expect(fuerte).toBeGreaterThan(debil);
    expect(debil).toBeGreaterThan(0);
    expect(computeRating([game(1, 1, '0-1')]).rating).toBeLessThan(START_RATING);
  });
  test('solo cuentan partidas sin ayuda, terminadas y desde la posición inicial', () => {
    const r = computeRating([
      game(1, 3, '1-0', { mode: 'guiado' }),
      game(2, 3, '*'),
      game(3, 3, '1-0', { startFen: '8/8/8/8/8/8/4K3/4k3 w - - 0 1' }),
      game(4, 0, '1-0', { mode: 'importada' }),
      game(5, 3, '0-1', { playerColor: 'b' }),
    ]);
    expect(r.games).toBe(1);
    expect(r.w).toBe(1);
  });
  test('los niveles tienen su fuerza aproximada', () => {
    expect(levelElo(1)).toBe(400);
    expect(levelElo(10)).toBe(2700);
  });
});
