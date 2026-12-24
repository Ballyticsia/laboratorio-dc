export interface EngineLine {
  /** Variante en UCI (la primera es la jugada propuesta). */
  uci: string[];
  /** La misma variante en SAN, verificada con chess.js. */
  san: string[];
  /** Evaluación en centipeones desde el punto de vista de quien mueve (null si hay mate). */
  scoreCp: number | null;
  /** Mate en N (positivo: quien mueve da mate; negativo: lo recibe). */
  mate: number | null;
  depth: number;
}

export interface AnalyzeOptions { depth?: number; movetime?: number; multipv?: number }

/** stockfish = Stockfish 19 (WebAssembly, archivos propios); stockfish10 = Stockfish 10 (asm.js, desde jsDelivr); js = motor interno. */
export type EngineKind = 'stockfish' | 'stockfish10' | 'js';

/** Convierte una línea a una puntuación numérica comparable (cp, mate = ±10000). */
export function lineScore(l: EngineLine | undefined): number {
  if (!l) return 0;
  if (l.mate !== null) return l.mate > 0 ? 10000 - l.mate * 10 : -10000 - l.mate * 10;
  return l.scoreCp ?? 0;
}

/** Texto en español para una evaluación desde el punto de vista de las blancas. */
export function describeEval(cpWhite: number, mateWhite: number | null): string {
  if (mateWhite !== null) return mateWhite > 0 ? `Las blancas dan mate en ${mateWhite}` : `Las negras dan mate en ${-mateWhite}`;
  const a = Math.abs(cpWhite) / 100;
  const side = cpWhite > 0 ? 'blancas' : 'negras';
  if (a < 0.35) return 'Posición igualada';
  if (a < 1) return `Ligera ventaja de las ${side}`;
  if (a < 2.5) return `Clara ventaja de las ${side}`;
  return `Ventaja decisiva de las ${side}`;
}
