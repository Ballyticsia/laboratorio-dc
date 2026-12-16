/** Contenido fuera de las lecciones: aperturas, desafíos, utilidades de visualización y editor. */
import { Chess } from 'chess.js';
import { OPENINGS } from '../src/curriculum/openings';
import { GOAL_CHALLENGES } from '../src/pages/ChallengesPage';
import { knightDistance } from '../src/pages/VisualizationPage';
import { boardToFen } from '../src/pages/LabPage';
import { LESSONS, LEVELS, lessonForConcept, conceptName } from '../src/curriculum';
import { guessConcept } from '../src/tutor/coach';
import { analyzeMove } from '../src/chess/analysis';

test('todas las líneas de apertura son legales y alternan colores', () => {
  for (const o of OPENINGS) {
    const c = new Chess();
    for (const m of o.moves) expect(() => c.move(m.san), `${o.id}: ${m.san}`).not.toThrow();
    expect(o.ideas.length).toBeGreaterThan(1);
  }
  expect(OPENINGS.map((o) => o.id)).toEqual(expect.arrayContaining(['italiana', 'espanola', 'escocesa', 'londres', 'gambito-dama', 'siciliana', 'francesa', 'caro-kann']));
});

test('los desafíos parten de posiciones legales y en juego', () => {
  for (const g of GOAL_CHALLENGES) {
    const c = new Chess(g.fen);
    expect(c.isGameOver(), g.id).toBe(false);
  }
});

test('distancia del caballo', () => {
  expect(knightDistance('a1', 'b3')).toBe(1);
  expect(knightDistance('a1', 'h8')).toBe(6);
  expect(knightDistance('e4', 'e4')).toBe(0);
  expect(knightDistance('a1', 'b2')).toBe(4);
});

test('el editor genera FEN con enroques coherentes', () => {
  const fen = boardToFen({ e1: 'wk', h1: 'wr', e8: 'bk', a8: 'br' }, 'w');
  expect(fen).toBe('r3k3/8/8/8/8/8/8/4K2R w Kq - 0 1');
  expect(() => new Chess(fen)).not.toThrow();
});

test('cada nivel tiene lecciones y cada concepto de error tiene una lección de repaso', () => {
  for (const lv of LEVELS) expect(LESSONS.some((l) => l.level === lv.level), `nivel ${lv.level}`).toBe(true);
  const samples = [
    analyzeMove('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', 'Nf6'),
    analyzeMove('rnb1kbnr/pppp1ppp/8/4p1q1/4P3/3P4/PPP2PPP/RNBQKBNR b KQkq - 1 3', 'Qg6'),
    null,
  ];
  const concepts = [...samples.map((f) => guessConcept(f)), guessConcept(null, 'horquilla'), guessConcept(null, 'clavada'), guessConcept(null, undefined, 'apertura'), guessConcept(null, undefined, 'final'), 'pensar-amenazas'];
  for (const c of concepts) {
    expect(lessonForConcept(c), c).toBeDefined();
    expect(conceptName(c)).not.toBe('');
  }
});

/** Reúne todas las posiciones (FEN) del contenido. */
function allFens(): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const l of LESSONS) for (const [i, s] of l.steps.entries()) {
    const where = `${l.id}#${i}`;
    if ((s.kind === 'explain' || s.kind === 'demo') && s.fen) out.push([where, s.fen]);
    const exs = s.kind === 'exercise' ? [s.exercise] : s.kind === 'assessment' ? s.exercises : [];
    for (const ex of exs) if ('fen' in ex && ex.fen) out.push([where, ex.fen]);
  }
  for (const c of GOAL_CHALLENGES) out.push([`desafío ${c.id}`, c.fen]);
  return out;
}

describe('posiciones legales', () => {
  it('ninguna posición deja en jaque al bando que no mueve (Stockfish las rechazaría)', () => {
    const bad: string[] = [];
    for (const [where, fen] of allFens()) {
      const parts = fen.split(' ');
      parts[1] = parts[1] === 'w' ? 'b' : 'w';
      parts[3] = '-';
      try {
        if (new Chess(parts.join(' ')).inCheck()) bad.push(`${where}: ${fen}`);
      } catch { bad.push(`${where}: FEN inválido ${fen}`); }
    }
    expect(bad).toEqual([]);
  });
});
