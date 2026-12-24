/** Reloj de ajedrez: utilidades puras (se prueban sin interfaz). */
import type { TimeControl } from '../progress/store';

export interface Tc { base: number; inc: number }

export const TIME_CONTROLS: { id: TimeControl; label: string; desc: string }[] = [
  { id: '', label: 'Sin reloj', desc: 'Piensa todo lo que necesites.' },
  { id: '3+2', label: '3 + 2', desc: 'Relámpago: 3 minutos y 2 segundos por jugada.' },
  { id: '5+3', label: '5 + 3', desc: 'Rápida corta.' },
  { id: '10+5', label: '10 + 5', desc: 'Rápida: buen equilibrio para practicar.' },
  { id: '15+10', label: '15 + 10', desc: 'Rápida larga: tiempo para la rutina mental.' },
  { id: '30+0', label: '30 min', desc: 'Clásica corta.' },
];

export function parseTc(tc: string): Tc | null {
  const m = /^(\d+)\+(\d+)$/.exec(tc);
  if (!m) return null;
  return { base: Number(m[1]) * 60_000, inc: Number(m[2]) * 1000 };
}

export function formatClock(ms: number): string {
  const t = Math.max(0, ms);
  if (t < 10_000) return (t / 1000).toFixed(1).replace('.', ',');
  const s = Math.ceil(t / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const START_COUNT: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };

/**
 * Piezas capturadas a cada bando y ventaja de material, a partir de la posición.
 * `byWhite` = piezas negras que faltan (las capturaron las blancas).
 */
export function material(boardFen: string): { byWhite: string[]; byBlack: string[]; diff: number } {
  const placement = boardFen.split(' ')[0];
  const count: Record<string, number> = {};
  for (const ch of placement) if (/[pnbrqkPNBRQK]/.test(ch)) count[ch] = (count[ch] ?? 0) + 1;
  const missing = (color: 'w' | 'b') => {
    const out: string[] = [];
    for (const t of ['q', 'r', 'b', 'n', 'p']) {
      const ch = color === 'w' ? t.toUpperCase() : t;
      const extra = Math.max(0, START_COUNT[t] - (count[ch] ?? 0));
      for (let i = 0; i < extra; i++) out.push(t);
    }
    return out;
  };
  let diff = 0;
  for (const [ch, n] of Object.entries(count)) diff += (ch === ch.toUpperCase() ? 1 : -1) * VALUE[ch.toLowerCase()] * n;
  return { byWhite: missing('b'), byBlack: missing('w'), diff };
}
