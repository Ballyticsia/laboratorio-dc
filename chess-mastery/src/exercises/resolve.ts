/** Resuelve respuestas calculadas y verifica jugadas de los ejercicios (sin interfaz). */
import { Chess, type Move } from 'chess.js';
import type { Square, Color } from '../chess/util';
import { opposite } from '../chess/util';
import {
  pieceTargets, squaresAttackedByPiece, hangingPieces, undefendedPieces, kingZone, attackersOf, pieces, analyzeMove, netMaterial,
} from '../chess/analysis';
import type { MoveExercise, SquaresExercise } from '../curriculum/types';

export function resolveSquares(ex: SquaresExercise): Square[] {
  if (Array.isArray(ex.answer)) return ([...ex.answer] as Square[]).sort();
  const [kind, a, b] = ex.answer.split(':');
  const fen = ex.fen;
  let out: Square[] = [];
  switch (kind) {
    case 'targets': out = pieceTargets(fen, a as Square); break;
    case 'attacks': out = squaresAttackedByPiece(fen, a as Square); break;
    case 'hanging': out = hangingPieces(fen, a as Color).map((h) => h.square); break;
    case 'undefended': out = undefendedPieces(fen, a as Color).map((p) => p.square); break;
    case 'attacked': {
      const c = new Chess(fen);
      out = pieces(fen, a as Color).filter((p) => p.type !== 'k' && c.attackers(p.square, opposite(a as Color)).length > 0).map((p) => p.square);
      break;
    }
    case 'escape': out = kingZone(fen, a as Color).filter((z) => z.status === 'libre' || z.status === 'captura').map((z) => z.square); break;
    case 'controlled': out = kingZone(fen, a as Color).filter((z) => z.status === 'controlada').map((z) => z.square); break;
    case 'attackers': out = attackersOf(fen, a as Square, b as Color); break;
    case 'checks': {
      const c = new Chess(fen);
      out = [...new Set((c.moves({ verbose: true }) as Move[]).filter((m) => m.san.includes('+') || m.san.includes('#')).map((m) => m.from))];
      break;
    }
    case 'square': out = [a as Square]; break;
    default: throw new Error('Respuesta calculada desconocida: ' + ex.answer);
  }
  return [...new Set(out)].sort();
}

export interface MoveCheck {
  ok: boolean;
  /** true si la jugada es una de las soluciones previstas. */
  expected: boolean;
  san: string;
  reason?: string;
}

/** Comprueba la jugada contra las soluciones (sin motor). */
export function checkMoveAgainstSolutions(ex: MoveExercise, fen: string, san: string, ply: number): MoveCheck {
  if (ply === 0) {
    const expected = ex.solutions.includes(san);
    // Cualquier mate cuenta como solución si el ejercicio pide mate
    // En ejercicios de «jugada segura» vale cualquier jugada que no pierda material ni permita mate
    // y que no deje sin resolver una amenaza existente.
    if (!expected && ex.verify === 'safe') {
      const f = analyzeMove(fen, san);
      if (f && f.lossOnSquare === 0 && !f.newlyHanging.length && !f.stillHanging.length && !f.allowsMate.length) return { ok: true, expected: true, san };
    }
    if (!expected && ex.verify === 'mate') {
      const c = new Chess(fen);
      c.move(san);
      if (c.isCheckmate()) return { ok: true, expected: true, san };
    }
    return { ok: expected, expected, san };
  }
  const want = ex.line?.[ply - 1];
  if (!want) return { ok: true, expected: true, san };
  if (want === san) return { ok: true, expected: true, san };
  const c = new Chess(fen);
  c.move(san);
  if (c.isCheckmate()) return { ok: true, expected: true, san };
  return { ok: false, expected: false, san };
}

/** Verificación de la intención del ejercicio (usada en pruebas automáticas del contenido). */
export function verifyIntent(ex: MoveExercise): string | null {
  const c = new Chess(ex.fen);
  const first = ex.solutions[0];
  const f = analyzeMove(ex.fen, first);
  if (!f) return `La solución ${first} es ilegal`;
  for (const s of ex.solutions) {
    const t = new Chess(ex.fen);
    try { t.move(s); } catch { return `Solución alternativa ilegal: ${s}`; }
  }
  if (ex.line) {
    c.move(first);
    for (const s of ex.line) {
      try { c.move(s); } catch { return `Jugada ilegal en la línea: ${s}`; }
    }
  }
  const kinds = f.tactics.map((t) => t.kind);
  switch (ex.verify) {
    case 'mate': {
      if (!ex.line) return f.isMate ? null : `${first} no es mate`;
      return c.isCheckmate() ? null : 'La línea no termina en mate';
    }
    case 'fork': return kinds.includes('horquilla') ? null : `${first} no crea una horquilla detectable`;
    case 'pin': return kinds.includes('clavada') ? null : `${first} no crea una clavada`;
    case 'skewer': return kinds.includes('enfilada') ? null : `${first} no crea una enfilada`;
    case 'discovered': return kinds.some((k) => k === 'ataque-descubierto' || k === 'jaque-descubierto') ? null : `${first} no es un descubierto`;
    case 'double-check': return kinds.includes('jaque-doble') ? null : `${first} no es jaque doble`;
    case 'wins-material': {
      if (ex.line) return null; // se gana al final de la línea; comprobado a mano
      return netMaterial(f) > 0 || f.tactics.length > 0 ? null : `${first} no gana material de inmediato`;
    }
    case 'safe': return f.lossOnSquare === 0 && f.newlyHanging.length === 0 && f.allowsMate.length === 0 ? null : `${first} no es segura`;
    case 'promotes': return f.promotion ? null : `${first} no promociona`;
    case 'castles': return f.castle ? null : `${first} no es enroque`;
    case 'en-passant': return first.includes('x') && f.capturedValue === 1 && !new Chess(ex.fen).get(f.to) ? null : `${first} no es captura al paso`;
    default: return null;
  }
}
