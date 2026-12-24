import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import { Chess, type Move } from 'chess.js';
import { FILES, type Color, type Square, type PieceSymbol, fileIndex, rankIndex, makeChess } from '../chess/util';
import { useSettings } from '../progress/store';
import { moveFeedback } from '../ui/feedback';

export type MarkKind =
  | 'attack' | 'defend' | 'hanging' | 'escape' | 'blocked' | 'controlled' | 'hint' | 'select'
  | 'good' | 'bad' | 'focus' | 'ctrl-w' | 'ctrl-b' | 'ctrl-both' | 'target';

export interface Mark { square: Square; kind: MarkKind; label?: string }
export interface Arrow { from: Square; to: Square; kind?: 'main' | 'alt' | 'threat' | 'good' | 'bad' | 'user' }

/** Icono sobre una casilla: acierto, fallo o la categoría de una jugada en la revisión. */
export type BadgeKind = 'ok' | 'no' | 'best' | 'great' | 'good' | 'fine' | 'inacc' | 'mistake' | 'blunder' | 'miss';
export interface Badge { square: Square; kind: BadgeKind }
export const BADGE: Record<BadgeKind, { glyph: string; label: string }> = {
  ok: { glyph: '✓', label: 'Correcto' }, no: { glyph: '✕', label: 'No es la jugada' },
  best: { glyph: '★', label: 'La mejor' }, great: { glyph: '!', label: 'Excelente' }, good: { glyph: '✓', label: 'Buena' },
  fine: { glyph: '~', label: 'Razonable' }, inacc: { glyph: '?!', label: 'Imprecisión' }, mistake: { glyph: '?', label: 'Error' },
  blunder: { glyph: '??', label: 'Error grave' }, miss: { glyph: '×', label: 'Golpe que se escapó' },
};

export interface BoardProps {
  fen: string;
  orientation?: Color;
  /** Qué piezas puede mover el usuario. */
  movable?: Color | 'both' | 'none';
  /** Devuelve false para rechazar la jugada (la pieza vuelve a su casilla). */
  onMove?: (m: { from: Square; to: Square; promotion?: PieceSymbol; san: string }) => boolean | void;
  onSquareClick?: (sq: Square) => void;
  marks?: Mark[];
  arrows?: Arrow[];
  badges?: Badge[];
  lastMove?: { from: Square; to: Square } | null;
  /** Permite dibujar flechas (arrastre con botón derecho o modo dibujo). */
  drawable?: boolean;
  drawMode?: boolean;
  /** Permite mover cualquier pieza sin reglas (editor de posiciones). */
  freeEdit?: boolean;
  onFreeMove?: (from: Square, to: Square) => void;
  ariaLabel?: string;
  /** Oculta las coordenadas aunque estén activadas (entrenamiento de coordenadas). */
  hideCoords?: boolean;
  /** Oculta las piezas (entrenamiento a ciegas). */
  hidePieces?: boolean;
}

/** Arrastre con el dedo que ya se alejó del punto de partida (un toque simple no cuenta). */
function lifted(d: { touch: boolean; x: number; y: number; x0: number; y0: number }) {
  return d.touch && Math.hypot(d.x - d.x0, d.y - d.y0) > 10;
}

interface PieceSprite { key: string; square: Square; type: PieceSymbol; color: Color }

const pieceUrl = (color: Color, type: PieceSymbol) => `pieces/${color}${type.toUpperCase()}.svg`;

function useSprites(fen: string): PieceSprite[] {
  const prev = useRef<PieceSprite[]>([]);
  const counter = useRef(0);
  return useMemo(() => {
    const c = makeChess(fen);
    const now: { square: Square; type: PieceSymbol; color: Color }[] = [];
    for (const row of c.board()) for (const p of row) if (p) now.push({ square: p.square, type: p.type, color: p.color });
    const old = [...prev.current];
    const out: PieceSprite[] = [];
    const pending: typeof now = [];
    for (const p of now) {
      const i = old.findIndex((o) => o.square === p.square && o.type === p.type && o.color === p.color);
      if (i >= 0) { out.push({ ...p, key: old[i].key }); old.splice(i, 1); } else pending.push(p);
    }
    for (const p of pending) {
      // reutiliza la identidad de una pieza igual que desapareció (así se anima el desplazamiento)
      let best = -1, bestD = 99;
      old.forEach((o, i) => {
        if (o.color !== p.color) return;
        const sameType = o.type === p.type || (o.type === 'p' && (p.square[1] === '8' || p.square[1] === '1'));
        if (!sameType) return;
        const d = Math.abs(fileIndex(o.square) - fileIndex(p.square)) + Math.abs(rankIndex(o.square) - rankIndex(p.square));
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best >= 0) { out.push({ ...p, key: old[best].key }); old.splice(best, 1); }
      else out.push({ ...p, key: `p${counter.current++}` });
    }
    prev.current = out;
    return out;
  }, [fen]);
}

export default function Board({
  fen, orientation = 'w', movable = 'none', onMove, onSquareClick, marks = [], arrows = [], badges = [], lastMove,
  drawable = false, drawMode = false, freeEdit = false, onFreeMove, ariaLabel, hideCoords = false, hidePieces = false,
}: BoardProps) {
  const settings = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<Square | null>(null);
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number; type: PieceSymbol; color: Color; touch: boolean; x0: number; y0: number } | null>(null);
  const [promo, setPromo] = useState<{ from: Square; to: Square; color: Color } | null>(null);
  const [userArrows, setUserArrows] = useState<Arrow[]>([]);
  const [userMarks, setUserMarks] = useState<Square[]>([]);
  const drawStart = useRef<Square | null>(null);
  const sprites = useSprites(fen);

  const chess = useMemo(() => makeChess(fen), [fen]);
  useEffect(() => { setSelected(null); setPromo(null); setUserArrows([]); setUserMarks([]); }, [fen]);

  const turn = chess.turn();
  const canMoveColor = (c: Color) => freeEdit || movable === 'both' || (movable === c && turn === c);

  const legalFrom = useMemo(() => {
    if (!selected || freeEdit) return [] as Move[];
    try { return chess.moves({ square: selected, verbose: true }) as Move[]; } catch { return []; }
  }, [selected, chess, freeEdit]);

  const checkSq = useMemo(() => {
    if (!chess.inCheck()) return null;
    for (const row of chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === turn) return p.square;
    return null;
  }, [chess, turn]);

  const flip = orientation === 'b';
  const pos = (sq: Square) => {
    const f = fileIndex(sq), r = rankIndex(sq);
    return { x: flip ? 7 - f : f, y: flip ? r : 7 - r };
  };
  const squareAt = (clientX: number, clientY: number): Square | null => {
    const el = ref.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const y = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    const f = flip ? 7 - x : x, r = flip ? y : 7 - y;
    return `${FILES[f]}${r + 1}` as Square;
  };

  function tryMove(from: Square, to: Square, promotion?: PieceSymbol) {
    if (freeEdit) { onFreeMove?.(from, to); setSelected(null); return; }
    const p = chess.get(from);
    if (!p) return;
    const needsPromo = p.type === 'p' && (to[1] === '8' || to[1] === '1');
    const legal = (chess.moves({ square: from, verbose: true }) as Move[]).filter((m) => m.to === to);
    if (!legal.length) { setSelected(null); return; }
    if (needsPromo && !promotion) {
      if (settings.autoQueen) promotion = 'q';
      else { setPromo({ from, to, color: p.color }); return; }
    }
    const test = new Chess(fen);
    const m = test.move({ from, to, promotion });
    const ok = onMove?.({ from, to, promotion, san: m.san });
    setSelected(null);
    setPromo(null);
    if (ok === false) return;
    moveFeedback(m.san, true);
  }

  function onPointerDown(e: RPE<HTMLDivElement>) {
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    if ((e.button === 2 || drawMode) && drawable) { drawStart.current = sq; return; }
    if (e.button !== 0) return;
    if (userArrows.length || userMarks.length) { setUserArrows([]); setUserMarks([]); }
    onSquareClick?.(sq);
    if (movable === 'none' && !freeEdit) return;
    const p = chess.get(sq);
    if (selected && selected !== sq && (!p || p.color !== chess.get(selected)?.color)) {
      tryMove(selected, sq);
      return;
    }
    if (p && canMoveColor(p.color)) {
      setSelected(sq);
      setDrag({ from: sq, x: e.clientX, y: e.clientY, type: p.type, color: p.color, touch: e.pointerType === 'touch', x0: e.clientX, y0: e.clientY });
      try { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); } catch { /* puntero ya liberado */ }
    } else setSelected(null);
  }
  function onPointerMove(e: RPE<HTMLDivElement>) {
    if (drag) setDrag({ ...drag, x: e.clientX, y: e.clientY });
  }
  function onPointerUp(e: RPE<HTMLDivElement>) {
    const sq = squareAt(e.clientX, e.clientY);
    if (drawStart.current) {
      const from = drawStart.current;
      drawStart.current = null;
      if (!sq) return;
      if (sq === from) setUserMarks((m) => (m.includes(sq) ? m.filter((x) => x !== sq) : [...m, sq]));
      else setUserArrows((a) => {
        const exists = a.some((x) => x.from === from && x.to === sq);
        return exists ? a.filter((x) => !(x.from === from && x.to === sq)) : [...a, { from, to: sq, kind: 'user' }];
      });
      return;
    }
    if (drag) {
      const from = drag.from;
      setDrag(null);
      // con el dedo, la pieza se dibuja por encima del toque: se suelta en la casilla que se ve
      const target = lifted(drag) && ref.current ? squareAt(e.clientX, e.clientY - ref.current.getBoundingClientRect().width / 8 * 0.6) : sq;
      if (target && target !== from) tryMove(from, target);
    }
  }
  function onPointerCancel() { setDrag(null); drawStart.current = null; }

  const hoverSq = drag && lifted(drag) && ref.current
    ? squareAt(drag.x, drag.y - ref.current.getBoundingClientRect().width / 8 * 0.6) : null;
  const markMap = new Map<string, Mark[]>();
  for (const m of marks) markMap.set(m.square, [...(markMap.get(m.square) ?? []), m]);
  const legalTargets = new Map(legalFrom.map((m) => [m.to, !!m.captured]));

  const squares = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const f = flip ? 7 - x : x, r = flip ? y : 7 - y;
    const sq = `${FILES[f]}${r + 1}` as Square;
    const light = (f + r) % 2 === 1;
    const ms = markMap.get(sq) ?? [];
    const cls = ['sq', light ? 'light' : 'dark'];
    if (settings.highlightLast && lastMove && (lastMove.from === sq || lastMove.to === sq)) cls.push('last');
    if (hoverSq === sq) cls.push('hover');
    if (selected === sq) cls.push('selected');
    if (checkSq === sq) cls.push('check');
    if (userMarks.includes(sq)) cls.push('user-mark');
    squares.push(
      <div key={sq} className={cls.join(' ')} style={{ left: `${x * 12.5}%`, top: `${y * 12.5}%` }} data-square={sq}>
        {ms.map((m, i) => <div key={i} className={`mark mark-${m.kind}`}>{m.label && <span className="mark-label">{m.label}</span>}</div>)}
        {settings.showLegal && legalTargets.has(sq) && <div className={legalTargets.get(sq) ? 'dot capture' : 'dot'} />}
        {settings.showCoords && !hideCoords && x === 0 && <span className="coord rank">{r + 1}</span>}
        {settings.showCoords && !hideCoords && y === 7 && <span className="coord file">{FILES[f]}</span>}
      </div>,
    );
  }

  const allArrows = [...arrows, ...userArrows];

  return (
    <div className={`board-wrap theme-${settings.boardTheme} ${settings.animations ? 'animate' : ''}`}>
      <div
        ref={ref}
        className="board"
        role="grid"
        aria-label={ariaLabel ?? 'Tablero de ajedrez'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onContextMenu={(e) => drawable && e.preventDefault()}
      >
        {squares}
        {!hidePieces && sprites.map((s) => {
          const p = pos(s.square);
          const dragging = drag && drag.from === s.square;
          let style: React.CSSProperties = { transform: `translate(${p.x * 100}%, ${p.y * 100}%)` };
          if (dragging && ref.current) {
            const rect = ref.current.getBoundingClientRect();
            const size = rect.width / 8;
            const up = lifted(drag);
            const lift = up ? size * 0.6 : 0; // con el dedo encima no se vería la pieza
            style = { transform: `translate(${drag.x - rect.left - size / 2}px, ${drag.y - rect.top - size / 2 - lift}px)`, zIndex: 20, transition: 'none', scale: up ? '1.45' : undefined };
          }
          return (
            <img key={s.key} className={`piece ${dragging ? 'dragging' : ''}`} src={pieceUrl(s.color, s.type)} alt="" draggable={false} style={style} />
          );
        })}
        <svg className="arrows" viewBox="0 0 800 800" aria-hidden>
          <defs>
            {['main', 'alt', 'threat', 'good', 'bad', 'user'].map((k) => (
              <marker key={k} id={`ah-${k}`} markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto">
                <path d="M0,0 L4,2 L0,4 Z" className={`ah ah-${k}`} />
              </marker>
            ))}
          </defs>
          {allArrows.map((a, i) => {
            const p1 = pos(a.from), p2 = pos(a.to);
            const x1 = p1.x * 100 + 50, y1 = p1.y * 100 + 50, x2 = p2.x * 100 + 50, y2 = p2.y * 100 + 50;
            const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
            const sx = x1 + (dx / len) * 25, sy = y1 + (dy / len) * 25;
            const ex = x2 - (dx / len) * 32, ey = y2 - (dy / len) * 32;
            const k = a.kind ?? 'main';
            return <line key={i} x1={sx} y1={sy} x2={ex} y2={ey} className={`arrow arrow-${k}`} markerEnd={`url(#ah-${k})`} />;
          })}
        </svg>
        {badges.map((b) => {
          const p = pos(b.square);
          return (
            <div key={`${b.square}${b.kind}`} className={`sq-badge-at ${p.x === 7 ? 'edge-r' : ''} ${p.y === 0 ? 'edge-t' : ''}`} style={{ left: `${p.x * 12.5}%`, top: `${p.y * 12.5}%` }}>
              <span className={`sq-badge b-${b.kind}`} role="img" aria-label={`${BADGE[b.kind].label} en ${b.square}`}>{BADGE[b.kind].glyph}</span>
            </div>
          );
        })}
        {promo && (
          <div className="promo" onPointerDown={(e) => e.stopPropagation()}>
            {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((t) => (
              <button key={t} onClick={() => tryMove(promo.from, promo.to, t)} aria-label={`Promocionar a ${t}`}>
                <img src={pieceUrl(promo.color, t)} alt="" />
              </button>
            ))}
            <button className="promo-cancel" onClick={() => setPromo(null)}>✕</button>
          </div>
        )}
      </div>
    </div>
  );
}
