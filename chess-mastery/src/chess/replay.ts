import { Chess } from 'chess.js';

/** Reconstruye una partida; si una jugada guardada no es legal, se detiene ahí en vez de fallar. */
export function replay(startFen: string, sans: string[]): { chess: Chess; sans: string[] } {
  let c: Chess;
  try { c = new Chess(startFen); } catch { return { chess: new Chess(), sans: [] }; }
  const ok: string[] = [];
  for (const s of sans) { try { c.move(s); ok.push(s); } catch { break; } }
  return { chess: c, sans: ok };
}

/** Una partida guardada que se puede continuar: posición válida, al menos una jugada y sin terminar. */
export function resumable(g: { startFen: string; sans: string[] } | null | undefined): string[] | null {
  if (!g) return null;
  try { new Chess(g.startFen); } catch { return null; }
  const r = replay(g.startFen, g.sans);
  return r.sans.length && !r.chess.isGameOver() ? r.sans : null;
}
