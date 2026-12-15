/**
 * Análisis estático de posiciones. Todo se calcula con chess.js (reglas reales):
 * nada de lo que devuelve este módulo es inventado. El profesor virtual traduce
 * estos hechos a explicaciones.
 */
import { Chess, type Move } from 'chess.js';
import {
  ALL_SQUARES, PIECE_VALUE, type Color, type PieceSymbol, type Square,
  fileIndex, rankIndex, toSquare, opposite, withTurn, makeChess,
} from './util';

export interface PieceOn { square: Square; type: PieceSymbol; color: Color }

export function pieces(fen: string, color?: Color): PieceOn[] {
  const c = makeChess(fen);
  const out: PieceOn[] = [];
  for (const sq of ALL_SQUARES) {
    const p = c.get(sq);
    if (p && (!color || p.color === color)) out.push({ square: sq, type: p.type, color: p.color });
  }
  return out;
}

export function attackersOf(fen: string, sq: Square, by: Color): Square[] {
  return makeChess(fen).attackers(sq, by);
}

/** Casillas atacadas (controladas) por un color. */
export function attackedSquares(fen: string, by: Color): Set<Square> {
  const c = makeChess(fen);
  const out = new Set<Square>();
  for (const sq of ALL_SQUARES) if (c.attackers(sq, by).length) out.add(sq);
  return out;
}

export interface ControlCell { w: number; b: number }
export function controlMap(fen: string): Record<string, ControlCell> {
  const c = makeChess(fen);
  const out: Record<string, ControlCell> = {};
  for (const sq of ALL_SQUARES) out[sq] = { w: c.attackers(sq, 'w').length, b: c.attackers(sq, 'b').length };
  return out;
}

/** Casillas a las que puede ir una pieza (pseudo-control: para enseñar movimientos). */
export function pieceTargets(fen: string, sq: Square): Square[] {
  const c = makeChess(fen);
  const p = c.get(sq);
  if (!p) return [];
  const c2 = makeChess(withTurn(fen, p.color));
  try {
    return (c2.moves({ square: sq, verbose: true }) as Move[]).map((m) => m.to);
  } catch {
    return [];
  }
}

/** Casillas que ataca la pieza situada en sq (incluye casillas con piezas propias = defensa). */
export function squaresAttackedByPiece(fen: string, sq: Square): Square[] {
  const c = makeChess(fen);
  const p = c.get(sq);
  if (!p) return [];
  return ALL_SQUARES.filter((t) => t !== sq && c.attackers(t, p.color).includes(sq));
}

// ---------------------------------------------------------------------------
// Intercambio estático (SEE) usando jugadas reales: respeta clavadas y rayos X.

function legalCapturesOn(c: Chess, sq: Square): Move[] {
  return (c.moves({ verbose: true }) as Move[])
    .filter((m) => m.to === sq && m.captured && m.captured !== 'k')
    .sort((a, b) => PIECE_VALUE[a.piece] - PIECE_VALUE[b.piece] || (a.piece === 'k' ? 1 : 0));
}

function seeRec(c: Chess, sq: Square, depth = 0): number {
  if (depth > 12) return 0;
  const caps = legalCapturesOn(c, sq);
  if (!caps.length) return 0;
  const m = caps[0];
  const value = PIECE_VALUE[m.captured as PieceSymbol];
  c.move({ from: m.from, to: m.to, promotion: m.promotion ? 'q' : undefined });
  const gain = value + (m.promotion ? PIECE_VALUE.q - 1 : 0) - seeRec(c, sq, depth + 1);
  c.undo();
  return Math.max(0, gain);
}

/** Ganancia material que obtiene `by` si inicia capturas sobre `sq` (≥0). */
export function exchangeGain(fen: string, sq: Square, by: Color): number {
  const c = makeChess(withTurn(fen, by));
  try {
    return seeRec(c, sq);
  } catch {
    return 0;
  }
}

export interface Hanging { square: Square; type: PieceSymbol; color: Color; loss: number; defenders: number; attackers: number }

/** Piezas de `color` que el rival podría ganar si le tocara mover. */
export function hangingPieces(fen: string, color: Color): Hanging[] {
  const c = makeChess(fen);
  const out: Hanging[] = [];
  for (const p of pieces(fen, color)) {
    if (p.type === 'k') continue;
    const att = c.attackers(p.square, opposite(color)).length;
    if (!att) continue;
    const loss = exchangeGain(fen, p.square, opposite(color));
    if (loss > 0) out.push({ ...p, loss, defenders: c.attackers(p.square, color).length, attackers: att });
  }
  return out.sort((a, b) => b.loss - a.loss);
}

/** Piezas sin ningún defensor (atacadas o no): "piezas sueltas". */
export function undefendedPieces(fen: string, color: Color): PieceOn[] {
  const c = makeChess(fen);
  return pieces(fen, color).filter((p) => p.type !== 'k' && c.attackers(p.square, color).length === 0);
}

export function kingSquare(fen: string, color: Color): Square | null {
  return pieces(fen, color).find((p) => p.type === 'k')?.square ?? null;
}

export type EscapeStatus = 'libre' | 'propia' | 'controlada' | 'captura';
export interface KingCell { square: Square; status: EscapeStatus; by: Square[] }

/**
 * Estado de las casillas alrededor del rey de `color`:
 * libre (puede ir), propia (bloqueada por una pieza suya), controlada por el rival,
 * o captura (hay una pieza rival sin defensa que el rey puede tomar).
 */
export function kingZone(fen: string, color: Color): KingCell[] {
  const ksq = kingSquare(fen, color);
  if (!ksq) return [];
  const base = makeChess(fen);
  const noKing = makeChess(fen);
  noKing.remove(ksq);
  const out: KingCell[] = [];
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    if (!df && !dr) continue;
    const sq = toSquare(fileIndex(ksq) + df, rankIndex(ksq) + dr);
    if (!sq) continue;
    const occ = base.get(sq);
    if (occ && occ.color === color) { out.push({ square: sq, status: 'propia', by: [] }); continue; }
    // Para ver si la casilla está atacada, se quita la pieza que la ocupa (si es rival) y el rey.
    const probe = makeChess(noKing.fen());
    if (occ) probe.remove(sq);
    const by = probe.attackers(sq, opposite(color));
    if (by.length) out.push({ square: sq, status: 'controlada', by });
    else out.push({ square: sq, status: occ ? 'captura' : 'libre', by: [] });
  }
  return out;
}

export function checkers(fen: string): Square[] {
  const c = makeChess(fen);
  const turn = c.turn();
  const k = kingSquare(fen, turn);
  return k ? c.attackers(k, opposite(turn)) : [];
}

/** Jugadas que dan mate inmediato para quien mueve. */
export function mateInOneMoves(fen: string): string[] {
  const c = makeChess(fen);
  const out: string[] = [];
  for (const m of c.moves({ verbose: true }) as Move[]) {
    c.move(m.san);
    if (c.isCheckmate()) out.push(m.san);
    c.undo();
  }
  return out;
}

/** ¿Tiene `color` un mate en 1 si le tocara mover? */
export function mateThreats(fen: string, color: Color): string[] {
  const f = withTurn(fen, color);
  const c = makeChess(f);
  // si el otro rey está en jaque en esa posición, no tiene sentido
  const ok = kingSquare(f, opposite(color));
  if (ok && c.attackers(ok, color).length) return [];
  try { return mateInOneMoves(f); } catch { return []; }
}

// ---------------------------------------------------------------------------
// Hechos de una jugada

export interface TacticFact {
  kind: 'horquilla' | 'clavada' | 'enfilada' | 'ataque-descubierto' | 'jaque-descubierto' | 'jaque-doble' | 'amenaza-mate' | 'captura-gratis';
  squares: Square[];
  text: string;
}

export interface MoveFacts {
  san: string;
  from: Square;
  to: Square;
  piece: PieceSymbol;
  color: Color;
  captured?: PieceSymbol;
  capturedValue: number;
  isCheck: boolean;
  isMate: boolean;
  isStalemate: boolean;
  castle: boolean;
  promotion?: PieceSymbol;
  /** Material que el rival puede ganar sobre la casilla de llegada. */
  lossOnSquare: number;
  /** Piezas propias que quedan colgando tras la jugada (y no lo estaban antes). */
  newlyHanging: Hanging[];
  /** Piezas propias que ya colgaban y siguen colgando (amenazas ignoradas). */
  stillHanging: Hanging[];
  /** Mates en 1 que la jugada permite al rival. */
  allowsMate: string[];
  /** Piezas rivales que ahora quedan atacadas por la pieza movida. */
  newTargets: PieceOn[];
  tactics: TacticFact[];
  fenAfter: string;
}

const RAYS: Record<string, [number, number][]> = {
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  q: [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]],
};

function rayLineTactics(c: Chess, from: Square, color: Color, type: PieceSymbol): TacticFact[] {
  const out: TacticFact[] = [];
  const rays = RAYS[type];
  if (!rays) return out;
  for (const [df, dr] of rays) {
    let f = fileIndex(from) + df, r = rankIndex(from) + dr;
    const hits: PieceOn[] = [];
    while (f >= 0 && f < 8 && r >= 0 && r < 8 && hits.length < 2) {
      const sq = toSquare(f, r)!;
      const p = c.get(sq);
      if (p) {
        if (p.color === color) break;
        hits.push({ square: sq, type: p.type, color: p.color });
      }
      f += df; r += dr;
    }
    if (hits.length < 2) continue;
    const [front, back] = hits;
    const vFront = front.type === 'k' ? 100 : PIECE_VALUE[front.type];
    const vBack = back.type === 'k' ? 100 : PIECE_VALUE[back.type];
    if (vBack > vFront && vBack > PIECE_VALUE[type] - 0.5 || back.type === 'k') {
      out.push({
        kind: 'clavada', squares: [from, front.square, back.square],
        text: back.type === 'k'
          ? `clava la pieza de ${front.square} contra el rey: no puede moverse legalmente`
          : `clava la pieza de ${front.square}: si se mueve, queda expuesta la pieza más valiosa de ${back.square}`,
      });
    } else if (vFront > vBack && (front.type === 'k' || vFront > PIECE_VALUE[type])) {
      out.push({
        kind: 'enfilada', squares: [from, front.square, back.square],
        text: `enfilada: ataca la pieza de ${front.square}; cuando se aparte, cae la de ${back.square}`,
      });
    }
  }
  return out;
}

function enemyTargetsOf(c: Chess, sq: Square, color: Color): PieceOn[] {
  const out: PieceOn[] = [];
  for (const t of ALL_SQUARES) {
    const p = c.get(t);
    if (p && p.color !== color && c.attackers(t, color).includes(sq)) out.push({ square: t, type: p.type, color: p.color });
  }
  return out;
}

export function analyzeMove(fen: string, sanOrUci: string | { from: string; to: string; promotion?: string }): MoveFacts | null {
  const c = new Chess(fen);
  const color = c.turn();
  const hangingBefore = hangingPieces(fen, color);
  let m: Move;
  try {
    m = c.move(sanOrUci as string);
  } catch {
    return null;
  }
  const after = c.fen();
  const capturedValue = m.captured ? PIECE_VALUE[m.captured] : 0;
  const lossOnSquare = c.isCheckmate() ? 0 : exchangeGain(after, m.to, opposite(color));
  const hangAfter = c.isCheckmate() ? [] : hangingPieces(after, color);
  const newlyHanging = hangAfter.filter((h) => h.square !== m.to && !hangingBefore.some((b) => b.square === h.square));
  const stillHanging = hangAfter.filter((h) => h.square !== m.to && hangingBefore.some((b) => b.square === h.square));
  const allowsMate = c.isGameOver() ? [] : mateInOneMoves(after);

  const tactics: TacticFact[] = [];
  const targets = enemyTargetsOf(c, m.to, color);
  // horquilla / ataque doble: la pieza movida ataca 2+ objetivos que valen la pena
  const moverValue = PIECE_VALUE[m.piece];
  const worth = targets.filter((t) => t.type === 'k' || PIECE_VALUE[t.type] > moverValue
    || (c.attackers(t.square, opposite(color)).length === 0 && t.type !== 'p'));
  if (worth.length >= 2 && lossOnSquare === 0) {
    tactics.push({
      kind: 'horquilla', squares: [m.to, ...worth.map((w) => w.square)],
      text: `${m.piece === 'n' ? 'horquilla' : 'ataque doble'}: ataca a la vez ${worth.map((w) => w.square).join(' y ')}`,
    });
  }
  if (['b', 'r', 'q'].includes(m.piece)) tactics.push(...rayLineTactics(c, m.to, color, m.piece));

  // descubiertos: piezas largas propias que ahora atacan algo nuevo
  const before = new Chess(fen);
  for (const p of pieces(after, color)) {
    if (p.square === m.to || !['b', 'r', 'q'].includes(p.type)) continue;
    const nowT = enemyTargetsOf(c, p.square, color);
    const prevT = enemyTargetsOf(before, p.square, color);
    const fresh = nowT.filter((t) => !prevT.some((q) => q.square === t.square) && (t.type === 'k' || PIECE_VALUE[t.type] >= 3));
    if (fresh.length) {
      const isK = fresh.some((t) => t.type === 'k');
      tactics.push({
        kind: isK ? 'jaque-descubierto' : 'ataque-descubierto', squares: [p.square, ...fresh.map((t) => t.square)],
        text: isK ? `jaque descubierto: al apartarse, la pieza de ${p.square} da jaque` : `ataque descubierto: la pieza de ${p.square} ahora ataca ${fresh.map((t) => t.square).join(', ')}`,
      });
    }
  }
  if (c.inCheck()) {
    const ch = checkers(after);
    if (ch.length >= 2) tactics.push({ kind: 'jaque-doble', squares: ch, text: 'jaque doble: el rey solo puede escapar moviéndose' });
  }
  if (!c.isGameOver() && !c.inCheck()) {
    const mt = mateThreats(after, color);
    if (mt.length) tactics.push({ kind: 'amenaza-mate', squares: [], text: `amenaza mate (${mt[0]})` });
  }
  if (m.captured && lossOnSquare === 0 && capturedValue > 0) {
    tactics.push({ kind: 'captura-gratis', squares: [m.to], text: `gana material: captura sin perder la pieza` });
  }

  return {
    san: m.san, from: m.from, to: m.to, piece: m.piece, color, captured: m.captured, capturedValue,
    isCheck: c.inCheck(), isMate: c.isCheckmate(), isStalemate: c.isStalemate(),
    castle: m.isKingsideCastle() || m.isQueensideCastle(), promotion: m.promotion,
    lossOnSquare, newlyHanging, stillHanging, allowsMate, newTargets: targets, tactics, fenAfter: after,
  };
}

/** Balance material inmediato aproximado de una jugada (lo que gano menos lo que puedo perder en la casilla). */
export function netMaterial(f: MoveFacts): number {
  const lostElsewhere = f.newlyHanging.reduce((a, h) => Math.max(a, h.loss), 0);
  return f.capturedValue + (f.promotion ? PIECE_VALUE[f.promotion] - 1 : 0) - Math.max(f.lossOnSquare, lostElsewhere);
}

// ---------------------------------------------------------------------------
// Jaques, capturas y amenazas (rutina de movimientos candidatos)

export interface Candidate { san: string; kind: 'jaque' | 'captura' | 'amenaza'; net: number; note: string }

export function forcingMoves(fen: string, limit = 12): Candidate[] {
  const c = new Chess(fen);
  const out: Candidate[] = [];
  for (const m of c.moves({ verbose: true }) as Move[]) {
    const isForcingGuess = m.captured || m.san.includes('+') || m.san.includes('#') || m.promotion;
    let facts: MoveFacts | null = null;
    if (isForcingGuess) facts = analyzeMove(fen, m.san);
    else {
      // amenaza: ¿la pieza movida ataca algo más valioso o suelto?
      c.move(m.san);
      const t = enemyTargetsOf(c, m.to, m.color).filter((x) => x.type !== 'k' && (PIECE_VALUE[x.type] > PIECE_VALUE[m.piece] || c.attackers(x.square, x.color).length === 0));
      c.undo();
      if (t.length) facts = analyzeMove(fen, m.san);
    }
    if (!facts) continue;
    const net = facts.isMate ? 100 : netMaterial(facts);
    if (facts.isCheck) out.push({ san: m.san, kind: 'jaque', net, note: facts.isMate ? '¡jaque mate!' : 'da jaque' });
    else if (m.captured) out.push({ san: m.san, kind: 'captura', net, note: `captura ${m.captured === 'p' ? 'un peón' : 'una pieza'}` });
    else out.push({ san: m.san, kind: 'amenaza', net, note: `crea una amenaza sobre ${facts.newTargets.map((t) => t.square).join(', ')}` });
  }
  return out.sort((a, b) => b.net - a.net).slice(0, limit);
}

// ---------------------------------------------------------------------------
// Principios de apertura, estructura y actividad

export interface DevelopmentReport {
  minorsDeveloped: number;
  minorsTotal: number;
  undeveloped: Square[];
  castled: boolean;
  canCastle: boolean;
  kingMoved: boolean;
  queenOut: boolean;
  centerPawns: number;
  centerControl: number;
  rooksConnected: boolean;
}

export function developmentReport(fen: string, color: Color): DevelopmentReport {
  const c = makeChess(fen);
  const home = color === 'w' ? '1' : '8';
  const minorsHome = (['b', 'c', 'f', 'g'] as const)
    .map((f) => `${f}${home}` as Square)
    .filter((sq) => {
      const p = c.get(sq);
      return p && p.color === color && ((p.type === 'n' && (sq[0] === 'b' || sq[0] === 'g')) || (p.type === 'b' && (sq[0] === 'c' || sq[0] === 'f')));
    });
  const minorsTotal = pieces(fen, color).filter((p) => p.type === 'n' || p.type === 'b').length;
  const k = kingSquare(fen, color);
  const castled = !!k && k[1] === home && (k[0] === 'g' || k[0] === 'c' || k[0] === 'h' || k[0] === 'b');
  const rights = c.getCastlingRights(color);
  const q = pieces(fen, color).find((p) => p.type === 'q');
  const center: Square[] = ['d4', 'e4', 'd5', 'e5'];
  const centerPawns = center.filter((s) => { const p = c.get(s); return p && p.type === 'p' && p.color === color; }).length;
  const centerControl = center.reduce((a, s) => a + c.attackers(s, color).length, 0);
  // torres conectadas: ninguna pieza entre las dos torres en la primera fila
  const rooks = pieces(fen, color).filter((p) => p.type === 'r' && p.square[1] === home).map((p) => fileIndex(p.square)).sort();
  let rooksConnected = false;
  if (rooks.length === 2) {
    rooksConnected = true;
    for (let f = rooks[0] + 1; f < rooks[1]; f++) if (c.get(toSquare(f, Number(home) - 1)!)) rooksConnected = false;
  }
  return {
    minorsDeveloped: Math.max(0, minorsTotal - minorsHome.length), minorsTotal, undeveloped: minorsHome,
    castled, canCastle: rights.k || rights.q, kingMoved: !castled && k !== `e${home}`,
    queenOut: !!q && q.square !== `d${home}`, centerPawns, centerControl, rooksConnected,
  };
}

export interface PawnReport { isolated: Square[]; doubled: Square[]; passed: Square[]; islands: number }

export function pawnStructure(fen: string, color: Color): PawnReport {
  const mine = pieces(fen, color).filter((p) => p.type === 'p');
  const theirs = pieces(fen, opposite(color)).filter((p) => p.type === 'p');
  const files = new Map<number, Square[]>();
  for (const p of mine) files.set(fileIndex(p.square), [...(files.get(fileIndex(p.square)) ?? []), p.square]);
  const isolated = mine.filter((p) => !files.has(fileIndex(p.square) - 1) && !files.has(fileIndex(p.square) + 1)).map((p) => p.square);
  const doubled = [...files.values()].filter((v) => v.length > 1).flat();
  const dir = color === 'w' ? 1 : -1;
  const passed = mine.filter((p) => !theirs.some((t) => Math.abs(fileIndex(t.square) - fileIndex(p.square)) <= 1
    && (rankIndex(t.square) - rankIndex(p.square)) * dir > 0)).map((p) => p.square);
  let islands = 0, prev = false;
  for (let f = 0; f < 8; f++) { const has = files.has(f); if (has && !prev) islands++; prev = has; }
  return { isolated, doubled, passed, islands };
}

/** Movilidad de cada pieza (jugadas legales si fuera su turno). */
export function mobility(fen: string, color: Color): { square: Square; type: PieceSymbol; moves: number }[] {
  const c = makeChess(withTurn(fen, color));
  let moves: Move[] = [];
  try { moves = c.moves({ verbose: true }) as Move[]; } catch { moves = []; }
  return pieces(fen, color).filter((p) => p.type !== 'k' && p.type !== 'p')
    .map((p) => ({ square: p.square, type: p.type, moves: moves.filter((m) => m.from === p.square).length }));
}

/** Columnas abiertas (sin peones) y semiabiertas para `color`. */
export function openFiles(fen: string, color: Color): { open: string[]; half: string[] } {
  const ps = pieces(fen).filter((p) => p.type === 'p');
  const open: string[] = [], half: string[] = [];
  for (let f = 0; f < 8; f++) {
    const file = 'abcdefgh'[f];
    const mine = ps.some((p) => p.color === color && fileIndex(p.square) === f);
    const theirs = ps.some((p) => p.color !== color && fileIndex(p.square) === f);
    if (!mine && !theirs) open.push(file);
    else if (!mine && theirs) half.push(file);
  }
  return { open, half };
}
