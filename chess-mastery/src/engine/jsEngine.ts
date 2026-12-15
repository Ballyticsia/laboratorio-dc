/**
 * Motor de respaldo en TypeScript (alfa-beta + quiescencia, evaluación material + tablas de casillas).
 * Se usa si Stockfish no puede cargarse y en las pruebas automáticas. Es débil a propósito:
 * suficiente para validar ejercicios simples y jugar a nivel principiante.
 */
import { Chess, type Move } from 'chess.js';
import type { EngineLine } from './types';

const VAL: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

// Tablas desde el punto de vista de las blancas (a8..h1 en orden de fila 8 a 1)
const PST: Record<string, number[]> = {
  p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  ke: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
};

/** Evaluación estática en centipeones desde el punto de vista de quien mueve. */
export function evaluate(c: Chess): number {
  const board = c.board();
  let score = 0, nonPawn = 0;
  for (const row of board) for (const p of row) if (p && p.type !== 'p' && p.type !== 'k') nonPawn += VAL[p.type];
  const endgame = nonPawn <= 1600;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = board[r][f];
    if (!p) continue;
    const idx = p.color === 'w' ? r * 8 + f : (7 - r) * 8 + f;
    const table = p.type === 'k' && endgame ? PST.ke : PST[p.type];
    const v = VAL[p.type] + table[idx];
    score += p.color === 'w' ? v : -v;
  }
  return c.turn() === 'w' ? score : -score;
}

const MATE = 100000;

function ordered(c: Chess): Move[] {
  const ms = c.moves({ verbose: true }) as Move[];
  return ms.sort((a, b) => score(b) - score(a));
  function score(m: Move) {
    let s = 0;
    if (m.captured) s += 10 * VAL[m.captured] - VAL[m.piece] / 10;
    if (m.promotion) s += VAL[m.promotion];
    if (m.san.includes('+')) s += 50;
    return s;
  }
}

interface Ctx { nodes: number; maxNodes: number; deadline: number }

function quiesce(c: Chess, alpha: number, beta: number, ctx: Ctx, qd = 0): number {
  ctx.nodes++;
  const stand = evaluate(c);
  if (stand >= beta) return beta;
  if (alpha < stand) alpha = stand;
  if (qd > 6) return alpha;
  const caps = ordered(c).filter((m) => m.captured || m.promotion);
  for (const m of caps) {
    c.move(m);
    const s = -quiesce(c, -beta, -alpha, ctx, qd + 1);
    c.undo();
    if (s >= beta) return beta;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

function search(c: Chess, depth: number, alpha: number, beta: number, ply: number, ctx: Ctx): number {
  ctx.nodes++;
  if (c.isCheckmate()) return -MATE + ply;
  if (c.isDraw()) return 0;
  if (depth <= 0) return quiesce(c, alpha, beta, ctx);
  for (const m of ordered(c)) {
    c.move(m);
    const s = -search(c, depth - 1, -beta, -alpha, ply + 1, ctx);
    c.undo();
    if (s >= beta) return beta;
    if (s > alpha) alpha = s;
    if (ctx.nodes > ctx.maxNodes || Date.now() > ctx.deadline) break;
  }
  return alpha;
}

/** Analiza todas las jugadas raíz y devuelve las mejores `multipv` líneas (solo la primera jugada). */
export function jsAnalyze(fen: string, depth = 2, multipv = 3, timeMs = 1500): EngineLine[] {
  const c = new Chess(fen);
  if (c.isGameOver()) return [];
  const ctx: Ctx = { nodes: 0, maxNodes: 400000, deadline: Date.now() + timeMs };
  const results: { m: Move; s: number }[] = [];
  for (const m of ordered(c)) {
    c.move(m);
    const s = -search(c, depth - 1, -MATE - 1, MATE + 1, 1, ctx);
    c.undo();
    results.push({ m, s });
  }
  results.sort((a, b) => b.s - a.s);
  return results.slice(0, multipv).map(({ m, s }) => {
    const isMate = Math.abs(s) > MATE - 1000;
    const plies = MATE - Math.abs(s);
    return {
      uci: [m.from + m.to + (m.promotion ?? '')],
      san: [m.san],
      scoreCp: isMate ? null : s,
      mate: isMate ? Math.sign(s) * Math.ceil(plies / 2) : null,
      depth,
    };
  });
}
