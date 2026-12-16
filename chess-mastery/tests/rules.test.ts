/** Reglas especiales: el motor de reglas (chess.js) y nuestras utilidades deben respetarlas. */
import { Chess } from 'chess.js';
import { analyzeMove, kingZone, mateInOneMoves, hangingPieces, exchangeGain, controlMap } from '../src/chess/analysis';
import { formatSan, isLegalFen, sanToUci, uciToSan, fensAfter, withTurn, material } from '../src/chess/util';

describe('reglas especiales', () => {
  test('enroque corto y largo, y prohibido a través de jaque', () => {
    const c = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    expect(c.moves()).toContain('O-O');
    expect(c.moves()).toContain('O-O-O');
    const through = new Chess('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1'); // f1 atacada por la torre de f2? no: f2 ataca f1
    expect(through.moves()).not.toContain('O-O');
    const inCheck = new Chess('4k3/8/8/8/8/8/4r3/R3K2R w KQ - 0 1');
    expect(inCheck.moves()).not.toContain('O-O');
    expect(inCheck.moves()).not.toContain('O-O-O');
    expect(analyzeMove('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O')!.castle).toBe(true);
  });

  test('captura al paso solo inmediatamente después del avance doble', () => {
    const c = new Chess('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2');
    expect(c.moves()).toContain('exd6');
    c.move('exd6');
    expect(c.get('d5')).toBeFalsy();
    const late = new Chess('4k3/8/8/3pP3/8/8/8/4K3 w - - 0 2');
    expect(late.moves()).not.toContain('exd6');
  });

  test('promoción a cualquier pieza', () => {
    const c = new Chess('4k3/1P6/8/8/8/8/8/4K3 w - - 0 1');
    const promos = c.moves().filter((m) => m.startsWith('b8'));
    expect(promos.sort()).toEqual(['b8=B', 'b8=N', 'b8=Q+', 'b8=R+'].sort());
    expect(analyzeMove(c.fen(), 'b8=Q+')!.promotion).toBe('q');
  });

  test('ahogado no es jaque mate', () => {
    const c = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(c.isStalemate()).toBe(true);
    expect(c.isCheckmate()).toBe(false);
    const f = analyzeMove('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', 'Qf7');
    expect(f!.isStalemate).toBe(true);
  });

  test('jaque mate detectado y mate en 1 encontrado', () => {
    expect(mateInOneMoves('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1')).toEqual(['Re8#']);
    expect(new Chess('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1').move('Re8#').san).toBe('Re8#');
  });

  test('una pieza clavada no puede moverse (clavada absoluta)', () => {
    const c = new Chess('4k3/4r3/8/8/8/8/8/4RK2 b - - 0 1');
    expect(c.moves({ square: 'e7' }).every((m) => m.startsWith('R') && m.includes('e'))).toBe(true);
  });

  test('FEN ilegales se rechazan', () => {
    expect(isLegalFen('8/8/8/8/8/8/8/8 w - - 0 1')).toBe(false); // sin reyes
    expect(isLegalFen('4k3/8/8/8/8/8/8/P3K3 w - - 0 1')).toBe(false); // peón en la primera fila
    expect(isLegalFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1')).toBe(true);
  });
});

describe('utilidades de notación', () => {
  test('notación española, inglesa y figurines', () => {
    expect(formatSan('Nf3', 'es')).toBe('Cf3');
    expect(formatSan('Qxd8+', 'es')).toBe('Dxd8+');
    expect(formatSan('exd8=Q#', 'es')).toBe('exd8=D#');
    expect(formatSan('O-O', 'es')).toBe('O-O');
    expect(formatSan('Nf3', 'en')).toBe('Nf3');
    expect(formatSan('Nf3', 'figurine')).toContain('f3');
  });
  test('conversiones UCI/SAN y FENs de una línea', () => {
    const start = new Chess().fen();
    expect(sanToUci(start, 'e4')).toBe('e2e4');
    expect(uciToSan(start, 'g1f3')).toBe('Nf3');
    expect(uciToSan(start, 'e2e5')).toBeNull();
    expect(fensAfter(start, ['e4', 'e5'])).toHaveLength(3);
    expect(withTurn(start, 'b').split(' ')[1]).toBe('b');
    expect(material(start)).toEqual({ w: 39, b: 39 });
  });
});

describe('análisis de posiciones', () => {
  test('piezas colgadas e intercambios', () => {
    // dama negra en g5 atacada por el alfil de c1
    const fen = 'rnb1kbnr/pppp1ppp/8/4p1q1/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 1 3';
    expect(hangingPieces(fen, 'b').map((h) => h.square)).toContain('g5');
    expect(exchangeGain(fen, 'g5', 'w')).toBeGreaterThan(0);
  });
  test('zona del rey: casillas de escape', () => {
    const z = kingZone('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', 'b');
    expect(z.filter((c) => c.status === 'libre').map((c) => c.square).sort()).toEqual(['f8', 'h8']);
    expect(z.filter((c) => c.status === 'propia')).toHaveLength(3);
  });
  test('mapa de control', () => {
    const cm = controlMap(new Chess().fen());
    expect(cm.f3.w).toBe(3); // peones e2, g2 y caballo de g1
    expect(cm.e4.w).toBe(0);
  });
  test('tácticas detectadas: horquilla, clavada, enfilada, descubierto y jaque doble', () => {
    const kinds = (fen: string, san: string) => analyzeMove(fen, san)!.tactics.map((t) => t.kind);
    expect(kinds('r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'Nc7+')).toContain('horquilla');
    expect(kinds('4k3/4q3/8/8/8/8/3K4/R7 w - - 0 1', 'Re1')).toContain('clavada');
    expect(kinds('8/7B/4k3/8/8/1q6/8/K7 w - - 0 1', 'Bg8+')).toContain('enfilada');
    expect(kinds('3q2k1/ppp2ppp/8/8/8/3B4/PPP2PPP/3Q2K1 w - - 0 1', 'Bxh7+').some((k) => k.includes('descubierto'))).toBe(true);
    expect(kinds('4k3/8/8/8/8/8/4B3/4RK2 w - - 0 1', 'Bb5+')).toContain('jaque-doble');
  });
  test('una jugada que permite mate en 1 se detecta', () => {
    // tras 1.e4 e5 2.Bc4 Nc6 3.Qh5, …Cf6?? permite Dxf7#
    const f = analyzeMove('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', 'Nf6');
    expect(f!.allowsMate).toContain('Qxf7#');
  });
});
