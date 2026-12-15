/** Informe de una partida terminada: todo sale de chess.js + motor; el texto lo redacta el profesor. */
import { Chess } from 'chess.js';
import { analyze, evalWhite, classifyLoss, isAcceptable, lineScore, type MoveClass } from '../engine';
import { analyzeMove, developmentReport } from '../chess/analysis';
import { describePiece, formatSan, type Color, type Notation, PIECE_NAME } from '../chess/util';
import { gamePhase, guessConcept, moveObjective } from './coach';

export interface PlyReport {
  ply: number;
  san: string;
  color: Color;
  fenBefore: string;
  cls: MoveClass;
  lossCp: number;
  best?: string;
  bestLine: string[];
  evalAfter: number; // cp blancas
  phase: 'apertura' | 'medio' | 'final';
  notes: string[];
  concept: string;
  missedTactic?: string;
}

export interface GameReport {
  plies: PlyReport[];
  accuracy: number;
  best: PlyReport[];
  mistakes: PlyReport[];
  hangingLeft: PlyReport[];
  missedThreats: PlyReport[];
  missedTactics: PlyReport[];
  opening: string[];
  strategic: string[];
  endgame: PlyReport[];
  recommendedConcepts: { concept: string; count: number }[];
  evals: number[];
}

export async function analyzeGame(
  startFen: string, sans: string[], me: Color, n: Notation, onProgress?: (k: number, total: number) => void, depth = 11,
): Promise<GameReport> {
  const c = new Chess(startFen);
  const plies: PlyReport[] = [];
  const evals: number[] = [];
  const startEval = await evalWhite(startFen, depth);
  let prevCp = startEval.cp;
  evals.push(prevCp);
  for (let i = 0; i < sans.length; i++) {
    const fenBefore = c.fen();
    const color = c.turn();
    const mv = c.move(sans[i]);
    const ev = await evalWhite(c.fen(), depth);
    evals.push(ev.cp);
    onProgress?.(i + 1, sans.length);
    if (color !== me) { prevCp = ev.cp; continue; }
    const [bestLine] = await analyze(fenBefore, { depth, multipv: 1 });
    const sign = color === 'w' ? 1 : -1;
    const clamp = (v: number) => Math.max(-1500, Math.min(1500, v));
    const before = clamp(bestLine ? lineScore(bestLine) : sign * prevCp);
    const after = clamp(sign * ev.cp);
    const isBest = bestLine?.uci[0] === mv.from + mv.to + (mv.promotion ?? '');
    const lossCp = isBest ? 0 : Math.max(0, before - after);
    const cls = c.isCheckmate() ? 'excelente' : classifyLoss(lossCp);
    const facts = analyzeMove(fenBefore, sans[i]);
    const notes: string[] = [];
    let missedTactic: string | undefined;
    if (facts) {
      if (facts.allowsMate.length) notes.push(`permitió mate con ${formatSan(facts.allowsMate[0], n)}`);
      if (facts.lossOnSquare > 0) notes.push(`${describePiece(facts.piece, facts.color)} quedó colgado en ${facts.to}`);
      for (const h of facts.newlyHanging) notes.push(`dejó sin protección ${PIECE_NAME[h.type] === 'peón' ? 'un peón' : 'la pieza'} de ${h.square}`);
      for (const h of facts.stillHanging) notes.push(`no atendió la amenaza sobre ${h.square}`);
    }
    if (!isAcceptable(cls) && bestLine?.san[0]) {
      const bf = analyzeMove(fenBefore, bestLine.san[0]);
      if (bf?.isMate) missedTactic = 'mate';
      else if (bf?.tactics.length) missedTactic = bf.tactics[0].kind;
      const goals = moveObjective(fenBefore, bestLine.san[0]);
      notes.push(`mejor era ${formatSan(bestLine.san[0], n)}${goals.length ? ' (' + goals.slice(0, 2).join('; ') + ')' : ''}`);
    }
    plies.push({
      ply: i, san: sans[i], color, fenBefore, cls, lossCp, best: bestLine?.san[0], bestLine: bestLine?.san.slice(0, 5) ?? [],
      evalAfter: ev.cp, phase: gamePhase(fenBefore, i), notes, missedTactic,
      concept: isAcceptable(cls) ? '' : guessConcept(facts, missedTactic, gamePhase(fenBefore, i)),
    });
    prevCp = ev.cp;
  }
  const mine = plies;
  const accuracy = mine.length ? mine.reduce((a, p) => a + 100 * Math.exp(-p.lossCp / 300), 0) / mine.length : 0;
  const mistakes = mine.filter((p) => !isAcceptable(p.cls));
  // jugadas destacadas: las mejores en momentos con varias opciones (tácticas o capturas ganadoras)
  const best = mine.filter((p) => p.cls === 'excelente' && (analyzeMove(p.fenBefore, p.san)?.tactics.length || p.san.includes('#') || p.san.includes('x'))).slice(0, 5);

  // Apertura: principios en las primeras 12 jugadas propias
  const opening: string[] = [];
  const cc = new Chess(startFen);
  let queenEarly = false, kingWalk = false;
  let castledBy: number | null = null;
  for (let i = 0; i < Math.min(sans.length, 24); i++) {
    const col = cc.turn();
    const m = cc.move(sans[i]);
    if (col !== me) continue;
    const myMoveNo = Math.floor(i / 2) + 1;
    if (m.piece === 'q' && myMoveNo <= 5) queenEarly = true;
    if (m.piece === 'k' && !m.isKingsideCastle() && !m.isQueensideCastle() && myMoveNo <= 10) kingWalk = true;
    if ((m.isKingsideCastle() || m.isQueensideCastle()) && castledBy === null) castledBy = myMoveNo;
  }
  if (sans.length >= 20) {
    const c12 = new Chess(startFen); for (const s of sans.slice(0, 20)) c12.move(s);
    const d = developmentReport(c12.fen(), me);
    if (d.minorsDeveloped < Math.min(4, d.minorsTotal)) opening.push(`Tras 10 jugadas aún tenías piezas menores sin desarrollar (${d.undeveloped.join(', ')}).`);
    if (castledBy === null && !d.castled) opening.push('No enrocaste en las primeras 10 jugadas: tu rey quedó en el centro.');
    if (d.centerControl < 3) opening.push('Poco control del centro: tus piezas apenas atacaban d4, e4, d5 y e5.');
  }
  if (queenEarly) opening.push('Sacaste la dama muy pronto (antes de la jugada 5): el rival gana tiempos atacándola.');
  if (kingWalk) opening.push('Moviste el rey sin enrocar en la apertura: pierdes el derecho a enrocar.');
  const openErr = mistakes.filter((p) => p.phase === 'apertura');
  if (openErr.length) opening.push(`${openErr.length} error(es) en la apertura.`);

  const strategic: string[] = [];
  const mid = mistakes.filter((p) => p.phase === 'medio');
  if (mid.length) strategic.push(`${mid.length} error(es) en el medio juego.`);
  const noPlan = mine.filter((p) => p.phase === 'medio' && p.cls === 'imprecisión' && !p.notes.some((x) => x.includes('colgad') || x.includes('mate')));
  if (noPlan.length >= 2) strategic.push('Varias imprecisiones sin causa táctica: suele indicar jugadas sin plan. Antes de mover, pregúntate qué pieza está peor y cómo mejorarla.');

  const count: Record<string, number> = {};
  for (const p of mistakes) if (p.concept) count[p.concept] = (count[p.concept] ?? 0) + 1;

  return {
    plies, accuracy, best, mistakes,
    hangingLeft: mistakes.filter((p) => p.notes.some((x) => x.includes('colgado') || x.includes('sin protección'))),
    missedThreats: mistakes.filter((p) => p.notes.some((x) => x.includes('amenaza') || x.includes('permitió mate'))),
    missedTactics: mistakes.filter((p) => p.missedTactic),
    opening, strategic,
    endgame: mistakes.filter((p) => p.phase === 'final'),
    recommendedConcepts: Object.entries(count).map(([concept, n2]) => ({ concept, count: n2 })).sort((a, b) => b.count - a.count),
    evals,
  };
}
