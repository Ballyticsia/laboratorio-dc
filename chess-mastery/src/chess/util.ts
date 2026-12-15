import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

export type { Color, PieceSymbol, Square };

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'] as const;

export const ALL_SQUARES: Square[] = (() => {
  const out: Square[] = [];
  for (let r = 8; r >= 1; r--) for (const f of FILES) out.push(`${f}${r}` as Square);
  return out;
})();

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const PIECE_NAME: Record<PieceSymbol, string> = {
  p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey',
};
export const PIECE_NAME_ART: Record<PieceSymbol, string> = {
  p: 'el peón', n: 'el caballo', b: 'el alfil', r: 'la torre', q: 'la dama', k: 'el rey',
};
export const COLOR_NAME: Record<Color, string> = { w: 'blancas', b: 'negras' };
export const COLOR_ADJ: Record<Color, (t: PieceSymbol) => string> = {
  w: (t) => (t === 'r' || t === 'q' ? 'blanca' : 'blanco'),
  b: (t) => (t === 'r' || t === 'q' ? 'negra' : 'negro'),
};

export const opposite = (c: Color): Color => (c === 'w' ? 'b' : 'w');

export function fileIndex(sq: Square): number { return sq.charCodeAt(0) - 97; }
export function rankIndex(sq: Square): number { return Number(sq[1]) - 1; }
export function toSquare(f: number, r: number): Square | null {
  if (f < 0 || f > 7 || r < 0 || r > 7) return null;
  return `${FILES[f]}${r + 1}` as Square;
}
export function isLightSquare(sq: Square): boolean {
  return (fileIndex(sq) + rankIndex(sq)) % 2 === 1;
}

/** Describe una pieza: "el caballo negro de f6". */
export function describePiece(type: PieceSymbol, color: Color, sq?: Square): string {
  const base = `${PIECE_NAME_ART[type]} ${COLOR_ADJ[color](type)}`;
  return sq ? `${base} de ${sq}` : base;
}

/** Devuelve una copia del FEN con el turno cambiado (y sin captura al paso). */
export function withTurn(fen: string, color: Color): string {
  const parts = fen.split(' ');
  parts[1] = color;
  parts[3] = '-';
  return parts.join(' ');
}

/** Crea un Chess; si la posición no es válida (p. ej. para cambiar turno) usa skipValidation. */
export function makeChess(fen: string): Chess {
  try {
    return new Chess(fen);
  } catch {
    return new Chess(fen, { skipValidation: true });
  }
}

export type Notation = 'es' | 'en' | 'figurine';

const ES_MAP: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' };
const FIG_W: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' };

/** Convierte una jugada SAN (inglés) a la notación elegida. */
export function formatSan(san: string, notation: Notation = 'es'): string {
  if (notation === 'en') return san;
  const map = notation === 'es' ? ES_MAP : FIG_W;
  let out = '';
  for (const ch of san) out += map[ch] ?? ch;
  return out;
}

/** Lista de jugadas con número: "1. e4 e5 2. Cf3". */
export function formatLine(sans: string[], startFen: string, notation: Notation = 'es'): string {
  const parts = startFen.split(' ');
  let moveNo = Number(parts[5] || 1);
  let white = parts[1] === 'w';
  const out: string[] = [];
  sans.forEach((s, i) => {
    if (white) out.push(`${moveNo}. ${formatSan(s, notation)}`);
    else out.push(i === 0 ? `${moveNo}... ${formatSan(s, notation)}` : formatSan(s, notation));
    if (!white) moveNo++;
    white = !white;
  });
  return out.join(' ');
}

export function uciToMove(uci: string): { from: Square; to: Square; promotion?: string } {
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: uci.length > 4 ? uci[4] : undefined,
  };
}

/** Convierte UCI a SAN en la posición dada; null si es ilegal. */
export function uciToSan(fen: string, uci: string): string | null {
  try {
    const c = new Chess(fen);
    const m = c.move(uciToMove(uci));
    return m ? m.san : null;
  } catch {
    return null;
  }
}

export function sanToUci(fen: string, san: string): string | null {
  try {
    const c = new Chess(fen);
    const m = c.move(san);
    return m ? m.from + m.to + (m.promotion ?? '') : null;
  } catch {
    return null;
  }
}

/** Aplica una lista de jugadas SAN y devuelve los FEN intermedios (incluye el inicial). */
export function fensAfter(startFen: string, sans: string[]): string[] {
  const c = new Chess(startFen);
  const out = [c.fen()];
  for (const s of sans) {
    c.move(s);
    out.push(c.fen());
  }
  return out;
}

export function isLegalFen(fen: string): boolean {
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

export function material(fen: string): { w: number; b: number } {
  const c = makeChess(fen);
  const out = { w: 0, b: 0 };
  for (const row of c.board()) for (const p of row) if (p) out[p.color] += PIECE_VALUE[p.type];
  return out;
}
