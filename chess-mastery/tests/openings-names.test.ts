import { describe, expect, test } from 'vitest';
import { Chess } from 'chess.js';
import { OPENING_LINES, openingFamily, openingOf } from '../src/chess/openingNames';
import { START_FEN } from '../src/chess/util';
import { OPENINGS } from '../src/curriculum/openings';

describe('nombres de aperturas', () => {
  test('todas las secuencias son legales', () => {
    for (const [name, moves] of OPENING_LINES) { const c = new Chess(); for (const s of moves.split(' ')) expect(() => c.move(s), `${name}: ${s}`).not.toThrow(); }
  });
  test('reconoce aperturas y variantes, también por transposición', () => {
    expect(openingOf(START_FEN, ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4'])?.name).toBe('Española: Variante Morphy');
    expect(openingOf(START_FEN, ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'])?.name).toBe('Siciliana Najdorf');
    // Gambito de Dama rehusado por otro orden: 1.d4 Cf6 2.c4 e6 3.Cc3 d5
    expect(openingOf(START_FEN, ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'd5'])?.name).toBe('Gambito de Dama rehusado');
    expect(openingOf('8/8/8/8/8/8/4K3/4k3 w - - 0 1', ['Kd2'])).toBeNull();
    expect(openingOf(START_FEN, [])).toBeNull();
  });
  test('las familias agrupan variantes y enlazan con el repertorio', () => {
    expect(openingFamily('Siciliana Najdorf')).toBe('Defensa Siciliana');
    expect(openingFamily('Española: Defensa Berlinesa')).toBe('Apertura Española');
    const ids = new Set(OPENINGS.map((o) => o.id));
    for (const [, , rep] of OPENING_LINES) if (rep) expect(ids.has(rep), rep).toBe(true);
  });
});
