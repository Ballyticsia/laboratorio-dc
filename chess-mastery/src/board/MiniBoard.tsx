import { useId } from 'react';
import type { Arrow, Mark } from './Board';
import { useSettings } from '../progress/store';

const FILES = 'abcdefgh';
const NAMES: Record<string, string> = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };

/**
 * Diagrama de tablero estático y liviano (sin interacción), como los de un libro:
 * se usa para las miniaturas de las lecciones.
 */
export default function MiniBoard({ fen, marks = [], arrows = [], orientation = 'w', label, last }: { fen: string; marks?: Mark[]; arrows?: Arrow[]; orientation?: 'w' | 'b'; label?: string; last?: string | null }) {
  const theme = useSettings().boardTheme;
  const uid = useId().replace(/:/g, '');
  const pos = (sq: string) => {
    const f = FILES.indexOf(sq[0]), r = Number(sq[1]) - 1;
    return orientation === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
  };
  const pieces: { sq: string; color: 'w' | 'b'; type: string }[] = [];
  fen.split(' ')[0].split('/').forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { f += Number(ch); continue; }
      pieces.push({ sq: FILES[f] + (8 - i), color: ch === ch.toUpperCase() ? 'w' : 'b', type: ch.toLowerCase() });
      f++;
    }
  });
  const desc = label ?? `Diagrama: ${pieces.filter((p) => p.type !== 'p').map((p) => `${NAMES[p.type]} ${p.color === 'w' ? 'blanco' : 'negro'} en ${p.sq}`).slice(0, 6).join(', ')}`;
  return (
    <div className={`mini theme-${theme} ${orientation === 'b' ? 'flip' : ''}`} role="img" aria-label={desc}>
      {last && [last.slice(0, 2), last.slice(2, 4)].map((sq) => { const p = pos(sq); return <i key={'l' + sq} className="mini-last" style={{ left: `${p.x * 12.5}%`, top: `${p.y * 12.5}%` }} />; })}
      {marks.map((m, i) => { const p = pos(m.square); return <i key={'m' + i} className={`mark mark-${m.kind}`} style={{ left: `${p.x * 12.5}%`, top: `${p.y * 12.5}%` }} />; })}
      {pieces.map((pc) => { const p = pos(pc.sq); return <img key={pc.sq} src={`pieces/${pc.color}${pc.type.toUpperCase()}.svg`} alt="" draggable={false} style={{ left: `${p.x * 12.5}%`, top: `${p.y * 12.5}%` }} />; })}
      {arrows.length > 0 && (
        <svg viewBox="0 0 800 800" aria-hidden>
          <defs>
            {[...new Set(arrows.map((a) => a.kind ?? 'main'))].map((k) => (
              <marker key={k} id={`${uid}-${k}`} markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 Z" className={`ah ah-${k}`} /></marker>
            ))}
          </defs>
          {arrows.map((a, i) => {
            const p1 = pos(a.from), p2 = pos(a.to);
            const x1 = p1.x * 100 + 50, y1 = p1.y * 100 + 50, x2 = p2.x * 100 + 50, y2 = p2.y * 100 + 50;
            const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
            const k = a.kind ?? 'main';
            return <line key={i} x1={x1 + (dx / len) * 25} y1={y1 + (dy / len) * 25} x2={x2 - (dx / len) * 32} y2={y2 - (dy / len) * 32} className={`arrow arrow-${k}`} markerEnd={`url(#${uid}-${k})`} />;
          })}
        </svg>
      )}
    </div>
  );
}
