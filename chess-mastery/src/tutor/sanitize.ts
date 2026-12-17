/**
 * Comprueba las jugadas que escribe la IA: cada [[SAN]] debe ser legal ahora, estar en el
 * historial o en una variante del motor (validada jugada a jugada). Las que no se pueden
 * verificar se eliminan del texto. Misma regla que server/tutor-server.mjs.
 */
import { Chess } from 'chess.js';

export interface SanitizeContext { fen: string; history?: string[]; engineLines?: { san?: string[] }[] }

const bare = (s: string) => s.trim().replace(/[+#!?]/g, '');

export function allowedMoves(ctx: SanitizeContext): Set<string> {
  const ok = new Set<string>();
  try {
    const c = new Chess(ctx.fen);
    for (const m of c.moves()) ok.add(bare(m));
    for (const line of ctx.engineLines ?? []) {
      const t = new Chess(ctx.fen);
      for (const s of line.san ?? []) {
        try { ok.add(bare(t.move(s).san)); } catch { break; }
      }
    }
  } catch { /* FEN inválido: ninguna jugada permitida */ }
  for (const s of ctx.history ?? []) ok.add(bare(String(s)));
  return ok;
}

export function sanitizeMoves(text: string, ctx: SanitizeContext): { text: string; removed: string[] } {
  const ok = allowedMoves(ctx);
  const removed: string[] = [];
  let out = text.replace(/\[\[([^\]]+)\]\]/g, (_, s: string) => {
    if (ok.has(bare(s))) return `[[${s.trim()}]]`;
    removed.push(s.trim());
    return '(jugada no verificada)';
  });
  // jugadas de pieza escritas sin corchetes: se validan igual
  out = out.replace(/(^|[^[\w])((?:O-O(?:-O)?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?)/g, (_m, pre: string, s: string) => {
    if (ok.has(bare(s))) return `${pre}[[${s}]]`;
    removed.push(s);
    return `${pre}(jugada no verificada)`;
  });
  return { text: out, removed };
}
